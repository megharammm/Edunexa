-- Disposable local database only. Run as migration owner.
begin;
do $$
declare
  target uuid;
  stamp timestamptz;
begin
  insert into public.announcements(title, body, created_at)
    values ('Old', 'Republish me', now() - interval '1 year') returning id into target;
  insert into public.announcements(title, body)
    select 'New', n::text from generate_series(1, 21) n;
  if exists (select from public.list_active_announcements() where id = target) then
    raise exception 'Old message should be outside the bell limit';
  end if;
  update public.announcements set is_active = false where id = target;
  update public.announcements set is_active = true where id = target returning published_at into stamp;
  if (select id from public.list_active_announcements() limit 1) is distinct from target
     or (select created_at from public.list_active_announcements() where id = target) is distinct from stamp then
    raise exception 'Republish must promote the message and show its publication date';
  end if;
  update public.announcements set is_active = true where id = target;
  if not exists (select from public.announcements where id = target and published_at = stamp
                 and cardinality(publication_history) = 2 and publication_history[1] = created_at
                 and publication_history[2] = stamp) then
    raise exception 'Repeated publish changed history';
  end if;
  update public.announcements set is_active = false where id = target;
  if exists (select from public.list_active_announcements() where id = target) then
    raise exception 'Hidden message leaked';
  end if;
  if has_function_privilege('anon', 'public.admin_list_announcements()', 'execute') then
    raise exception 'Anonymous admin access';
  end if;
end;
$$;
rollback;
