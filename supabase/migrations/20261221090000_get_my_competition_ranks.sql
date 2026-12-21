-- Purpose
--   Phase 3B: per-student competition ranks for the Champion (rank 1) and
--   Top Performer (rank 2-3) achievements. The existing leaderboard ranks
--   students globally by summed points_awarded; nothing exposed a student's
--   finishing rank within a single competition. This RPC returns ONLY the
--   caller's own rank per effectively completed competition, computed by
--   RANK() over the RAW competition_attempts.score (never points_awarded,
--   which is capped at competitions.points_available and can tie students
--   whose raw scores differ).
--
-- Idempotency
--   CREATE OR REPLACE FUNCTION plus REVOKE/GRANT are safe to re-run any
--   number of times. The migration changes no data.
--
-- Verification queries (read-only; run after applying)
--   -- Privileges: anon denied, authenticated allowed, no arguments:
--   select has_function_privilege('anon', 'public.get_my_competition_ranks()', 'EXECUTE') as anon_ok;          -- expect false
--   select has_function_privilege('authenticated', 'public.get_my_competition_ranks()', 'EXECUTE') as auth_ok; -- expect true
--   -- As an authenticated student with attempts in completed competitions:
--   select * from public.get_my_competition_ranks(); -- only own rows; live/upcoming/cancelled absent
--   -- Full behaviour (ties, raw-vs-capped, live exclusion, privacy, anon
--   -- denial) is asserted by section 14 of
--   -- supabase/tests/competition_rpc_verification.sql (staging/PGlite).
--
-- Rollback
--   drop function if exists public.get_my_competition_ranks();
--   No data was changed, so no data restore is needed.

create or replace function public.get_my_competition_ranks()
returns table (
  competition_id uuid,
  rank bigint,
  total_attempts bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with mine as (
    select a.competition_id
    from public.competition_attempts a
    where a.student_id = (select auth.uid())
  ),
  ranked as (
    select
      a.competition_id,
      a.student_id,
      pg_catalog.rank() over (
        partition by a.competition_id
        order by a.score desc
      )::bigint as rank,
      pg_catalog.count(*) over (
        partition by a.competition_id
      )::bigint as total_attempts
    from public.competition_attempts a
    join public.competitions c
      on c.id = a.competition_id
    where public.competition_effective_status(c.status, c.start_at, c.end_at) = 'completed'
      and a.competition_id in (select mine.competition_id from mine)
  )
  select r.competition_id, r.rank, r.total_attempts
  from ranked r
  where r.student_id = (select auth.uid());
$$;

revoke all on function public.get_my_competition_ranks()
  from public, anon, authenticated;
grant execute on function public.get_my_competition_ranks()
  to authenticated;
