-- Allow publishing V2-spec lessons that have no legacy DB content.
-- Purpose: V2 lessons render from code specs (learn_v2) and may legitimately have empty lessons.content.
-- Guard: only relaxes the empty-content rule for lessons in known V2 course slugs; legacy courses still require content.
-- Admin auth + existing course-admin checks remain enforced by the function.
-- Idempotent: CREATE OR REPLACE.
-- Application order: apply this migration, then 20261226121000_allow_v2_lesson_publish_constraint.sql,
-- then deploy the app build containing the server-side V2 spec validation.
-- Staging: applied to staging project xdamlrvffgywbxwhacsv on 2026-12-26; not applied to production.
-- Verification:
--   select proname, prosrc from pg_proc where proname='admin_update_course_lesson';
-- Rollback: re-apply the original function definition from 20261210193000_admin_course_management.sql.
-- Existing V2 lessons published with empty content remain in place until the old table constraint is restored.

begin;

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
declare
  v_course_slug text;
  v_is_v2_course boolean := false;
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
    select c.slug
      into v_course_slug
      from public.lessons l
      join public.course_modules m on m.id = l.module_id
      join public.courses c on c.id = m.course_id
     where l.id = p_lesson_id;

    v_is_v2_course := v_course_slug in (
      'python-programming-basic',
      'python-programming-intermediate',
      'python-programming-advanced',
      'c-programming-basic',
      'c-programming-intermediate',
      'c-programming-advanced',
      'java-programming-basic',
      'java-programming-intermediate',
      'java-programming-advanced'
    );

    if not v_is_v2_course then
      raise exception 'A lesson needs content before it can be published'
        using errcode = '23514';
    end if;
    -- V2 course lesson: Rust admin handler validates resolvable V2 spec before calling.
    -- DB keeps admin/auth/course checks and rejects missing lesson below.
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

revoke all on function public.admin_update_course_lesson(uuid, text, text, integer, boolean) from public, anon, authenticated;
grant execute on function public.admin_update_course_lesson(uuid, text, text, integer, boolean) to authenticated;

commit;
