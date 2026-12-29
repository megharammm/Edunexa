begin;
set local role authenticated;
do $$
begin
  if public.is_course_admin() is true then raise exception 'Run without an admin session'; end if;
  begin
    perform public.admin_inventory();
    raise exception 'Unauthorized inventory read';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.admin_tag('course',gen_random_uuid(),'test',false);
    raise exception 'Unauthorized tag write';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;