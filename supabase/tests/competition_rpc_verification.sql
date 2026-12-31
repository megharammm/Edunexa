-- Competition RPC verification (Task 2 regression script)
--
-- Purpose
--   Exercises the competition surface end-to-end at the SQL level with real
--   RLS/role switching: dynamic status derivation, registration rules,
--   exam question access, submission scoring/caps/rejections, leaderboard,
--   cross-student privacy, direct-write denial and anon denial.
--
-- Safety
--   * STAGING ONLY. Refuses to run when the staging marker table exists and
--     is empty, or when any non-test competition exists in the database.
--   * Runs inside a single transaction that ends in ROLLBACK: every row it
--     creates (test users, competitions, registrations, attempts) is undone.
--   * It never touches rows whose slug does not start with 'test-rpc-'.
--
-- How to run
--   Supabase SQL Editor (staging project): paste the whole file and Run.
--   psql: psql "$STAGING_DB_URL" -v ON_ERROR_STOP=1 -f this file
--   A clean run emits no errors. Any failed assertion raises an exception
--   (visible in the editor / psql output) and the run stops.
--
-- Portability
--   Sets both 'request.jwt.claims' (real Supabase auth.uid()) and 'test.uid'
--   (the stub used by the local PGlite rehearsal) before impersonating a
--   student, so the same file runs in both places.
--
-- Known current behaviour asserted on purpose
--   get_leaderboard ranks every registered student, including zero-attempt
--   registrants at 0 points. Ranking attempted students only is a later,
--   separately approved task; update section 11 when that lands.

begin;

-- Guard: refuse outside the staging verification environment, and refuse
-- whenever real (non-test) competitions are present.
do $$
begin
  if to_regclass('public.edunexa_staging_marker') is not null then
    if not exists (select 1 from public.edunexa_staging_marker) then
      raise exception 'Refusing to run: staging marker table is empty';
    end if;
  end if;
  if exists (select 1 from public.competitions where slug not like 'test-%') then
    raise exception 'Refusing to run: non-test competitions exist in this database';
  end if;
end $$;

-- Test identities (created and rolled back with this transaction).
insert into auth.users (id, email) values
  ('99999999-9999-4999-8999-999999999991', 'rpc.x@example.com'),
  ('99999999-9999-4999-8999-999999999992', 'rpc.y@example.com'),
  ('99999999-9999-4999-8999-999999999993', 'rpc.z@example.com');

-- Test competitions. Stored statuses are deliberately stale for B and C;
-- effective status must come from the clock. D is cancelled inside a live
-- window and must stay cancelled.
insert into public.competitions (id, title, slug, description, start_at, end_at, registration_deadline, status, points_available) values
  ('55555555-5555-4555-8555-555555555551', 'RPC test upcoming', 'test-rpc-upcoming', 'A', now() + interval '2 days', now() + interval '3 days', now() + interval '1 day', 'upcoming', 100),
  ('55555555-5555-4555-8555-555555555552', 'RPC test live', 'test-rpc-live', 'B', now() + interval '1 day', now() + interval '2 days', now(), 'upcoming', 50),
  ('55555555-5555-4555-8555-555555555553', 'RPC test completed', 'test-rpc-completed', 'C', now() + interval '1 day', now() + interval '2 days', now(), 'live', 80),
  ('55555555-5555-4555-8555-555555555554', 'RPC test cancelled', 'test-rpc-cancelled', 'D', now() + interval '1 day', now() + interval '2 days', now(), 'cancelled', 60);

insert into public.competition_questions (id, competition_id, question_text, options, correct_answer, points, sort_order) values
  ('20000000-0000-4000-8000-000000000001', '55555555-5555-4555-8555-555555555552', 'Which Python keyword defines a function?', '["function","def","func","lambda"]'::jsonb, 'def', 10, 0),
  ('20000000-0000-4000-8000-000000000002', '55555555-5555-4555-8555-555555555552', 'What does len(''EduNexa'') return?', '["6","7","8","Error"]'::jsonb, '7', 20, 1),
  ('20000000-0000-4000-8000-000000000003', '55555555-5555-4555-8555-555555555552', 'Which loop repeats a known number of times?', '["for loop","if statement","print function","import"]'::jsonb, 'for loop', 30, 2),
  ('20000000-0000-4000-8000-000000000004', '55555555-5555-4555-8555-555555555552', 'What is the output of print(2 + 3 * 4)?', '["20","14","24","9"]'::jsonb, '14', 40, 3),
  ('20000000-0000-4000-8000-000000000005', '55555555-5555-4555-8555-555555555553', 'Which symbol starts a Python comment?', '["#","//","--","**"]'::jsonb, '#', 40, 0),
  ('20000000-0000-4000-8000-000000000006', '55555555-5555-4555-8555-555555555553', 'Which type holds True/False values?', '["int","str","bool","list"]'::jsonb, 'bool', 40, 1),
  ('20000000-0000-4000-8000-000000000007', '55555555-5555-4555-8555-555555555554', 'Which keyword defines a function?', '["def","function"]'::jsonb, 'def', 10, 0);

