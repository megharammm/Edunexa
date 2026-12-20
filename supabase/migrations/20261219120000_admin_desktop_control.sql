-- Purpose
--   Backend for the EduNexa Admin desktop control room and the student site
--   announcement bell. Adds the RPC-only public.announcements table (row level
--   security on, no direct grants to anon/authenticated) plus owner-rights
--   functions for the dashboard overview, competition listing/editing and
--   cancel/restore, exam-question list/save/reorder/delete, competition entries,
--   the read-only student roster, and announcement CRUD. Every admin function
--   checks public.is_course_admin; only list_active_announcements is not admin
--   gated (it is signed-in student facing and returns active rows, newest 20,
--   with no creator or email). Only proven hosted columns are read:
--   student_profiles.id/full_name, auth.users.email and auth.users.created_at.
--   Course and lesson content are never modified by this migration.
--
-- Idempotency
--   CREATE TABLE IF NOT EXISTS, CREATE OR REPLACE FUNCTION, DROP TRIGGER IF
--   EXISTS / CREATE TRIGGER, ALTER TABLE ENABLE ROW LEVEL SECURITY, and repeated
--   privilege statements. Applying this file changes no existing table rows.
--   Safe to re-run.
--
-- Verification queries (read-only; run after applying)
--   Admin RPC calls need an authenticated admin session (they use auth.uid()
--   through the admin gate; the SQL editor's postgres role alone carries no
--   admin JWT). The catalog checks below run in the SQL editor.
--
--   -- 1. All 15 new functions exist, are owner-rights with pinned
--   --    search_path, executable by authenticated, not by anon:
--   select p.proname,
--          pg_catalog.pg_get_function_identity_arguments(p.oid) as args,
--          p.prosecdef,
--          p.proconfig,
--          pg_catalog.has_function_privilege('authenticated', p.oid, 'execute') as auth_exec,
--          pg_catalog.has_function_privilege('anon', p.oid, 'execute') as anon_exec
--     from pg_catalog.pg_proc p
--     join pg_catalog.pg_namespace n on n.oid = p.pronamespace
--    where n.nspname = 'public'
--      and p.proname in (
--        'admin_overview',
--        'admin_list_competitions',
--        'admin_update_competition',
--        'admin_set_competition_cancelled',
--        'admin_list_competition_questions',
--        'admin_save_competition_question',
--        'admin_reorder_competition_questions',
--        'admin_delete_competition_question',
--        'admin_list_competition_entries',
--        'admin_list_students',
--        'admin_list_announcements',
--        'admin_create_announcement',
--        'admin_set_announcement_active',
--        'admin_delete_announcement',
--        'list_active_announcements'
--      )
--    order by p.proname;
--   -- Expect 15 rows; prosecdef = true, proconfig shows search_path,
--   -- auth_exec = true, anon_exec = false for every row.
--
--   -- 2. Announcements table: RLS on, no direct anon/authenticated grants,
--   --    zero policies:
--   select c.relrowsecurity,
--          pg_catalog.has_table_privilege('authenticated', 'public.announcements', 'select') as auth_select,
--          pg_catalog.has_table_privilege('anon', 'public.announcements', 'select') as anon_select
--     from pg_catalog.pg_class c
--    where c.oid = 'public.announcements'::regclass;
--   -- Expect true, false, false.
--   select policyname from pg_catalog.pg_policies
--    where schemaname = 'public' and tablename = 'announcements';
--   -- Expect 0 rows.
--
--   -- 3. Read-only RPC checks (admin_* calls need an authenticated admin
--   --    session; list_active_announcements needs any signed-in user session):
--   select * from public.admin_overview();
--   -- 1 row: students, courses, published_courses, live_competitions,
--   -- upcoming_competitions, registrations, attempts.
--   select * from public.admin_list_competitions();
--   select * from public.admin_list_competition_questions('<competition uuid>');
--   select * from public.admin_list_competition_entries('<competition uuid>');
--   select * from public.admin_list_students();
--   select * from public.admin_list_announcements();
--   select * from public.list_active_announcements();
--   -- The remaining admin RPCs are verified by the catalog check above and
--   -- exercised from the desktop app after apply:
--   -- admin_update_competition, admin_set_competition_cancelled,
--   -- admin_save_competition_question, admin_reorder_competition_questions,
--   -- admin_delete_competition_question, admin_create_announcement,
--   -- admin_set_announcement_active, admin_delete_announcement.
--
-- Rollback
--   Applying this file changes no existing table rows. To roll back, drop the
--   trigger and functions below, then drop the public.announcements table
--   (only with explicit approval: announcements created after apply are lost).
--   drop trigger if exists announcements_set_updated_at on public.announcements;
--   drop function if exists public.admin_overview();
--   drop function if exists public.admin_list_competitions();
--   drop function if exists public.admin_update_competition(uuid, text, text, timestamptz, timestamptz, timestamptz, integer, integer, integer, text);
--   drop function if exists public.admin_set_competition_cancelled(uuid, boolean);
--   drop function if exists public.admin_list_competition_questions(uuid);
--   drop function if exists public.admin_save_competition_question(uuid, uuid, text, jsonb, text, integer, integer);
--   drop function if exists public.admin_reorder_competition_questions(uuid, uuid[]);
--   drop function if exists public.admin_delete_competition_question(uuid);
--   drop function if exists public.admin_list_competition_entries(uuid);
--   drop function if exists public.admin_list_students();
--   drop function if exists public.admin_list_announcements();
--   drop function if exists public.admin_create_announcement(text, text);
--   drop function if exists public.admin_set_announcement_active(uuid, boolean);
--   drop function if exists public.admin_delete_announcement(uuid);
--   drop function if exists public.list_active_announcements();
--   -- then drop the public.announcements table.

