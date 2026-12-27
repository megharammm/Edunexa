-- =====================================================================
-- Python Intermediate - staging registration (Revision 9, final)
-- Target: Supabase staging xdamlrvffgywbxwhacsv ONLY.
-- Never run against production yloagrmcpgpaxeohinzh.
-- Generated from the authored Intermediate lessons; see
-- docs/python-intermediate-staging-registration-plan.md section 17.
-- Does not publish or approve the course.
-- =====================================================================
begin;

select set_config('edunexa.target_project', 'xdamlrvffgywbxwhacsv', true);

do $$
begin
  if current_setting('edunexa.target_project', true)
       is distinct from 'xdamlrvffgywbxwhacsv' then
    raise exception 'Refusing to run outside the declared staging target';
  end if;
end $$;

-- 1. Course: create only when absent; never overwrite an existing row.
insert into public.courses
  (id, title, slug, description, programming_language, level,
   price_inr, is_published, price_approved)
values
  ('38e9a3bc-214b-57cb-82d9-4890bf8ad141',
   'Python Programming - Intermediate',
   'python-programming-intermediate',
   'Structure Python programs with modules, exceptions, files, classes, iterators, generators, and focused automated tests.',
   'Python', 'Intermediate', 0, false, false)
on conflict (slug) do nothing;

do $$
declare
  c public.courses%rowtype;
begin
  select * into c from public.courses where slug = 'python-programming-intermediate';
  if not found then
    raise exception 'Intermediate course row is missing after insert';
  end if;
  if c.id is distinct from '38e9a3bc-214b-57cb-82d9-4890bf8ad141'::uuid then
    raise exception 'Existing course row has UUID % but the plan expects 38e9a3bc-214b-57cb-82d9-4890bf8ad141; manual review required', c.id;
  end if;
  if c.title <> 'Python Programming - Intermediate'
     or c.programming_language <> 'Python'
     or c.level <> 'Intermediate' then
    raise exception 'Existing course row differs from the plan: title=%, language=%, level=%',
      c.title, c.programming_language, c.level;
  end if;
  if c.price_inr <> 0 or c.is_published or c.price_approved then
    raise exception 'Refusing to overwrite: expected price 0 / unpublished / unapproved, got price=% / published=% / approved=%',
      c.price_inr, c.is_published, c.price_approved;
  end if;
end $$;

-- 2. Six module records with authored titles and planned UUIDs.
do $$
declare
  v_course uuid;
  v_module uuid;
  v_title text;
  r record;
begin
  select id into v_course from public.courses where slug = 'python-programming-intermediate';

  for r in
    select * from (values
      (1, '5a22ac16-bc80-5968-9bdd-20cdeede33f2'::uuid, 'Advanced Functions and Functional Programming', 'Modules, Exceptions, and Files'),
      (2, '7963a469-ffdf-573a-bcd4-528d7a706f90'::uuid, 'Object-Oriented Programming', 'Classes and Object Modeling'),
      (3, '7f29c706-f4bf-5297-8a31-22866229a382'::uuid, 'File Handling and Exception Handling', 'Iteration and Testing'),
      (4, 'e94b8e15-fb63-5cbf-96dc-532916519ea2'::uuid, 'Modules and Packages', null),
      (5, 'cdabb3a0-a0f9-5ee9-909d-32c9710423a1'::uuid, 'Data Structures and Algorithms', null),
      (6, '1ceda698-78bc-5018-8ceb-3e4d2d235f83'::uuid, 'Databases and SQL', null)
    ) as t(sort_order, planned_id, new_title, seed_title)
  loop
    select id, title into v_module, v_title
    from public.course_modules
    where course_id = v_course and sort_order = r.sort_order;

    if v_module is null then
      insert into public.course_modules (id, course_id, title, description, sort_order)
      values (r.planned_id, v_course, r.new_title, '', r.sort_order);
    else
      if v_module is distinct from r.planned_id then
        raise exception 'Module % exists with UUID % but the plan expects %; manual review required',
          r.sort_order, v_module, r.planned_id;
      end if;
      if v_title is null
         or (r.seed_title is not null and v_title not in (r.new_title, r.seed_title))
         or (r.seed_title is null and v_title is distinct from r.new_title) then
        raise exception 'Module % has unexpected title %; refusing to overwrite',
          r.sort_order, v_title;
      end if;
      update public.course_modules
      set title = r.new_title
      where id = v_module and title <> r.new_title;
    end if;
  end loop;
end $$;

-- Module 1 lessons (7)
do $$
declare
  -- FILL FROM PREFLIGHT for modules 1-3 only; must stay null for modules 4-6.
  v_placeholder_1_id uuid := null;
  v_placeholder_2_id uuid := null;
  v_placeholder_1_title text := null;
  v_placeholder_2_title text := null;
  v_course uuid;
  v_module uuid;
  v_existing int;
  v_mismatch int;
  v_in_range int;
  v_unexpected int;
  v_progress int;
  v_state int;
  v_archived int;
  v_active int;
  v_high int;
