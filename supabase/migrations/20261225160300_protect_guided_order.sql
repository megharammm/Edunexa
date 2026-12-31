-- Purpose: keep guided player coordinates stable, including writes through old admin RPCs.
-- Idempotent: replace the function and recreate both triggers.
-- Verify: select tgrelid::regclass, tgenabled from pg_trigger where tgname='protect_guided_order';
-- Expect two enabled triggers. Rollback: drop trigger protect_guided_order on each
-- of public.course_modules and public.lessons, then drop function public.protect_guided_order().
create or replace function public.protect_guided_order()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  course_ids uuid[];
begin
  if tg_argv[0] = 'module' then
    if new.sort_order is not distinct from old.sort_order and new.course_id = old.course_id then
      return new;
    end if;
    course_ids := array[old.course_id, new.course_id];
  else
    if new.sort_order is not distinct from old.sort_order and new.module_id = old.module_id then
      return new;
    end if;
    select array_agg(m.course_id) into course_ids from public.course_modules m
      where m.id in (old.module_id, new.module_id);
  end if;
  if 'f7b751ab-1b73-4db8-bcf2-8fa16812de07'::uuid = any(course_ids)
     or exists (select 1 from public.courses c where c.id = any(course_ids)
                and c.slug = 'python-programming-basic') then
    raise exception 'Guided curriculum order is locked' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function public.protect_guided_order() from public, anon, authenticated;

drop trigger if exists protect_guided_order on public.course_modules;
create trigger protect_guided_order before update of sort_order, course_id on public.course_modules
for each row execute function public.protect_guided_order('module');
drop trigger if exists protect_guided_order on public.lessons;
create trigger protect_guided_order before update of sort_order, module_id on public.lessons
for each row execute function public.protect_guided_order('lesson');