begin;

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null
    check (pg_catalog.length(pg_catalog.btrim(title)) between 1 and 120),
  body text not null
    check (pg_catalog.length(pg_catalog.btrim(body)) between 1 and 2000),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists announcements_set_updated_at on public.announcements;
create trigger announcements_set_updated_at
before update on public.announcements
for each row execute function public.edunexa_set_updated_at();

alter table public.announcements enable row level security;
revoke all on table public.announcements from public, anon, authenticated;

create or replace function public.admin_overview()
returns table (
  students bigint,
  courses bigint,
  published_courses bigint,
  live_competitions bigint,
  upcoming_competitions bigint,
  registrations bigint,
  attempts bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  return query
  select
    (select pg_catalog.count(*) from public.student_profiles sp),
    (select pg_catalog.count(*) from public.courses c),
    (select pg_catalog.count(*) from public.courses c where c.is_published),
    (
      select pg_catalog.count(*)
      from public.competitions c
      where public.competition_effective_status(c.status, c.start_at, c.end_at) = 'live'
    ),
    (
      select pg_catalog.count(*)
      from public.competitions c
      where public.competition_effective_status(c.status, c.start_at, c.end_at) = 'upcoming'
    ),
    (
      select pg_catalog.count(*)
      from public.competition_registrations r
      where r.status = 'registered'
    ),
    (select pg_catalog.count(*) from public.competition_attempts a);
end;
$$;

create or replace function public.admin_list_competitions()
returns table (
  id uuid,
  title text,
  slug text,
  description text,
  start_at timestamptz,
  end_at timestamptz,
  registration_deadline timestamptz,
  points_available integer,
  prize_inr integer,
  entry_fee_inr integer,
  image_url text,
  status text,
  registered_count bigint,
  attempt_count bigint,
  question_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  return query
  select
    c.id,
    c.title,
    c.slug,
    c.description,
    c.start_at,
    c.end_at,
    c.registration_deadline,
    c.points_available,
    c.prize_inr,
    c.entry_fee_inr,
    c.image_url,
    public.competition_effective_status(c.status, c.start_at, c.end_at) as status,
    (
      select pg_catalog.count(*)
      from public.competition_registrations r
      where r.competition_id = c.id
        and r.status = 'registered'
    ) as registered_count,
    (
      select pg_catalog.count(*)
      from public.competition_attempts a
      where a.competition_id = c.id
    ) as attempt_count,
    (
      select pg_catalog.count(*)
      from public.competition_questions q
      where q.competition_id = c.id
    ) as question_count
  from public.competitions c
  order by c.start_at desc, c.id;
end;
$$;

create or replace function public.admin_update_competition(
  p_competition_id uuid,
  p_title text,
  p_description text,
  p_start_at timestamptz,
  p_end_at timestamptz,
  p_registration_deadline timestamptz,
  p_points_available integer,
  p_prize_inr integer,
  p_entry_fee_inr integer,
  p_image_url text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_competition_id is null then
    raise exception 'Competition ID is required' using errcode = '22023';
  end if;
  if p_title is null or pg_catalog.length(pg_catalog.btrim(p_title)) = 0 then
    raise exception 'Title is required' using errcode = '22023';
  end if;
  if p_start_at is null or p_end_at is null or p_registration_deadline is null then
    raise exception 'Start, end and registration deadline are required'
      using errcode = '22023';
  end if;
  if p_end_at <= p_start_at then
    raise exception 'End must be after the start' using errcode = '22023';
  end if;
  if p_registration_deadline > p_start_at then
    raise exception 'Registration deadline must be on or before the start'
      using errcode = '22023';
  end if;
  if p_points_available is null or p_prize_inr is null or p_entry_fee_inr is null then
    raise exception 'Points, prize and entry fee are required'
      using errcode = '22023';
  end if;
  if p_points_available < 0 or p_prize_inr < 0 or p_entry_fee_inr < 0 then
    raise exception 'Points and rupee amounts cannot be negative'
      using errcode = '22023';
  end if;

  update public.competitions
  set title = pg_catalog.btrim(p_title),
      description = coalesce(p_description, ''),
      start_at = p_start_at,
      end_at = p_end_at,
      registration_deadline = p_registration_deadline,
      points_available = p_points_available,
      prize_inr = p_prize_inr,
      entry_fee_inr = p_entry_fee_inr,
      image_url = case
        when p_image_url is null or pg_catalog.btrim(p_image_url) = '' then null
        else pg_catalog.btrim(p_image_url)
      end
  where id = p_competition_id
    and status <> 'cancelled';

  if not found then
    if exists (select 1 from public.competitions c where c.id = p_competition_id) then
      raise exception 'Cancelled competitions cannot be edited'
        using errcode = '23514';
    end if;
    raise exception 'Competition not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_set_competition_cancelled(
  p_competition_id uuid,
  p_cancelled boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_competition_id is null then
    raise exception 'Competition ID is required' using errcode = '22023';
  end if;
  if p_cancelled is null then
    raise exception 'Cancelled state is required' using errcode = '22023';
  end if;

  update public.competitions
  set status = case when p_cancelled then 'cancelled' else 'upcoming' end
  where id = p_competition_id;

  if not found then
    raise exception 'Competition not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_list_competition_questions(p_competition_id uuid)
returns table (
  id uuid,
  question_text text,
  options jsonb,
  correct_answer text,
  points integer,
  sort_order integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_competition_id is null then
    raise exception 'Competition ID is required' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.competitions c where c.id = p_competition_id
  ) then
    raise exception 'Competition not found' using errcode = 'P0002';
  end if;

  return query
  select
    q.id,
    q.question_text,
    q.options,
    q.correct_answer,
    q.points,
    q.sort_order
  from public.competition_questions q
  where q.competition_id = p_competition_id
  order by q.sort_order, q.id;
end;
$$;

create or replace function public.admin_save_competition_question(
  p_id uuid,
  p_competition_id uuid,
  p_question_text text,
  p_options jsonb,
  p_correct_answer text,
  p_points integer,
  p_sort_order integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_elem jsonb;
  v_val text;
  v_values text[] := array[]::text[];
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_competition_id is null then
    raise exception 'Competition ID is required' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.competitions c where c.id = p_competition_id
  ) then
    raise exception 'Competition not found' using errcode = 'P0002';
  end if;
  if p_question_text is null or pg_catalog.length(pg_catalog.btrim(p_question_text)) = 0 then
    raise exception 'Question text is required' using errcode = '22023';
  end if;
  if p_options is null or pg_catalog.jsonb_typeof(p_options) <> 'array' then
    raise exception 'Options must be a JSON array' using errcode = '22023';
  end if;

  for v_elem in
    select e.elem
    from pg_catalog.jsonb_array_elements(p_options) as e(elem)
  loop
    v_val := null;
    if pg_catalog.jsonb_typeof(v_elem) = 'string' then
      v_val := v_elem #>> '{}';
    elsif pg_catalog.jsonb_typeof(v_elem) = 'object' then
      if pg_catalog.jsonb_typeof(v_elem -> 'value') = 'string'
         and pg_catalog.btrim(v_elem ->> 'value') <> '' then
        v_val := v_elem ->> 'value';
      elsif pg_catalog.jsonb_typeof(v_elem -> 'id') = 'string'
         and pg_catalog.btrim(v_elem ->> 'id') <> '' then
        v_val := v_elem ->> 'id';
      end if;
    end if;
    if v_val is null or pg_catalog.btrim(v_val) = '' then
      raise exception 'Each option must be a non-empty string or an object with a string value or id'
        using errcode = '22023';
    end if;
    if v_val = any(v_values) then
      raise exception 'Option values must be distinct' using errcode = '22023';
    end if;
    v_values := v_values || v_val;
  end loop;

  if pg_catalog.cardinality(v_values) < 2 then
    raise exception 'At least two options are required' using errcode = '22023';
  end if;
  if p_correct_answer is null or not (p_correct_answer = any(v_values)) then
    raise exception 'Correct answer must match one of the option values'
      using errcode = '22023';
  end if;
  if p_points is null or p_points < 0 then
    raise exception 'Points must be a non-negative integer' using errcode = '22023';
  end if;
  if p_sort_order is null or p_sort_order < 0 then
    raise exception 'Sort order must be a non-negative integer' using errcode = '22023';
  end if;

  if p_id is not null and not exists (
    select 1
    from public.competition_questions q
    where q.id = p_id
      and q.competition_id = p_competition_id
  ) then
    raise exception 'Question not found in this competition' using errcode = 'P0002';
  end if;

  if exists (
    select 1
    from public.competition_questions q
    where q.competition_id = p_competition_id
      and q.sort_order = p_sort_order
      and (p_id is null or q.id <> p_id)
  ) then
    raise exception 'Another question in this competition already uses that sort order'
      using errcode = '23505';
  end if;

  if p_id is null then
    insert into public.competition_questions (
      competition_id,
      question_text,
      options,
      correct_answer,
      points,
      sort_order
    )
    values (
      p_competition_id,
      pg_catalog.btrim(p_question_text),
      p_options,
      p_correct_answer,
      p_points,
      p_sort_order
    )
    returning id into v_id;
    return v_id;
  end if;

  update public.competition_questions
  set question_text = pg_catalog.btrim(p_question_text),
      options = p_options,
      correct_answer = p_correct_answer,
      points = p_points,
      sort_order = p_sort_order
  where id = p_id
    and competition_id = p_competition_id
  returning id into v_id;

  if not found then
    raise exception 'Question not found in this competition' using errcode = 'P0002';
  end if;
  return v_id;
end;
$$;

create or replace function public.admin_reorder_competition_questions(
  p_competition_id uuid,
  p_question_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing_count bigint;
  v_max bigint;
  v_offset bigint;
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_competition_id is null then
    raise exception 'Competition ID is required' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.competitions c where c.id = p_competition_id
  ) then
    raise exception 'Competition not found' using errcode = 'P0002';
  end if;
  if p_question_ids is null then
    raise exception 'Question IDs are required' using errcode = '22023';
  end if;
  if exists (
    select 1
    from pg_catalog.unnest(p_question_ids) as ids(id)
    where ids.id is null
  ) then
    raise exception 'Question IDs cannot contain null' using errcode = '22023';
  end if;
  if pg_catalog.cardinality(p_question_ids) <> (
    select pg_catalog.count(distinct ids.id)
    from pg_catalog.unnest(p_question_ids) as ids(id)
  ) then
    raise exception 'Question IDs must be unique' using errcode = '22023';
  end if;

  select pg_catalog.count(*)
    into v_existing_count
  from public.competition_questions q
  where q.competition_id = p_competition_id;

  if v_existing_count <> pg_catalog.cardinality(p_question_ids) then
    raise exception 'Question IDs must match every question in this competition'
      using errcode = '22023';
  end if;
  if exists (
    select 1
    from pg_catalog.unnest(p_question_ids) as ids(id)
    where not exists (
      select 1
      from public.competition_questions q
      where q.competition_id = p_competition_id
        and q.id = ids.id
    )
  ) then
    raise exception 'Question IDs must match every question in this competition'
      using errcode = '22023';
  end if;

  if v_existing_count = 0 then
    return;
  end if;

  select coalesce(pg_catalog.max(q.sort_order), 0)::bigint
    into v_max
  from public.competition_questions q
  where q.competition_id = p_competition_id;

  v_offset := v_max + 1;
  if v_max > 2147483647 - v_offset then
    raise exception 'Question sort orders are too large to reorder'
      using errcode = '54000';
  end if;

  update public.competition_questions
  set sort_order = (sort_order::bigint + v_offset)::integer
  where competition_id = p_competition_id;

  update public.competition_questions q
  set sort_order = (ids.ord - 1)::integer
  from pg_catalog.unnest(p_question_ids) with ordinality as ids(id, ord)
  where q.id = ids.id
    and q.competition_id = p_competition_id;
end;
$$;

create or replace function public.admin_delete_competition_question(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_id is null then
    raise exception 'Question ID is required' using errcode = '22023';
  end if;

  delete from public.competition_questions
  where id = p_id;

  if not found then
    raise exception 'Question not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_list_competition_entries(p_competition_id uuid)
returns table (
  student_id uuid,
  full_name text,
  email text,
  registration_status text,
  registered_at timestamptz,
  submitted_at timestamptz,
  score bigint,
  correct_answers integer,
  total_questions integer,
  points_awarded bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_competition_id is null then
    raise exception 'Competition ID is required' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.competitions c where c.id = p_competition_id
  ) then
    raise exception 'Competition not found' using errcode = 'P0002';
  end if;

  return query
  select
    r.student_id,
    coalesce(nullif(pg_catalog.btrim(p.full_name), ''), 'Student') as full_name,
    coalesce(u.email, '') as email,
    r.status as registration_status,
    r.registered_at,
    a.submitted_at,
    a.score,
    a.correct_answers,
    a.total_questions,
    a.points_awarded
  from public.competition_registrations r
  left join public.competition_attempts a
    on a.competition_id = r.competition_id
   and a.student_id = r.student_id
  left join public.student_profiles p on p.id = r.student_id
  left join auth.users u on u.id = r.student_id
  where r.competition_id = p_competition_id
  order by
    (r.status = 'registered') desc,
    coalesce(a.points_awarded, 0) desc,
    coalesce(nullif(pg_catalog.btrim(p.full_name), ''), 'Student') asc,
    r.student_id;
end;
$$;

create or replace function public.admin_list_students()
returns table (
  id uuid,
  full_name text,
  email text,
  joined_at timestamptz,
  enrollment_count bigint,
  attempt_count bigint,
  total_points bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  return query
  select
    p.id,
    coalesce(nullif(pg_catalog.btrim(p.full_name), ''), 'Student') as full_name,
    coalesce(u.email, '') as email,
    u.created_at as joined_at,
    (
      select pg_catalog.count(*)
      from public.enrollments e
      where e.student_id = p.id
    ) as enrollment_count,
    (
      select pg_catalog.count(*)
      from public.competition_attempts a
      where a.student_id = p.id
    ) as attempt_count,
    (
      select coalesce(pg_catalog.sum(a.points_awarded), 0)::bigint
      from public.competition_attempts a
      where a.student_id = p.id
    ) as total_points
  from public.student_profiles p
  left join auth.users u on u.id = p.id
  order by u.created_at desc nulls last, p.id;
end;
$$;

create or replace function public.admin_list_announcements()
returns table (
  id uuid,
  title text,
  body text,
  is_active boolean,
  created_by uuid,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  return query
  select
    a.id,
    a.title,
    a.body,
    a.is_active,
    a.created_by,
    a.created_at,
    a.updated_at
  from public.announcements a
  order by a.created_at desc, a.id;
end;
$$;

create or replace function public.admin_create_announcement(
  p_title text,
  p_body text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_title text;
  v_body text;
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_title is null then
    raise exception 'Announcement title is required' using errcode = '22023';
  end if;
  v_title := pg_catalog.btrim(p_title);
  if pg_catalog.length(v_title) < 1 or pg_catalog.length(v_title) > 120 then
    raise exception 'Announcement title must be between 1 and 120 characters'
      using errcode = '22023';
  end if;

  if p_body is null then
    raise exception 'Announcement body is required' using errcode = '22023';
  end if;
  v_body := pg_catalog.btrim(p_body);
  if pg_catalog.length(v_body) < 1 or pg_catalog.length(v_body) > 2000 then
    raise exception 'Announcement body must be between 1 and 2000 characters'
      using errcode = '22023';
  end if;

  insert into public.announcements (title, body, created_by)
  values (v_title, v_body, (select auth.uid()))
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.admin_set_announcement_active(
  p_id uuid,
  p_active boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_id is null then
    raise exception 'Announcement ID is required' using errcode = '22023';
  end if;
  if p_active is null then
    raise exception 'Active state is required' using errcode = '22023';
  end if;

  update public.announcements
  set is_active = p_active
  where id = p_id;

  if not found then
    raise exception 'Announcement not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_delete_announcement(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access is required' using errcode = '42501';
  end if;

  if p_id is null then
    raise exception 'Announcement ID is required' using errcode = '22023';
  end if;

  delete from public.announcements
  where id = p_id;

  if not found then
    raise exception 'Announcement not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.list_active_announcements()
returns table (
  id uuid,
  title text,
  body text,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.title, a.body, a.created_at
  from public.announcements a
  where a.is_active
  order by a.created_at desc, a.id
  limit 20;
$$;

revoke all on function public.admin_overview() from public, anon, authenticated;
revoke all on function public.admin_list_competitions() from public, anon, authenticated;
revoke all on function public.admin_update_competition(uuid, text, text, timestamptz, timestamptz, timestamptz, integer, integer, integer, text) from public, anon, authenticated;
revoke all on function public.admin_set_competition_cancelled(uuid, boolean) from public, anon, authenticated;
revoke all on function public.admin_list_competition_questions(uuid) from public, anon, authenticated;
revoke all on function public.admin_save_competition_question(uuid, uuid, text, jsonb, text, integer, integer) from public, anon, authenticated;
revoke all on function public.admin_reorder_competition_questions(uuid, uuid[]) from public, anon, authenticated;
revoke all on function public.admin_delete_competition_question(uuid) from public, anon, authenticated;
revoke all on function public.admin_list_competition_entries(uuid) from public, anon, authenticated;
revoke all on function public.admin_list_students() from public, anon, authenticated;
revoke all on function public.admin_list_announcements() from public, anon, authenticated;
revoke all on function public.admin_create_announcement(text, text) from public, anon, authenticated;
revoke all on function public.admin_set_announcement_active(uuid, boolean) from public, anon, authenticated;
revoke all on function public.admin_delete_announcement(uuid) from public, anon, authenticated;
revoke all on function public.list_active_announcements() from public, anon, authenticated;

grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_list_competitions() to authenticated;
grant execute on function public.admin_update_competition(uuid, text, text, timestamptz, timestamptz, timestamptz, integer, integer, integer, text) to authenticated;
grant execute on function public.admin_set_competition_cancelled(uuid, boolean) to authenticated;
grant execute on function public.admin_list_competition_questions(uuid) to authenticated;
grant execute on function public.admin_save_competition_question(uuid, uuid, text, jsonb, text, integer, integer) to authenticated;
grant execute on function public.admin_reorder_competition_questions(uuid, uuid[]) to authenticated;
grant execute on function public.admin_delete_competition_question(uuid) to authenticated;
grant execute on function public.admin_list_competition_entries(uuid) to authenticated;
grant execute on function public.admin_list_students() to authenticated;
grant execute on function public.admin_list_announcements() to authenticated;
grant execute on function public.admin_create_announcement(text, text) to authenticated;
grant execute on function public.admin_set_announcement_active(uuid, boolean) to authenticated;
grant execute on function public.admin_delete_announcement(uuid) to authenticated;
grant execute on function public.list_active_announcements() to authenticated;

commit;