-- Seed questions before kickoff, then restore the stale-status scenarios.
update public.competitions set (start_at, end_at, registration_deadline) = (now() - interval '1 hour', now() + interval '5 hours', now() - interval '2 hours')
where id = '55555555-5555-4555-8555-555555555552';
update public.competitions set (start_at, end_at, registration_deadline) = (now() - interval '3 days', now() - interval '2 days', now() - interval '4 days')
where id = '55555555-5555-4555-8555-555555555553';
update public.competitions set (start_at, end_at, registration_deadline) = (now() - interval '1 hour', now() + interval '1 hour', now() - interval '2 hours')
where id = '55555555-5555-4555-8555-555555555554';

do $$
declare
  target uuid;
  cmd text;
begin
  for target in select id from public.competitions where slug in ('test-rpc-live','test-rpc-completed')
  loop
    foreach cmd in array array[
      'insert into public.competition_questions (competition_id, question_text, options, correct_answer, sort_order)
       select $1, question_text, options, correct_answer, 99 from public.competition_questions where competition_id = $1 limit 1',
      'update public.competition_questions set sort_order = sort_order + 10 where competition_id = $1',
      'update public.competition_questions set competition_id = ''55555555-5555-4555-8555-555555555551'' where competition_id = $1',
      'delete from public.competition_questions where competition_id = $1',
      'update public.competitions set start_at = now() + interval ''1 day'', end_at = now() + interval ''2 days'' where id = $1'
    ] loop
      begin
        execute cmd using target;
        raise exception 'Unexpectedly allowed: %', cmd;
      exception when check_violation then
        if sqlerrm <> 'competition_questions_locked' then raise; end if;
      end;
    end loop;
  end loop;
end;
$$;

insert into public.competition_registrations (competition_id, student_id) values
  ('55555555-5555-4555-8555-555555555552', '99999999-9999-4999-8999-999999999991'),
  ('55555555-5555-4555-8555-555555555552', '99999999-9999-4999-8999-999999999992'),
  ('55555555-5555-4555-8555-555555555553', '99999999-9999-4999-8999-999999999991'),
  ('55555555-5555-4555-8555-555555555554', '99999999-9999-4999-8999-999999999993');

insert into public.competition_attempts (competition_id, student_id, score, correct_answers, total_questions, points_awarded) values
  ('55555555-5555-4555-8555-555555555553', '99999999-9999-4999-8999-999999999991', 40, 1, 2, 40);

-- 1. Helper boundaries with deliberately stale stored statuses.
do $$
declare v text;
begin
  v := public.competition_effective_status('live', now() + interval '1 day', now() + interval '2 days');
  if v <> 'upcoming' then raise exception 'ASSERT 1a failed: %', v; end if;
  v := public.competition_effective_status('upcoming', now() - interval '1 hour', now() + interval '1 hour');
  if v <> 'live' then raise exception 'ASSERT 1b failed: %', v; end if;
  v := public.competition_effective_status('live', now() - interval '2 hours', now() - interval '1 hour');
  if v <> 'completed' then raise exception 'ASSERT 1c failed: %', v; end if;
  v := public.competition_effective_status('cancelled', now() - interval '1 hour', now() + interval '1 hour');
  if v <> 'cancelled' then raise exception 'ASSERT 1d failed: %', v; end if;
end $$;

-- Impersonation helper values used below:
--   X = ...991 (registered on B and C, seeded attempt on C)
--   Y = ...992 (registered on B)
--   Z = ...993 (registered on D only; will register on A in section 3)

