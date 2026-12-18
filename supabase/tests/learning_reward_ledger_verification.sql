-- Learning reward ledger verification (Phase 2A)
--
-- Purpose
--   Exercises the secure gamification foundation end-to-end with real RLS /
--   role switching: provisional policy seed, first-time lesson-completion
--   trigger awards, replay/idempotency, duplicate key protection, cross-student
--   isolation, read-only student ledger access, anon denial, negative/forged
--   event rejection, no historical backfill, global vs course XP aggregation,
--   learning_state v2 non-rewarding saves, and competition-point independence.
--
-- Prerequisites
--   Migrations through 20261218130000_learning_reward_ledger.sql applied
--   (including learning_state kind 'v2' for the non-rewarding save check).
--
-- Safety
--   * STAGING ONLY. Refuses to run when the staging marker table exists and
--     is empty.
--   * Runs inside a single transaction that ends in ROLLBACK: every test
--     user, course, lesson, progress row, ledger row and competition row it
--     creates is undone.
--   * Test rows use fixed UUIDs in the 7777.../6666.../5555... range and
--     test-prefixed slugs; it never edits existing rows.
--
-- How to run
--   Supabase SQL Editor (staging project): paste the whole file and Run.
--   psql: psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -f this file
--   A clean run emits no errors. Any failed assertion raises an exception.
--
-- Portability
--   Sets both 'request.jwt.claims' (real Supabase auth.uid()) and 'test.uid'
--   (the stub used by local PGlite rehearsal) before impersonating a student.

begin;

-- Guard: refuse outside a marked staging environment.
do $$
begin
  if to_regclass('public.edunexa_staging_marker') is not null then
    if not exists (select 1 from public.edunexa_staging_marker) then
      raise exception 'Refusing to run: staging marker table is empty';
    end if;
  end if;
end $$;

-- Test identities (rolled back with this transaction):
--   A = ...777771 (to complete lessons in two courses)
--   B = ...777772 (to verify isolation and an unbackfilled pre-existing row)
insert into auth.users (id, email) values
  ('77777777-7777-4777-8777-777777777771', 'reward.a@example.com'),
  ('77777777-7777-4777-8777-777777777772', 'reward.b@example.com');

-- Test catalog and enrollments.
-- Published courses require approved pricing under the full schema.
insert into public.courses
  (id, title, slug, description, programming_language, level, price_inr,
   is_published, price_approved, price_approved_by, price_approved_at)
values
  ('66666666-6666-4666-8666-666666666661', 'Reward Ledger Test Course A',
   'test-reward-ledger-course-a', '', 'Python', 'Basic', 0, true, true,
   '77777777-7777-4777-8777-777777777771', now()),
  ('66666666-6666-4666-8666-666666666662', 'Reward Ledger Test Course B',
   'test-reward-ledger-course-b', '', 'Python', 'Basic', 0, true, true,
   '77777777-7777-4777-8777-777777777771', now());

insert into public.course_modules (id, course_id, title, description, sort_order) values
  ('66666666-6666-4666-8666-6666666666a1', '66666666-6666-4666-8666-666666666661',
   'Reward Test Module A', '', 1),
  ('66666666-6666-4666-8666-6666666666b1', '66666666-6666-4666-8666-666666666662',
   'Reward Test Module B', '', 1);

insert into public.lessons (id, module_id, title, content, sort_order, is_published) values
  ('55555555-5555-4555-8555-555555555551', '66666666-6666-4666-8666-6666666666a1',
   'Reward Test Lesson A1', '# test', 1, true),
  ('55555555-5555-4555-8555-555555555552', '66666666-6666-4666-8666-6666666666a1',
   'Reward Test Lesson A2', '# test', 2, true),
  ('55555555-5555-4555-8555-555555555553', '66666666-6666-4666-8666-6666666666b1',
   'Reward Test Lesson B1', '# test', 1, true);

insert into public.enrollments (student_id, course_id, status) values
  ('77777777-7777-4777-8777-777777777771', '66666666-6666-4666-8666-666666666661', 'active'),
  ('77777777-7777-4777-8777-777777777771', '66666666-6666-4666-8666-666666666662', 'active'),
  ('77777777-7777-4777-8777-777777777772', '66666666-6666-4666-8666-666666666661', 'active');

-- 1. Provisional policy seed and table/schema accessibility.
do $$
declare
  v_xp integer;
  v_provisional boolean;
  v_count integer;
