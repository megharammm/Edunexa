# EduNexa staging student-preview release — V2 lesson publishing validation

Date: 2026-12-26
Staging project: `xdamlrvffgywbxwhacsv`. Production project `yloagrmcpgpaxeohinzh` was not used or touched.

## Purpose

V2 lessons render from compiled Rust specifications under `frontend/leptos-app/src/app/learn_v2/`, so their legacy `public.lessons.content` column can be empty. The admin lesson editor and the database previously required non-empty content before a lesson could be published, which blocked V2 lesson publication.

This change allows publishing an empty-content lesson only when:

1. its course slug is one of the known V2 course slugs in the database migrations, and
2. for the Rust admin handler, the lesson resolves to a structurally valid authored V2 spec (non-empty title and at least one scene).

Legacy content validation, admin authorization checks, table grants, and RLS policies are preserved.

## Files in scope

- `supabase/migrations/20261226120000_allow_v2_lesson_publish_without_legacy_content.sql` — replaces `public.admin_update_course_lesson` keeping the `is_course_admin()` check, input validation, update-by-id behavior, and function grants; only the empty-content publish rule is relaxed for the nine known V2 course slugs.
- `supabase/migrations/20261226121000_allow_v2_lesson_publish_constraint.sql` — replaces `lessons_published_content_check` with the `lessons_v2_publish_content_guard` before insert/update trigger enforcing the same V2 slug allow-list. Non-V2 or unknown courses still fail with `23514` when publishing empty content.
- `frontend/leptos-app/src/app/learn_v2/mod.rs` — adds `valid_v2_publish_spec` (V2 slug + resolvable spec + non-empty title/scenes) and five focused unit tests.
- `frontend/leptos-app/src/app.rs` — exposes the public `valid_v2_publish_spec` wrapper to the server binary.
- `frontend/leptos-app/src/main.rs` — when an admin publishes a lesson with empty content, the handler resolves the lesson's course slug/module/lesson order through the existing security-definer admin RPCs (`admin_list_courses` and `admin_get_course_content`). This avoids student RLS hiding draft/unpublished rows from direct REST embeds. If no valid V2 spec resolves, the save is rejected with an admin notice before calling the update RPC.

## Migration application order and rollback

Apply order:
1. `20261226120000_allow_v2_lesson_publish_without_legacy_content.sql`
2. `20261226121000_allow_v2_lesson_publish_constraint.sql`
3. Deploy the app build containing the server-side V2 spec validation.

Rollback:
- Re-apply the original `admin_update_course_lesson` definition from `20261210193000_admin_course_management.sql`.
- Restore the trigger/constraint by dropping `lessons_v2_publish_content_guard`, dropping `guard_lesson_publish_content()`, and re-adding `lessons_published_content_check`.
- Precondition: restoring the old constraint fails while any lesson is published with empty content (for example, the published V2 staging lessons); unpublish or fill those rows first (owner decision). Neither migration updates lesson rows or content.

## Staging state verification (read-only)

The migrations above were applied to staging project `xdamlrvffgywbxwhacsv` on 2026-12-26. Read-only verification in the staging SQL editor confirmed:

- `admin_update_course_lesson` body includes the `v_is_v2_course` branch.
- Trigger `lessons_v2_publish_content_guard` exists on `public.lessons` and is enabled.
- Old constraint `lessons_published_content_check` is absent.

Final staging course state (read-only query):

| Course | Modules | Lessons | Published lessons | Price (INR) | Approved | Course published |
|---|---:|---:|---:|---:|---|---|
| C Advanced | 4 | 21 | 21 | 0 | yes | yes |
| C Basic | 4 | 23 | 23 | 0 | yes | yes |
| C Intermediate | 4 | 21 | 21 | 0 | yes | yes |
| Java Advanced | 4 | 20 | 20 | 0 | yes | yes |
| Java Basic | 4 | 22 | 22 | 0 | yes | yes |
| Java Intermediate | 4 | 21 | 21 | 0 | yes | yes |
| Python Advanced | 6 | 39 | 39 | 0 | yes | yes |
| Python Basic (unchanged) | 3 | 30 | 7 | 0 | yes | yes |
| Python Intermediate (unchanged) | 6 | 37 | 0 | 0 | yes | yes |

- The seven target V2 courses have **167/167 lessons published**.
- Python Basic and Python Intermediate lesson publication state was not changed by this fix (7 and 0 published respectively).
- Python Intermediate's legacy "Final Project" record (id `933205b4-911e-54de-b08d-c49d5b9fdc98`, title `Final Project`, `module_sort=6`, `lesson_sort=7`) remains present and unpublished.
- No lesson content, curriculum, UI, pricing, or publication state was modified during the final staging verification; only read-only queries were run.

## Student-facing smoke test

Status: **blocked on a disposable staging student session** (no staging data modified).

- Staging Auth settings report `disable_signup=false` and `mailer_autoconfirm=false`; self-signup requires email confirmation that the agent cannot access.
- Existing staging test students were created through the dashboard with in-page generated passwords that were never recorded; the only other account is the owner admin and must not be used as a student.
- No service-role key or staging database credentials are available (correctly excluded from the repo/local env).

Exact owner requirement to unblock: confirm/create a disposable non-admin staging student account and make a student session available (for example, confirm the account's email and sign in in the browser, or provide credentials through an owner-only secure channel — never in chat or committed files). Then run the smoke test: student login → catalogue shows all nine courses → enroll in a free course → open a published V2 lesson and confirm the V2 spec renders without legacy DB content → complete/refresh progress → confirm C/Java execution remains disabled.

## Safety checks

- Legacy (non-V2 or unknown course) lessons with empty content remain rejected by both the RPC and trigger.
- Admin authorization (`is_course_admin()`) is unchanged in the function and unchanged in the Rust `admin_guard`.
- RLS policies were not modified or weakened; the handler uses existing security-definer admin RPCs with the admin's bearer token, and direct table grants are unchanged.
- C and Java runners remain disabled (`Availability::Unavailable` in `services/c-runner` and `services/java-runner`; not wired into the frontend app).
- Python Basic and Python Intermediate course/curriculum content was not changed; no curriculum or static UI files are in this PR.
- Production `yloagrmcpgpaxeohinzh` was not accessed or modified.
- No secrets, keys, tokens, or passwords are included in the repo or this document.

## Rust verification

Run in the isolated worktree on branch `fix/v2-lesson-publish-validation` (base `origin/develop` `956ee55`):

- `cargo check --features ssr` → **exit 0**, `Finished dev profile` in 1m 01s (20 pre-existing library warnings, 0 errors).
- `cargo test --lib --features ssr learn_v2::tests::` → **exit 0**, **21 passed; 0 failed**; 166 filtered out. Includes the five new tests:
  - `v2_publish_spec_accepts_authored_lesson_without_legacy_content`
  - `v2_publish_spec_rejects_missing_lesson_position`
  - `v2_publish_spec_rejects_unknown_or_missing_course_slug`
  - `v2_publish_spec_rejects_structurally_invalid_spec`
  - `every_authored_guided_lesson_resolves_to_a_valid_publish_spec`
- Baseline before the fix on `origin/develop`: `cargo check --features ssr` exit 0 and the same filtered test command passed 16 existing tests; the fix builds cleanly and adds the new regression coverage.
- `cargo check --features hydrate --target wasm32-unknown-unknown` → **exit 0**, `Finished dev profile` in 5m 54s (42 pre-existing wasm warnings, 0 errors).
