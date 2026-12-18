-- Purpose
--   The V2 lesson player keeps its per-student record in public.learning_state
--   with kind = 'v2'. The table was created with
--   check (kind in ('guided', 'project')), so every V2 save was rejected by
--   learning_state_kind_check (PostgREST 400, code 23514) and the app replied
--   HTTP 502. This widens the constraint to allow 'v2'. Existing rows are not
--   touched or rewritten.
--
-- Idempotency
--   Drops the constraint if it exists and re-adds the wider one, so it can be
--   re-run safely. No student data is deleted.
--
-- Verification query
--   select conname, pg_get_constraintdef(oid)
--     from pg_constraint
--    where conrelid = 'public.learning_state'::regclass and contype = 'c';
--   -- Expect: learning_state_kind_check CHECK (kind = ANY (ARRAY['guided','project','v2']))
--   -- Then, signed in as a student, open a V2 lesson and save progress:
--   select student_id, lesson_id, kind, updated_at
--     from public.learning_state
--    where kind = 'v2'
--    order by updated_at desc
--    limit 5;
--
-- Rollback
--   -- Export V2 rows first: copy (select * from public.learning_state where kind = 'v2') to '/tmp/learning_state_v2.csv' csv header;
--   delete from public.learning_state where kind = 'v2';
--   alter table public.learning_state drop constraint if exists learning_state_kind_check;
--   alter table public.learning_state
--     add constraint learning_state_kind_check check (kind in ('guided', 'project'));

alter table public.learning_state drop constraint if exists learning_state_kind_check;
alter table public.learning_state
  add constraint learning_state_kind_check
  check (kind in ('guided', 'project', 'v2'));
