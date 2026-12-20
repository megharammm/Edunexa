# Admin Desktop backend handoff (for the friend's backend agent)

Owner note: this is the copy-paste prompt for the EduNexa backend/SQL owner
(`rayalapeta-rahul`). It is one scoped ask: apply one migration and allow the
Google desktop loopback redirect. No secrets are included, and the owner
verifies the desktop app after apply.

```text
You are the backend agent for EduNexa. Read this ENTIRE prompt before
touching any code or the Supabase dashboard.

== WHO WE ARE ==
- EduNexa is a learning platform. The human relaying this is FRONTEND ONLY;
  you are the BACKEND/SQL owner. Do not redo any frontend work.
- The owner built a separate Windows "EduNexa Admin" desktop control room.
  It calls new Supabase RPCs and needs Google desktop OAuth loopback redirects.
- Frontend branch context: feature/admin-desktop off origin/develop at
  5d9ac60cd9267e9a3678d3911408769927e26b80. The migration branch may not be
  pushed yet; if the file below is not in your clone, get it from the owner
  (or wait for the push). Never reconstruct or improvise the SQL.
- Your job (one scoped ask): apply ONE migration in the Supabase SQL editor
  and add the two loopback redirect patterns below. Nothing else.

== GET THE ARTIFACT (exact, verifiable) ==
- File path (repo-relative):
  supabase/migrations/20261219120000_admin_desktop_control.sql
- Size: 30707 bytes, 929 lines.
- SHA-256: D3844E8F2A34DD970D7EACC22E2773F42EE8A55B0ED0FF5CCAAFC757BEC960F9
- Verify the hash BEFORE running anything. A mismatch means STOP and report;
  never run a different file:
    PowerShell: (Get-FileHash -Algorithm SHA256 supabase/migrations/20261219120000_admin_desktop_control.sql).Hash
    Git Bash:   sha256sum supabase/migrations/20261219120000_admin_desktop_control.sql
  (hex comparison is case-insensitive; must equal D3844E8F2A34DD970D7EACC22E2773F42EE8A55B0ED0FF5CCAAFC757BEC960F9)
- Read AGENTS.md first. The repo rules in AGENTS.md stay in force.

== WHAT IT DOES / TASK STEPS ==
1. Verify the SHA-256 and size above. If the file is missing in your clone,
   STOP and ask the owner for the file; do not write your own migration.
2. In the Supabase project the EduNexa website uses, open SQL editor and run
   the WHOLE file once as the project owner (the file is one begin/commit
   transaction; never run only part of it). It is idempotent and changes no
   existing table rows. It creates:
     - table public.announcements (RLS on, no direct anon/authenticated
       table grants, trigger announcements_set_updated_at);
     - 15 functions: admin_overview, admin_list_competitions,
       admin_update_competition, admin_set_competition_cancelled,
       admin_list_competition_questions, admin_save_competition_question,
       admin_reorder_competition_questions, admin_delete_competition_question,
       admin_list_competition_entries, admin_list_students,
       admin_list_announcements, admin_create_announcement,
       admin_set_announcement_active, admin_delete_announcement,
       list_active_announcements.
   Do NOT rerun old migrations or edit any existing migration file.
3. Authentication > URL Configuration > Redirect URLs: add these two
   patterns, keeping all existing entries:
     http://127.0.0.1:*
     http://localhost:*
   This is for the desktop app's Google OAuth PKCE loopback callback
   (http://127.0.0.1:<port>/callback). If the dashboard rejects the wildcard
   port pattern, report the exact error and ask the owner for the exact
   callback URL/port instead of guessing; do not change Site URL or remove
   existing redirects.
4. Run these READ-ONLY checks in the SQL editor and paste the outputs:
   a) Functions (expect 15 rows; security_definer = true, proconfig shows
      search_path, auth_exec = true, anon_exec = false for every row):
      select p.proname,
             pg_catalog.pg_get_function_identity_arguments(p.oid) as args,
             p.prosecdef as security_definer,
             p.proconfig,
             pg_catalog.has_function_privilege('authenticated', p.oid, 'execute') as auth_exec,
             pg_catalog.has_function_privilege('anon', p.oid, 'execute') as anon_exec
        from pg_catalog.pg_proc p
        join pg_catalog.pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public'
         and p.proname in (
           'admin_overview',
           'admin_list_competitions',
           'admin_update_competition',
           'admin_set_competition_cancelled',
           'admin_list_competition_questions',
           'admin_save_competition_question',
           'admin_reorder_competition_questions',
           'admin_delete_competition_question',
           'admin_list_competition_entries',
           'admin_list_students',
           'admin_list_announcements',
           'admin_create_announcement',
           'admin_set_announcement_active',
           'admin_delete_announcement',
           'list_active_announcements'
         )
       order by p.proname;
   b) Announcements table RLS, grants, policies, trigger (expect true,
      false/false, 0 policies, and trigger announcements_set_updated_at):
      select c.relrowsecurity
        from pg_catalog.pg_class c
       where c.oid = 'public.announcements'::regclass;
      select pg_catalog.has_table_privilege('authenticated', 'public.announcements', 'select') as auth_select,
             pg_catalog.has_table_privilege('anon', 'public.announcements', 'select') as anon_select;
      select count(*) as policy_count from pg_catalog.pg_policies
       where schemaname = 'public' and tablename = 'announcements';
      select tgname from pg_catalog.pg_trigger
       where tgrelid = 'public.announcements'::regclass and not tgisinternal;
5. Admin RPC checks: the SQL editor's postgres role has no admin auth.uid(),
   so admin_* calls there return "Administrator access is required" (expected;
   do NOT set request.jwt.claims or fake an admin session or use a
   service_role key). After apply, the owner signs in to the desktop app with
   the admin account and exercises the read-only admin_* RPCs
   (admin_overview, admin_list_competitions,
   admin_list_competition_questions, admin_list_competition_entries,
   admin_list_students, admin_list_announcements) plus the student bell's
   list_active_announcements. Write RPCs are verified by the owner from the
   app; do not create test rows in production without the owner's approval.
   list_active_announcements is signed-in-student facing and the only new
   function not gated by is_course_admin.

== NEGATIVE PROMPTS (NEVER) ==
- NEVER invent file paths, line numbers, table/column names, function
  signatures or results. If anything here conflicts with the repo or live
  database, the REPO/LIVE CATALOG WINS: stop and report evidence.
- NEVER modify course or lesson content (lesson markdown, practice prompts,
  hints, options, answers, explanations, starter code, expected outputs,
  pass criteria, curriculum files, or Supabase content rows). Course content
  is READ-ONLY for agents; report problems, never edit.
- NEVER rerun old migrations, alter existing migrations, or edit the SQL
  file unless a real error is reported during apply. If apply raises an
  error: STOP, paste the exact error line and message, and wait; do not
  improvise fixes or edit the SQL.
- NEVER run only part of the SQL file; whole transaction or nothing.
- NEVER touch anything outside this task (no frontend code, no other
  tables/schema/RLS/auth settings beyond the two redirect URL patterns, no
  Site URL change, no deleting existing redirect URLs).
- NEVER set request.jwt.claims, create fake admin sessions, disable RLS, or
  use a service_role key to force RPC checks.
- NEVER share or ask for secrets: service_role keys, DB passwords, SMTP
  passwords, API keys, access/refresh tokens or JWTs. Do not paste student
  emails or personal data in the report; counts/statuses only.
- NEVER push to main (feature branch only; ask before any push; no PR unless
  the owner asks). Never commit scratch files or secrets.
- NEVER claim success without pasting the actual verification output.
  "Ran without error" is not proof. If a precondition fails (hash/size
  mismatch, missing file, wrong row count): STOP and report.

== DEFINITION OF DONE ==
- Hash verified -> migration applied as one transaction -> redirect URLs
  added (or exact error reported) -> read-only catalog outputs pasted ->
  report below filled with no secrets.

== REPORT FORMAT ==
## Task outcome
- Diagnosis (file:line evidence):
- Changes made (files):
- Verification output (pasted):
- Human must run/do (exact clicks):
- Blocked on (exact item + who unblocks):
- Risks / what I did NOT check:
Start with artifact/hash verification. Do not edit anything before the hash
matches. State plainly anything not verified (e.g. wildcard redirect pattern
acceptance, admin write RPC behavior not exercised by you).
```
