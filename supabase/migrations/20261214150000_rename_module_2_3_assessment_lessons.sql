-- Purpose
--   Rename the Module 2 and Module 3 assessment lessons so their titles no
--   longer mention projects. Projects are displayed as separate cards.
--   Nothing else changes: ids, order, content, questions, progress and
--   enrollments are untouched.
--
-- Idempotency
--   Each UPDATE only matches the old title. Re-running is a no-op.
--
-- Verification query
--   select m.sort_order as module, l.sort_order as lesson, l.title
--     from public.lessons l
--     join public.course_modules m on m.id = l.module_id
--    where m.course_id = 'f7b751ab-1b73-4db8-bcf2-8fa16812de07'
--      and ((m.sort_order = 2 and l.sort_order = 5)
--        or (m.sort_order = 3 and l.sort_order = 8))
--    order by m.sort_order;
--   -- Expect: 2/5 = Module 2 Assessment, 3/8 = Module 3 Assessment.
--
-- Rollback
--   update public.lessons l set title = 'Module 2 Assessment and Project'
--     from public.course_modules m where m.id = l.module_id
--     and m.sort_order = 2 and l.sort_order = 5 and l.title = 'Module 2 Assessment';
--   update public.lessons l set title = 'Assessment and Study Progress Tracker'
--     from public.course_modules m where m.id = l.module_id
--     and m.sort_order = 3 and l.sort_order = 8 and l.title = 'Module 3 Assessment';

do $$
declare
  v_course_id uuid := 'f7b751ab-1b73-4db8-bcf2-8fa16812de07';
  v_title text;
begin
  select l.title into v_title
  from public.lessons l
  join public.course_modules m on m.id = l.module_id
  where m.course_id = v_course_id and m.sort_order = 2 and l.sort_order = 5;
  if v_title is null then
    raise exception 'Module 2 lesson 5 not found';
  end if;
  if v_title not in ('Module 2 Assessment and Project', 'Module 2 Assessment') then
    raise exception 'Unexpected Module 2 lesson 5 title: %', v_title;
  end if;

  select l.title into v_title
  from public.lessons l
  join public.course_modules m on m.id = l.module_id
  where m.course_id = v_course_id and m.sort_order = 3 and l.sort_order = 8;
  if v_title is null then
    raise exception 'Module 3 lesson 8 not found';
  end if;
  if v_title not in ('Assessment and Study Progress Tracker', 'Module 3 Assessment') then
    raise exception 'Unexpected Module 3 lesson 8 title: %', v_title;
  end if;

  update public.lessons l
  set title = 'Module 2 Assessment'
  from public.course_modules m
  where m.id = l.module_id
    and m.course_id = v_course_id
    and m.sort_order = 2
    and l.sort_order = 5
    and l.title = 'Module 2 Assessment and Project';

  update public.lessons l
  set title = 'Module 3 Assessment'
  from public.course_modules m
  where m.id = l.module_id
    and m.course_id = v_course_id
    and m.sort_order = 3
    and l.sort_order = 8
    and l.title = 'Assessment and Study Progress Tracker';
end $$;
