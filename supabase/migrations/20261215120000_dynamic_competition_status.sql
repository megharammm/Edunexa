-- Purpose
--   Competition status was a stored column that nothing ever transitioned, so
--   the All/Live/Upcoming/Past tabs, card labels and exam guards could disagree
--   with the clock (e.g. an ended competition still stored as 'live').
--   This migration derives the effective status from start_at/end_at:
--     now < start_at            -> 'upcoming'
--     start_at <= now < end_at  -> 'live'
--     now >= end_at             -> 'completed'
--   A stored 'cancelled' remains a permanent override at every step.
--   Stored upcoming/live/completed values are ignored (kept only for rollback
--   compatibility); no rows are updated or deleted by this migration.
--
-- Idempotency
--   Every statement is CREATE OR REPLACE / DROP POLICY IF EXISTS, so this file
--   can be re-run safely any number of times. It never deletes or rewrites
--   competition, registration, question or attempt data.
--
-- Verification queries (read-only; run after applying, expect the comments)
--   -- Helper boundaries with deliberately stale stored statuses:
--   select public.competition_effective_status('live',      now() + interval '1 day', now() + interval '2 days'); -- upcoming
--   select public.competition_effective_status('upcoming',  now() - interval '1 hour', now() + interval '1 hour'); -- live
--   select public.competition_effective_status('live',      now() - interval '2 hours', now() - interval '1 hour'); -- completed
--   select public.competition_effective_status('cancelled', now() - interval '1 hour', now() + interval '1 hour'); -- cancelled
--   -- Stored vs effective status for every competition (mismatches are fine
--   -- and expected where the stored column went stale; no row may show an
--   -- effective status of 'cancelled' unless its stored status is 'cancelled'):
--   select c.id, c.title, c.status as stored_status,
--          public.competition_effective_status(c.status, c.start_at, c.end_at) as effective_status
--     from public.competitions c order by c.start_at;
--   -- RPC view (the status the app now receives; cancelled rows absent):
--   select id, title, status from public.list_competitions() order by start_at;

-- Rollback
--   This migration changes no data, so rollback needs no data restore.
--   1. Re-create the original function/policy definitions from
--      20261210184300_edunexa_learning_platform.sql (list_competitions,
--      get_competition_questions, submit_competition_attempt and the
--      "Students register for eligible competitions" policy, which read the
--      stored c.status column directly).
--   2. Then drop the helper:
--   -- drop function if exists public.competition_effective_status(text, timestamptz, timestamptz);
--   Rolling back restores the previous stored-status behaviour exactly.

-- Effective-status helper. STABLE (reads the clock, no writes);
-- search_path pinned like every other function in this schema.
-- EXECUTE is granted to authenticated because the registration RLS policy
-- calls it as the querying user. The helper takes all inputs from the
-- caller and reads no tables, so exposing it reveals no data.
create or replace function public.competition_effective_status(
  p_stored_status text,
  p_start_at timestamptz,
  p_end_at timestamptz
)
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when p_stored_status = 'cancelled' then 'cancelled'
    when pg_catalog.now() < p_start_at then 'upcoming'
    when pg_catalog.now() < p_end_at then 'live'
    else 'completed'
  end;
$$;

revoke all on function public.competition_effective_status(text, timestamptz, timestamptz)
  from public, anon, authenticated;
grant execute on function public.competition_effective_status(text, timestamptz, timestamptz)
  to authenticated;