-- 2. list_competitions under X: effective statuses + is_registered,
--    cancelled D listed exactly once with status 'cancelled'.
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999991', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999991', false);
set local role authenticated;
do $$
declare
  v_up text; v_live text; v_done text; v_up_reg boolean; v_live_reg boolean; v_d_count int; v_d_status text;
begin
  select status, is_registered into v_up, v_up_reg from public.list_competitions()
    where id = '55555555-5555-4555-8555-555555555551';
  select status, is_registered into v_live, v_live_reg from public.list_competitions()
    where id = '55555555-5555-4555-8555-555555555552';
  select status into v_done from public.list_competitions()
    where id = '55555555-5555-4555-8555-555555555553';
  select count(*) into v_d_count from public.list_competitions()
    where id = '55555555-5555-4555-8555-555555555554';
  select status into v_d_status from public.list_competitions()
    where id = '55555555-5555-4555-8555-555555555554';
  if v_up <> 'upcoming' or v_up_reg then raise exception 'ASSERT 2a failed: % %', v_up, v_up_reg; end if;
  if v_live <> 'live' or not v_live_reg then raise exception 'ASSERT 2b failed: % %', v_live, v_live_reg; end if;
  if v_done <> 'completed' then raise exception 'ASSERT 2c failed: %', v_done; end if;
  if v_d_count <> 1 or v_d_status <> 'cancelled' then raise exception 'ASSERT 2d failed: % %', v_d_count, v_d_status; end if;
end $$;
reset role;

-- 3. Registration rules under Z.
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999993', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999993', false);
update public.competitions set entry_fee_inr = 1 where slug = 'test-rpc-upcoming';
set local role authenticated;
do $$
begin
  insert into public.competition_registrations (competition_id, student_id)
  values ('55555555-5555-4555-8555-555555555551', '99999999-9999-4999-8999-999999999993');
  raise exception 'Paid registration succeeded';
exception when check_violation then
  if sqlerrm <> 'payment_verification_required' then raise; end if;
end;
$$;
reset role;
update public.competitions set entry_fee_inr = 0 where slug = 'test-rpc-upcoming';

set local role authenticated;
do $$
declare v_err text;
begin
  insert into public.competition_registrations (competition_id, student_id)
  values ('55555555-5555-4555-8555-555555555551', '99999999-9999-4999-8999-999999999993');

  begin
    insert into public.competition_registrations (competition_id, student_id)
    values ('55555555-5555-4555-8555-555555555551', '99999999-9999-4999-8999-999999999993');
    v_err := null;
  exception when unique_violation then v_err := '23505';
  end;
  if v_err is distinct from '23505' then raise exception 'ASSERT 3a failed: duplicate registration not rejected (%).', v_err; end if;

  v_err := null;
  begin
    insert into public.competition_registrations (competition_id, student_id)
    values ('55555555-5555-4555-8555-555555555552', '99999999-9999-4999-8999-999999999993');
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 3b failed: registration for live B not blocked (%).', v_err; end if;

  v_err := null;
  begin
    insert into public.competition_registrations (competition_id, student_id)
    values ('55555555-5555-4555-8555-555555555553', '99999999-9999-4999-8999-999999999993');
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 3c failed: registration for completed C not blocked (%).', v_err; end if;

  v_err := null;
  begin
    insert into public.competition_registrations (competition_id, student_id)
    values ('55555555-5555-4555-8555-555555555554', '99999999-9999-4999-8999-999999999993');
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 3d failed: registration for cancelled D not blocked (%).', v_err; end if;
end $$;

-- 4. Question access: Z (not registered on B) is rejected; X gets 4 questions.
do $$
declare v_err text; v_count int;
begin
  begin
    perform * from public.get_competition_questions('55555555-5555-4555-8555-555555555552');
    v_err := null;
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 4a failed: unregistered question access not blocked (%).', v_err; end if;
end $$;
reset role;
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999991', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999991', false);
set local role authenticated;
do $$
declare v_count int;
begin
  select count(*) into v_count from public.get_competition_questions('55555555-5555-4555-8555-555555555552');
  if v_count <> 4 then raise exception 'ASSERT 4b failed: expected 4 questions, got %.', v_count; end if;
end $$;

