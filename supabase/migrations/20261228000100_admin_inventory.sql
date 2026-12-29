-- Private inventory metadata. Reapplicable: create if absent, replace routines.
-- Verify: select public.admin_inventory(); as an admin.
-- Rollback after removing draft routines: drop admin_inventory(), admin_tag(text,uuid,text,boolean)
-- and archive then drop publishing_tags and publishing_drafts.
create table if not exists public.publishing_tags (
  kind text not null check(kind in ('course','exam')),
  record_id uuid not null,
  tag text not null check(length(tag) between 1 and 48),
  primary key(kind, record_id, tag)
);
create table if not exists public.publishing_drafts (
  id uuid primary key default gen_random_uuid(),
  details jsonb not null,
  questions jsonb not null default '[]',
  revision integer not null default 0,
  published uuid references public.competitions(id) on delete cascade
);
alter table public.publishing_tags enable row level security;
alter table public.publishing_drafts enable row level security;
revoke all on public.publishing_tags, public.publishing_drafts from public, anon, authenticated;

create or replace function public.admin_inventory() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if public.is_course_admin() is not true then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'tags',coalesce((select jsonb_agg(t order by tag) from public.publishing_tags t),'[]'),
    'exams',coalesce((select jsonb_agg(c order by start_at desc) from public.admin_list_competitions() c),'[]'),
    'drafts',coalesce((select jsonb_agg(d order by id) from public.publishing_drafts d where published is null),'[]'));
end $$;

create or replace function public.admin_tag(p_kind text,p_id uuid,p_tag text,p_remove boolean)
returns void language plpgsql security definer set search_path='' as $$
declare v text := lower(btrim(regexp_replace(p_tag,'[[:space:]]+',' ','g')));
begin
  if public.is_course_admin() is not true then raise insufficient_privilege; end if;
  if p_kind='course' then
    perform 1 from public.courses where id=p_id;
  elsif p_kind='exam' then
    perform 1 from public.publishing_drafts where id=p_id and published is null for update;
    if not found then perform 1 from public.competitions where id=p_id; end if;
  else raise invalid_parameter_value;
  end if;
  if not found or v is null or length(v) not between 1 and 48 then raise invalid_parameter_value; end if;
  if p_remove then
    delete from public.publishing_tags where kind=p_kind and record_id=p_id and tag=v;
  else
    insert into public.publishing_tags values(p_kind,p_id,v) on conflict do nothing;
  end if;
end $$;
revoke all on function public.admin_inventory(), public.admin_tag(text,uuid,text,boolean) from public,anon;
grant execute on function public.admin_inventory(), public.admin_tag(text,uuid,text,boolean) to authenticated;