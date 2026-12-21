# EduNexa Admin Desktop — Design

Date: 2026-12-19 · Status: awaiting user approval

## Intent and why

EduNexa's admin currently lives inside the student-facing website on two plain form pages. The
owner wants a separate, admin-only Windows desktop app that is the single control room for the
site — launch and manage competitions/exams, keep an eye on students and courses, post
announcements — with the same OpenCode chat the owner already works in, built in. It should feel
like the OpenCode Desktop (Dev) app: native, fast, smooth, dark.

The website's `/admin` pages and routes are not touched.

## Goals

- A standalone Windows desktop app ("EduNexa Admin") that only an EduNexa admin account can use.
- Full control in v1: Overview dashboard, Competitions + exam questions + entries, Announcements,
  Courses (same powers as web admin), Students (read-only), and an OpenCode chat panel.
- In-site announcements: an admin announcement appears in the student site's notification bell.
- Native Rune app (same UI framework/design language as OpenCode Desktop), verified visually with
  Rune's headless screenshot/testing tools.
- Every number and list shows real data; a feature whose backend SQL is not applied yet says so
  plainly and never shows fake data or dead buttons.
- Works immediately for what the backend already supports; new backend powers ship as a migration
  file + prompt for the friend (owner has no SQL/dashboard access).

## Non-goals (v1)

- No replacing, restyling, or deleting the website's `/admin`, `/admin/courses`,
  `/admin/competitions` pages or their handlers. No site route changes.
