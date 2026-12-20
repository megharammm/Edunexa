# Supabase data setup

The hosted project already has `migrations/20261210184300_edunexa_learning_platform.sql` applied. Do not rerun or recreate that migration to add course content. It does not alter the existing `student_profiles` table, policies, or signup trigger.

## Repair `lesson_progress` permissions (if mark-complete fails)

If marking a lesson complete fails with `403 permission denied for table lesson_progress`, do not rerun the original migration above. Run `migrations/20261213091657_repair_lesson_progress_permissions.sql` instead: open the project in the Supabase dashboard, open **SQL Editor**, create a new query, paste the whole file, and run it. The file header lists the read-only verification queries to run before and after (policies on `lesson_progress` and its supporting tables, plus a PUBLIC-privilege check), the two deliberate deviations from the original migration, and the rollback procedure. It is idempotent and re-applies only that table's RLS policies and grants.

## Add the initial course catalog

1. Open the existing Supabase project `yloagrmcpgpaxeohinzh` in the Supabase dashboard.
2. Open **SQL Editor** and create a new query.
3. Copy the full contents of `seed.sql` into the editor and run it.
4. Confirm the query completes successfully. The seed can be run again safely; it inserts missing catalog rows and does not overwrite existing rows.

The seed adds nine courses with three ordered modules and six substantive lessons each. It does not create competitions, registrations, participants, attempts, scores, or leaderboard entries. All courses and lessons remain unpublished.

The seed omits `price_inr`; the existing schema supplies its `0` default. Set an approved price before publishing any course. Students can only enroll directly in published courses with `price_inr = 0`; paid enrollment remains disabled until verified payment is implemented.

## Enable course administration

1. In Supabase SQL Editor, run the new `migrations/20261210193000_admin_course_management.sql` migration once. Do not rerun the already-applied learning-platform migration or the course seed for this step.
2. In **Authentication > Users**, copy the UUID of the existing account that should be the first administrator.
3. Open `admin_setup.sql`, replace `REPLACE_WITH_AUTH_USER_UUID` with that UUID, then run the script in SQL Editor.
4. Sign in with that account and open `/admin/courses`. Administrator status is checked by PostgreSQL; hiding the navigation link is only a UI convenience.

The admin allowlist is managed through trusted SQL Editor access only. Authenticated students cannot insert or update their own allowlist records. Course prices require explicit approval, including an intentional free price of ₹0. A changed price clears approval and unpublishes the course until it is approved again.

For competition questions, store choices in `competition_questions.options` as an array of strings or objects with a `value`/`id` and `label`/`text`. Set `correct_answer` to the corresponding choice value. Student-facing functions return only the question and choices; PostgreSQL compares submissions and records scores.

Do not put a service-role or secret key in frontend code. Student pages use the existing Supabase client and publishable key.

## Python Beginner Module 1 pilot curriculum

The Module 1 content update is a data-only script at `content/python_beginner_module_1.sql`. Run it only after confirming the expected course/module IDs, zero progress on the two reused lessons, and an unpublished course. It reuses the existing course/module and lesson IDs, inserts the remaining eight lessons, leaves all ten lessons unpublished, and does not change Modules 2 or 3, schema, authentication, RLS, enrollments, or progress rows.

The script does not publish the course or lessons. Publishing must use the existing admin workflow, which requires approved pricing and preserves the existing enrollment checks.

## Profile avatar migration (20261219040137)

Apply `migrations/20261219040137_profile_avatar_choice.sql` in **SQL Editor** as one query. It adds `avatar_id` and `avatar_image_path` to `student_profiles`, creates the public `avatars` bucket, and recreates `get_leaderboard(integer)` with both avatar fields. It is idempotent and ends with `notify pgrst, 'reload schema'`. If the bucket insert is rejected with `42501`, create the public bucket in **Storage > Buckets** and rerun the file; the insert then only re-asserts `public = true`.

The SQL Editor runs as `postgres`, which does not own `storage.objects`, so `create policy` there fails with `SQLSTATE 42501: must be owner of table objects`. Create the four object policies in **Storage > Policies** instead:

1. Open **Storage > Policies**, find the `OBJECTS` table, and click **Add Policies** (or **New policy**).
2. For each row below, choose the operation, role **authenticated**, enter the policy name, and paste the expression. "USING" is the policy expression; "WITH CHECK" is the check expression.
3. Use this expression in every row:
   `bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text`

| Policy name | Operation | Clause |
| --- | --- | --- |
| `avatar select own` | SELECT | USING |
| `avatar insert own` | INSERT | WITH CHECK |
| `avatar update own` | UPDATE | USING and WITH CHECK |
| `avatar delete own` | DELETE | USING |

The frontend uploads with `x-upsert: true`, which Storage permits only with SELECT, INSERT, and UPDATE; the SELECT policy scopes listing and overwrite checks to the student's own folder. Uploads are stored as `<student-id>/avatar.<ext>` inside the bucket, so the first folder is the signed-in student's user id. Because the bucket is public, images load through `/storage/v1/object/public/avatars/<student-id>/avatar.<ext>` without a SELECT policy.

Verify (read-only):

```sql
select column_name, data_type, is_nullable
  from information_schema.columns
 where table_schema = 'public' and table_name = 'student_profiles'
   and column_name in ('avatar_id', 'avatar_image_path');
-- expect avatar_id text nullable, avatar_image_path text nullable.

select id, name, public from storage.buckets where id = 'avatars';
-- expect one row: avatars, avatars, true.

select policyname, cmd, roles
  from pg_catalog.pg_policies
 where schemaname = 'storage' and tablename = 'objects'
   and policyname like 'avatar % own'
 order by policyname;
-- expect 4 rows, each with {authenticated}.

select rank, full_name, avatar_id, avatar_image_path
  from public.get_leaderboard(10);
-- expect the two avatar columns; both null until a student chooses.
```

Rollback: delete the four policies in **Storage > Policies**, delete the `avatars` bucket in **Storage > Buckets**, then follow the database rollback in the migration header (recreate the original 5-column `get_leaderboard` from `20261210184300_edunexa_learning_platform.sql`, restore its grants, and drop the two profile columns).
