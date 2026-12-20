-- Purpose
--   Students choose their own profile picture: one of six Inkfolk Studio
--   presets (avatar_id) or a photo they upload from their device
--   (avatar_image_path, a path in the public 'avatars' storage bucket).
--   public.student_profiles gains the two nullable columns; students who
--   have not chosen keep the initials avatar. get_leaderboard() returns both
--   fields so leaderboards show the same picture as the profile.
--
--   The public 'avatars' bucket is created by the insert below; the SQL
--   Editor role can write storage.buckets. Storage object policies are
--   deliberately NOT in this file: the hosted SQL Editor runs as postgres,
--   which does not own storage.objects and cannot create or drop policies
--   there (SQLSTATE 42501: must be owner of table objects). Create the four
--   object policies through Dashboard -> Storage -> Policies (OBJECTS ->
--   Add Policies), target role authenticated, with this expression:
--     bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
--   SELECT uses USING; INSERT uses WITH CHECK; UPDATE uses USING + WITH
--   CHECK; DELETE uses USING. SELECT is required because the frontend
--   uploads with x-upsert: true (Storage then requires SELECT + INSERT +
--   UPDATE); the bucket is public for image delivery, so this SELECT policy
--   only scopes listing and overwrite checks to the student's own folder.
--   See supabase/README.md for the dashboard steps, verification and rollback.
--
-- Idempotency
--   ADD COLUMN IF NOT EXISTS. Constraints are added only when missing. The
--   bucket insert upserts public = true. get_leaderboard() is dropped and
--   recreated because its return type changes. No rows are deleted and no
--   existing profile data is touched. Re-running this file is safe. The
--   Dashboard policies are idempotent by editing existing policies by name
--   instead of adding duplicates.
--
--   If the bucket insert is rejected with 42501, create the bucket in
--   Dashboard -> Storage -> Buckets (public), then rerun this file; the
--   insert then only re-asserts public = true.
--
-- Verification queries (read-only; run after applying)
--   select column_name, data_type, is_nullable
--     from information_schema.columns
--    where table_schema = 'public' and table_name = 'student_profiles'
--      and column_name in ('avatar_id', 'avatar_image_path');
--   -- expect avatar_id text nullable, avatar_image_path text nullable.
--   select id, name, public from storage.buckets where id = 'avatars';
--   -- expect one public bucket named avatars.
--   select policyname, cmd, roles
--     from pg_catalog.pg_policies
--    where schemaname = 'storage' and tablename = 'objects'
--      and policyname like 'avatar % own'
--    order by policyname;
--   -- expect 4 policies: select, insert, update, delete.
--   select rank, full_name, avatar_id, avatar_image_path
--     from public.get_leaderboard(10);
--   -- expect the two avatar columns; both null until a student chooses.
--
-- Rollback
--   Storage rollback (Dashboard, because the SQL Editor cannot drop these):
--     delete the four 'avatar % own' policies in Storage -> Policies, then
--     delete the 'avatars' bucket in Storage -> Buckets.
--   Database rollback:
--     drop function if exists public.get_leaderboard(integer);
--     Recreate public.get_leaderboard(integer) with its original 5-column
--     return type from 20261210184300_edunexa_learning_platform.sql, then
--     restore:
--       revoke all on function public.get_leaderboard(integer) from public, anon, authenticated;
--       grant execute on function public.get_leaderboard(integer) to authenticated;
--     Then drop the profile columns:
--       alter table public.student_profiles
--         drop column if exists avatar_image_path,
--         drop column if exists avatar_id;

alter table public.student_profiles
  add column if not exists avatar_id text,
  add column if not exists avatar_image_path text;

do $$
begin
  if not exists (
    select 1
      from pg_catalog.pg_constraint
     where conrelid = 'public.student_profiles'::regclass
       and conname = 'student_profiles_avatar_id_check'
  ) then
    alter table public.student_profiles
      add constraint student_profiles_avatar_id_check
      check (avatar_id is null or avatar_id in ('june', 'axel', 'kora', 'skyler', 'anas', 'mae'));
  end if;
  if not exists (
    select 1
      from pg_catalog.pg_constraint
     where conrelid = 'public.student_profiles'::regclass
       and conname = 'student_profiles_avatar_image_path_check'
  ) then
    alter table public.student_profiles
      add constraint student_profiles_avatar_image_path_check
      check (avatar_image_path is null or avatar_image_path like 'avatars/%');
  end if;
end $$;

-- One public bucket for student photos. The SQL Editor role can write
-- storage.buckets; only the storage.objects policies need the Dashboard.
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = excluded.public;

drop function if exists public.get_leaderboard(integer);

create function public.get_leaderboard(p_limit integer default 50)
returns table (
  rank bigint,
  full_name text,
  total_points bigint,
  competitions_participated bigint,
  is_you boolean,
  avatar_id text,
  avatar_image_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  with totals as (
    select
      r.student_id,
      coalesce(pg_catalog.sum(a.points_awarded), 0)::bigint as total_points,
      pg_catalog.count(distinct r.competition_id)::bigint as competitions_participated
    from public.competition_registrations r
    left join public.competition_attempts a
      on a.competition_id = r.competition_id
     and a.student_id = r.student_id
    where r.status = 'registered'
    group by r.student_id
  ),
  ranked as (
    select
      pg_catalog.rank() over (order by t.total_points desc)::bigint as rank,
      t.student_id,
      coalesce(nullif(pg_catalog.btrim(p.full_name), ''), 'Student') as full_name,
      p.avatar_id,
      p.avatar_image_path,
      t.total_points,
      t.competitions_participated
    from totals t
    left join public.student_profiles p on p.id = t.student_id
  )
  select
    r.rank,
    r.full_name,
    r.total_points,
    r.competitions_participated,
    r.student_id = (select auth.uid()) as is_you,
    r.avatar_id,
    r.avatar_image_path
  from ranked r
  where r.rank <= greatest(1, least(coalesce(p_limit, 50), 100))
     or r.student_id = (select auth.uid())
  order by r.rank, r.full_name;
$$;

revoke all on function public.get_leaderboard(integer) from public, anon, authenticated;
grant execute on function public.get_leaderboard(integer) to authenticated;

notify pgrst, 'reload schema';