- No email/SMS/push notifications. "Notify" = in-site bell announcement only.
- No creating/deleting courses, modules or lessons (no backend RPC exists; web admin can't either).
- No payments/refunds, no account deletion (stays disabled), no student ban/impersonation.
- No embedded OpenCode terminal/browser/diff views; chat only.
- No auto-updater, installer signing, or non-Windows builds.
- No service_role key, no SQL execution or Supabase dashboard features inside the app.

## Anti-goals

- Fake/placeholder stats, dead buttons, or demo rows. If a metric isn't real/available it is hidden.
- Editing real course/lesson content during development or verification (repo rule: content is
  read-only for agents).
- Storing tokens in plain text or printing secrets (including the OpenCode service password).
- Letting the desktop app be the security boundary: every write is still gated server-side by
  `is_course_admin()`.

## Constraints and current reality

- Repo: D:\EduNexa, feature branch workflow, never push main, ask before pushing, no PR unless
  asked; the owner has uncommitted WIP on `feature/inkfolk-studio-avatars` that must stay untouched
  (work happens in an isolated worktree/branch off `origin/develop`).
- Website: Axum + Leptos SSR/hydration, Supabase auth (Google OAuth redirect flow + email/password
  endpoint) with public publishable key + project URL in `frontend/leptos-app/src/{app,main}.rs`.
  Admin flag is `public.course_admins` checked by `is_course_admin()`.
- Existing admin RPCs: `admin_list_courses`, `admin_get_course_content`, `admin_set_course_price`,
  `admin_approve_course_price`, `admin_set_course_published`, `admin_update_course_module`,
  `admin_update_course_lesson`, `admin_create_competition`.
- Competition status is derived: `competition_effective_status(stored, start_at, end_at)` —
  cancelled is a permanent override, otherwise upcoming/live/completed from dates. Exam questions
  live in `competition_questions` (options jsonb = array of strings or objects with
  value/id + label/text; scoring compares submitted option value string to `correct_answer`).
  There is no admin RPC for questions, editing/cancelling competitions, entries, students,
  overview, or announcements.
- Tables that exist: courses, course_modules, lessons, enrollments, lesson_progress, learning_state,
  course_admins, competitions, competition_questions, competition_registrations,
  competition_attempts, student_profiles. No notifications/announcements table; the bell is a dead
  placeholder.
- OpenCode local service: `%USERPROFILE%\.local\state\opencode\service.json` holds `url`,
  `pid`, `version`, `password`. Verified working auth: HTTP Basic `opencode:<password>` against
  `GET /api/info` (200). Relevant API (already verified): list/create sessions, list messages,
  send prompt (`POST /api/session/{id}/prompt {text}` — returns when queued, not finished),
  interrupt, active sessions, pending permissions.
- Rune (github.com/anomalyco/rune, public, pre-release) pins a `dev` revision; current dev rev
  `bda97d8515ee2a397df4a3382dd61e8523d450c8`. Native networking pattern verified in
  `examples/fetch`: blocking HTTP (`reqwest::blocking` or `ureq`) inside `rune::Latest` worker
  pool, results applied as state updates; debug builds expose headless `--snap` / `--tree` /
  `--script` / scene CLI. Windows MSVC toolchain already builds Rust here.

## Approaches considered

1. **Native Rune app (chosen).** New small standalone Rust app on the same framework and design
   language as OpenCode Desktop. Small codebase, same smoothness, headless visual verification,
   shares the OpenCode service for chat. Risk: pre-release framework — pinned rev and examples
   are the API reference.
2. **Fork OpenCode Desktop** (`anomalyco/opencode/packages/desktop`) and add an Admin area. Literal
   clone, but drags in a huge workspace (CEF browser engine, office engine, Rune), slow first
   build, heavy to keep in sync, and most of it is irrelevant to one admin. Rejected.
3. **Tauri 2 + web UI.** Mature and quick, but the OpenCode Desktop look/smoothness would be a web
   imitation, and it adds a second UI stack to maintain. Rejected.

Decisions already made by the owner: full control scope in v1; in-site announcements for "notify";
native Rune app.

## The design

### 1. Project location, build, identity

- New standalone Cargo project `admin-desktop/` at repo root (there is no root workspace, so it
  does not join the site build). On branch `feature/admin-desktop` off `origin/develop` in an
  isolated worktree (`using-git-worktrees`), so the owner's WIP is untouched; merge/PR only when
  he asks.
- `rune = { git = "https://github.com/anomalyco/rune", rev = "bda97d85..." }` pinned; scaffold
  from `examples/hello` / `rune new` pattern (`rune-cli` installed at the same rev for
  `rune check` / `rune dev`; on Windows `rune dev` uses watch-and-restart).
- Other small crates: `reqwest` blocking + rustls, `serde`/`serde_json`, `chrono` (IST
  dates), `keyring` (Windows Credential Manager), maybe `rune-kit` for ready components.
- Binary name / window title: "EduNexa Admin". Default window 1280x800, min 1024x680.

### 2. Look and feel

- OpenCode Desktop's dark native aesthetic: near-black canvas, slightly raised panels with 1px
  hairlines, compact typography, generous but not marketing-sized spacing; spring-animated hover /
  press / selection; subtle focus rings; no heavy glass/blur gimmicks in the shell.
- Left sidebar (approx 220px): EduNexa white lockup at top, small "Admin" tag, nav items with
  icons (Overview, Competitions, Announcements, Courses, Students, OpenCode, Settings), admin
  name/email + sign out at the bottom. Content pane scrolls independently.
- Brand accent #3291FF for primary actions/focus; status pills (live green, upcoming blue,
  completed neutral, cancelled red), consistent token table in one theme module.
- Every interactive control has Rune role/label/checked/focusable for accessibility; Esc closes
  dialogs; visible keyboard focus; `impeccable` design rules apply during UI build.

### 3. Architecture

```
admin-desktop/src/
  main.rs          AppSpec, window, root state, scenes for headless snaps
  config.rs        non-secret settings JSON in %APPDATA%\EduNexaAdmin\config.json
  auth.rs          Supabase auth: password login, OAuth PKCE loopback, refresh, keyring storage
  supabase.rs      RPC client: apikey + bearer, error mapping, missing-RPC detection
  opencode.rs      service.json discovery, Basic auth, session/message/prompt polling client
  theme.rs         colors, type scale, spacing, motion tokens
  ui/              shared widgets: sidebar, list rows, pills, dialog, toasts, fields
  screens/         sign_in, overview, competitions, competition_detail (questions, entries),
                   announcements, courses, course_content, students, opencode_chat, settings
  api_types.rs     serde structs for rows/requests + validation helpers
```