begin
  select xp_awarded, is_provisional
    into v_xp, v_provisional
  from public.learning_reward_policy
  where event_type = 'lesson_completed' and source_type = 'lesson';

  if v_xp is distinct from 10 or v_provisional is distinct from true then
    raise exception 'ASSERT 1a failed: lesson policy must be provisional 10 XP (xp=%, provisional=%)',
      v_xp, v_provisional;
  end if;

  select count(*) into v_count
  from public.learning_reward_policy
  where event_type in ('guided_check_passed', 'project_validated');
  if v_count <> 0 then
    raise exception 'ASSERT 1b failed: deferred guided/project policy rows must not be seeded';
  end if;
end $$;

-- 2. Existing progress rows are never rewarded (NO historical backfill).
alter table public.lesson_progress disable trigger lesson_progress_award_lesson_completion;
insert into public.lesson_progress (student_id, lesson_id)
values ('77777777-7777-4777-8777-777777777772', '55555555-5555-4555-8555-555555555552');
alter table public.lesson_progress enable trigger lesson_progress_award_lesson_completion;

do $$
begin
  if exists (
    select 1 from public.learning_reward_events
    where student_id = '77777777-7777-4777-8777-777777777772'
      and source_id = '55555555-5555-4555-8555-555555555552'
  ) then
    raise exception 'ASSERT 2a failed: pre-existing lesson_progress row was backfilled';
  end if;
end $$;

-- 2b. A privileged insert for an unpublished/unenrolled lesson must not award.
-- B is only enrolled in course A; lesson B1 belongs to course B.
insert into public.lesson_progress (student_id, lesson_id)
values ('77777777-7777-4777-8777-777777777772', '55555555-5555-4555-8555-555555555553');
delete from public.lesson_progress
where student_id = '77777777-7777-4777-8777-777777777772'
  and lesson_id = '55555555-5555-4555-8555-555555555553';

do $$
begin
  if exists (
    select 1 from public.learning_reward_events
    where student_id = '77777777-7777-4777-8777-777777777772'
      and source_id = '55555555-5555-4555-8555-555555555553'
  ) then
    raise exception 'ASSERT 2b failed: ineligible lesson insert awarded XP';
  end if;
end $$;

-- 3. First-time completion under A awards exactly one provisional ledger row.
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '77777777-7777-4777-8777-777777777771', 'role', 'authenticated')::text,
  false
);
select set_config('test.uid', '77777777-7777-4777-8777-777777777771', false);
set local role authenticated;

insert into public.lesson_progress (student_id, lesson_id)
values (
  '77777777-7777-4777-8777-777777777771',
  '55555555-5555-4555-8555-555555555551'
);

do $$
declare
  r record;
  v_count integer;
  v_xp bigint;
begin
  -- B's pre-existing row is hidden by lesson_progress RLS.
  select count(*) into v_count from public.lesson_progress;
  if v_count <> 1 then
    raise exception 'ASSERT 3a failed: expected 1 own progress row, got %', v_count;
  end if;

  select event_type, source_type, source_id, course_id, xp_awarded,
         idempotency_key, metadata
    into r
  from public.learning_reward_events
  where student_id = auth.uid();

  if r.event_type is distinct from 'lesson_completed'
     or r.source_type is distinct from 'lesson'
     or r.source_id is distinct from '55555555-5555-4555-8555-555555555551'
     or r.course_id is distinct from '66666666-6666-4666-8666-666666666661'::uuid
     or r.xp_awarded is distinct from 10
     or r.idempotency_key is distinct from
        'lesson_completed:55555555-5555-4555-8555-555555555551'
     or (r.metadata ->> 'provisional')::boolean is distinct from true
     or r.metadata ->> 'award_policy' is distinct from 'lesson_completion_v1'
  then
    raise exception 'ASSERT 3b failed: unexpected lesson reward row %', row_to_json(r);
  end if;

  select public.get_my_learning_xp() into v_xp;
  if v_xp <> 10 then
    raise exception 'ASSERT 3c failed: global XP expected 10, got %', v_xp;
  end if;

  select course_xp into v_xp
  from public.get_my_course_learning_xp()
  where course_id = '66666666-6666-4666-8666-666666666661';
  if v_xp <> 10 then
    raise exception 'ASSERT 3d failed: course A XP expected 10, got %', v_xp;
  end if;

  select count(*) into v_count from public.get_my_course_learning_xp();
  if v_count <> 1 then
    raise exception 'ASSERT 3e failed: expected one course XP row, got %', v_count;
  end if;
