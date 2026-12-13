-- Repair hosted public.lesson_progress permissions (Task 1).
--
-- Purpose:
--   Mark-complete (upsert on public.lesson_progress) fails on the hosted
--   project with 403 "permission denied for table lesson_progress", while
--   the repo migration defines the correct RLS policies + grants:
--   supabase/migrations/20261210184300_edunexa_learning_platform.sql
--     :164        alter table ... enable row level security
--     :224-227    policy "Students view their lesson progress"     (select)
--     :229-245    policy "Students mark accessible lessons complete" (insert)
--     :248-263    policy "Students update their lesson progress"   (update)
--     :311-321    revoke all from anon, authenticated
--     :325-326    grant select ... to authenticated
--     :328        grant insert (student_id, lesson_id, completed_at) to authenticated
--     :329        grant update (completed_at) to authenticated
--     :333-334    grant all ... to service_role
--   This file re-applies those statements for this one table, with two
--   deliberate, documented deviations from the original migration:
--   (a) C-FUNC1: the UPDATE column grant is widened to
--       (student_id, lesson_id, completed_at) so the PostgREST upsert
--       ON CONFLICT DO UPDATE path (which sets every payload column) has
--       UPDATE privilege on each set column. The UPDATE policy below is
--       unchanged, so ownership/enrollment WITH CHECK still applies.
--   (b) C-SEC1: an explicit REVOKE ... FROM PUBLIC is added. The original
--       revoked only from anon, authenticated (:311-321); a PUBLIC grant,
--       if present on the hosted DB, would survive that revoke.
--   It does NOT create the table (:46-54) and must not be used as a
--   substitute for the original migration on a fresh database.
--
-- Idempotency:
--   Safe to run any number of times, and safe if the hosted project is
--   already correct: enable row level security is a no-op when already on,
--   each policy is drop-if-exists + create, revoke+grant restores the same
--   least-privilege set (including the explicit PUBLIC revoke), and
--   everything runs in one transaction.
--
-- How to run (Supabase Dashboard > SQL Editor; project per supabase/README.md):
--   1. (Optional, recommended) Run the VERIFICATION queries below first and
--      keep the output; paste it back to the backend agent -- no secrets.
--   2. New query > paste this entire file > Run.
--   3. Run the VERIFICATION queries again; expect relrowsecurity = t, the
--      three lesson_progress policies above, authenticated
--      select/insert/update entries (update on student_id, lesson_id,
--      completed_at), and NO PUBLIC-privilege rows for lesson_progress.
--   4. As a logged-in test user enrolled in a published course, mark a
--      published lesson complete in the app (PostgREST upsert). It must
--      succeed; a SELECT must return only that user's rows. Mark the SAME
--      lesson complete a second time as the same user: it must also
--      succeed (exercises the upsert conflict/UPDATE path, C-FUNC1, and
--      the updated_at trigger).
--      Do not paste any token, key, or password anywhere.
--
-- VERIFICATION queries (read-only):
--   Run before and after this file. The policies query covers
--   lesson_progress plus the supporting tables its INSERT/UPDATE policies
--   depend on (courses, course_modules, lessons, enrollments). The
--   privilege queries are unfiltered by grantee / include PUBLIC so any
--   PUBLIC-privilege rows for lesson_progress are visible.
--   select c.relrowsecurity
--   from pg_class c where c.oid = 'public.lesson_progress'::regclass;
--
--   select tablename, policyname, cmd, roles from pg_policies
--   where schemaname = 'public'
--     and tablename in ('courses', 'course_modules', 'lessons',
--                       'enrollments', 'lesson_progress')
--   order by tablename, policyname;
--
--   select table_name, grantee, privilege_type
--   from information_schema.table_privileges
--   where table_schema = 'public'
--     and table_name in ('courses', 'course_modules', 'lessons',
--                        'enrollments', 'lesson_progress')
--   order by table_name, grantee, privilege_type;
--
--   select grantee, privilege_type, column_name
--   from information_schema.column_privileges
--   where table_schema = 'public' and table_name = 'lesson_progress'
--     and grantee in ('authenticated', 'PUBLIC')
--   order by grantee, privilege_type, column_name;
--
-- Rollback:
--   Two different things, do not confuse them:
--
--   (A) Rollback OF THIS REPAIR -- returns lesson_progress to a defined
--       student-inaccessible state (RLS stays enabled, no policies, no
--       student privileges). It does NOT restore whatever the hosted DB
--       happened to have before this file ran, and it re-breaks
--       mark-complete. Run ONLY to intentionally undo this repair:
--         begin;
--         drop policy if exists "Students view their lesson progress" on public.lesson_progress;
--         drop policy if exists "Students mark accessible lessons complete" on public.lesson_progress;
--         drop policy if exists "Students update their lesson progress" on public.lesson_progress;
--         revoke all on public.lesson_progress from anon, authenticated, public;
--         revoke insert (student_id, lesson_id, completed_at) on public.lesson_progress from authenticated;
--         revoke update (student_id, lesson_id, completed_at) on public.lesson_progress from authenticated;
--         revoke all on public.lesson_progress from service_role;
--         commit;
--       Why both revoke forms: the table-level REVOKE ALL removes
--       table-level privileges, but column-level INSERT/UPDATE grants are
--       stored separately and need their own column-level REVOKEs (above).
--       The service_role REVOKE removes the GRANT ALL this file made; if
--       service_role already held privileges before this file ran (check
--       your pre-run verification output), re-grant them afterwards to
--       return to that state -- see (B). Rollback never drops or deletes
--       table data, and touches no other table.
--
--   (B) Restoring the PREVIOUS hosted state -- only possible from the
--       pre-run VERIFICATION output saved in step 1 above. This file keeps
--       no snapshot. To restore exactly: drop the three policies, revoke
--       as in (A), then recreate/re-grant ONLY what the pre-run output
--       showed the hosted DB had before (for example, if it showed the
--       original update(completed_at)-only grant, re-grant exactly that
--       instead of the C-FUNC1 column set). If no pre-run output was
--       saved, (A) is the rollback you have; exact restoration is not
--       possible from this file alone.
--