begin
  select id into v_course from public.courses where slug = 'python-programming-intermediate';
  select id into v_module from public.course_modules
  where course_id = v_course and sort_order = 1;
  if v_module is null then
    raise exception 'Module 1 is missing; cannot register lessons';
  end if;

  -- 3a. Idempotency: all 7 UUIDs exist -> verify full Module 1 state.
  select count(*) into v_existing
  from public.lessons
  where module_id = v_module
    and id in (
      '7874b027-be54-5f42-af22-7653132cd815',
      '9105d0ca-a624-5c46-9f41-6f696b4ba245',
      '24650545-e864-56e7-bd38-bb3960bc0bd1',
      '9cecf985-5794-5ae6-b01d-c4c2ecc0aa0b',
      '33042d50-acad-57f7-bad6-1c13d0ff54d7',
      '2dcd2386-d3d4-56c1-bd8a-2a52a67d8438',
      '16eb6087-69a5-5e04-bb29-b91423b2c0a3'
    );

  if v_existing = 7 then
    select count(*) into v_mismatch
    from public.lessons l
    join (values
      ('7874b027-be54-5f42-af22-7653132cd815'::uuid, 1, 'Functions Are Values'),
      ('9105d0ca-a624-5c46-9f41-6f696b4ba245'::uuid, 2, 'Flexible Signatures'),
      ('24650545-e864-56e7-bd38-bb3960bc0bd1'::uuid, 3, 'Lambdas and Functional Tools'),
      ('9cecf985-5794-5ae6-b01d-c4c2ecc0aa0b'::uuid, 4, 'Decorators'),
      ('33042d50-acad-57f7-bad6-1c13d0ff54d7'::uuid, 5, 'Recursion'),
      ('2dcd2386-d3d4-56c1-bd8a-2a52a67d8438'::uuid, 6, 'Generators and Lazy Pipelines'),
      ('16eb6087-69a5-5e04-bb29-b91423b2c0a3'::uuid, 7, 'Module 1 Assessment')
    ) as e(id, sort_order, title) on e.id = l.id
    where l.module_id is distinct from v_module
       or l.sort_order is distinct from e.sort_order
       or l.title is distinct from e.title
       or l.is_published is distinct from false
       or l.content is distinct from '';
    if v_mismatch <> 0 then
      raise exception 'Module 1: authored UUIDs exist but % row(s) have the wrong module, order, title, publication flag or content; manual review required', v_mismatch;
    end if;

    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 7
      and id not in (
      '7874b027-be54-5f42-af22-7653132cd815',
      '9105d0ca-a624-5c46-9f41-6f696b4ba245',
      '24650545-e864-56e7-bd38-bb3960bc0bd1',
      '9cecf985-5794-5ae6-b01d-c4c2ecc0aa0b',
      '33042d50-acad-57f7-bad6-1c13d0ff54d7',
      '2dcd2386-d3d4-56c1-bd8a-2a52a67d8438',
      '16eb6087-69a5-5e04-bb29-b91423b2c0a3'
      );
    if v_unexpected <> 0 then
      raise exception 'Module 1 has % unexpected lesson(s) in active sorts; manual review required', v_unexpected;
    end if;

    if (v_placeholder_1_id is null) <> (v_placeholder_2_id is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_1_title is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_2_title is null) then
      raise exception 'Module 1 placeholder inputs are incomplete: supply both ids and both titles, or none; manual review required';
    end if;

    select count(*) into v_high
    from public.lessons where module_id = v_module and sort_order >= 100;
    if v_placeholder_1_id is null then
      if v_high <> 0 then
        raise exception 'Module 1 has % archived row(s) but no preflight placeholder ids were supplied; manual review required', v_high;
      end if;
    else
      if v_high <> 2 then
        raise exception 'Module 1: expected exactly 2 archived placeholders, found %; manual review required', v_high;
      end if;
      select count(*) into v_mismatch
      from public.lessons
      where module_id = v_module
        and sort_order between 101 and 106
        and (
          (id = v_placeholder_1_id
            and title is not distinct from v_placeholder_1_title
            and is_published is not distinct from false)
          or (id = v_placeholder_2_id
            and title is not distinct from v_placeholder_2_title
            and is_published is not distinct from false)
        );
      if v_mismatch <> 2 then
        raise exception 'Module 1: archived placeholders are inconsistent with preflight (% of 2 match); manual review required', v_mismatch;
      end if;
      select count(distinct sort_order) into v_mismatch
      from public.lessons
      where module_id = v_module
        and id in (v_placeholder_1_id, v_placeholder_2_id)
        and sort_order between 101 and 106;
      if v_mismatch <> 2 then
        raise exception 'Module 1: archived placeholders have duplicate or invalid sort orders; manual review required';
      end if;
    end if;

    return;
  end if;

  -- 3b. Partial or misplaced registration -> stop.
  select count(*) into v_unexpected
  from public.lessons
  where id in (
      '7874b027-be54-5f42-af22-7653132cd815',
      '9105d0ca-a624-5c46-9f41-6f696b4ba245',
      '24650545-e864-56e7-bd38-bb3960bc0bd1',
      '9cecf985-5794-5ae6-b01d-c4c2ecc0aa0b',
      '33042d50-acad-57f7-bad6-1c13d0ff54d7',
      '2dcd2386-d3d4-56c1-bd8a-2a52a67d8438',
      '16eb6087-69a5-5e04-bb29-b91423b2c0a3'
    )
    and module_id is distinct from v_module;
  if v_existing <> 0 or v_unexpected <> 0 then
    raise exception 'Module 1: partial or misplaced registration: % of 7 UUIDs in module, % elsewhere; manual review required',
      v_existing, v_unexpected;
  end if;

  -- 3c. Inspect what currently occupies active sort orders.
  select count(*) into v_in_range
  from public.lessons
  where module_id = v_module and sort_order between 1 and 7;

  if v_in_range = 0 then
    if v_placeholder_1_id is not null or v_placeholder_2_id is not null then
      raise exception 'Module 1: placeholder ids were supplied but no lesson exists at active sorts; re-run preflight';
    end if;
  elsif v_in_range = 2 then
    if v_placeholder_1_id is null or v_placeholder_2_id is null
       or v_placeholder_1_title is null or v_placeholder_2_title is null then
      raise exception 'Module 1: two lessons occupy active sorts; fill their exact ids and titles from preflight before running';
    end if;
    if v_placeholder_1_id = v_placeholder_2_id then
      raise exception 'Module 1: placeholder ids must be distinct';
    end if;
    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 7
      and not (
        (id = v_placeholder_1_id and title = v_placeholder_1_title)
        or (id = v_placeholder_2_id and title = v_placeholder_2_title)
      );
    if v_unexpected <> 0 then
      raise exception 'Module 1: unexpected lesson(s) in active sorts; aborting for manual review';
    end if;
  else
    raise exception 'Module 1: expected 0 or 2 lessons in active sorts, found %; manual review required', v_in_range;
  end if;

  -- 3d. Progress and learning_state safety before archiving anything.
  select count(*) into v_progress
  from public.lesson_progress
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  select count(*) into v_state
  from public.learning_state
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  if v_progress <> 0 or v_state <> 0 then
    raise exception 'Module 1: refusing to archive: % lesson_progress and % learning_state row(s) reference the placeholders; export and get owner approval first',
      v_progress, v_state;
  end if;

  -- 3e. Reserved archive range must be free.
  select count(*) into v_high
  from public.lessons where module_id = v_module and sort_order >= 100;
  if v_high <> 0 then
    raise exception 'Module 1 already has % row(s) at sort_order >= 100; resolve manually', v_high;
  end if;

  -- 3f. Archive exactly the two preflight-verified placeholders (modules 1-3).
  if v_in_range = 2 then
    select count(distinct sort_order) into v_mismatch
    from public.lessons
    where module_id = v_module
      and id in (v_placeholder_1_id, v_placeholder_2_id)
      and sort_order between 1 and 7;
    if v_mismatch <> 2 then
      raise exception 'Module 1: active placeholders have duplicate or invalid sort orders; rolling back';
    end if;
    update public.lessons
    set sort_order = sort_order + 100,
        is_published = false
    where id in (v_placeholder_1_id, v_placeholder_2_id);
    get diagnostics v_archived = row_count;
    if v_archived <> 2 then
      raise exception 'Module 1: expected to archive 2 placeholders, archived %; rolling back', v_archived;
    end if;
  else
    v_archived := 0;
  end if;

  -- 3g. Active sorts must now be empty before inserting.
  select count(*) into v_unexpected
  from public.lessons
  where module_id = v_module and sort_order between 1 and 7;
  if v_unexpected <> 0 then
    raise exception 'Module 1: active sorts are not empty after archiving (% rows); rolling back', v_unexpected;
  end if;

  -- 3h. Insert the authored lessons for module 1.
  insert into public.lessons (id, module_id, title, content, sort_order, is_published)
  values
    ('7874b027-be54-5f42-af22-7653132cd815', v_module, 'Functions Are Values', '', 1, false),
    ('9105d0ca-a624-5c46-9f41-6f696b4ba245', v_module, 'Flexible Signatures', '', 2, false),
    ('24650545-e864-56e7-bd38-bb3960bc0bd1', v_module, 'Lambdas and Functional Tools', '', 3, false),
    ('9cecf985-5794-5ae6-b01d-c4c2ecc0aa0b', v_module, 'Decorators', '', 4, false),
    ('33042d50-acad-57f7-bad6-1c13d0ff54d7', v_module, 'Recursion', '', 5, false),
    ('2dcd2386-d3d4-56c1-bd8a-2a52a67d8438', v_module, 'Generators and Lazy Pipelines', '', 6, false),
    ('16eb6087-69a5-5e04-bb29-b91423b2c0a3', v_module, 'Module 1 Assessment', '', 7, false);

  -- 3i. Verify the inserted shape immediately.
  select count(*) into v_active
  from public.lessons l
  join (values
      ('7874b027-be54-5f42-af22-7653132cd815'::uuid, 1, 'Functions Are Values'),
      ('9105d0ca-a624-5c46-9f41-6f696b4ba245'::uuid, 2, 'Flexible Signatures'),
      ('24650545-e864-56e7-bd38-bb3960bc0bd1'::uuid, 3, 'Lambdas and Functional Tools'),
      ('9cecf985-5794-5ae6-b01d-c4c2ecc0aa0b'::uuid, 4, 'Decorators'),
      ('33042d50-acad-57f7-bad6-1c13d0ff54d7'::uuid, 5, 'Recursion'),
      ('2dcd2386-d3d4-56c1-bd8a-2a52a67d8438'::uuid, 6, 'Generators and Lazy Pipelines'),
      ('16eb6087-69a5-5e04-bb29-b91423b2c0a3'::uuid, 7, 'Module 1 Assessment')
  ) as e(id, sort_order, title) on e.id = l.id
  where l.module_id = v_module
    and l.sort_order is not distinct from e.sort_order
    and l.title is not distinct from e.title
    and l.is_published is not distinct from false
    and l.content is not distinct from '';
  if v_active <> 7 then
    raise exception 'Module 1: registration incomplete or wrong: % of 7 authored lessons match; rolling back', v_active;
  end if;

  raise notice 'Module 1: archived % placeholder lesson(s); registered 7 authored lessons', v_archived;
end $$;


-- Module 2 lessons (6)
do $$
declare
  -- FILL FROM PREFLIGHT for modules 1-3 only; must stay null for modules 4-6.
  v_placeholder_1_id uuid := null;
  v_placeholder_2_id uuid := null;
  v_placeholder_1_title text := null;
  v_placeholder_2_title text := null;
  v_course uuid;
  v_module uuid;
  v_existing int;
  v_mismatch int;
  v_in_range int;
  v_unexpected int;
  v_progress int;
  v_state int;
  v_archived int;
  v_active int;
  v_high int;
