begin;

create table if not exists public.course_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  authorized_at timestamptz not null default pg_catalog.now(),
  authorized_by uuid references auth.users(id) on delete set null
);

alter table public.course_admins enable row level security;

alter table public.courses
  add column if not exists price_approved boolean not null default false,
  add column if not exists price_approved_by uuid references auth.users(id) on delete restrict,
  add column if not exists price_approved_at timestamptz;

do $$
begin
  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'courses_price_approval_metadata_check'
      and conrelid = 'public.courses'::regclass
  ) then
    alter table public.courses
      add constraint courses_price_approval_metadata_check
      check (
        (price_approved
          and price_approved_by is not null
          and price_approved_at is not null)
        or
        (not price_approved
          and price_approved_by is null
          and price_approved_at is null)
      );
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'courses_publication_requires_approved_price'
      and conrelid = 'public.courses'::regclass
  ) then
    alter table public.courses
      add constraint courses_publication_requires_approved_price
      check (not is_published or price_approved);
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_constraint
    where conname = 'lessons_published_content_check'
      and conrelid = 'public.lessons'::regclass
  ) then
    alter table public.lessons
      add constraint lessons_published_content_check
      check (not is_published or pg_catalog.length(pg_catalog.btrim(content)) > 0);
  end if;
end;
$$;

create or replace function public.is_course_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.course_admins a
    where a.user_id = (select auth.uid())
  );
$$;

create or replace function public.invalidate_course_price_approval()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.price_inr is distinct from old.price_inr then
    new.price_approved := false;
    new.price_approved_by := null;
    new.price_approved_at := null;
    new.is_published := false;
  end if;

  if new.price_approved and (
    new.price_approved_by is null
    or new.price_approved_at is null
  ) then
    raise exception 'Approved pricing requires an approver and timestamp'
      using errcode = '23514';
  end if;

  if new.is_published and not new.price_approved then
    raise exception 'A course cannot be published without approved pricing'
      using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists courses_price_approval_guard on public.courses;
create trigger courses_price_approval_guard
before insert or update on public.courses
for each row execute function public.invalidate_course_price_approval();

drop policy if exists "Students view published courses" on public.courses;
create policy "Students view published courses"
on public.courses for select to authenticated
using (is_published and price_approved);

revoke all on table public.course_admins
  from public, anon, authenticated;
revoke all on table public.courses, public.course_modules, public.lessons
  from public, anon, authenticated;
grant select on public.courses, public.course_modules, public.lessons
  to authenticated;