-- Catalog: return the effective status instead of the stored one.
create or replace function public.list_competitions()
returns table (
  id uuid,
  title text,
  slug text,
  description text,
  start_at timestamptz,
  end_at timestamptz,
  registration_deadline timestamptz,
  status text,
  points_available integer,
  registered_count bigint,
  is_registered boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.title,
    c.slug,
    c.description,
    c.start_at,
    c.end_at,
    c.registration_deadline,
    public.competition_effective_status(c.status, c.start_at, c.end_at) as status,
    c.points_available,
    (
      select pg_catalog.count(*)
      from public.competition_registrations r
      where r.competition_id = c.id
        and r.status = 'registered'
    ) as registered_count,
    exists (
      select 1
      from public.competition_registrations mine
      where mine.competition_id = c.id
        and mine.student_id = (select auth.uid())
        and mine.status = 'registered'
    ) as is_registered
  from public.competitions c
  where c.status <> 'cancelled'
  order by c.start_at desc;
$$;

revoke all on function public.list_competitions() from public, anon, authenticated;
grant execute on function public.list_competitions() to authenticated;

-- Exam question fetch: eligible exactly when the effective status is live
-- (the explicit window checks are kept as defence in depth).
create or replace function public.get_competition_questions(p_competition_id uuid)
returns table (
  id uuid,
  question_text text,
  options jsonb,
  sort_order integer
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if not exists (
    select 1
    from public.competitions c
    join public.competition_registrations r
      on r.competition_id = c.id
     and r.student_id = (select auth.uid())
     and r.status = 'registered'
    where c.id = p_competition_id
      and public.competition_effective_status(c.status, c.start_at, c.end_at) = 'live'
      and c.start_at <= pg_catalog.now()
      and c.end_at > pg_catalog.now()
  ) then
    raise exception 'Competition is not available for this account' using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.competition_attempts a
    where a.competition_id = p_competition_id
      and a.student_id = (select auth.uid())
  ) then
    raise exception 'An attempt has already been submitted' using errcode = '23505';
  end if;

  return query
  select q.id, q.question_text, q.options, q.sort_order
  from public.competition_questions q
  where q.competition_id = p_competition_id
  order by q.sort_order;
end;
$$;

revoke all on function public.get_competition_questions(uuid) from public, anon, authenticated;
grant execute on function public.get_competition_questions(uuid) to authenticated;

-- Exam submission: same effective-live gate; scoring is unchanged.
-- RETURNING column is table-qualified: the unqualified name collides with
-- the submitted_at OUT parameter and raises 42702 at runtime.
create or replace function public.submit_competition_attempt(
  p_competition_id uuid,
  p_answers jsonb
)
returns table (
  attempt_id uuid,
  score bigint,
  correct_answers integer,
  total_questions integer,
  points_awarded bigint,
  submitted_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student_id uuid := (select auth.uid());
  v_points_available integer;
  v_score bigint;
  v_correct_answers integer;
  v_total_questions integer;
  v_points_awarded bigint;
  v_attempt_id uuid;
  v_submitted_at timestamptz;
begin
  if v_student_id is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Answers must be an object keyed by question ID' using errcode = '22023';
  end if;

  select c.points_available
  into v_points_available
  from public.competitions c
  join public.competition_registrations r
    on r.competition_id = c.id
   and r.student_id = v_student_id
   and r.status = 'registered'
  where c.id = p_competition_id
    and public.competition_effective_status(c.status, c.start_at, c.end_at) = 'live'
    and c.start_at <= pg_catalog.now()
    and c.end_at > pg_catalog.now()
  for update of c;

  if not found then
    raise exception 'Competition is not available for this account' using errcode = '42501';
  end if;

  if exists (
    select 1
    from public.competition_attempts a
    where a.competition_id = p_competition_id
      and a.student_id = v_student_id
  ) then
    raise exception 'An attempt has already been submitted' using errcode = '23505';
  end if;

  if exists (
    select 1
    from pg_catalog.jsonb_each(p_answers) answer
    where jsonb_typeof(answer.value) is distinct from 'string'
       or not exists (
         select 1
         from public.competition_questions q
         where q.competition_id = p_competition_id
           and q.id::text = answer.key
       )
  ) then
    raise exception 'Answers contain invalid question IDs or values' using errcode = '22023';
  end if;

  select
    pg_catalog.count(*) filter (
      where q.correct_answer = p_answers ->> q.id::text
    )::integer,
    pg_catalog.count(*)::integer,
    coalesce(
      pg_catalog.sum(q.points) filter (
        where q.correct_answer = p_answers ->> q.id::text
      ),
      0
    )::bigint
  into v_correct_answers, v_total_questions, v_score
  from public.competition_questions q
  where q.competition_id = p_competition_id;

  if v_total_questions = 0 then
    raise exception 'Competition has no questions' using errcode = '22023';
  end if;

  v_points_awarded := least(v_score, v_points_available)::bigint;

  insert into public.competition_attempts (
    competition_id,
    student_id,
    score,
    correct_answers,
    total_questions,
    points_awarded
  )
  values (
    p_competition_id,
    v_student_id,
    v_score,
    v_correct_answers,
    v_total_questions,
    v_points_awarded
  )
  returning id, competition_attempts.submitted_at
  into v_attempt_id, v_submitted_at;

  return query
  select v_attempt_id, v_score, v_correct_answers, v_total_questions,
    v_points_awarded, v_submitted_at;
end;
$$;

revoke all on function public.submit_competition_attempt(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.submit_competition_attempt(uuid, jsonb) to authenticated;

-- Registration: eligible exactly when the effective status is upcoming
-- (deadline/start checks kept as defence in depth).
drop policy if exists "Students register for eligible competitions" on public.competition_registrations;
create policy "Students register for eligible competitions"
on public.competition_registrations for insert to authenticated
with check (
  student_id = (select auth.uid())
  and status = 'registered'
  and exists (
    select 1
    from public.competitions c
    where c.id = competition_registrations.competition_id
      and public.competition_effective_status(c.status, c.start_at, c.end_at) = 'upcoming'
      and c.registration_deadline >= pg_catalog.now()
      and c.start_at > pg_catalog.now()
  )
);