begin
  select id into v_course from public.courses where slug = 'python-programming-intermediate';
  select id into v_module from public.course_modules
  where course_id = v_course and sort_order = 2;
  if v_module is null then
    raise exception 'Module 2 is missing; cannot register lessons';
  end if;

  -- 3a. Idempotency: all 6 UUIDs exist -> verify full Module 2 state.
  select count(*) into v_existing
  from public.lessons
  where module_id = v_module
    and id in (
      '98cf43ed-fb97-5b5d-9d4f-3d18a89391ea',
      '6000aa16-5f46-57d2-a37b-bf430c2fc652',
      '0c178315-6031-5e0f-936b-4ad49f519c6b',
      '218a32e0-0b9d-558e-9a00-d1f0e0b95a69',
      '565cc95d-e6e7-55c8-b8e4-4fdb4bdb5b13',
      'df63dfe8-847e-5888-a68e-803805407ee1'
    );

  if v_existing = 6 then
    select count(*) into v_mismatch
    from public.lessons l
    join (values
      ('98cf43ed-fb97-5b5d-9d4f-3d18a89391ea'::uuid, 1, 'Classes and Objects'),
      ('6000aa16-5f46-57d2-a37b-bf430c2fc652'::uuid, 2, 'Methods, Class Attributes and Properties'),
      ('0c178315-6031-5e0f-936b-4ad49f519c6b'::uuid, 3, 'Dunder Methods'),
      ('218a32e0-0b9d-558e-9a00-d1f0e0b95a69'::uuid, 4, 'Inheritance and Polymorphism'),
      ('565cc95d-e6e7-55c8-b8e4-4fdb4bdb5b13'::uuid, 5, 'Composition and Dataclasses'),
      ('df63dfe8-847e-5888-a68e-803805407ee1'::uuid, 6, 'Module 2 Assessment')
    ) as e(id, sort_order, title) on e.id = l.id
    where l.module_id is distinct from v_module
       or l.sort_order is distinct from e.sort_order
       or l.title is distinct from e.title
       or l.is_published is distinct from false
       or l.content is distinct from '';
    if v_mismatch <> 0 then
      raise exception 'Module 2: authored UUIDs exist but % row(s) have the wrong module, order, title, publication flag or content; manual review required', v_mismatch;
    end if;

    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 6
      and id not in (
      '98cf43ed-fb97-5b5d-9d4f-3d18a89391ea',
      '6000aa16-5f46-57d2-a37b-bf430c2fc652',
      '0c178315-6031-5e0f-936b-4ad49f519c6b',
      '218a32e0-0b9d-558e-9a00-d1f0e0b95a69',
      '565cc95d-e6e7-55c8-b8e4-4fdb4bdb5b13',
      'df63dfe8-847e-5888-a68e-803805407ee1'
      );
    if v_unexpected <> 0 then
      raise exception 'Module 2 has % unexpected lesson(s) in active sorts; manual review required', v_unexpected;
    end if;

    if (v_placeholder_1_id is null) <> (v_placeholder_2_id is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_1_title is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_2_title is null) then
      raise exception 'Module 2 placeholder inputs are incomplete: supply both ids and both titles, or none; manual review required';
    end if;

    select count(*) into v_high
    from public.lessons where module_id = v_module and sort_order >= 100;
    if v_placeholder_1_id is null then
      if v_high <> 0 then
        raise exception 'Module 2 has % archived row(s) but no preflight placeholder ids were supplied; manual review required', v_high;
      end if;
    else
      if v_high <> 2 then
        raise exception 'Module 2: expected exactly 2 archived placeholders, found %; manual review required', v_high;
      end if;
      select count(*) into v_mismatch
      from public.lessons
      where module_id = v_module
        and sort_order between 101 and 106
        and (
          (id = v_placeholder_1_id
            and title is not distinct from v_placeholder_1_title
            and is_published is not distinct from false)
          or (id = v_placeholder_2_id
            and title is not distinct from v_placeholder_2_title
            and is_published is not distinct from false)
        );
      if v_mismatch <> 2 then
        raise exception 'Module 2: archived placeholders are inconsistent with preflight (% of 2 match); manual review required', v_mismatch;
      end if;
      select count(distinct sort_order) into v_mismatch
      from public.lessons
      where module_id = v_module
        and id in (v_placeholder_1_id, v_placeholder_2_id)
        and sort_order between 101 and 106;
      if v_mismatch <> 2 then
        raise exception 'Module 2: archived placeholders have duplicate or invalid sort orders; manual review required';
      end if;
    end if;

    return;
  end if;

  -- 3b. Partial or misplaced registration -> stop.
  select count(*) into v_unexpected
  from public.lessons
  where id in (
      '98cf43ed-fb97-5b5d-9d4f-3d18a89391ea',
      '6000aa16-5f46-57d2-a37b-bf430c2fc652',
      '0c178315-6031-5e0f-936b-4ad49f519c6b',
      '218a32e0-0b9d-558e-9a00-d1f0e0b95a69',
      '565cc95d-e6e7-55c8-b8e4-4fdb4bdb5b13',
      'df63dfe8-847e-5888-a68e-803805407ee1'
    )
    and module_id is distinct from v_module;
  if v_existing <> 0 or v_unexpected <> 0 then
    raise exception 'Module 2: partial or misplaced registration: % of 6 UUIDs in module, % elsewhere; manual review required',
      v_existing, v_unexpected;
  end if;

  -- 3c. Inspect what currently occupies active sort orders.
  select count(*) into v_in_range
  from public.lessons
  where module_id = v_module and sort_order between 1 and 6;

  if v_in_range = 0 then
    if v_placeholder_1_id is not null or v_placeholder_2_id is not null then
      raise exception 'Module 2: placeholder ids were supplied but no lesson exists at active sorts; re-run preflight';
    end if;
  elsif v_in_range = 2 then
    if v_placeholder_1_id is null or v_placeholder_2_id is null
       or v_placeholder_1_title is null or v_placeholder_2_title is null then
      raise exception 'Module 2: two lessons occupy active sorts; fill their exact ids and titles from preflight before running';
    end if;
    if v_placeholder_1_id = v_placeholder_2_id then
      raise exception 'Module 2: placeholder ids must be distinct';
    end if;
    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 6
      and not (
        (id = v_placeholder_1_id and title = v_placeholder_1_title)
        or (id = v_placeholder_2_id and title = v_placeholder_2_title)
      );
    if v_unexpected <> 0 then
      raise exception 'Module 2: unexpected lesson(s) in active sorts; aborting for manual review';
    end if;
  else
    raise exception 'Module 2: expected 0 or 2 lessons in active sorts, found %; manual review required', v_in_range;
  end if;

  -- 3d. Progress and learning_state safety before archiving anything.
  select count(*) into v_progress
  from public.lesson_progress
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  select count(*) into v_state
  from public.learning_state
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  if v_progress <> 0 or v_state <> 0 then
    raise exception 'Module 2: refusing to archive: % lesson_progress and % learning_state row(s) reference the placeholders; export and get owner approval first',
      v_progress, v_state;
  end if;

  -- 3e. Reserved archive range must be free.
  select count(*) into v_high
  from public.lessons where module_id = v_module and sort_order >= 100;
  if v_high <> 0 then
    raise exception 'Module 2 already has % row(s) at sort_order >= 100; resolve manually', v_high;
  end if;

  -- 3f. Archive exactly the two preflight-verified placeholders (modules 1-3).
  if v_in_range = 2 then
    select count(distinct sort_order) into v_mismatch
    from public.lessons
    where module_id = v_module
      and id in (v_placeholder_1_id, v_placeholder_2_id)
      and sort_order between 1 and 6;
    if v_mismatch <> 2 then
      raise exception 'Module 2: active placeholders have duplicate or invalid sort orders; rolling back';
    end if;
    update public.lessons
    set sort_order = sort_order + 100,
        is_published = false
    where id in (v_placeholder_1_id, v_placeholder_2_id);
    get diagnostics v_archived = row_count;
    if v_archived <> 2 then
      raise exception 'Module 2: expected to archive 2 placeholders, archived %; rolling back', v_archived;
    end if;
  else
    v_archived := 0;
  end if;

  -- 3g. Active sorts must now be empty before inserting.
  select count(*) into v_unexpected
  from public.lessons
  where module_id = v_module and sort_order between 1 and 6;
  if v_unexpected <> 0 then
    raise exception 'Module 2: active sorts are not empty after archiving (% rows); rolling back', v_unexpected;
  end if;

  -- 3h. Insert the authored lessons for module 2.
  insert into public.lessons (id, module_id, title, content, sort_order, is_published)
  values
    ('98cf43ed-fb97-5b5d-9d4f-3d18a89391ea', v_module, 'Classes and Objects', '', 1, false),
    ('6000aa16-5f46-57d2-a37b-bf430c2fc652', v_module, 'Methods, Class Attributes and Properties', '', 2, false),
    ('0c178315-6031-5e0f-936b-4ad49f519c6b', v_module, 'Dunder Methods', '', 3, false),
    ('218a32e0-0b9d-558e-9a00-d1f0e0b95a69', v_module, 'Inheritance and Polymorphism', '', 4, false),
    ('565cc95d-e6e7-55c8-b8e4-4fdb4bdb5b13', v_module, 'Composition and Dataclasses', '', 5, false),
    ('df63dfe8-847e-5888-a68e-803805407ee1', v_module, 'Module 2 Assessment', '', 6, false);

  -- 3i. Verify the inserted shape immediately.
  select count(*) into v_active
  from public.lessons l
  join (values
      ('98cf43ed-fb97-5b5d-9d4f-3d18a89391ea'::uuid, 1, 'Classes and Objects'),
      ('6000aa16-5f46-57d2-a37b-bf430c2fc652'::uuid, 2, 'Methods, Class Attributes and Properties'),
      ('0c178315-6031-5e0f-936b-4ad49f519c6b'::uuid, 3, 'Dunder Methods'),
      ('218a32e0-0b9d-558e-9a00-d1f0e0b95a69'::uuid, 4, 'Inheritance and Polymorphism'),
      ('565cc95d-e6e7-55c8-b8e4-4fdb4bdb5b13'::uuid, 5, 'Composition and Dataclasses'),
      ('df63dfe8-847e-5888-a68e-803805407ee1'::uuid, 6, 'Module 2 Assessment')
  ) as e(id, sort_order, title) on e.id = l.id
  where l.module_id = v_module
    and l.sort_order is not distinct from e.sort_order
    and l.title is not distinct from e.title
    and l.is_published is not distinct from false
    and l.content is not distinct from '';
  if v_active <> 6 then
    raise exception 'Module 2: registration incomplete or wrong: % of 6 authored lessons match; rolling back', v_active;
  end if;

  raise notice 'Module 2: archived % placeholder lesson(s); registered 6 authored lessons', v_archived;
end $$;


-- Module 3 lessons (6)
do $$
declare
  -- FILL FROM PREFLIGHT for modules 1-3 only; must stay null for modules 4-6.
  v_placeholder_1_id uuid := null;
  v_placeholder_2_id uuid := null;
  v_placeholder_1_title text := null;
  v_placeholder_2_title text := null;
  v_course uuid;
  v_module uuid;
  v_existing int;
  v_mismatch int;
  v_in_range int;
  v_unexpected int;
  v_progress int;
  v_state int;
  v_archived int;
  v_active int;
  v_high int;