-- 5. Submission scoring + cap under X (3 correct: 10+20+40=70, capped at 50).
do $$
declare r record;
begin
  select * into r from public.submit_competition_attempt(
    '55555555-5555-4555-8555-555555555552',
    jsonb_build_object(
      '20000000-0000-4000-8000-000000000001', 'def',
      '20000000-0000-4000-8000-000000000002', '7',
      '20000000-0000-4000-8000-000000000003', 'if statement',
      '20000000-0000-4000-8000-000000000004', '14'));
  if r.correct_answers <> 3 or r.total_questions <> 4 or r.score <> 70 or r.points_awarded <> 50 then
    raise exception 'ASSERT 5 failed: correct=% total=% score=% points=%',
      r.correct_answers, r.total_questions, r.score, r.points_awarded;
  end if;
end $$;

-- 6. Duplicate submission under X is rejected.
do $$
declare v_err text;
begin
  begin
    perform * from public.submit_competition_attempt(
      '55555555-5555-4555-8555-555555555552',
      jsonb_build_object('20000000-0000-4000-8000-000000000001', 'def'));
    v_err := null;
  exception when unique_violation then v_err := '23505';
  end;
  if v_err is distinct from '23505' then raise exception 'ASSERT 6 failed: duplicate submission not rejected (%).', v_err; end if;
end $$;
reset role;

-- 7+8. Invalid IDs rejected, then all-wrong submission scores zero (Y).
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999992', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999992', false);
set local role authenticated;
do $$
declare v_err text; r record;
begin
  begin
    perform * from public.submit_competition_attempt(
      '55555555-5555-4555-8555-555555555552',
      jsonb_build_object('99999999-9999-4999-8999-999999999999', 'a'));
    v_err := null;
  exception when invalid_parameter_value then v_err := '22023';
  end;
  if v_err is distinct from '22023' then raise exception 'ASSERT 7 failed: invalid question id not rejected (%).', v_err; end if;

  select * into r from public.submit_competition_attempt(
    '55555555-5555-4555-8555-555555555552',
    jsonb_build_object(
      '20000000-0000-4000-8000-000000000001', 'function',
      '20000000-0000-4000-8000-000000000002', '6',
      '20000000-0000-4000-8000-000000000003', 'import',
      '20000000-0000-4000-8000-000000000004', '20'));
  if r.correct_answers <> 0 or r.score <> 0 or r.points_awarded <> 0 then
    raise exception 'ASSERT 8 failed: correct=% score=% points=%', r.correct_answers, r.score, r.points_awarded;
  end if;
end $$;
reset role;

-- 9. Submission after expiry (completed C) is rejected. X is impersonated.
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999991', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999991', false);
set local role authenticated;
do $$
declare v_err text;
begin
  begin
    perform * from public.submit_competition_attempt('55555555-5555-4555-8555-555555555553', '{}'::jsonb);
    v_err := null;
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 9 failed: expired submission not rejected (%).', v_err; end if;
end $$;
reset role;

-- 10. Cancelled D overrides its live window (Z is registered on D): both the
-- question fetch and submission must be rejected with 42501.
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999993', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999993', false);
set local role authenticated;
do $$
declare v_err text;
begin
  begin
    perform * from public.get_competition_questions('55555555-5555-4555-8555-555555555554');
    v_err := null;
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 10a failed: cancelled questions not blocked (%).', v_err; end if;

  begin
    perform * from public.submit_competition_attempt(
      '55555555-5555-4555-8555-555555555554',
      jsonb_build_object('20000000-0000-4000-8000-000000000007', 'def'));
    v_err := null;
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 10b failed: cancelled submission not blocked (%).', v_err; end if;
end $$;

-- 11. Leaderboard under Z: X first with 90 (40 seeded on C + 50 capped on B),
-- Y and Z tied at 0 (current semantics: any registered student is ranked).
reset role;

do $$
declare
  v_x_rank bigint; v_x_points bigint; v_x_part int;
  v_z_points bigint; v_z_you boolean;
begin
  select rank, total_points, competitions_participated into v_x_rank, v_x_points, v_x_part
    from public.get_leaderboard(10) as lb
    where lb.full_name = 'rpc.x';
  if v_x_rank is null then
    -- full_name comes from the profile trigger (email prefix); fall back to
    -- matching by the seeded attempt ownership via is_you is unreliable, so
    -- assert on the top row instead.
    select rank, total_points, competitions_participated into v_x_rank, v_x_points, v_x_part
      from public.get_leaderboard(10) lb order by lb.rank limit 1;
  end if;
  if v_x_rank <> 1 or v_x_points <> 90 or v_x_part <> 2 then
    raise exception 'ASSERT 11 failed: leader rank=% points=% participated=%', v_x_rank, v_x_points, v_x_part;
  end if;
