-- Promote republished messages and retain publication dates until deletion.
-- Idempotent: backfill only missing values; recreate trigger and admin return type.
-- Verify: select id, published_at, publication_history from public.announcements;
-- Rollback: drop admin_list_announcements(), restore both list functions and ACLs
-- from 20261219120000, drop the trigger and function below, then archive the
-- publication history before removing published_at and publication_history.
begin;
alter table public.announcements
  add column if not exists published_at timestamptz,
  add column if not exists publication_history timestamptz[];

-- Creation is the only reliable historical publication date.
update public.announcements
set published_at = created_at, publication_history = array[created_at]
where published_at is null;

create or replace function public.record_announcement_publication()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.published_at := new.created_at;
    new.publication_history := array[new.created_at];
  elsif new.is_active and not old.is_active then
    new.published_at := pg_catalog.clock_timestamp();
    new.publication_history := pg_catalog.array_append(old.publication_history, new.published_at);
  end if;
  return new;
end;
$$;
revoke all on function public.record_announcement_publication() from public, anon, authenticated;
drop trigger if exists announcement_publication on public.announcements;
create trigger announcement_publication before insert or update of is_active on public.announcements
for each row execute function public.record_announcement_publication();

alter table public.announcements
  alter column published_at set not null,
  alter column publication_history set not null;

-- Preserve the existing bell response shape, including the date key.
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
  select a.id, a.title, a.body, a.published_at
  from public.announcements a
  where a.is_active
  order by a.published_at desc, a.id
  limit 20;
$$;

drop function if exists public.admin_list_announcements();
create or replace function public.admin_list_announcements()
returns table (
  id uuid,
  title text,
  body text,
  is_active boolean,
  created_by uuid,
  created_at timestamptz,
  updated_at timestamptz,
  publication_history timestamptz[]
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
    a.updated_at,
    a.publication_history
  from public.announcements a
  order by a.published_at desc, a.id;
end;
$$;
revoke all on function public.admin_list_announcements() from public, anon, authenticated;
grant execute on function public.admin_list_announcements() to authenticated;
commit;
