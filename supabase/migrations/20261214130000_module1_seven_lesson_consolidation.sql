-- Purpose
--   Consolidate Module 1 from ten lessons into seven learning lessons while
--   preserving every original lesson row, all student progress, all
--   enrolments and the Module 1 project.
--
-- Strategy
--   * The original rows 1-9 are MOVED to sort_order 101-109 and unpublished.
--     Their ids, titles, content and lesson_progress rows are untouched, so
--     historical progress stays intact and auditable.
--   * Seven new rows are inserted at sort_order 1-7 with the merged titles.
--   * Row 10 stays published as the Module 1 project lesson.
--   * A merged lesson is marked complete for a student ONLY when that student
--     completed every source lesson listed in the mapping. Otherwise the
--     historical row remains and the student completes the new experience.
--
-- Idempotency
--   The DO block returns early when the seven new lesson rows already exist.
--   No statement deletes a lesson or a progress row.
--
-- Verification query (run after applying)
--   select sort_order, title, is_published
--     from public.lessons
--    where module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid
--    order by sort_order;
--   -- Expect: 1-7 new titles published, 10 project published,
--   --         101-109 original titles unpublished.
--   select count(*) as module1_progress_rows
--     from public.lesson_progress lp
--     join public.lessons l on l.id = lp.lesson_id
--    where l.module_id = '07389392-88ec-432f-bfc9-e5fad30fe91b'::uuid;
--   -- Expect: at least the pre-migration count (original rows are kept).
--
-- Rollback (manual, only with explicit approval and a fresh backup)
--   1. delete from public.lessons where module_id = '...' and sort_order between 1 and 7;
--      -- Cascades to progress rows created for the new lessons.
--   2. update public.lessons set sort_order = sort_order - 100, is_published = true
--       where module_id = '...' and sort_order between 101 and 109;
--   3. update public.lessons set title = 'Python Syntax and Indentation'
--       where module_id = '...' and sort_order = 10;
--   4. Restore anything else from public.module1_consolidation_backup_20261214.
--   Deleting the new lessons also deletes mapped progress. Export first.

do $$
declare
  v_course_id uuid := 'f7b751ab-1b73-4db8-bcf2-8fa16812de07';
  v_module_id uuid := '07389392-88ec-432f-bfc9-e5fad30fe91b';
  v_existing int;
  v_old int;
  v_moved int;
  v_mapped int;
