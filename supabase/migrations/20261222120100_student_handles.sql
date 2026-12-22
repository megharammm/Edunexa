-- Account handles and bell preferences. Reapplicable; run before the app update.
-- Verify: select public.student_identity() as a signed-in student; run supabase/tests/student_handles.sql.
-- Rollback: restore get_leaderboard from 20261219040137, drop the five RPCs,
-- then archive student_handles before dropping it (contains user choices).
begin;
create table if not exists public.student_handles (
  student_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username collate "C" ~ '^[a-z0-9_.]{3,30}$'),
  announcements boolean not null default true
);
alter table public.student_handles enable row level security;
revoke all on public.student_handles from public, anon, authenticated;

create or replace function public.student_identity() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('username', username, 'announcements', announcements)
    from public.student_handles where student_id = auth.uid()), '{}'::jsonb);
$$;

create or replace function public.student_handle_available(candidate text) returns boolean
language sql stable security definer set search_path = '' as $$
  select candidate collate "C" ~ '^[A-Za-z0-9_.]{3,30}$' and not exists (
    select from public.student_handles where username = lower(candidate collate "C") and student_id <> auth.uid()
  );
$$;

create or replace function public.save_student_handle(candidate text) returns void
language sql security definer set search_path = '' as $$
  insert into public.student_handles(student_id, username) values (auth.uid(), lower(candidate collate "C"))
  on conflict (student_id) do nothing;
$$;

create or replace function public.rename_student_handle(candidate text) returns void
language sql security definer set search_path = '' as $$
  update public.student_handles set username = lower(candidate collate "C") where student_id = auth.uid();
$$;

create or replace function public.set_student_announcements(enabled boolean) returns void
language sql security definer set search_path = '' as $$
  update public.student_handles set announcements = enabled where student_id = auth.uid();
$$;

revoke all on function public.student_identity(), public.student_handle_available(text),
  public.save_student_handle(text), public.rename_student_handle(text), public.set_student_announcements(boolean) from public, anon;
grant execute on function public.student_identity(), public.student_handle_available(text),
  public.save_student_handle(text), public.rename_student_handle(text), public.set_student_announcements(boolean) to authenticated;

-- Preserve the ranking API and scores; expose handles only.
create or replace function public.get_leaderboard(p_limit integer default 50)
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
      coalesce('@' || h.username, 'Student') as full_name,
      p.avatar_id,
      p.avatar_image_path,
      t.total_points,
      t.competitions_participated
    from totals t
    left join public.student_handles h on h.student_id = t.student_id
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
commit;