begin
  select id into v_course from public.courses where slug = 'python-programming-intermediate';
  select id into v_module from public.course_modules
  where course_id = v_course and sort_order = 3;
  if v_module is null then
    raise exception 'Module 3 is missing; cannot register lessons';
  end if;

  -- 3a. Idempotency: all 6 UUIDs exist -> verify full Module 3 state.
  select count(*) into v_existing
  from public.lessons
  where module_id = v_module
    and id in (
      'ce8ac397-e498-5ff8-89ce-e36e9ecd087f',
      'e815fd09-284b-5c48-ad19-4da6c371d7e5',
      'e309ecb3-1312-525a-9383-530ae2147a09',
      '46fa50d9-5c60-55f2-86df-94d1a026f568',
      'b3067b41-8a94-581c-8c82-c6515453164a',
      '4bc60034-a601-5a1d-8811-555787129a7e'
    );

  if v_existing = 6 then
    select count(*) into v_mismatch
    from public.lessons l
    join (values
      ('ce8ac397-e498-5ff8-89ce-e36e9ecd087f'::uuid, 1, 'Reading and Writing Text Files'),
      ('e815fd09-284b-5c48-ad19-4da6c371d7e5'::uuid, 2, 'Paths, JSON and CSV'),
      ('e309ecb3-1312-525a-9383-530ae2147a09'::uuid, 3, 'Exceptions: try, except, else, finally'),
      ('46fa50d9-5c60-55f2-86df-94d1a026f568'::uuid, 4, 'Raising and Designing Custom Exceptions'),
      ('b3067b41-8a94-581c-8c82-c6515453164a'::uuid, 5, 'Writing Your Own Context Managers'),
      ('4bc60034-a601-5a1d-8811-555787129a7e'::uuid, 6, 'Module 3 Assessment')
    ) as e(id, sort_order, title) on e.id = l.id
    where l.module_id is distinct from v_module
       or l.sort_order is distinct from e.sort_order
       or l.title is distinct from e.title
       or l.is_published is distinct from false
       or l.content is distinct from '';
    if v_mismatch <> 0 then
      raise exception 'Module 3: authored UUIDs exist but % row(s) have the wrong module, order, title, publication flag or content; manual review required', v_mismatch;
    end if;

    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 6
      and id not in (
      'ce8ac397-e498-5ff8-89ce-e36e9ecd087f',
      'e815fd09-284b-5c48-ad19-4da6c371d7e5',
      'e309ecb3-1312-525a-9383-530ae2147a09',
      '46fa50d9-5c60-55f2-86df-94d1a026f568',
      'b3067b41-8a94-581c-8c82-c6515453164a',
      '4bc60034-a601-5a1d-8811-555787129a7e'
      );
    if v_unexpected <> 0 then
      raise exception 'Module 3 has % unexpected lesson(s) in active sorts; manual review required', v_unexpected;
    end if;

    if (v_placeholder_1_id is null) <> (v_placeholder_2_id is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_1_title is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_2_title is null) then
      raise exception 'Module 3 placeholder inputs are incomplete: supply both ids and both titles, or none; manual review required';
    end if;

    select count(*) into v_high
    from public.lessons where module_id = v_module and sort_order >= 100;
    if v_placeholder_1_id is null then
      if v_high <> 0 then
        raise exception 'Module 3 has % archived row(s) but no preflight placeholder ids were supplied; manual review required', v_high;
      end if;
    else
      if v_high <> 2 then
        raise exception 'Module 3: expected exactly 2 archived placeholders, found %; manual review required', v_high;
      end if;
      select count(*) into v_mismatch
      from public.lessons
      where module_id = v_module
        and sort_order between 101 and 106
        and (
          (id = v_placeholder_1_id
            and title is not distinct from v_placeholder_1_title
            and is_published is not distinct from false)
          or (id = v_placeholder_2_id
            and title is not distinct from v_placeholder_2_title
            and is_published is not distinct from false)
        );
      if v_mismatch <> 2 then
        raise exception 'Module 3: archived placeholders are inconsistent with preflight (% of 2 match); manual review required', v_mismatch;
      end if;
      select count(distinct sort_order) into v_mismatch
      from public.lessons
      where module_id = v_module
        and id in (v_placeholder_1_id, v_placeholder_2_id)
        and sort_order between 101 and 106;
      if v_mismatch <> 2 then
        raise exception 'Module 3: archived placeholders have duplicate or invalid sort orders; manual review required';
      end if;
    end if;

    return;
  end if;

  -- 3b. Partial or misplaced registration -> stop.
  select count(*) into v_unexpected
  from public.lessons
  where id in (
      'ce8ac397-e498-5ff8-89ce-e36e9ecd087f',
      'e815fd09-284b-5c48-ad19-4da6c371d7e5',
      'e309ecb3-1312-525a-9383-530ae2147a09',
      '46fa50d9-5c60-55f2-86df-94d1a026f568',
      'b3067b41-8a94-581c-8c82-c6515453164a',
      '4bc60034-a601-5a1d-8811-555787129a7e'
    )
    and module_id is distinct from v_module;
  if v_existing <> 0 or v_unexpected <> 0 then
    raise exception 'Module 3: partial or misplaced registration: % of 6 UUIDs in module, % elsewhere; manual review required',
      v_existing, v_unexpected;
  end if;

  -- 3c. Inspect what currently occupies active sort orders.
  select count(*) into v_in_range
  from public.lessons
  where module_id = v_module and sort_order between 1 and 6;

  if v_in_range = 0 then
    if v_placeholder_1_id is not null or v_placeholder_2_id is not null then
      raise exception 'Module 3: placeholder ids were supplied but no lesson exists at active sorts; re-run preflight';
    end if;
  elsif v_in_range = 2 then
    if v_placeholder_1_id is null or v_placeholder_2_id is null
       or v_placeholder_1_title is null or v_placeholder_2_title is null then
      raise exception 'Module 3: two lessons occupy active sorts; fill their exact ids and titles from preflight before running';
    end if;
    if v_placeholder_1_id = v_placeholder_2_id then
      raise exception 'Module 3: placeholder ids must be distinct';
    end if;
    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 6
      and not (
        (id = v_placeholder_1_id and title = v_placeholder_1_title)
        or (id = v_placeholder_2_id and title = v_placeholder_2_title)
      );
    if v_unexpected <> 0 then
      raise exception 'Module 3: unexpected lesson(s) in active sorts; aborting for manual review';
    end if;
  else
    raise exception 'Module 3: expected 0 or 2 lessons in active sorts, found %; manual review required', v_in_range;
  end if;

  -- 3d. Progress and learning_state safety before archiving anything.
  select count(*) into v_progress
  from public.lesson_progress
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  select count(*) into v_state
  from public.learning_state
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  if v_progress <> 0 or v_state <> 0 then
    raise exception 'Module 3: refusing to archive: % lesson_progress and % learning_state row(s) reference the placeholders; export and get owner approval first',
      v_progress, v_state;
  end if;

  -- 3e. Reserved archive range must be free.
  select count(*) into v_high
  from public.lessons where module_id = v_module and sort_order >= 100;
  if v_high <> 0 then
    raise exception 'Module 3 already has % row(s) at sort_order >= 100; resolve manually', v_high;
  end if;

  -- 3f. Archive exactly the two preflight-verified placeholders (modules 1-3).
  if v_in_range = 2 then
    select count(distinct sort_order) into v_mismatch
    from public.lessons
    where module_id = v_module
      and id in (v_placeholder_1_id, v_placeholder_2_id)
      and sort_order between 1 and 6;
    if v_mismatch <> 2 then
      raise exception 'Module 3: active placeholders have duplicate or invalid sort orders; rolling back';
    end if;
    update public.lessons
    set sort_order = sort_order + 100,
        is_published = false
    where id in (v_placeholder_1_id, v_placeholder_2_id);
    get diagnostics v_archived = row_count;
    if v_archived <> 2 then
      raise exception 'Module 3: expected to archive 2 placeholders, archived %; rolling back', v_archived;
    end if;
  else
    v_archived := 0;
  end if;

  -- 3g. Active sorts must now be empty before inserting.
  select count(*) into v_unexpected
  from public.lessons
  where module_id = v_module and sort_order between 1 and 6;
  if v_unexpected <> 0 then
    raise exception 'Module 3: active sorts are not empty after archiving (% rows); rolling back', v_unexpected;
  end if;

  -- 3h. Insert the authored lessons for module 3.
  insert into public.lessons (id, module_id, title, content, sort_order, is_published)
  values
    ('ce8ac397-e498-5ff8-89ce-e36e9ecd087f', v_module, 'Reading and Writing Text Files', '', 1, false),
    ('e815fd09-284b-5c48-ad19-4da6c371d7e5', v_module, 'Paths, JSON and CSV', '', 2, false),
    ('e309ecb3-1312-525a-9383-530ae2147a09', v_module, 'Exceptions: try, except, else, finally', '', 3, false),
    ('46fa50d9-5c60-55f2-86df-94d1a026f568', v_module, 'Raising and Designing Custom Exceptions', '', 4, false),
    ('b3067b41-8a94-581c-8c82-c6515453164a', v_module, 'Writing Your Own Context Managers', '', 5, false),
    ('4bc60034-a601-5a1d-8811-555787129a7e', v_module, 'Module 3 Assessment', '', 6, false);

  -- 3i. Verify the inserted shape immediately.
  select count(*) into v_active
  from public.lessons l
  join (values
      ('ce8ac397-e498-5ff8-89ce-e36e9ecd087f'::uuid, 1, 'Reading and Writing Text Files'),
      ('e815fd09-284b-5c48-ad19-4da6c371d7e5'::uuid, 2, 'Paths, JSON and CSV'),
      ('e309ecb3-1312-525a-9383-530ae2147a09'::uuid, 3, 'Exceptions: try, except, else, finally'),
      ('46fa50d9-5c60-55f2-86df-94d1a026f568'::uuid, 4, 'Raising and Designing Custom Exceptions'),
      ('b3067b41-8a94-581c-8c82-c6515453164a'::uuid, 5, 'Writing Your Own Context Managers'),
      ('4bc60034-a601-5a1d-8811-555787129a7e'::uuid, 6, 'Module 3 Assessment')
  ) as e(id, sort_order, title) on e.id = l.id
  where l.module_id = v_module
    and l.sort_order is not distinct from e.sort_order
    and l.title is not distinct from e.title
    and l.is_published is not distinct from false
    and l.content is not distinct from '';
  if v_active <> 6 then
    raise exception 'Module 3: registration incomplete or wrong: % of 6 authored lessons match; rolling back', v_active;
  end if;

  raise notice 'Module 3: archived % placeholder lesson(s); registered 6 authored lessons', v_archived;
end $$;


-- Module 4 lessons (5)
do $$
declare
  -- FILL FROM PREFLIGHT for modules 1-3 only; must stay null for modules 4-6.
  v_placeholder_1_id uuid := null;
  v_placeholder_2_id uuid := null;
  v_placeholder_1_title text := null;
  v_placeholder_2_title text := null;
  v_course uuid;
  v_module uuid;
  v_existing int;
  v_mismatch int;
  v_in_range int;
  v_unexpected int;
  v_progress int;
  v_state int;
  v_archived int;
  v_active int;
  v_high int;
