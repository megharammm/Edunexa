-- Purpose
--   Course cards on /courses show a real "learners enrolled" line, but the
--   app can only read the signed-in student's own enrollments (RLS), so it
--   cannot count learners per course. This adds course_learner_counts(), a
--   security-definer RPC returning one row per course with its
--   active/completed enrollment count (0 when nobody enrolled). The app
--   treats a missing RPC result as "unknown" and falls back to level/language
--   text, so pages keep working before this migration is applied.

-- Idempotency
--   CREATE OR REPLACE FUNCTION plus a repeatable GRANT. No data rows are
--   inserted, updated or deleted.

-- Verification queries (read-only; run after applying)
--   select * from public.course_learner_counts();
--   -- expect one row per course; counts match:
--   select course_id, count(*) from public.enrollments
--    where status in ('active', 'completed') group by course_id;

-- Rollback
--   drop function if exists public.course_learner_counts();

create or replace function public.course_learner_counts()
returns table (
  course_id uuid,
  learner_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id as course_id,
         count(e.id) filter (where e.status in ('active', 'completed')) as learner_count
  from public.courses c
  left join public.enrollments e on e.course_id = c.id
  group by c.id
  order by c.id;
$$;

grant execute on function public.course_learner_counts() to authenticated;