end $$;

-- 4. Replaying the same completion never awards twice.
insert into public.lesson_progress (student_id, lesson_id, completed_at)
values (
  '77777777-7777-4777-8777-777777777771',
  '55555555-5555-4555-8555-555555555551',
  now()
)
on conflict (student_id, lesson_id)
do update set completed_at = excluded.completed_at;

do $$
declare
  v_count integer;
  v_err text;
  v_xp bigint;
begin
  select count(*) into v_count
  from public.learning_reward_events
  where student_id = auth.uid();
  if v_count <> 1 then
    raise exception 'ASSERT 4a failed: replay created extra ledger rows (%)', v_count;
  end if;

  -- A plain duplicate lesson_progress insert is also rejected by its unique key.
  v_err := null;
  begin
    insert into public.lesson_progress (student_id, lesson_id)
    values (auth.uid(), '55555555-5555-4555-8555-555555555551');
  exception when unique_violation then v_err := '23505';
  end;
  if v_err is distinct from '23505' then
    raise exception 'ASSERT 4b failed: duplicate lesson_progress not rejected (%)', v_err;
  end if;

  select count(*) into v_count
  from public.learning_reward_events
  where student_id = auth.uid();
  if v_count <> 1 then
    raise exception 'ASSERT 4c failed: duplicate progress attempt changed ledger (%)', v_count;
  end if;

  select public.get_my_learning_xp() into v_xp;
  if v_xp <> 10 then
    raise exception 'ASSERT 4d failed: replay changed XP to %', v_xp;
  end if;
end $$;

-- 5. More first-time completions add to global and per-course XP separately.
insert into public.lesson_progress (student_id, lesson_id) values
  ('77777777-7777-4777-8777-777777777771', '55555555-5555-4555-8555-555555555552'),
  ('77777777-7777-4777-8777-777777777771', '55555555-5555-4555-8555-555555555553');

do $$
declare
  v_xp bigint;
  v_count integer;
begin
  select public.get_my_learning_xp() into v_xp;
  if v_xp <> 30 then
    raise exception 'ASSERT 5a failed: global XP expected 30, got %', v_xp;
  end if;

  select course_xp into v_xp
  from public.get_my_course_learning_xp()
  where course_id = '66666666-6666-4666-8666-666666666661';
  if v_xp <> 20 then
    raise exception 'ASSERT 5b failed: course A XP expected 20, got %', v_xp;
  end if;

  select course_xp into v_xp
  from public.get_my_course_learning_xp()
  where course_id = '66666666-6666-4666-8666-666666666662';
  if v_xp <> 10 then
    raise exception 'ASSERT 5c failed: course B XP expected 10, got %', v_xp;
  end if;

  select count(*) into v_count
  from public.learning_reward_events
  where student_id = auth.uid();
  if v_count <> 3 then
    raise exception 'ASSERT 5d failed: expected 3 ledger rows, got %', v_count;
  end if;
end $$;

-- 6. Ledger idempotency holds even if lesson_progress is removed and re-inserted.
reset role;
delete from public.lesson_progress
where student_id = '77777777-7777-4777-8777-777777777771'
  and lesson_id = '55555555-5555-4555-8555-555555555551';

select set_config(
  'request.jwt.claims',
  json_build_object('sub', '77777777-7777-4777-8777-777777777771', 'role', 'authenticated')::text,
  false
);
select set_config('test.uid', '77777777-7777-4777-8777-777777777771', false);
set local role authenticated;

insert into public.lesson_progress (student_id, lesson_id)
values (
  '77777777-7777-4777-8777-777777777771',
  '55555555-5555-4555-8555-555555555551'
);

do $$
declare
  v_count integer;
  v_xp bigint;
begin
  select count(*) into v_count
  from public.learning_reward_events
  where student_id = auth.uid()
    and source_id = '55555555-5555-4555-8555-555555555551';
  if v_count <> 1 then
    raise exception 'ASSERT 6a failed: re-insert created duplicate reward for lesson (%)', v_count;
  end if;

  select public.get_my_learning_xp() into v_xp;
  if v_xp <> 30 then
    raise exception 'ASSERT 6b failed: re-insert changed XP to %', v_xp;
  end if;
end $$;

-- 7. Authenticated students have read-only own-row access; policy is server-only.
do $$
declare
  v_err text;
  v_xp bigint;