begin
  select id into v_course from public.courses where slug = 'python-programming-intermediate';
  select id into v_module from public.course_modules
  where course_id = v_course and sort_order = 4;
  if v_module is null then
    raise exception 'Module 4 is missing; cannot register lessons';
  end if;

  -- 3a. Idempotency: all 5 UUIDs exist -> verify full Module 4 state.
  select count(*) into v_existing
  from public.lessons
  where module_id = v_module
    and id in (
      'e7809b2d-fe9a-58db-a2d9-e732e32509d9',
      '2b3da36e-fa12-5479-b281-f023775ccc07',
      '29d0f7fb-9e7b-53c7-ad89-ca4b1db96507',
      '71411d3b-d4ec-5aa9-8b9c-eadf6ea773f4',
      'b2b77bd2-5492-533e-86de-44693acec1e0'
    );

  if v_existing = 5 then
    select count(*) into v_mismatch
    from public.lessons l
    join (values
      ('e7809b2d-fe9a-58db-a2d9-e732e32509d9'::uuid, 1, 'Import Mechanics'),
      ('2b3da36e-fa12-5479-b281-f023775ccc07'::uuid, 2, 'Creating Packages'),
      ('29d0f7fb-9e7b-53c7-ad89-ca4b1db96507'::uuid, 3, 'Project Layout and Virtual Environments'),
      ('71411d3b-d4ec-5aa9-8b9c-eadf6ea773f4'::uuid, 4, 'Reusing Code Across Files'),
      ('b2b77bd2-5492-533e-86de-44693acec1e0'::uuid, 5, 'Module 4 Assessment')
    ) as e(id, sort_order, title) on e.id = l.id
    where l.module_id is distinct from v_module
       or l.sort_order is distinct from e.sort_order
       or l.title is distinct from e.title
       or l.is_published is distinct from false
       or l.content is distinct from '';
    if v_mismatch <> 0 then
      raise exception 'Module 4: authored UUIDs exist but % row(s) have the wrong module, order, title, publication flag or content; manual review required', v_mismatch;
    end if;

    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 5
      and id not in (
      'e7809b2d-fe9a-58db-a2d9-e732e32509d9',
      '2b3da36e-fa12-5479-b281-f023775ccc07',
      '29d0f7fb-9e7b-53c7-ad89-ca4b1db96507',
      '71411d3b-d4ec-5aa9-8b9c-eadf6ea773f4',
      'b2b77bd2-5492-533e-86de-44693acec1e0'
      );
    if v_unexpected <> 0 then
      raise exception 'Module 4 has % unexpected lesson(s) in active sorts; manual review required', v_unexpected;
    end if;

    if (v_placeholder_1_id is null) <> (v_placeholder_2_id is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_1_title is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_2_title is null) then
      raise exception 'Module 4 placeholder inputs are incomplete: supply both ids and both titles, or none; manual review required';
    end if;

    select count(*) into v_high
    from public.lessons where module_id = v_module and sort_order >= 100;
    if v_placeholder_1_id is null then
      if v_high <> 0 then
        raise exception 'Module 4 has % archived row(s) but no preflight placeholder ids were supplied; manual review required', v_high;
      end if;
    else
      if v_high <> 2 then
        raise exception 'Module 4: expected exactly 2 archived placeholders, found %; manual review required', v_high;
      end if;
      select count(*) into v_mismatch
      from public.lessons
      where module_id = v_module
        and sort_order between 101 and 106
        and (
          (id = v_placeholder_1_id
            and title is not distinct from v_placeholder_1_title
            and is_published is not distinct from false)
          or (id = v_placeholder_2_id
            and title is not distinct from v_placeholder_2_title
            and is_published is not distinct from false)
        );
      if v_mismatch <> 2 then
        raise exception 'Module 4: archived placeholders are inconsistent with preflight (% of 2 match); manual review required', v_mismatch;
      end if;
      select count(distinct sort_order) into v_mismatch
      from public.lessons
      where module_id = v_module
        and id in (v_placeholder_1_id, v_placeholder_2_id)
        and sort_order between 101 and 106;
      if v_mismatch <> 2 then
        raise exception 'Module 4: archived placeholders have duplicate or invalid sort orders; manual review required';
      end if;
    end if;

    return;
  end if;

  -- 3b. Partial or misplaced registration -> stop.
  select count(*) into v_unexpected
  from public.lessons
  where id in (
      'e7809b2d-fe9a-58db-a2d9-e732e32509d9',
      '2b3da36e-fa12-5479-b281-f023775ccc07',
      '29d0f7fb-9e7b-53c7-ad89-ca4b1db96507',
      '71411d3b-d4ec-5aa9-8b9c-eadf6ea773f4',
      'b2b77bd2-5492-533e-86de-44693acec1e0'
    )
    and module_id is distinct from v_module;
  if v_existing <> 0 or v_unexpected <> 0 then
    raise exception 'Module 4: partial or misplaced registration: % of 5 UUIDs in module, % elsewhere; manual review required',
      v_existing, v_unexpected;
  end if;

  -- 3c. Inspect what currently occupies active sort orders.
  select count(*) into v_in_range
  from public.lessons
  where module_id = v_module and sort_order between 1 and 5;

  if v_in_range = 0 then
    if v_placeholder_1_id is not null or v_placeholder_2_id is not null then
      raise exception 'Module 4: placeholder ids were supplied but no lesson exists at active sorts; re-run preflight';
    end if;
  elsif v_in_range = 2 then
    if v_placeholder_1_id is null or v_placeholder_2_id is null
       or v_placeholder_1_title is null or v_placeholder_2_title is null then
      raise exception 'Module 4: two lessons occupy active sorts; fill their exact ids and titles from preflight before running';
    end if;
    if v_placeholder_1_id = v_placeholder_2_id then
      raise exception 'Module 4: placeholder ids must be distinct';
    end if;
    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 5
      and not (
        (id = v_placeholder_1_id and title = v_placeholder_1_title)
        or (id = v_placeholder_2_id and title = v_placeholder_2_title)
      );
    if v_unexpected <> 0 then
      raise exception 'Module 4: unexpected lesson(s) in active sorts; aborting for manual review';
    end if;
  else
    raise exception 'Module 4: expected 0 or 2 lessons in active sorts, found %; manual review required', v_in_range;
  end if;

  -- 3d. Progress and learning_state safety before archiving anything.
  select count(*) into v_progress
  from public.lesson_progress
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  select count(*) into v_state
  from public.learning_state
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  if v_progress <> 0 or v_state <> 0 then
    raise exception 'Module 4: refusing to archive: % lesson_progress and % learning_state row(s) reference the placeholders; export and get owner approval first',
      v_progress, v_state;
  end if;

  -- 3e. Reserved archive range must be free.
  select count(*) into v_high
  from public.lessons where module_id = v_module and sort_order >= 100;
  if v_high <> 0 then
    raise exception 'Module 4 already has % row(s) at sort_order >= 100; resolve manually', v_high;
  end if;

  -- 3f. Archive exactly the two preflight-verified placeholders (modules 1-3).
  if v_in_range = 2 then
    select count(distinct sort_order) into v_mismatch
    from public.lessons
    where module_id = v_module
      and id in (v_placeholder_1_id, v_placeholder_2_id)
      and sort_order between 1 and 5;
    if v_mismatch <> 2 then
      raise exception 'Module 4: active placeholders have duplicate or invalid sort orders; rolling back';
    end if;
    update public.lessons
    set sort_order = sort_order + 100,
        is_published = false
    where id in (v_placeholder_1_id, v_placeholder_2_id);
    get diagnostics v_archived = row_count;
    if v_archived <> 2 then
      raise exception 'Module 4: expected to archive 2 placeholders, archived %; rolling back', v_archived;
    end if;
  else
    v_archived := 0;
  end if;

  -- 3g. Active sorts must now be empty before inserting.
  select count(*) into v_unexpected
  from public.lessons
  where module_id = v_module and sort_order between 1 and 5;
  if v_unexpected <> 0 then
    raise exception 'Module 4: active sorts are not empty after archiving (% rows); rolling back', v_unexpected;
  end if;

  -- 3h. Insert the authored lessons for module 4.
  insert into public.lessons (id, module_id, title, content, sort_order, is_published)
  values
    ('e7809b2d-fe9a-58db-a2d9-e732e32509d9', v_module, 'Import Mechanics', '', 1, false),
    ('2b3da36e-fa12-5479-b281-f023775ccc07', v_module, 'Creating Packages', '', 2, false),
    ('29d0f7fb-9e7b-53c7-ad89-ca4b1db96507', v_module, 'Project Layout and Virtual Environments', '', 3, false),
    ('71411d3b-d4ec-5aa9-8b9c-eadf6ea773f4', v_module, 'Reusing Code Across Files', '', 4, false),
    ('b2b77bd2-5492-533e-86de-44693acec1e0', v_module, 'Module 4 Assessment', '', 5, false);

  -- 3i. Verify the inserted shape immediately.
  select count(*) into v_active
  from public.lessons l
  join (values
      ('e7809b2d-fe9a-58db-a2d9-e732e32509d9'::uuid, 1, 'Import Mechanics'),
      ('2b3da36e-fa12-5479-b281-f023775ccc07'::uuid, 2, 'Creating Packages'),
      ('29d0f7fb-9e7b-53c7-ad89-ca4b1db96507'::uuid, 3, 'Project Layout and Virtual Environments'),
      ('71411d3b-d4ec-5aa9-8b9c-eadf6ea773f4'::uuid, 4, 'Reusing Code Across Files'),
      ('b2b77bd2-5492-533e-86de-44693acec1e0'::uuid, 5, 'Module 4 Assessment')
  ) as e(id, sort_order, title) on e.id = l.id
  where l.module_id = v_module
    and l.sort_order is not distinct from e.sort_order
    and l.title is not distinct from e.title
    and l.is_published is not distinct from false
    and l.content is not distinct from '';
  if v_active <> 5 then
    raise exception 'Module 4: registration incomplete or wrong: % of 5 authored lessons match; rolling back', v_active;
  end if;

  raise notice 'Module 4: archived % placeholder lesson(s); registered 5 authored lessons', v_archived;
end $$;


-- Module 5 lessons (6)
do $$
declare
  -- FILL FROM PREFLIGHT for modules 1-3 only; must stay null for modules 4-6.
  v_placeholder_1_id uuid := null;
  v_placeholder_2_id uuid := null;
  v_placeholder_1_title text := null;
  v_placeholder_2_title text := null;
  v_course uuid;
  v_module uuid;
  v_existing int;
  v_mismatch int;
  v_in_range int;
  v_unexpected int;
  v_progress int;
  v_state int;
  v_archived int;
  v_active int;
  v_high int;