- All network calls run on Rune `Latest` worker pools (blocking reqwest); screens keep explicit
  `Idle | Loading | Ready(data) | Error(msg) | BackendPending(feature)` states. No network on the
  UI thread. Polling (active session chat) uses a Rune timer or generation-guarded Latest loop.
- Local formula/validation logic lives in pure functions so `cargo test` covers them.

### 4. Sign-in and admin gate

- Supabase URL + publishable key constants copied from the site (public values, same project).
- Methods (both built; either works whichever way the admin account was created):
  - **Email + password**: `POST /auth/v1/token?grant_type=password` with `apikey`. Includes a
    "Forgot password?" link that posts to `/auth/v1/recover` and shows the server's answer
    (the site's email rate limit applies the same way).
  - **Continue with Google**: Supabase OAuth PKCE in the system browser, loopback listener at
    `http://127.0.0.1:<port>/callback`, exchange code at `/auth/v1/token?grant_type=pkce`.
    Requires the friend to add `http://127.0.0.1:*` (or the exact loopback pattern) to Supabase
    Auth redirect URLs; this is included in the friend handoff. If Supabase rejects the redirect,
    show a clear message telling the admin to use password login or ask for the redirect
    allowlist entry.
- After login: call `is_course_admin`. False → "This account is not an EduNexa administrator" +
  sign out. True → app shell. 401 on any later call → one refresh attempt
  (`grant_type=refresh_token`), then sign out.
- Store only the refresh token in Windows Credential Manager; access token stays in memory.
  Sign out calls `/auth/v1/logout` best-effort and removes the stored token.
- Never ship or ask for a service_role key.

### 5. Screens

1. **Sign in** — lockup, email/password, Continue with Google, inline error, loading state.
2. **Overview** — real counts from `admin_overview()` (students, courses, published courses,
   live competitions, upcoming competitions, registrations, attempts). "Live now" and "Next up"
   lists from `admin_list_competitions()` with countdown/status; quick actions Launch competition
   and New announcement. Missing RPC → the counts block shows a single "Backend update pending"
   notice; no fake numbers.
3. **Competitions** — all competitions from `admin_list_competitions()` (including cancelled):
   filter tabs All / Live / Upcoming / Past / Cancelled + search. Row shows title, effective status
   pill, date range (IST), points, prize/fee, questions count, registered count, attempts count.
   - Launch form equals the web form: title, description, starts/ends/deadline (IST), points,
     prize ₹, entry fee ₹, optional image. Uses existing `admin_create_competition`. Client-side
     validation mirrors the server (title non-empty, end > start, deadline <= start, non-negative
     whole numbers).
   - Edit (new RPC) same fields without slug change; Cancel/Restore via
     `admin_set_competition_cancelled` with confirm dialog.
   - Detail view tabs: Details, Questions, Entries.
4. **Exam questions** (inside competition detail) —
   - List from `admin_list_competition_questions` (includes answers; admin-only RPC).
   - Add/edit: question text, 2+ options, mark the correct option, points (>=0), sort order.
     Options saved as JSON array of strings; when loading legacy object options, keep each
     option's value and label and save correctly. Correct answer is stored as the option value
     string, matching `submit_competition_attempt` scoring.
   - Up/down reorder uses `admin_reorder_competition_questions`; delete with confirm. Editing
     while a competition is live shows a warning that in-progress students may see changed
     questions.
   - Client validation mirrors SQL (non-empty text, >= 2 distinct options, correct option chosen,
     points >= 0).
5. **Entries** (inside competition detail, new RPC) — registered students with name/email,
   registered time, registration status, and left-joined attempt (submitted time, score,
   correct/total, points awarded), sorted by points desc then name; read-only.
6. **Announcements** — list (active/inactive), compose title + body, publish/unpublish, delete
   with confirm; notice that active ones appear in the student bell. Uses new RPCs.
7. **Courses** — parity with web admin: list from `admin_list_courses` with search; price edit,
   approve price, publish/unpublish using existing RPCs; content view from
   `admin_get_course_content` editing module title/description/order and lesson title/content/
   order/published via existing RPCs. No create/delete. Same real-data-only rules; course content
   is never modified during development/testing.
8. **Students** — read-only list from `admin_list_students` (name, email, joined, enrollments,
   attempts, points), searchable. No destructive actions.
9. **OpenCode** — chat panel:
   - Discovery: read `%USERPROFILE%\.local\state\opencode\service.json`; `GET /api/info` with
     HTTP Basic `opencode:<password>`. If missing/unreachable show a friendly "OpenCode service
     not running" state with Retry (and a "Start OpenCode" hint; no forced spawn in v1).
   - Sessions list for the configured project directory (default `D:\EduNexa`, the same
     workspace as the owner's current OpenCode sessions; the agent has the same file-editing
     powers as in OpenCode — not sandboxed): `GET /api/session`
     filtered by directory, root sessions, newest first + "New chat" (`POST /api/session` with
     location directory).
   - Conversation: history from `GET /api/session/{id}/message` rendered as user/assistant text
     (tool/other parts shown compactly), composer sending `POST /api/session/{id}/prompt {text}`,
     Stop button = `POST /api/session/{id}/interrupt`. While active, poll active sessions and new
     messages ~1.5s and merge; Enter sends, Shift+Enter newline.
   - If a session has pending permission requests, show a banner ("Waiting for approval — open
     OpenCode to approve"); no approval endpoint is exposed in the verified API.
10. **Settings** — static assets folder for competition images (default
    `D:\EduNexa\frontend\static\assets\competition-images`), default OpenCode project
    directory, OpenCode service status, sign out, app version.

### 6. Supabase client behaviour

- Wrapper `rpc(name, body)` → `POST {SUPABASE_URL}/rest/v1/rpc/{name}` with headers `apikey`
  and `Authorization: Bearer <access token>`, JSON in/out. Errors parsed from PostgREST/
  Postgres message; shown human-readable.
- "Backend pending" detection: missing function (HTTP 404 / PGRST202 / "Could not find the
  function") maps to a dedicated state per feature with the migration filename to ask for. The
  rest of the app keeps working.

### 7. New backend (one migration file for the friend)

`supabase/migrations/20261219XXXXXX_admin_desktop_control.sql` (timestamp chosen at
implementation to sort after `20261219040137_profile_avatar_choice.sql`), with the repo-required
header: Purpose, Idempotency, Verification queries (read-only), Rollback note.

Schema risk: `student_profiles` is hosted-only (not created by any repo migration), so new
functions only reference columns already proven in live/repo code — `student_profiles.id` and
`student_profiles.full_name` (used by `admin_list_courses` and `leaderboard`), plus standard
`auth.users.email` / `auth.users.created_at` (schema-qualified because `search_path = ''`).
No other unproven profile columns are used. The migration's verification queries include calling
every new function as the admin so the friend sees any mismatch immediately on apply. Every function:
`security definer`, `set search_path = ''`, guard `if not public.is_course_admin() then raise
exception 'Administrator access is required' using errcode = '42501'`, revoke all from
public/anon/authenticated then grant execute to authenticated. No data mutation in the migration
itself. New table via `create table if not exists`.

- Table **announcements**: `id uuid pk default gen_random_uuid()`, `title text not null`
  (trimmed non-empty, max 120), `body text not null` (trimmed non-empty, max 2000),
  `is_active boolean not null default true`, `created_by uuid references auth.users(id) on
  delete set null`, `created_at timestamptz not null default now()`,
  `updated_at timestamptz not null default now()`. RLS enabled, no direct table grants
  (RPC-only, like course_admins).
- `admin_overview()` → one row: `students bigint, courses bigint, published_courses bigint,
  live_competitions bigint, upcoming_competitions bigint, registrations bigint, attempts bigint`
  (real counts from existing tables; cancelled excluded from live/upcoming).
- `admin_list_competitions()` → all competitions with every field the launch form accepts +
  `status` (via `competition_effective_status`), `registered_count`, `attempt_count`,
  `question_count`; newest start first.
- `admin_update_competition(p_competition_id, p_title, p_description, p_start_at, p_end_at,
  p_registration_deadline, p_points_available, p_prize_inr, p_entry_fee_inr, p_image_url)` →
  same validations as create; refuses cancelled rows; does not change slug or stored status.
- `admin_set_competition_cancelled(p_competition_id uuid, p_cancelled boolean)` → stored
  status 'cancelled' or 'upcoming' (effective status then derives from dates again). Refuses
  completed competitions only if `p_cancelled` true? (Builder confirms edge: allow cancelling
  upcoming/live; restoring always allowed). Cancel keeps rows/data (no deletes).
- `admin_list_competition_questions(p_competition_id uuid)` → id, question_text, options,
  correct_answer, points, sort_order ordered by sort_order, id.
- `admin_save_competition_question(p_id uuid, p_competition_id uuid, p_question_text text,
  p_options jsonb, p_correct_answer text, p_points integer, p_sort_order integer) returns uuid`
  → insert when p_id is null, update when set (must belong to competition); validates: text
  non-empty, options array with at least 2 non-empty option values, correct_answer equals one
  option's value (string / object value|id), points >= 0, sort_order >= 0; duplicate sort order
  raises a clear error.
- `admin_reorder_competition_questions(p_competition_id uuid, p_question_ids uuid[])` → sets
  sort_order = array index for current questions in one transaction; validates the id set matches
  the competition's questions exactly (then unique constraint cannot collide).
- `admin_delete_competition_question(p_id uuid)`.
- `admin_list_competition_entries(p_competition_id uuid)` → student_id, full_name, email,
  registration_status, registered_at, attempt fields (submitted_at, score, correct_answers,
  total_questions, points_awarded) via left join; registered first. Email from auth.users in the
  security-definer function (verify readable; fall back to name only if not).
- `admin_list_students()` → id, full_name, email, joined_at, enrollment_count, attempt_count,
  total_points (sum of points_awarded); newest first. (Builder confirms actual student_profiles
  columns in the migrations before writing.)
- `admin_list_announcements()` → all announcements.
- `admin_create_announcement(p_title text, p_body text) returns uuid` (sets created_by =
  auth.uid()), `admin_set_announcement_active(p_id uuid, p_active boolean)`,
  `admin_delete_announcement(p_id uuid)`.
- `list_active_announcements()` (student-facing, authenticated, not admin-gated) → id, title,
  body, created_at of `is_active` rows newest 20. No email/creator leaked.
- Friend handoff: a copy-paste prompt for the friend's agent (verified path, hash, one command to
  apply, verification queries, no secrets, exact report format) written to docs, following the
  `friend-agent-prompt` skill.

### 8. Student site announcements (small change outside /admin)

- In `frontend/leptos-app/src/app.rs` Topbar, replace the dead
  "Notifications are not available yet" text with a Resource that calls
  `list_active_announcements()` using the signed-in session (same SSR/hydrate pattern as other
  topbar data). The bell shows a small presence dot when there is at least one active
  announcement (no unread count / read-state table in v1); opening it lists title + body + date;
  empty or RPC-missing (pre-migration) shows "No announcements". No `/admin` routes, handlers,
  or pages are modified. Small CSS additions only if needed.
- Verified separately with the repo-required site checks (ssr cargo check, hydrate wasm check,
  cargo leptos build --release with the running exe stopped) and a browser look at the bell.

### 9. Competition image upload

- Desktop app stores images the same way the web server does: validate PNG/JPEG/WebP and
  <= 2 MB, write `comp-<random>.<ext>` into the configured static assets folder
  (`.../frontend/static/assets/competition-images/`), pass `/assets/competition-images/<file>`
  as `p_image_url`. On RPC failure delete the just-written file (same as web). Admin can also
  paste an existing URL instead. If the folder is missing/unwritable, show the path and the error;
  no silent fallback. (Remote-hosted site later would need storage upload — noted as a limit.)

### 10. Config and secrets

- `%APPDATA%\EduNexaAdmin\config.json`: static assets dir, OpenCode project dir, window size —
  no secrets.
- Refresh token: Windows Credential Manager via `keyring` (service "EduNexaAdmin", account
  "supabase-refresh").
- Public constants (Supabase URL, publishable key) are the same public values already in the
  frontend source.
- OpenCode password is read from `service.json` at runtime and never logged, displayed, or
  persisted elsewhere.

### 11. Verification

- `cargo test` in `admin-desktop`: pure validation/parsing tests (dates/IST, money/points,
  options/correct answer normalization, RPC error mapping incl. missing-function, service.json
  parsing, Basic auth header construction, message merge) + Rune `Runtime` interaction tests
  (click/tap flows on widgets like the hello example).
- HTTP client paths tested against a local std TCP mock server (login, refresh, RPC success/error,
  missing RPC, OpenCode session/message/prompt) — no real credentials in tests.
- Headless Rune scenes (`--snap` PNGs + `--tree` tree checks) for every screen/state: sign in,
  overview (fixtures), competitions list, launch dialog, detail/questions, entries,
  announcements, courses, students, chat, settings, backend-pending and error states. Inspect PNGs
  visually during development (saved to a scratch folder, not committed).
- Build: `cargo check`, `cargo build --release`, launch the real exe and eyeball the window.
- Live read-only smoke against real Supabase after the owner signs in (or does one live launch);
  no real course content edits. New write paths (question editor, announcements, cancel) are
  verified after the friend applies the migration; before that the backend-pending states are
  verified. Temporary announcement/test rows created during live checks are deleted afterwards.
- Site bell change: ssr check, hydrate wasm check, cargo leptos build --release, browser check.
- Actual command outputs pasted in the report; anything not verified is stated plainly.

### 12. Delivery / git

- Work on `feature/admin-desktop` in an isolated worktree off `origin/develop`; owner's
  `feature/inkfolk-studio-avatars` WIP in D:\EduNexa is untouched.
- No commits/pushes during development unless the owner says "push everything"; no PR unless
  asked; never push main.
- Final report: what is built, what works live, what waits on the friend's migration (with the
  handoff prompt), what was not verified, and how to launch the app.

## Builder-check resolutions (calls made here, not open questions)

- **Login**: support email+password, Google PKCE loopback, and a Forgot-password link; whichever
  matches the admin account works. Google loopback allowlist + migration apply are one combined
  ask to the friend.
- **Migration timing**: the app does not block on the friend. It ships with graceful
  "backend pending" states; definition of done includes those states verified, plus live write
  verification after the migration is applied (if applied during the work, verify live right away).
- **Hosted schema**: restrict SQL to columns proven in repo/live code (see section 7); no need for
  a schema dump first. Verification queries call every new function as admin.
- **Bell**: presence dot for "one or more active announcements", no unread/cleared state.
- **OpenCode chat directory**: default `D:\EduNexa`, changeable in Settings.
- **Branch base**: `origin/develop` (all merged work lands there since 2026-12-15 and it carries
  the current site code the bell change builds on; `origin/main` is stale).

## What is left to the builder

- Confirm exact Rune API for timers/polling, dialogs, text inputs, scrolling lists against the
  pinned rev and examples (hello, todo, fetch, settings); bump the pin only if that rev cannot
  build on Windows MSVC, and record it.
- Confirm actual `student_profiles` columns and whether security-definer functions can read
  `auth.users.email`; adjust the two student/entries RPCs accordingly.
- Pick the migration timestamp and verify no hash/path conflicts with existing migrations.
- Exact Rune theme values and screen composition details within the look described above.
- Test-only helper code (mock server) structure.
- Whether the Google OAuth loopback redirect needs an exact port instead of a wildcard in Supabase
  allowlist (state in the friend handoff).
