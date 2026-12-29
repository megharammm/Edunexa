-- Run after migration in a disposable database. No curriculum writes.
begin;
create temporary table module_probe(course_id uuid, sort_order integer);
create trigger probe before update on module_probe for each row
execute function public.protect_guided_order('module');
create temporary table lesson_probe(module_id uuid, sort_order integer);
create trigger probe before update on lesson_probe for each row
execute function public.protect_guided_order('lesson');

do $$
begin
  if (select count(*) from pg_trigger where tgname = 'protect_guided_order'
      and tgrelid in ('public.lessons'::regclass, 'public.course_modules'::regclass)
      and tgenabled = 'O' and tgfoid = 'public.protect_guided_order()'::regprocedure) <> 2 then
    raise exception 'Missing guided order triggers';
  end if;
  insert into module_probe values ('f7b751ab-1b73-4db8-bcf2-8fa16812de07', 1);
  update module_probe set sort_order = 1;
  begin
    update module_probe set sort_order = 2;
    raise exception 'Guided module reorder accepted';
  exception when check_violation then null;
  end;
  insert into lesson_probe
    select m.id, 1 from public.course_modules m join public.courses c on c.id=m.course_id
    where c.slug='python-programming-basic' or c.id='f7b751ab-1b73-4db8-bcf2-8fa16812de07' limit 1;
  if not found then raise exception 'Guided module fixture required'; end if;
  update lesson_probe set sort_order = 1;
  begin
    update lesson_probe set sort_order = 2;
    raise exception 'Guided lesson reorder accepted';
  exception when check_violation then null;
  end;
  insert into module_probe values ('00000000-0000-0000-0000-000000000000', 1);
  update module_probe set sort_order = 2 where course_id <> 'f7b751ab-1b73-4db8-bcf2-8fa16812de07';
end $$;
rollback;