begin
  v_err := null;
  begin
    insert into public.learning_reward_events
      (student_id, event_type, source_type, source_id, course_id, xp_awarded, idempotency_key)
    values
      (auth.uid(), 'guided_check_passed', 'guided_step', 'forged-step', null, 50, 'forged:key');
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then
    raise exception 'ASSERT 7a failed: authenticated ledger insert not denied (%)', v_err;
  end if;

  v_err := null;
  begin
    update public.learning_reward_events set xp_awarded = 999 where student_id = auth.uid();
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then
    raise exception 'ASSERT 7b failed: authenticated ledger update not denied (%)', v_err;
  end if;

  v_err := null;
  begin
    delete from public.learning_reward_events where student_id = auth.uid();
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then
    raise exception 'ASSERT 7c failed: authenticated ledger delete not denied (%)', v_err;
  end if;

  v_err := null;
  begin
    perform count(*) from public.learning_reward_policy;
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then
    raise exception 'ASSERT 7d failed: authenticated policy read not denied (%)', v_err;
  end if;

  -- v2 learning_state is client-authored and must never award.
  insert into public.learning_state (student_id, lesson_id, kind, state)
  values (
    auth.uid(),
    '55555555-5555-4555-8555-555555555551',
    'v2',
    '{"version":1,"scene":0}'::jsonb
  )
  on conflict (student_id, lesson_id, kind)
  do update set state = excluded.state;

  select public.get_my_learning_xp() into v_xp;
  if v_xp <> 30 then
    raise exception 'ASSERT 7e failed: learning_state save changed XP to %', v_xp;
  end if;
end $$;

-- 8. Student B: pre-existing progress unrewarded, new completion rewarded,
--    and neither student can read the other's ledger.
reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '77777777-7777-4777-8777-777777777772', 'role', 'authenticated')::text,
  false
);
select set_config('test.uid', '77777777-7777-4777-8777-777777777772', false);
set local role authenticated;

do $$
declare
  v_count integer;
  v_xp bigint;
begin
  select count(*) into v_count from public.learning_reward_events;
  if v_count <> 0 then
    raise exception 'ASSERT 8a failed: B saw A ledger or pre-existing progress rewarded (%)', v_count;
  end if;

  select count(*) into v_count from public.lesson_progress;
  if v_count <> 1 then
    raise exception 'ASSERT 8b failed: B should see only the pre-existing progress row (%)', v_count;
  end if;
end $$;

insert into public.lesson_progress (student_id, lesson_id)
values (
  '77777777-7777-4777-8777-777777777772',
  '55555555-5555-4555-8555-555555555551'
);

do $$
declare
  v_count integer;
  v_xp bigint;
begin
  select count(*) into v_count from public.learning_reward_events;
  if v_count <> 1 then
    raise exception 'ASSERT 8c failed: B expected 1 ledger row, got %', v_count;
  end if;

  select count(*) into v_count
  from public.learning_reward_events
  where student_id = '77777777-7777-4777-8777-777777777771';
  if v_count <> 0 then
    raise exception 'ASSERT 8d failed: B read A ledger rows (%)', v_count;
  end if;

  select count(*) into v_count from public.lesson_progress;
  if v_count <> 2 then
    raise exception 'ASSERT 8e failed: B expected 2 own progress rows, got %', v_count;
  end if;

  select public.get_my_learning_xp() into v_xp;
  if v_xp <> 10 then
    raise exception 'ASSERT 8f failed: B XP expected 10, got %', v_xp;
  end if;
end $$;

-- 9. Back to A: isolation from B and unchanged totals.
reset role;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', '77777777-7777-4777-8777-777777777771', 'role', 'authenticated')::text,
  false
);
select set_config('test.uid', '77777777-7777-4777-8777-777777777771', false);
set local role authenticated;

do $$
declare
  v_count integer;
  v_xp bigint;
begin
  select count(*) into v_count from public.learning_reward_events;
  if v_count <> 3 then
    raise exception 'ASSERT 9a failed: A expected 3 ledger rows, got %', v_count;
  end if;

  select count(*) into v_count
  from public.learning_reward_events
  where student_id = '77777777-7777-4777-8777-777777777772';
  if v_count <> 0 then
    raise exception 'ASSERT 9b failed: A read B ledger rows (%)', v_count;
  end if;

  select public.get_my_learning_xp() into v_xp;
  if v_xp <> 30 then
    raise exception 'ASSERT 9c failed: A XP expected 30, got %', v_xp;
  end if;
