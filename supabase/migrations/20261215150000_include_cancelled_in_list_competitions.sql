-- Purpose
--   list_competitions() excluded stored-cancelled competitions
--   (where c.status <> 'cancelled'), so a cancelled competition could never
--   reach the Competitions page: the All tab could not include it and the
--   register/exam guards could not surface it as cancelled. The page's tab
--   logic (competition_matches_tab in frontend/leptos-app/src/app.rs) already
--   maps effective status 'cancelled' to the All tab only -- never Live,
--   Upcoming or Past -- but that branch was dead while the RPC filtered
--   cancelled rows out. This migration removes only that row filter.
--   Everything else about the function is unchanged: return columns and
--   types, language/stability/security-definer/search_path settings, the
--   effective-status derivation, registration counts, is_registered,
--   ordering (start_at desc) and EXECUTE permissions.
--
-- Idempotency
--   CREATE OR REPLACE FUNCTION with an identical signature and return type,
--   followed by the same REVOKE/GRANT statements as
--   20261215120000_dynamic_competition_status.sql. Safe to re-run any number
--   of times; no data rows are inserted, updated or deleted.
--
-- Verification queries (read-only; run after applying)
--   -- Scoped to the temporary staging test competitions created
--   -- 2026-12-15: expect 4 rows, one per effective status, with the
--   -- cancelled row present and reported as status 'cancelled'.
--   select id, title, status from public.list_competitions()
--    where id in ('66666666-6666-4666-8666-666666666661',
--                 '66666666-6666-4666-8666-666666666662',
--                 '66666666-6666-4666-8666-666666666663',
--                 '66666666-6666-4666-8666-666666666664')
--    order by start_at;
--   -- Tab counts derived from the RPC output with the page predicate
--   -- (all: any status; live: status='live'; upcoming: status='upcoming';
--   -- past: status='completed'): expect all=4, live=1, upcoming=1, past=1.
--   -- No remaining row may have status 'cancelled' hidden or relabelled.
--   select status, count(*) from public.list_competitions()
--    where id in ('66666666-6666-4666-8666-666666666661',
--                 '66666666-6666-4666-8666-666666666662',
--                 '66666666-6666-4666-8666-666666666663',
--                 '66666666-6666-4666-8666-666666666664')
--    group by status order by status;
--
-- Rollback
--   This migration changes no data. Roll back by recreating the previous
--   function definition from 20261215120000_dynamic_competition_status.sql
--   (identical to this file except for the restored line
--   "where c.status <> 'cancelled'" before the ORDER BY) and re-running its
--   REVOKE/GRANT statements. That restores the exact previous behaviour.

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
  order by c.start_at desc;
$$;

revoke all on function public.list_competitions() from public, anon, authenticated;
grant execute on function public.list_competitions() to authenticated;