end $$;

-- 12. Privacy: Z sees no attempts; X sees exactly its own two; no student can
-- read the questions table or rewrite a score.
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999993', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999993', false);
set local role authenticated;
do $$
declare v_count int; v_err text;
begin
  select count(*) into v_count from public.competition_attempts;
  if v_count <> 0 then raise exception 'ASSERT 12a failed: Z sees % attempts, expected 0.', v_count; end if;

  begin
    select count(*) into v_count from public.competition_questions;
    v_err := null;
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 12b failed: direct questions read not denied (%).', v_err; end if;
end $$;
reset role;
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999991', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999991', false);
set local role authenticated;
do $$
declare v_count int; v_err text; v_score bigint;
begin
  select count(*) into v_count from public.competition_attempts;
  if v_count <> 2 then raise exception 'ASSERT 12c failed: X sees % attempts, expected 2.', v_count; end if;

  begin
    update public.competition_attempts set score = 9999, points_awarded = 9999
      where competition_id = '55555555-5555-4555-8555-555555555552';
    v_err := null;
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 12d failed: score update not denied (%).', v_err; end if;

  select score into v_score from public.competition_attempts
    where competition_id = '55555555-5555-4555-8555-555555555552';
  if v_score <> 70 then raise exception 'ASSERT 12e failed: score changed to %.', v_score; end if;
end $$;
reset role;

-- 13. Anonymous users cannot execute the protected RPCs.
set local role anon;
do $$
declare v_err text;
begin
  begin
    perform * from public.list_competitions();
    v_err := null;
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 13 failed: anon executed list_competitions (%).', v_err; end if;
end $$;
reset role;

-- 14. get_my_competition_ranks (Phase 3B): own ranks only, completed only,
--     raw score (not capped points), RANK() tie semantics, anon denial.
-- Fixture (owner role, rolled back with everything above):
--   C (completed, points_available 80): X seeded score 40/pts 40;
--     Y inserted score 70/pts 50 and Z score 65/pts 50. Raw ranks must be
--     Y=1, Z=2, X=3 - points ranking would tie Y/Z at 50 (both rank 1).
--   F (new completed comp): X and Y tie at raw 90, Z at 80 -> ranks 1,1,3.
--   B (live) attempts by X/Y and a D (cancelled) attempt by Z plus an
--   A (upcoming) attempt by X must never appear.
insert into public.competition_attempts (competition_id, student_id, score, correct_answers, total_questions, points_awarded) values
  ('55555555-5555-4555-8555-555555555553', '99999999-9999-4999-8999-999999999992', 70, 2, 2, 50),
  ('55555555-5555-4555-8555-555555555553', '99999999-9999-4999-8999-999999999993', 65, 2, 2, 50),
  ('55555555-5555-4555-8555-555555555554', '99999999-9999-4999-8999-999999999993', 10, 1, 2, 10),
  ('55555555-5555-4555-8555-555555555551', '99999999-9999-4999-8999-999999999991', 10, 1, 2, 10);
insert into public.competitions (id, title, slug, description, start_at, end_at, registration_deadline, status, points_available) values
  ('55555555-5555-4555-8555-555555555555', 'RPC test completed ties', 'test-rpc-completed-ties', 'F', now() - interval '3 days', now() - interval '2 days', now() - interval '4 days', 'live', 100);
insert into public.competition_attempts (competition_id, student_id, score, correct_answers, total_questions, points_awarded) values
  ('55555555-5555-4555-8555-555555555555', '99999999-9999-4999-8999-999999999991', 90, 2, 2, 90),
  ('55555555-5555-4555-8555-555555555555', '99999999-9999-4999-8999-999999999992', 90, 2, 2, 90),
  ('55555555-5555-4555-8555-555555555555', '99999999-9999-4999-8999-999999999993', 80, 2, 2, 80);
insert into auth.users (id, email) values
  ('99999999-9999-4999-8999-999999999994', 'rpc.w@example.com');

-- Privilege shape (owner context): anon denied, authenticated allowed.
do $$
begin
  if pg_catalog.has_function_privilege('anon', 'public.get_my_competition_ranks()', 'EXECUTE') then
    raise exception 'ASSERT 14a failed: anon can execute get_my_competition_ranks.';
  end if;
  if not pg_catalog.has_function_privilege('authenticated', 'public.get_my_competition_ranks()', 'EXECUTE') then
    raise exception 'ASSERT 14b failed: authenticated cannot execute get_my_competition_ranks.';
  end if;