end $$;

-- 10. Aggregation RPCs take no client arguments.
reset role;
do $$
declare
  v_count integer;
  v_args integer;
begin
  select count(*), max(p.pronargs)
    into v_count, v_args
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.proname in ('get_my_learning_xp', 'get_my_course_learning_xp');

  if v_count <> 2 or v_args <> 0 then
    raise exception 'ASSERT 10 failed: aggregation RPC signatures changed (count=%, args=%)',
      v_count, v_args;
  end if;
end $$;

-- 11. Schema-level rejections: negative XP, forged event/source, bad metadata,
--     duplicate student/idempotency key.
do $$
declare
  v_err text;
begin
  v_err := null;
  begin
    insert into public.learning_reward_events
      (student_id, event_type, source_type, source_id, xp_awarded, idempotency_key)
    values
      ('77777777-7777-4777-8777-777777777771', 'lesson_completed', 'lesson',
       'negative-test', -1, 'negative:test');
  exception when check_violation then v_err := '23514';
  end;
  if v_err is distinct from '23514' then
    raise exception 'ASSERT 11a failed: negative XP not rejected (%)', v_err;
  end if;

  v_err := null;
  begin
    insert into public.learning_reward_events
      (student_id, event_type, source_type, source_id, xp_awarded, idempotency_key)
    values
      ('77777777-7777-4777-8777-777777777771', 'lesson_completed', 'project',
       'mismatch-test', 5, 'mismatch:test');
  exception when check_violation then v_err := '23514';
  end;
  if v_err is distinct from '23514' then
    raise exception 'ASSERT 11b failed: mismatched event/source not rejected (%)', v_err;
  end if;

  v_err := null;
  begin
    insert into public.learning_reward_events
      (student_id, event_type, source_type, source_id, xp_awarded, idempotency_key, metadata)
    values
      ('77777777-7777-4777-8777-777777777771', 'guided_check_passed', 'guided_step',
       'metadata-test', 5, 'metadata:test', '{"source_code":"print(1)"}'::jsonb);
  exception when check_violation then v_err := '23514';
  end;
  if v_err is distinct from '23514' then
    raise exception 'ASSERT 11c failed: non-allowed metadata key not rejected (%)', v_err;
  end if;

  v_err := null;
  begin
    insert into public.learning_reward_events
      (student_id, event_type, source_type, source_id, xp_awarded, idempotency_key, metadata)
    values
      ('77777777-7777-4777-8777-777777777771', 'project_validated', 'project',
       'metadata-shape-test', 5, 'metadata-shape:test', '[]'::jsonb);
  exception when check_violation then v_err := '23514';
  end;
  if v_err is distinct from '23514' then
    raise exception 'ASSERT 11d failed: non-object metadata not rejected (%)', v_err;
  end if;

  v_err := null;
  begin
    insert into public.learning_reward_events
      (student_id, event_type, source_type, source_id, xp_awarded, idempotency_key)
    values
      ('77777777-7777-4777-8777-777777777771', 'lesson_completed', 'lesson',
       'duplicate-key-test', 5,
       'lesson_completed:55555555-5555-4555-8555-555555555551');
  exception when unique_violation then v_err := '23505';
  end;
  if v_err is distinct from '23505' then
    raise exception 'ASSERT 11e failed: duplicate student/idempotency key not rejected (%)', v_err;
  end if;
end $$;

-- 12. Competition points stay independent from learning XP.
insert into public.competitions
  (id, title, slug, description, start_at, end_at, registration_deadline, status, points_available)
values
  ('44444444-4444-4444-8444-444444444441', 'Reward Ledger Test Competition',
   'test-reward-ledger-competition', '',
   now() - interval '1 hour', now() + interval '1 hour', now() - interval '2 hours',
   'live', 100);

insert into public.competition_attempts
  (competition_id, student_id, score, correct_answers, total_questions, points_awarded)
values
  ('44444444-4444-4444-8444-444444444441',
   '77777777-7777-4777-8777-777777777771', 80, 1, 1, 80);

select set_config(
  'request.jwt.claims',
  json_build_object('sub', '77777777-7777-4777-8777-777777777771', 'role', 'authenticated')::text,
  false
);
select set_config('test.uid', '77777777-7777-4777-8777-777777777771', false);
set local role authenticated;

do $$
declare
  v_xp bigint;
  v_points bigint;