begin
  select id into v_course from public.courses where slug = 'python-programming-intermediate';
  select id into v_module from public.course_modules
  where course_id = v_course and sort_order = 5;
  if v_module is null then
    raise exception 'Module 5 is missing; cannot register lessons';
  end if;

  -- 3a. Idempotency: all 6 UUIDs exist -> verify full Module 5 state.
  select count(*) into v_existing
  from public.lessons
  where module_id = v_module
    and id in (
      '393821d8-b9eb-539e-a3df-10d213efab33',
      'f9599ded-7a2f-556a-8d64-fe012341049b',
      '45248134-d4ae-5d76-8035-90b87556dc38',
      '71aa0528-feea-55bb-a19a-db2571bd8320',
      '4eb23897-1290-5018-bfa3-a183165608b2',
      '10373d4c-61d6-5744-a94b-c1833bf86c68'
    );

  if v_existing = 6 then
    select count(*) into v_mismatch
    from public.lessons l
    join (values
      ('393821d8-b9eb-539e-a3df-10d213efab33'::uuid, 1, 'Choosing the Right Structure'),
      ('f9599ded-7a2f-556a-8d64-fe012341049b'::uuid, 2, 'Measuring Cost'),
      ('45248134-d4ae-5d76-8035-90b87556dc38'::uuid, 3, 'Searching'),
      ('71aa0528-feea-55bb-a19a-db2571bd8320'::uuid, 4, 'Sorting'),
      ('4eb23897-1290-5018-bfa3-a183165608b2'::uuid, 5, 'Stacks, Queues and Deques'),
      ('10373d4c-61d6-5744-a94b-c1833bf86c68'::uuid, 6, 'Module 5 Assessment')
    ) as e(id, sort_order, title) on e.id = l.id
    where l.module_id is distinct from v_module
       or l.sort_order is distinct from e.sort_order
       or l.title is distinct from e.title
       or l.is_published is distinct from false
       or l.content is distinct from '';
    if v_mismatch <> 0 then
      raise exception 'Module 5: authored UUIDs exist but % row(s) have the wrong module, order, title, publication flag or content; manual review required', v_mismatch;
    end if;

    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 6
      and id not in (
      '393821d8-b9eb-539e-a3df-10d213efab33',
      'f9599ded-7a2f-556a-8d64-fe012341049b',
      '45248134-d4ae-5d76-8035-90b87556dc38',
      '71aa0528-feea-55bb-a19a-db2571bd8320',
      '4eb23897-1290-5018-bfa3-a183165608b2',
      '10373d4c-61d6-5744-a94b-c1833bf86c68'
      );
    if v_unexpected <> 0 then
      raise exception 'Module 5 has % unexpected lesson(s) in active sorts; manual review required', v_unexpected;
    end if;

    if (v_placeholder_1_id is null) <> (v_placeholder_2_id is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_1_title is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_2_title is null) then
      raise exception 'Module 5 placeholder inputs are incomplete: supply both ids and both titles, or none; manual review required';
    end if;

    select count(*) into v_high
    from public.lessons where module_id = v_module and sort_order >= 100;
    if v_placeholder_1_id is null then
      if v_high <> 0 then
        raise exception 'Module 5 has % archived row(s) but no preflight placeholder ids were supplied; manual review required', v_high;
      end if;
    else
      if v_high <> 2 then
        raise exception 'Module 5: expected exactly 2 archived placeholders, found %; manual review required', v_high;
      end if;
      select count(*) into v_mismatch
      from public.lessons
      where module_id = v_module
        and sort_order between 101 and 106
        and (
          (id = v_placeholder_1_id
            and title is not distinct from v_placeholder_1_title
            and is_published is not distinct from false)
          or (id = v_placeholder_2_id
            and title is not distinct from v_placeholder_2_title
            and is_published is not distinct from false)
        );
      if v_mismatch <> 2 then
        raise exception 'Module 5: archived placeholders are inconsistent with preflight (% of 2 match); manual review required', v_mismatch;
      end if;
      select count(distinct sort_order) into v_mismatch
      from public.lessons
      where module_id = v_module
        and id in (v_placeholder_1_id, v_placeholder_2_id)
        and sort_order between 101 and 106;
      if v_mismatch <> 2 then
        raise exception 'Module 5: archived placeholders have duplicate or invalid sort orders; manual review required';
      end if;
    end if;

    return;
  end if;

  -- 3b. Partial or misplaced registration -> stop.
  select count(*) into v_unexpected
  from public.lessons
  where id in (
      '393821d8-b9eb-539e-a3df-10d213efab33',
      'f9599ded-7a2f-556a-8d64-fe012341049b',
      '45248134-d4ae-5d76-8035-90b87556dc38',
      '71aa0528-feea-55bb-a19a-db2571bd8320',
      '4eb23897-1290-5018-bfa3-a183165608b2',
      '10373d4c-61d6-5744-a94b-c1833bf86c68'
    )
    and module_id is distinct from v_module;
  if v_existing <> 0 or v_unexpected <> 0 then
    raise exception 'Module 5: partial or misplaced registration: % of 6 UUIDs in module, % elsewhere; manual review required',
      v_existing, v_unexpected;
  end if;

  -- 3c. Inspect what currently occupies active sort orders.
  select count(*) into v_in_range
  from public.lessons
  where module_id = v_module and sort_order between 1 and 6;

  if v_in_range = 0 then
    if v_placeholder_1_id is not null or v_placeholder_2_id is not null then
      raise exception 'Module 5: placeholder ids were supplied but no lesson exists at active sorts; re-run preflight';
    end if;
  elsif v_in_range = 2 then
    if v_placeholder_1_id is null or v_placeholder_2_id is null
       or v_placeholder_1_title is null or v_placeholder_2_title is null then
      raise exception 'Module 5: two lessons occupy active sorts; fill their exact ids and titles from preflight before running';
    end if;
    if v_placeholder_1_id = v_placeholder_2_id then
      raise exception 'Module 5: placeholder ids must be distinct';
    end if;
    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 6
      and not (
        (id = v_placeholder_1_id and title = v_placeholder_1_title)
        or (id = v_placeholder_2_id and title = v_placeholder_2_title)
      );
    if v_unexpected <> 0 then
      raise exception 'Module 5: unexpected lesson(s) in active sorts; aborting for manual review';
    end if;
  else
    raise exception 'Module 5: expected 0 or 2 lessons in active sorts, found %; manual review required', v_in_range;
  end if;

  -- 3d. Progress and learning_state safety before archiving anything.
  select count(*) into v_progress
  from public.lesson_progress
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  select count(*) into v_state
  from public.learning_state
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  if v_progress <> 0 or v_state <> 0 then
    raise exception 'Module 5: refusing to archive: % lesson_progress and % learning_state row(s) reference the placeholders; export and get owner approval first',
      v_progress, v_state;
  end if;

  -- 3e. Reserved archive range must be free.
  select count(*) into v_high
  from public.lessons where module_id = v_module and sort_order >= 100;
  if v_high <> 0 then
    raise exception 'Module 5 already has % row(s) at sort_order >= 100; resolve manually', v_high;
  end if;

  -- 3f. Archive exactly the two preflight-verified placeholders (modules 1-3).
  if v_in_range = 2 then
    select count(distinct sort_order) into v_mismatch
    from public.lessons
    where module_id = v_module
      and id in (v_placeholder_1_id, v_placeholder_2_id)
      and sort_order between 1 and 6;
    if v_mismatch <> 2 then
      raise exception 'Module 5: active placeholders have duplicate or invalid sort orders; rolling back';
    end if;
    update public.lessons
    set sort_order = sort_order + 100,
        is_published = false
    where id in (v_placeholder_1_id, v_placeholder_2_id);
    get diagnostics v_archived = row_count;
    if v_archived <> 2 then
      raise exception 'Module 5: expected to archive 2 placeholders, archived %; rolling back', v_archived;
    end if;
  else
    v_archived := 0;
  end if;

  -- 3g. Active sorts must now be empty before inserting.
  select count(*) into v_unexpected
  from public.lessons
  where module_id = v_module and sort_order between 1 and 6;
  if v_unexpected <> 0 then
    raise exception 'Module 5: active sorts are not empty after archiving (% rows); rolling back', v_unexpected;
  end if;

  -- 3h. Insert the authored lessons for module 5.
  insert into public.lessons (id, module_id, title, content, sort_order, is_published)
  values
    ('393821d8-b9eb-539e-a3df-10d213efab33', v_module, 'Choosing the Right Structure', '', 1, false),
    ('f9599ded-7a2f-556a-8d64-fe012341049b', v_module, 'Measuring Cost', '', 2, false),
    ('45248134-d4ae-5d76-8035-90b87556dc38', v_module, 'Searching', '', 3, false),
    ('71aa0528-feea-55bb-a19a-db2571bd8320', v_module, 'Sorting', '', 4, false),
    ('4eb23897-1290-5018-bfa3-a183165608b2', v_module, 'Stacks, Queues and Deques', '', 5, false),
    ('10373d4c-61d6-5744-a94b-c1833bf86c68', v_module, 'Module 5 Assessment', '', 6, false);

  -- 3i. Verify the inserted shape immediately.
  select count(*) into v_active
  from public.lessons l
  join (values
      ('393821d8-b9eb-539e-a3df-10d213efab33'::uuid, 1, 'Choosing the Right Structure'),
      ('f9599ded-7a2f-556a-8d64-fe012341049b'::uuid, 2, 'Measuring Cost'),
      ('45248134-d4ae-5d76-8035-90b87556dc38'::uuid, 3, 'Searching'),
      ('71aa0528-feea-55bb-a19a-db2571bd8320'::uuid, 4, 'Sorting'),
      ('4eb23897-1290-5018-bfa3-a183165608b2'::uuid, 5, 'Stacks, Queues and Deques'),
      ('10373d4c-61d6-5744-a94b-c1833bf86c68'::uuid, 6, 'Module 5 Assessment')
  ) as e(id, sort_order, title) on e.id = l.id
  where l.module_id = v_module
    and l.sort_order is not distinct from e.sort_order
    and l.title is not distinct from e.title
    and l.is_published is not distinct from false
    and l.content is not distinct from '';
  if v_active <> 6 then
    raise exception 'Module 5: registration incomplete or wrong: % of 6 authored lessons match; rolling back', v_active;
  end if;

  raise notice 'Module 5: archived % placeholder lesson(s); registered 6 authored lessons', v_archived;