create or replace function public.admin_list_courses()
returns table (
  id uuid,
  title text,
  slug text,
  programming_language text,
  level text,
  price_inr integer,
  price_approved boolean,
  price_approved_by uuid,
  price_approved_by_name text,
  price_approved_at timestamptz,
  is_published boolean,
  module_count bigint,
  lesson_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  return query
  select
    c.id,
    c.title,
    c.slug,
    c.programming_language,
    c.level,
    c.price_inr,
    c.price_approved,
    c.price_approved_by,
    coalesce(nullif(pg_catalog.btrim(p.full_name), ''), 'Administrator'),
    c.price_approved_at,
    c.is_published,
    (
      select pg_catalog.count(*)
      from public.course_modules m
      where m.course_id = c.id
    ),
    (
      select pg_catalog.count(*)
      from public.lessons l
      join public.course_modules m on m.id = l.module_id
      where m.course_id = c.id
    )
  from public.courses c
  left join public.student_profiles p on p.id = c.price_approved_by
  order by
    c.programming_language,
    case c.level
      when 'Basic' then 1
      when 'Intermediate' then 2
      when 'Advanced' then 3
    end,
    c.title;
end;
$$;

create or replace function public.admin_get_course_content(p_course_id uuid)
returns table (
  module_id uuid,
  module_title text,
  module_description text,
  module_sort_order integer,
  lesson_id uuid,
  lesson_title text,
  lesson_content text,
  lesson_sort_order integer,
  lesson_is_published boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.courses c where c.id = p_course_id
  ) then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;

  return query
  select
    m.id,
    m.title,
    m.description,
    m.sort_order,
    l.id,
    l.title,
    l.content,
    l.sort_order,
    l.is_published
  from public.course_modules m
  left join public.lessons l on l.module_id = m.id
  where m.course_id = p_course_id
  order by m.sort_order, l.sort_order;
end;
$$;

create or replace function public.admin_set_course_price(
  p_course_id uuid,
  p_price_inr integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if p_price_inr is null or p_price_inr < 0 then
    raise exception 'Price must be a non-negative INR amount'
      using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.courses c where c.id = p_course_id
  ) then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;

  update public.courses
  set price_inr = p_price_inr
  where id = p_course_id;
end;
$$;

create or replace function public.admin_approve_course_price(p_course_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  update public.courses
  set
    price_approved = true,
    price_approved_by = (select auth.uid()),
    price_approved_at = pg_catalog.clock_timestamp()
  where id = p_course_id;

  if not found then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_set_course_published(
  p_course_id uuid,
  p_is_published boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if p_is_published is null then
    raise exception 'Publication state is required' using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.courses c where c.id = p_course_id
  ) then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;

  if p_is_published and not exists (
    select 1
    from public.courses c
    where c.id = p_course_id
      and c.price_approved
      and c.price_approved_by is not null
      and c.price_approved_at is not null
  ) then
    raise exception 'Approve the current course price before publishing'
      using errcode = '23514';
  end if;

  update public.courses
  set is_published = p_is_published
  where id = p_course_id;

  if not found then
    raise exception 'Course not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_update_course_module(
  p_module_id uuid,
  p_title text,
  p_description text,
  p_sort_order integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if p_title is null or pg_catalog.btrim(p_title) = '' then
    raise exception 'Module title cannot be empty' using errcode = '22023';
  end if;
  if p_sort_order is null or p_sort_order < 0 then
    raise exception 'Module order must be a non-negative integer'
      using errcode = '22023';
  end if;

  update public.course_modules
  set title = pg_catalog.btrim(p_title),
      description = coalesce(p_description, ''),
      sort_order = p_sort_order
  where id = p_module_id;

  if not found then
    raise exception 'Module not found' using errcode = 'P0002';
  end if;
end;
$$;

create or replace function public.admin_update_course_lesson(
  p_lesson_id uuid,
  p_title text,
  p_content text,
  p_sort_order integer,
  p_is_published boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_course_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  if p_title is null or pg_catalog.btrim(p_title) = '' then
    raise exception 'Lesson title cannot be empty' using errcode = '22023';
  end if;
  if p_content is null then
    raise exception 'Lesson content is required' using errcode = '22023';
  end if;
  if p_sort_order is null or p_sort_order < 0 then
    raise exception 'Lesson order must be a non-negative integer'
      using errcode = '22023';
  end if;
  if p_is_published is null then
    raise exception 'Lesson publication state is required'
      using errcode = '22023';
  end if;
  if p_is_published and pg_catalog.btrim(p_content) = '' then
    raise exception 'A lesson needs content before it can be published'
      using errcode = '23514';
  end if;

  update public.lessons
  set title = pg_catalog.btrim(p_title),
      content = p_content,
      sort_order = p_sort_order,
      is_published = p_is_published
  where id = p_lesson_id;

  if not found then
    raise exception 'Lesson not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.is_course_admin() from public, anon, authenticated;
revoke all on function public.invalidate_course_price_approval() from public, anon, authenticated;
revoke all on function public.admin_list_courses() from public, anon, authenticated;
revoke all on function public.admin_get_course_content(uuid) from public, anon, authenticated;
revoke all on function public.admin_set_course_price(uuid, integer) from public, anon, authenticated;
revoke all on function public.admin_approve_course_price(uuid) from public, anon, authenticated;
revoke all on function public.admin_set_course_published(uuid, boolean) from public, anon, authenticated;
revoke all on function public.admin_update_course_module(uuid, text, text, integer) from public, anon, authenticated;
revoke all on function public.admin_update_course_lesson(uuid, text, text, integer, boolean) from public, anon, authenticated;

grant execute on function public.is_course_admin() to authenticated;
grant execute on function public.admin_list_courses() to authenticated;
grant execute on function public.admin_get_course_content(uuid) to authenticated;
grant execute on function public.admin_set_course_price(uuid, integer) to authenticated;
grant execute on function public.admin_approve_course_price(uuid) to authenticated;
grant execute on function public.admin_set_course_published(uuid, boolean) to authenticated;
grant execute on function public.admin_update_course_module(uuid, text, text, integer) to authenticated;
grant execute on function public.admin_update_course_lesson(uuid, text, text, integer, boolean) to authenticated;

commit;