begin;

alter table public.lesson_progress enable row level security;

drop policy if exists "Students view their lesson progress" on public.lesson_progress;
create policy "Students view their lesson progress"
on public.lesson_progress for select to authenticated
using (student_id = (select auth.uid()));

drop policy if exists "Students mark accessible lessons complete" on public.lesson_progress;
create policy "Students mark accessible lessons complete"
on public.lesson_progress for insert to authenticated
with check (
  student_id = (select auth.uid())
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.enrollments e on e.course_id = c.id
    where l.id = lesson_progress.lesson_id
      and l.is_published
      and c.is_published
      and e.student_id = (select auth.uid())
      and e.status in ('active', 'completed')
  )
);

drop policy if exists "Students update their lesson progress" on public.lesson_progress;
create policy "Students update their lesson progress"
on public.lesson_progress for update to authenticated
using (student_id = (select auth.uid()))
with check (
  student_id = (select auth.uid())
  and exists (
    select 1
    from public.lessons l
    join public.course_modules m on m.id = l.module_id
    join public.courses c on c.id = m.course_id
    join public.enrollments e on e.course_id = c.id
    where l.id = lesson_progress.lesson_id
      and l.is_published
      and c.is_published
      and e.student_id = (select auth.uid())
      and e.status in ('active', 'completed')
  )
);

revoke all on public.lesson_progress from anon, authenticated;
revoke all on public.lesson_progress from public;

grant select on public.lesson_progress to authenticated;
grant insert (student_id, lesson_id, completed_at) on public.lesson_progress to authenticated;
grant update (student_id, lesson_id, completed_at) on public.lesson_progress to authenticated;
grant all on public.lesson_progress to service_role;

commit;