end $$;


-- Module 6 lessons (6)
do $$
declare
  -- FILL FROM PREFLIGHT for modules 1-3 only; must stay null for modules 4-6.
  v_placeholder_1_id uuid := null;
  v_placeholder_2_id uuid := null;
  v_placeholder_1_title text := null;
  v_placeholder_2_title text := null;
  v_course uuid;
  v_module uuid;
  v_existing int;
  v_mismatch int;
  v_in_range int;
  v_unexpected int;
  v_progress int;
  v_state int;
  v_archived int;
  v_active int;
  v_high int;
begin
  select id into v_course from public.courses where slug = 'python-programming-intermediate';
  select id into v_module from public.course_modules
  where course_id = v_course and sort_order = 6;
  if v_module is null then
    raise exception 'Module 6 is missing; cannot register lessons';
  end if;

  -- 3a. Idempotency: all 6 UUIDs exist -> verify full Module 6 state.
  select count(*) into v_existing
  from public.lessons
  where module_id = v_module
    and id in (
      'c2315cb0-c7de-5975-894d-130a91a70d1c',
      'dd571d34-fcac-516e-924d-a138e00b0763',
      'a8fbd3b9-775b-59f7-aa2b-dccbbc967a6a',
      'd2a8448d-46fd-5e46-be67-f92476a63e88',
      '9e463181-c08b-5e46-bb3f-531292f0be6a',
      '55b79d55-9203-52ae-b1ff-0076ed5ae3c3'
    );

  if v_existing = 6 then
    select count(*) into v_mismatch
    from public.lessons l
    join (values
      ('c2315cb0-c7de-5975-894d-130a91a70d1c'::uuid, 1, 'The Relational Model'),
      ('dd571d34-fcac-516e-924d-a138e00b0763'::uuid, 2, 'Querying with SQL'),
      ('a8fbd3b9-775b-59f7-aa2b-dccbbc967a6a'::uuid, 3, 'Changing Data'),
      ('d2a8448d-46fd-5e46-be67-f92476a63e88'::uuid, 4, 'Joins and Grouping'),
      ('9e463181-c08b-5e46-bb3f-531292f0be6a'::uuid, 5, 'SQLite from Python'),
      ('55b79d55-9203-52ae-b1ff-0076ed5ae3c3'::uuid, 6, 'Module 6 Assessment')
    ) as e(id, sort_order, title) on e.id = l.id
    where l.module_id is distinct from v_module
       or l.sort_order is distinct from e.sort_order
       or l.title is distinct from e.title
       or l.is_published is distinct from false
       or l.content is distinct from '';
    if v_mismatch <> 0 then
      raise exception 'Module 6: authored UUIDs exist but % row(s) have the wrong module, order, title, publication flag or content; manual review required', v_mismatch;
    end if;

    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 6
      and id not in (
      'c2315cb0-c7de-5975-894d-130a91a70d1c',
      'dd571d34-fcac-516e-924d-a138e00b0763',
      'a8fbd3b9-775b-59f7-aa2b-dccbbc967a6a',
      'd2a8448d-46fd-5e46-be67-f92476a63e88',
      '9e463181-c08b-5e46-bb3f-531292f0be6a',
      '55b79d55-9203-52ae-b1ff-0076ed5ae3c3'
      );
    if v_unexpected <> 0 then
      raise exception 'Module 6 has % unexpected lesson(s) in active sorts; manual review required', v_unexpected;
    end if;

    if (v_placeholder_1_id is null) <> (v_placeholder_2_id is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_1_title is null)
       or (v_placeholder_1_id is null) <> (v_placeholder_2_title is null) then
      raise exception 'Module 6 placeholder inputs are incomplete: supply both ids and both titles, or none; manual review required';
    end if;

    select count(*) into v_high
    from public.lessons where module_id = v_module and sort_order >= 100;
    if v_placeholder_1_id is null then
      if v_high <> 0 then
        raise exception 'Module 6 has % archived row(s) but no preflight placeholder ids were supplied; manual review required', v_high;
      end if;
    else
      if v_high <> 2 then
        raise exception 'Module 6: expected exactly 2 archived placeholders, found %; manual review required', v_high;
      end if;
      select count(*) into v_mismatch
      from public.lessons
      where module_id = v_module
        and sort_order between 101 and 106
        and (
          (id = v_placeholder_1_id
            and title is not distinct from v_placeholder_1_title
            and is_published is not distinct from false)
          or (id = v_placeholder_2_id
            and title is not distinct from v_placeholder_2_title
            and is_published is not distinct from false)
        );
      if v_mismatch <> 2 then
        raise exception 'Module 6: archived placeholders are inconsistent with preflight (% of 2 match); manual review required', v_mismatch;
      end if;
      select count(distinct sort_order) into v_mismatch
      from public.lessons
      where module_id = v_module
        and id in (v_placeholder_1_id, v_placeholder_2_id)
        and sort_order between 101 and 106;
      if v_mismatch <> 2 then
        raise exception 'Module 6: archived placeholders have duplicate or invalid sort orders; manual review required';
      end if;
    end if;

    return;
  end if;

  -- 3b. Partial or misplaced registration -> stop.
  select count(*) into v_unexpected
  from public.lessons
  where id in (
      'c2315cb0-c7de-5975-894d-130a91a70d1c',
      'dd571d34-fcac-516e-924d-a138e00b0763',
      'a8fbd3b9-775b-59f7-aa2b-dccbbc967a6a',
      'd2a8448d-46fd-5e46-be67-f92476a63e88',
      '9e463181-c08b-5e46-bb3f-531292f0be6a',
      '55b79d55-9203-52ae-b1ff-0076ed5ae3c3'
    )
    and module_id is distinct from v_module;
  if v_existing <> 0 or v_unexpected <> 0 then
    raise exception 'Module 6: partial or misplaced registration: % of 6 UUIDs in module, % elsewhere; manual review required',
      v_existing, v_unexpected;
  end if;

  -- 3c. Inspect what currently occupies active sort orders.
  select count(*) into v_in_range
  from public.lessons
  where module_id = v_module and sort_order between 1 and 6;

  if v_in_range = 0 then
    if v_placeholder_1_id is not null or v_placeholder_2_id is not null then
      raise exception 'Module 6: placeholder ids were supplied but no lesson exists at active sorts; re-run preflight';
    end if;
  elsif v_in_range = 2 then
    if v_placeholder_1_id is null or v_placeholder_2_id is null
       or v_placeholder_1_title is null or v_placeholder_2_title is null then
      raise exception 'Module 6: two lessons occupy active sorts; fill their exact ids and titles from preflight before running';
    end if;
    if v_placeholder_1_id = v_placeholder_2_id then
      raise exception 'Module 6: placeholder ids must be distinct';
    end if;
    select count(*) into v_unexpected
    from public.lessons
    where module_id = v_module
      and sort_order between 1 and 6
      and not (
        (id = v_placeholder_1_id and title = v_placeholder_1_title)
        or (id = v_placeholder_2_id and title = v_placeholder_2_title)
      );
    if v_unexpected <> 0 then
      raise exception 'Module 6: unexpected lesson(s) in active sorts; aborting for manual review';
    end if;
  else
    raise exception 'Module 6: expected 0 or 2 lessons in active sorts, found %; manual review required', v_in_range;
  end if;

  -- 3d. Progress and learning_state safety before archiving anything.
  select count(*) into v_progress
  from public.lesson_progress
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  select count(*) into v_state
  from public.learning_state
  where lesson_id in (v_placeholder_1_id, v_placeholder_2_id);
  if v_progress <> 0 or v_state <> 0 then
    raise exception 'Module 6: refusing to archive: % lesson_progress and % learning_state row(s) reference the placeholders; export and get owner approval first',
      v_progress, v_state;
  end if;

  -- 3e. Reserved archive range must be free.
  select count(*) into v_high
  from public.lessons where module_id = v_module and sort_order >= 100;
  if v_high <> 0 then
    raise exception 'Module 6 already has % row(s) at sort_order >= 100; resolve manually', v_high;
  end if;

  -- 3f. Archive exactly the two preflight-verified placeholders (modules 1-3).
  if v_in_range = 2 then
    select count(distinct sort_order) into v_mismatch
    from public.lessons
    where module_id = v_module
      and id in (v_placeholder_1_id, v_placeholder_2_id)
      and sort_order between 1 and 6;
    if v_mismatch <> 2 then
      raise exception 'Module 6: active placeholders have duplicate or invalid sort orders; rolling back';
    end if;
    update public.lessons
    set sort_order = sort_order + 100,
        is_published = false
    where id in (v_placeholder_1_id, v_placeholder_2_id);
    get diagnostics v_archived = row_count;
    if v_archived <> 2 then
      raise exception 'Module 6: expected to archive 2 placeholders, archived %; rolling back', v_archived;
    end if;
  else
    v_archived := 0;
  end if;

  -- 3g. Active sorts must now be empty before inserting.
  select count(*) into v_unexpected
  from public.lessons
  where module_id = v_module and sort_order between 1 and 6;
  if v_unexpected <> 0 then
    raise exception 'Module 6: active sorts are not empty after archiving (% rows); rolling back', v_unexpected;
  end if;

  -- 3h. Insert the authored lessons for module 6.
  insert into public.lessons (id, module_id, title, content, sort_order, is_published)
  values
    ('c2315cb0-c7de-5975-894d-130a91a70d1c', v_module, 'The Relational Model', '', 1, false),
    ('dd571d34-fcac-516e-924d-a138e00b0763', v_module, 'Querying with SQL', '', 2, false),
    ('a8fbd3b9-775b-59f7-aa2b-dccbbc967a6a', v_module, 'Changing Data', '', 3, false),
    ('d2a8448d-46fd-5e46-be67-f92476a63e88', v_module, 'Joins and Grouping', '', 4, false),
    ('9e463181-c08b-5e46-bb3f-531292f0be6a', v_module, 'SQLite from Python', '', 5, false),
    ('55b79d55-9203-52ae-b1ff-0076ed5ae3c3', v_module, 'Module 6 Assessment', '', 6, false);

  -- 3i. Verify the inserted shape immediately.
  select count(*) into v_active
  from public.lessons l
  join (values
      ('c2315cb0-c7de-5975-894d-130a91a70d1c'::uuid, 1, 'The Relational Model'),
      ('dd571d34-fcac-516e-924d-a138e00b0763'::uuid, 2, 'Querying with SQL'),
      ('a8fbd3b9-775b-59f7-aa2b-dccbbc967a6a'::uuid, 3, 'Changing Data'),
      ('d2a8448d-46fd-5e46-be67-f92476a63e88'::uuid, 4, 'Joins and Grouping'),
      ('9e463181-c08b-5e46-bb3f-531292f0be6a'::uuid, 5, 'SQLite from Python'),
      ('55b79d55-9203-52ae-b1ff-0076ed5ae3c3'::uuid, 6, 'Module 6 Assessment')
  ) as e(id, sort_order, title) on e.id = l.id
  where l.module_id = v_module
    and l.sort_order is not distinct from e.sort_order
    and l.title is not distinct from e.title
    and l.is_published is not distinct from false
    and l.content is not distinct from '';
  if v_active <> 6 then
    raise exception 'Module 6: registration incomplete or wrong: % of 6 authored lessons match; rolling back', v_active;
  end if;

  raise notice 'Module 6: archived % placeholder lesson(s); registered 6 authored lessons', v_archived;