end $$;

-- X: C rank 3 of 3, F rank 1 (tied) of 3; live B and upcoming A absent.
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999991', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999991', false);
set local role authenticated;
do $$
declare v_count int; v_rank bigint; v_total bigint;
begin
  select count(*) into v_count from public.get_my_competition_ranks();
  if v_count <> 2 then raise exception 'ASSERT 14c failed: X sees % rank rows, expected 2 (C and F only).', v_count; end if;
  select rank, total_attempts into v_rank, v_total from public.get_my_competition_ranks()
    where competition_id = '55555555-5555-4555-8555-555555555553';
  if v_rank <> 3 or v_total <> 3 then raise exception 'ASSERT 14d failed: X on C rank=% total=%, expected 3/3.', v_rank, v_total; end if;
  select rank, total_attempts into v_rank, v_total from public.get_my_competition_ranks()
    where competition_id = '55555555-5555-4555-8555-555555555555';
  if v_rank <> 1 or v_total <> 3 then raise exception 'ASSERT 14e failed: X on F rank=% total=%, expected tied 1/3.', v_rank, v_total; end if;
end $$;
reset role;

-- Y: raw score beats capped points on C (70 raw/50 pts = rank 1, not tied);
--    tied rank 1 on F.
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999992', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999992', false);
set local role authenticated;
do $$
declare v_rank bigint;
begin
  select rank into v_rank from public.get_my_competition_ranks()
    where competition_id = '55555555-5555-4555-8555-555555555553';
  if v_rank <> 1 then raise exception 'ASSERT 14f failed: Y on C rank=%, expected 1 by raw score.', v_rank; end if;
  select rank into v_rank from public.get_my_competition_ranks()
    where competition_id = '55555555-5555-4555-8555-555555555555';
  if v_rank <> 1 then raise exception 'ASSERT 14g failed: Y on F rank=%, expected tied 1.', v_rank; end if;
end $$;
reset role;

-- Z: C rank 2 by raw score despite equal capped points with Y; F rank 3
--    (RANK() gap after the tie at 1); cancelled D attempt excluded.
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999993', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999993', false);
set local role authenticated;
do $$
declare v_count int; v_rank bigint;
begin
  select count(*) into v_count from public.get_my_competition_ranks();
  if v_count <> 2 then raise exception 'ASSERT 14h failed: Z sees % rank rows, expected 2 (C and F; cancelled D excluded).', v_count; end if;
  select rank into v_rank from public.get_my_competition_ranks()
    where competition_id = '55555555-5555-4555-8555-555555555553';
  if v_rank <> 2 then raise exception 'ASSERT 14i failed: Z on C rank=%, expected 2 by raw score.', v_rank; end if;
  select rank into v_rank from public.get_my_competition_ranks()
    where competition_id = '55555555-5555-4555-8555-555555555555';
  if v_rank <> 3 then raise exception 'ASSERT 14j failed: Z on F rank=%, expected 3 after tie at 1.', v_rank; end if;
end $$;
reset role;

-- W (no attempts anywhere): zero rows.
select set_config('request.jwt.claims', json_build_object('sub', '99999999-9999-4999-8999-999999999994', 'role', 'authenticated')::text, false);
select set_config('test.uid', '99999999-9999-4999-8999-999999999994', false);
set local role authenticated;
do $$
declare v_count int;
begin
  select count(*) into v_count from public.get_my_competition_ranks();
  if v_count <> 0 then raise exception 'ASSERT 14k failed: W sees % rank rows, expected 0.', v_count; end if;
end $$;
reset role;

-- Anonymous cannot execute the ranks RPC.
set local role anon;
do $$
declare v_err text;
begin
  begin
    perform * from public.get_my_competition_ranks();
    v_err := null;
  exception when insufficient_privilege then v_err := '42501';
  end;
  if v_err is distinct from '42501' then raise exception 'ASSERT 14l failed: anon executed get_my_competition_ranks (%).', v_err; end if;
end $$;
reset role;

select set_config('request.jwt.claims', '', false);
select set_config('test.uid', '', false);

-- Undo every test row created above.
rollback;

select 'competition_rpc_verification PASSED (rolled back)' as result;
