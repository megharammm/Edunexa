-- Purpose
--   Secure gamification foundation: an append-only learning reward ledger,
--   a single provisional reward-policy row, and a first-time lesson-completion
--   award wired inside PostgreSQL. XP is derived from ledger rows, never from
--   client scene state, quiz clicks, localStorage, FirstRun comparisons or
--   public.learning_state. Competition points stay in
--   public.competition_attempts.points_awarded and are not mixed into XP.
--
--   Policy categories are kept separate:
--     * global XP  = sum of learning_reward_events.xp_awarded per student;
--     * course XP  = the same sum filtered by course_id;
--     * competition points = existing competition_attempts.points_awarded;
--     * daily activity / achievements / badges = future read models; no
--       streak, badge or level thresholds are created or finalized here.
--   The seeded lesson-completion amount is PROVISIONAL (is_provisional = true).
--
--   Only server/database-verifiable events may insert ledger rows:
--     * first-time lesson completion: AFTER INSERT trigger on lesson_progress.
--       Existing rows are never touched, so there is NO historical backfill
--       (including Module 1 consolidation rows).
--     * guided/debug checks and project validation are deliberately deferred:
--       the Rust server has no server-only database write path yet. No
--       authenticated RPC or table grant is added that would trust a client's
--       reward type/XP/student/success claim.
--
-- Idempotency
--   All objects use IF NOT EXISTS / CREATE OR REPLACE / DROP ... IF EXISTS and
--   re-runnable grants. The ledger has UNIQUE (student_id, idempotency_key);
--   the trigger inserts ON CONFLICT DO NOTHING. Re-running this migration does
--   not modify existing ledger rows or policy edits.
--
-- Verification query
--   select c.relrowsecurity
--     from pg_class c where c.oid = 'public.learning_reward_events'::regclass;
--   select conname, pg_get_constraintdef(oid)
--     from pg_constraint
--    where conrelid = 'public.learning_reward_events'::regclass
--    order by conname;
--   select policyname, cmd, roles from pg_policies
--    where schemaname = 'public' and tablename = 'learning_reward_events';
--   -- Expect RLS on, a primary key, the unique (student_id, idempotency_key)
--   -- constraint, non-negative xp check, and only a SELECT-own policy for
--   -- authenticated. No INSERT/UPDATE/DELETE policy or grant exists for
--   -- anon/authenticated.
--   select event_type, source_type, xp_awarded, is_provisional
--     from public.learning_reward_policy;
--   -- Expect one provisional lesson_completed/lesson row.
--   select tgname from pg_trigger
--    where tgrelid = 'public.lesson_progress'::regclass and not tgisinternal;
--   -- Expect lesson_progress_set_updated_at and
--   -- lesson_progress_award_lesson_completion.
--
-- Rollback (manual, only with explicit approval and a ledger export first)
--   drop trigger if exists lesson_progress_award_lesson_completion on public.lesson_progress;
--   drop function if exists public.learning_reward_on_lesson_complete();
--   drop function if exists public.get_my_learning_xp();
--   drop function if exists public.get_my_course_learning_xp();
--   drop table if exists public.learning_reward_events;
--   drop table if exists public.learning_reward_policy;
--   -- Dropping the ledger deletes earned XP history. Export it first.

create table if not exists public.learning_reward_policy (
  event_type text not null
    check (event_type in ('lesson_completed', 'guided_check_passed', 'project_validated')),
  source_type text not null
    check (source_type in ('lesson', 'guided_step', 'project')),
  award_category text not null
    check (award_category in ('learning_xp')),
  xp_awarded integer not null check (xp_awarded >= 0),
  is_provisional boolean not null default true,
  notes text not null default '',
  primary key (event_type, source_type),
  check (
    (event_type = 'lesson_completed' and source_type = 'lesson')
    or (event_type = 'guided_check_passed' and source_type = 'guided_step')
    or (event_type = 'project_validated' and source_type = 'project')
  )
);

-- Initial amount is explicitly provisional; product has not finalized a full
-- XP/level/streak curve. Guided/project policy rows are not seeded until a
-- secure server-to-database award path exists.
insert into public.learning_reward_policy
  (event_type, source_type, award_category, xp_awarded, is_provisional, notes)
values
  (
    'lesson_completed',
    'lesson',
    'learning_xp',
    10,
    true,
    'Provisional first-time lesson-completion XP; not a finalized level or streak threshold.'
  )
on conflict (event_type, source_type) do nothing;

create table if not exists public.learning_reward_events (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null
    check (event_type in ('lesson_completed', 'guided_check_passed', 'project_validated')),
  source_type text not null
    check (source_type in ('lesson', 'guided_step', 'project')),
  source_id text not null
    check (length(btrim(source_id)) > 0 and length(source_id) <= 200),
  course_id uuid references public.courses (id),
  xp_awarded integer not null check (xp_awarded >= 0),
  idempotency_key text not null
    check (length(btrim(idempotency_key)) > 0 and length(idempotency_key) <= 200),
  metadata jsonb not null default '{}'::jsonb
    check (
      pg_catalog.jsonb_typeof(metadata) = 'object'
      and pg_catalog.octet_length(metadata::text) <= 2000
      and (metadata - array['award_policy', 'provisional', 'verified_by']) = '{}'::jsonb
    ),
  created_at timestamptz not null default pg_catalog.now(),
  unique (student_id, idempotency_key),
  check (
    (event_type = 'lesson_completed' and source_type = 'lesson')
    or (event_type = 'guided_check_passed' and source_type = 'guided_step')
    or (event_type = 'project_validated' and source_type = 'project')
  )
);