end $$;

-- Host row: insert only if absent; if present verify exact planned state.
insert into public.lessons (id, module_id, title, content, sort_order, is_published)
select '933205b4-911e-54de-b08d-c49d5b9fdc98', m.id, 'Final Project',
       $host$# Final Project -- Personal Finance Manager

Personal Finance Management Application: record income and expenses,
report monthly and per-category totals, warn over budget, export and
import CSV, and persist as JSON. Checkpoint steps run in the project
workspace.
$host$, 7, false
from public.course_modules m
join public.courses c on c.id = m.course_id
where c.slug = 'python-programming-intermediate' and m.sort_order = 6
  and not exists (
    select 1 from public.lessons l
    where l.module_id = m.id and l.sort_order = 7
  );

do $$
declare
  v_host public.lessons%rowtype;
  v_module uuid;
begin
  select m.id into v_module
  from public.course_modules m
  join public.courses c on c.id = m.course_id
  where c.slug = 'python-programming-intermediate' and m.sort_order = 6;
  select * into v_host from public.lessons
  where module_id = v_module and sort_order = 7;
  if not found then
    raise exception 'Final project host row is missing after insert';
  end if;
  if v_host.id is distinct from '933205b4-911e-54de-b08d-c49d5b9fdc98'::uuid
     or v_host.title is distinct from 'Final Project'
     or v_host.is_published is distinct from false
     or position('# Final Project -- Personal Finance Manager' in v_host.content) = 0 then
    raise exception 'Final project host row differs from the plan; manual review required';
  end if;
end $$;

-- Final whole-course assertion (inside the transaction).
do $$
declare
  v int;
begin
  select count(*) into v
  from public.lessons l
  join public.course_modules m on m.id = l.module_id
  join public.courses c on c.id = m.course_id
  join (values
      (1, '7874b027-be54-5f42-af22-7653132cd815'::uuid, 1, 'Functions Are Values'),
      (1, '9105d0ca-a624-5c46-9f41-6f696b4ba245'::uuid, 2, 'Flexible Signatures'),
      (1, '24650545-e864-56e7-bd38-bb3960bc0bd1'::uuid, 3, 'Lambdas and Functional Tools'),
      (1, '9cecf985-5794-5ae6-b01d-c4c2ecc0aa0b'::uuid, 4, 'Decorators'),
      (1, '33042d50-acad-57f7-bad6-1c13d0ff54d7'::uuid, 5, 'Recursion'),
      (1, '2dcd2386-d3d4-56c1-bd8a-2a52a67d8438'::uuid, 6, 'Generators and Lazy Pipelines'),
      (1, '16eb6087-69a5-5e04-bb29-b91423b2c0a3'::uuid, 7, 'Module 1 Assessment'),
      (2, '98cf43ed-fb97-5b5d-9d4f-3d18a89391ea'::uuid, 1, 'Classes and Objects'),
      (2, '6000aa16-5f46-57d2-a37b-bf430c2fc652'::uuid, 2, 'Methods, Class Attributes and Properties'),
      (2, '0c178315-6031-5e0f-936b-4ad49f519c6b'::uuid, 3, 'Dunder Methods'),
      (2, '218a32e0-0b9d-558e-9a00-d1f0e0b95a69'::uuid, 4, 'Inheritance and Polymorphism'),
      (2, '565cc95d-e6e7-55c8-b8e4-4fdb4bdb5b13'::uuid, 5, 'Composition and Dataclasses'),
      (2, 'df63dfe8-847e-5888-a68e-803805407ee1'::uuid, 6, 'Module 2 Assessment'),
      (3, 'ce8ac397-e498-5ff8-89ce-e36e9ecd087f'::uuid, 1, 'Reading and Writing Text Files'),
      (3, 'e815fd09-284b-5c48-ad19-4da6c371d7e5'::uuid, 2, 'Paths, JSON and CSV'),
      (3, 'e309ecb3-1312-525a-9383-530ae2147a09'::uuid, 3, 'Exceptions: try, except, else, finally'),
      (3, '46fa50d9-5c60-55f2-86df-94d1a026f568'::uuid, 4, 'Raising and Designing Custom Exceptions'),
      (3, 'b3067b41-8a94-581c-8c82-c6515453164a'::uuid, 5, 'Writing Your Own Context Managers'),
      (3, '4bc60034-a601-5a1d-8811-555787129a7e'::uuid, 6, 'Module 3 Assessment'),
      (4, 'e7809b2d-fe9a-58db-a2d9-e732e32509d9'::uuid, 1, 'Import Mechanics'),
      (4, '2b3da36e-fa12-5479-b281-f023775ccc07'::uuid, 2, 'Creating Packages'),
      (4, '29d0f7fb-9e7b-53c7-ad89-ca4b1db96507'::uuid, 3, 'Project Layout and Virtual Environments'),
      (4, '71411d3b-d4ec-5aa9-8b9c-eadf6ea773f4'::uuid, 4, 'Reusing Code Across Files'),
      (4, 'b2b77bd2-5492-533e-86de-44693acec1e0'::uuid, 5, 'Module 4 Assessment'),
      (5, '393821d8-b9eb-539e-a3df-10d213efab33'::uuid, 1, 'Choosing the Right Structure'),
      (5, 'f9599ded-7a2f-556a-8d64-fe012341049b'::uuid, 2, 'Measuring Cost'),
      (5, '45248134-d4ae-5d76-8035-90b87556dc38'::uuid, 3, 'Searching'),
      (5, '71aa0528-feea-55bb-a19a-db2571bd8320'::uuid, 4, 'Sorting'),
      (5, '4eb23897-1290-5018-bfa3-a183165608b2'::uuid, 5, 'Stacks, Queues and Deques'),
      (5, '10373d4c-61d6-5744-a94b-c1833bf86c68'::uuid, 6, 'Module 5 Assessment'),
      (6, 'c2315cb0-c7de-5975-894d-130a91a70d1c'::uuid, 1, 'The Relational Model'),
      (6, 'dd571d34-fcac-516e-924d-a138e00b0763'::uuid, 2, 'Querying with SQL'),
      (6, 'a8fbd3b9-775b-59f7-aa2b-dccbbc967a6a'::uuid, 3, 'Changing Data'),
      (6, 'd2a8448d-46fd-5e46-be67-f92476a63e88'::uuid, 4, 'Joins and Grouping'),
      (6, '9e463181-c08b-5e46-bb3f-531292f0be6a'::uuid, 5, 'SQLite from Python'),
      (6, '55b79d55-9203-52ae-b1ff-0076ed5ae3c3'::uuid, 6, 'Module 6 Assessment')
  ) as e(module_sort, id, sort_order, title)
    on e.id = l.id and e.module_sort = m.sort_order
  where c.slug = 'python-programming-intermediate'
    and l.sort_order is not distinct from e.sort_order
    and l.title is not distinct from e.title
    and l.is_published is not distinct from false
    and l.content is not distinct from '';
  if v <> 36 then
    raise exception 'Final assertion failed: expected 36 matching authored lessons, found %', v;
  end if;

  select count(*) into v
  from public.course_modules m
  join public.courses c on c.id = m.course_id
  where c.slug = 'python-programming-intermediate'
    and m.id in ('5a22ac16-bc80-5968-9bdd-20cdeede33f2','7963a469-ffdf-573a-bcd4-528d7a706f90','7f29c706-f4bf-5297-8a31-22866229a382','e94b8e15-fb63-5cbf-96dc-532916519ea2','cdabb3a0-a0f9-5ee9-909d-32c9710423a1','1ceda698-78bc-5018-8ceb-3e4d2d235f83')
    and m.title in ('Advanced Functions and Functional Programming', 'Object-Oriented Programming', 'File Handling and Exception Handling', 'Modules and Packages', 'Data Structures and Algorithms', 'Databases and SQL');
  if v <> 6 then
    raise exception 'Final assertion failed: expected 6 modules with planned UUIDs/titles, found %', v;
  end if;
end $$;

commit;