begin
  select public.get_my_learning_xp() into v_xp;
  if v_xp <> 30 then
    raise exception 'ASSERT 12a failed: competition points leaked into XP (XP=%)', v_xp;
  end if;

  select points_awarded into v_points
  from public.competition_attempts
  where student_id = auth.uid()
    and competition_id = '44444444-4444-4444-8444-444444444441';
  if v_points is distinct from 80 then
    raise exception 'ASSERT 12b failed: competition points expected 80, got %', v_points;
  end if;
end $$;

-- 13. Anon has no ledger access and cannot execute the aggregation RPCs.
reset role;
set local role anon;
do $$
declare
  v_err text;
begin
  v_err := null;
  begin
    perform 1 from public.learning_reward_events limit 1;
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then
    raise exception 'ASSERT 13a failed: anon ledger select not denied (%)', v_err;
  end if;

  v_err := null;
  begin
    perform public.get_my_learning_xp();
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then
    raise exception 'ASSERT 13b failed: anon aggregation RPC not denied (%)', v_err;
  end if;
end $$;
reset role;

-- 14. RLS and privilege posture assertions.
do $$
declare
  v_rls boolean;
  v_policies integer;
  v_priv boolean;
begin
  select c.relrowsecurity into v_rls
  from pg_class c where c.oid = 'public.learning_reward_events'::regclass;
  if v_rls is distinct from true then
    raise exception 'ASSERT 14a failed: learning_reward_events RLS is not enabled';
  end if;

  select count(*) into v_policies
  from pg_policies
  where schemaname = 'public'
    and tablename = 'learning_reward_events'
    and cmd = 'SELECT'
    and 'authenticated'::name = any (roles);
  if v_policies <> 1 then
    raise exception 'ASSERT 14b failed: expected one own-row SELECT policy, got %', v_policies;
  end if;

  select count(*) into v_policies
  from pg_policies
  where schemaname = 'public'
    and tablename = 'learning_reward_events'
    and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL');
  if v_policies <> 0 then
    raise exception 'ASSERT 14c failed: student write policy exists on ledger (%)', v_policies;
  end if;

  select has_table_privilege('authenticated', 'public.learning_reward_events', 'SELECT')
    into v_priv;
  if v_priv is distinct from true then
    raise exception 'ASSERT 14d failed: authenticated lacks ledger SELECT';
  end if;

  if has_table_privilege('authenticated', 'public.learning_reward_events', 'INSERT')
     or has_table_privilege('authenticated', 'public.learning_reward_events', 'UPDATE')
     or has_table_privilege('authenticated', 'public.learning_reward_events', 'DELETE')
  then
    raise exception 'ASSERT 14e failed: authenticated has ledger write privilege';
  end if;

  if has_table_privilege('anon', 'public.learning_reward_events', 'SELECT')
     or has_table_privilege('anon', 'public.learning_reward_events', 'INSERT')
  then
    raise exception 'ASSERT 14f failed: anon has ledger privileges';
  end if;

  if has_table_privilege('authenticated', 'public.learning_reward_policy', 'SELECT')
     or has_table_privilege('authenticated', 'public.learning_reward_policy', 'INSERT')
  then
    raise exception 'ASSERT 14g failed: authenticated can read/write policy table';
  end if;

  if not has_table_privilege('service_role', 'public.learning_reward_events', 'SELECT')
     or not has_table_privilege('service_role', 'public.learning_reward_events', 'INSERT')
  then
    raise exception 'ASSERT 14h failed: service_role missing ledger SELECT/INSERT';
  end if;

  if has_table_privilege('service_role', 'public.learning_reward_events', 'UPDATE')
     or has_table_privilege('service_role', 'public.learning_reward_events', 'DELETE')
     or has_table_privilege('service_role', 'public.learning_reward_events', 'TRUNCATE')
  then
    raise exception 'ASSERT 14i failed: service_role can mutate append-only ledger';
  end if;

  if not has_table_privilege('service_role', 'public.learning_reward_policy', 'SELECT')
     or has_table_privilege('service_role', 'public.learning_reward_policy', 'INSERT')
     or has_table_privilege('service_role', 'public.learning_reward_policy', 'UPDATE')
     or has_table_privilege('service_role', 'public.learning_reward_policy', 'DELETE')
  then
    raise exception 'ASSERT 14j failed: service_role policy access is not read-only';
  end if;
end $$;

select 'PHASE2A_LEDGER_VERIFICATION_PASSED' as result;

rollback;
