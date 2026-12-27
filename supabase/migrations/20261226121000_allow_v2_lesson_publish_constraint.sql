-- Align lessons_published_content_check with V2 publish rule.
-- Purpose: V2 lessons in known V2 courses may be published with empty legacy content;
-- the admin RPC and Rust handler enforce spec validity/authorization.
-- Legacy (non-V2-course) lessons still require non-empty content.
-- Idempotent: drops/recreates the trigger safely.
-- Application order: apply after 20261226120000_allow_v2_lesson_publish_without_legacy_content.sql,
-- then deploy the app build containing the server-side V2 spec validation.
-- Staging: applied to staging project xdamlrvffgywbxwhacsv on 2026-12-26; not applied to production.
-- Verification:
--   select conname, pg_get_constraintdef(c.oid) from pg_constraint c join pg_class t on t.oid=c.conrelid where t.relname='lessons' and conname='lessons_published_content_check'; -- expect 0 rows
--   select tgname, tgenabled from pg_trigger where tgname='lessons_v2_publish_content_guard'; -- expect enabled
-- Rollback:
--   drop trigger if exists lessons_v2_publish_content_guard on public.lessons;
--   drop function if exists public.guard_lesson_publish_content();
--   alter table public.lessons add constraint lessons_published_content_check check ((NOT is_published) OR (length(btrim(content)) > 0));
-- Rollback precondition: restoring the constraint fails while any lesson is published with empty content
-- (for example the 167 staging V2 lessons); unpublish or fill those rows first (owner decision).
-- This migration does not modify lesson rows or content.

begin;

alter table public.lessons drop constraint if exists lessons_published_content_check;

create or replace function public.guard_lesson_publish_content()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_course_slug text;
begin
  if new.is_published and pg_catalog.length(pg_catalog.btrim(coalesce(new.content, ''))) = 0 then
    select c.slug
      into v_course_slug
      from public.course_modules m
      join public.courses c on c.id = m.course_id
     where m.id = new.module_id;

    if v_course_slug not in (
      'python-programming-basic',
      'python-programming-intermediate',
      'python-programming-advanced',
      'c-programming-basic',
      'c-programming-intermediate',
      'c-programming-advanced',
      'java-programming-basic',
      'java-programming-intermediate',
      'java-programming-advanced'
    ) then
      raise exception 'A lesson needs content before it can be published'
        using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists lessons_v2_publish_content_guard on public.lessons;
create trigger lessons_v2_publish_content_guard
before insert or update on public.lessons
for each row execute function public.guard_lesson_publish_content();

revoke all on function public.guard_lesson_publish_content() from public, anon, authenticated;

commit;