begin
  select count(*) into v_existing
  from public.lessons
  where module_id = v_module_id
    and sort_order between 1 and 7
    and title in (
      'Understanding Programming and Algorithms',
      'Introduction to Python and Its Applications',
      'Installing and Running Python',
      'Print, Comments and Clean Output',
      'Variables, Values and Comparisons',
      'Indentation, Decisions and Errors',
      'Putting It All Together'
    );
  if v_existing = 7 then
    raise notice 'Module 1 consolidation already applied; nothing to do.';
    return;
  end if;

  -- A previous run may have moved rows but failed before inserting the new
  -- ones. Stop and let a human inspect instead of guessing.
  select count(*) into v_moved
  from public.lessons
  where module_id = v_module_id and sort_order between 101 and 109;
  if v_moved > 0 then
    raise exception 'Partial consolidation detected: % lesson rows already sit at sort_order 101-109. Inspect the database and the backup table before continuing.', v_moved;
  end if;

  select count(*) into v_old
  from public.lessons
  where module_id = v_module_id and sort_order between 1 and 10;
  if v_old <> 10 then
    raise exception 'Expected 10 original Module 1 lessons, found %', v_old;
  end if;
  -- Exact per-row titles observed in the live EduNexa project on 2026-12-14.
  -- Any drift stops the migration instead of merging the wrong rows.
  if exists (
    select 1
    from (values
      (1, 'Introduction to Programming'),
      (2, 'Introduction to Python'),
      (3, 'Real-World Applications of Python'),
      (4, 'Python vs Other Programming Languages'),
      (5, 'Installing Python'),
      (6, 'Setting Up VS Code for Python'),
      (7, 'Writing Your First Python Program'),
      (8, 'Understanding the `print()` Function'),
      (9, 'Comments in Python'),
      (10, 'Python Syntax and Indentation')
    ) as expected(sort_order, title)
    left join public.lessons l
      on l.module_id = v_module_id and l.sort_order = expected.sort_order
    where l.id is null or l.title <> expected.title
  ) then
    raise exception 'Unexpected Module 1 lesson titles; refusing to consolidate';
  end if;

  create table if not exists public.module1_consolidation_backup_20261214 (
    kind text not null,
    payload jsonb not null,
    backed_up_at timestamptz not null default now()
  );

  -- The backup holds lesson content and student progress JSON. It must not be
  -- reachable through the API: RLS with no policies, and no anon/authenticated grants.
  alter table public.module1_consolidation_backup_20261214 enable row level security;
  revoke all on public.module1_consolidation_backup_20261214 from anon, authenticated, public;

  insert into public.module1_consolidation_backup_20261214 (kind, payload)
  select 'lesson', to_jsonb(l)
  from public.lessons l
  where l.module_id = v_module_id
    and not exists (
      select 1 from public.module1_consolidation_backup_20261214 b
      where b.kind = 'lesson' and b.payload->>'id' = l.id::text
    );

  insert into public.module1_consolidation_backup_20261214 (kind, payload)
  select 'progress', to_jsonb(lp)
  from public.lesson_progress lp
  join public.lessons l on l.id = lp.lesson_id
  where l.module_id = v_module_id
    and not exists (
      select 1 from public.module1_consolidation_backup_20261214 b
      where b.kind = 'progress' and b.payload->>'id' = lp.id::text
    );

  create temp table module1_old_lessons on commit drop as
  select id, sort_order, title
  from public.lessons
  where module_id = v_module_id and sort_order between 1 and 10;

  -- Keep the original rows and their progress, just out of the student path.
  update public.lessons
  set sort_order = sort_order + 100, is_published = false
  where module_id = v_module_id and sort_order between 1 and 9;

  update public.lessons
  set title = 'Module 1 Project: Personal Introduction Generator'
  where module_id = v_module_id and sort_order = 10;

  insert into public.lessons (module_id, title, content, sort_order, is_published)
  values
    (v_module_id, 'Understanding Programming and Algorithms', E'# Understanding Programming and Algorithms\n\nThis lesson is delivered by the EduNexa guided Python player. It combines the original Module 1 material into one focused session with reading, knowledge checks, practice, hints and worked solutions.\n', 1, true),
    (v_module_id, 'Introduction to Python and Its Applications', E'# Introduction to Python and Its Applications\n\nThis lesson is delivered by the EduNexa guided Python player. It combines the original Module 1 material into one focused session with reading, knowledge checks, practice, hints and worked solutions.\n', 2, true),
    (v_module_id, 'Installing and Running Python', E'# Installing and Running Python\n\nThis lesson is delivered by the EduNexa guided Python player. It combines the original Module 1 material into one focused session with reading, knowledge checks, practice, hints and worked solutions.\n', 3, true),
    (v_module_id, 'Print, Comments and Clean Output', E'# Print, Comments and Clean Output\n\nThis lesson is delivered by the EduNexa guided Python player. It combines the original Module 1 material into one focused session with reading, knowledge checks, practice, hints and worked solutions.\n', 4, true),
    (v_module_id, 'Variables, Values and Comparisons', E'# Variables, Values and Comparisons\n\nThis lesson is delivered by the EduNexa guided Python player. It combines the original Module 1 material into one focused session with reading, knowledge checks, practice, hints and worked solutions.\n', 5, true),
    (v_module_id, 'Indentation, Decisions and Errors', E'# Indentation, Decisions and Errors\n\nThis lesson is delivered by the EduNexa guided Python player. It combines the original Module 1 material into one focused session with reading, knowledge checks, practice, hints and worked solutions.\n', 6, true),
    (v_module_id, 'Putting It All Together', E'# Putting It All Together\n\nThis lesson is delivered by the EduNexa guided Python player. It combines the original Module 1 material into one focused session with reading, knowledge checks, practice, hints and worked solutions.\n', 7, true);

  -- Mapping (target sort order -> source sort order). A target is credited
  -- only when the student completed EVERY source lesson for that target.
  -- Lesson 10 contained both the variables and the indentation material in
  -- full, so completing it can credit both split lessons; no progress row is
  -- removed or overwritten.
  with mapping(target_sort, source_sort) as (
    values
      (1, 1),
      (2, 2), (2, 3), (2, 4),
      (3, 5), (3, 6), (3, 7),
      (4, 8), (4, 9),
      (5, 8), (5, 10),
      (6, 10)
  ),
  required as (
    select target_sort, count(*) as needed from mapping group by target_sort
  ),
  earned as (
    select m.target_sort, lp.student_id,
           count(distinct m.source_sort) as done,
           max(lp.completed_at) as completed_at
    from mapping m
    join module1_old_lessons old on old.sort_order = m.source_sort
    join public.lesson_progress lp on lp.lesson_id = old.id
    group by m.target_sort, lp.student_id
  )
  insert into public.lesson_progress (student_id, lesson_id, completed_at)
  select earned.student_id, target.id, earned.completed_at
  from earned
  join required on required.target_sort = earned.target_sort
                and earned.done = required.needed
  join public.lessons target
    on target.module_id = v_module_id and target.sort_order = earned.target_sort
  on conflict (student_id, lesson_id) do nothing;

  get diagnostics v_mapped = row_count;
  raise notice 'Module 1 consolidated: 7 new lessons, 9 original lessons preserved at 101-109, % progress rows credited.', v_mapped;
end $$;