comment on column public.learning_reward_events.metadata is
  'Non-sensitive policy/provenance labels only; restricted to award_policy, provisional and verified_by. Never store answers, source code, tokens, email addresses or other personal data.';
comment on column public.learning_reward_events.idempotency_key is
  'Stable server key: <event_type>:<stable source_id>. Never a scene index or client-supplied key.';
comment on table public.learning_reward_events is
  'Append-only learning reward ledger. XP is derived by summing rows; competition points remain independent in competition_attempts.points_awarded.';

create index if not exists learning_reward_events_student_created_idx
  on public.learning_reward_events (student_id, created_at desc);
create index if not exists learning_reward_events_student_course_idx
  on public.learning_reward_events (student_id, course_id);
create index if not exists learning_reward_events_event_created_idx
  on public.learning_reward_events (event_type, created_at desc);

-- Policy configuration is server-only (trigger functions run as definer).
alter table public.learning_reward_policy enable row level security;
revoke all on public.learning_reward_policy from public, anon, authenticated, service_role;
grant select on public.learning_reward_policy to service_role;

-- Append-only ledger: students may read only their own rows. No client write
-- policy or privilege exists; service_role may append but not mutate history.
alter table public.learning_reward_events enable row level security;

drop policy if exists "Students view their learning reward events" on public.learning_reward_events;
create policy "Students view their learning reward events"
on public.learning_reward_events for select to authenticated
using (student_id = (select auth.uid()));

revoke all on public.learning_reward_events from public, anon, authenticated, service_role;
grant select on public.learning_reward_events to authenticated;
grant select, insert on public.learning_reward_events to service_role;

create or replace function public.learning_reward_on_lesson_complete()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_course_id uuid;
  v_xp integer;
  v_provisional boolean;
  v_idempotency_key text;
begin
  if (select auth.uid()) is not null and new.student_id is distinct from (select auth.uid()) then
    raise exception 'Learning reward student must match the authenticated user'
      using errcode = '42501';
  end if;

  select m.course_id
    into v_course_id
  from public.lessons l
  join public.course_modules m on m.id = l.module_id
  join public.courses c on c.id = m.course_id
  join public.enrollments e on e.course_id = c.id
  where l.id = new.lesson_id
    and l.is_published
    and c.is_published
    and e.student_id = new.student_id
    and e.status in ('active', 'completed');

  if v_course_id is null then
    return new;
  end if;

  select p.xp_awarded, p.is_provisional
    into v_xp, v_provisional
  from public.learning_reward_policy p
  where p.event_type = 'lesson_completed'
    and p.source_type = 'lesson';

  if not found then
    return new;
  end if;

  v_idempotency_key := 'lesson_completed:' || new.lesson_id::text;

  insert into public.learning_reward_events (
    student_id,
    event_type,
    source_type,
    source_id,
    course_id,
    xp_awarded,
    idempotency_key,
    metadata
  )
  values (
    new.student_id,
    'lesson_completed',
    'lesson',
    new.lesson_id::text,
    v_course_id,
    v_xp,
    v_idempotency_key,
    pg_catalog.jsonb_build_object(
      'award_policy', 'lesson_completion_v1',
      'provisional', v_provisional,
      'verified_by', 'lesson_progress_insert'
    )
  )
  on conflict (student_id, idempotency_key) do nothing;

  return new;
end;
$$;

revoke all on function public.learning_reward_on_lesson_complete()
  from public, anon, authenticated;

drop trigger if exists lesson_progress_award_lesson_completion on public.lesson_progress;
create trigger lesson_progress_award_lesson_completion
after insert on public.lesson_progress
for each row execute function public.learning_reward_on_lesson_complete();

-- Course/global XP are derived read models over the ledger. Both derive the
-- student from auth.uid() and accept no student/XP/success argument.
create or replace function public.get_my_learning_xp()
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(pg_catalog.sum(e.xp_awarded), 0)::bigint
  from public.learning_reward_events e
  where e.student_id = (select auth.uid());
$$;

create or replace function public.get_my_course_learning_xp()
returns table (
  course_id uuid,
  course_xp bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select e.course_id, pg_catalog.sum(e.xp_awarded)::bigint
  from public.learning_reward_events e
  where e.student_id = (select auth.uid())
  group by e.course_id
  order by e.course_id;
$$;

revoke all on function public.get_my_learning_xp() from public, anon, authenticated;
grant execute on function public.get_my_learning_xp() to authenticated;
revoke all on function public.get_my_course_learning_xp() from public, anon, authenticated;
grant execute on function public.get_my_course_learning_xp() to authenticated;
