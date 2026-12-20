# EduNexa Admin Desktop Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development (or executing-plans) to implement task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a native Rust/Rune Windows desktop control room for the EduNexa admin (overview, competitions + exam questions + entries, announcements, courses, students, OpenCode chat) that works with the existing Supabase backend and degrades cleanly until one new SQL migration is applied.

**Architecture:** Standalone Cargo crate `admin-desktop/` using Rune (pinned dev rev) with blocking HTTP on `Latest` worker pools; pure logic modules (`api_types`, `auth`, `supabase`, `opencode`, `upload`, filters) unit-tested; Rune screens rendered headlessly with `--snap` / `--tree`; plus one Supabase migration + friend handoff prompt and a small student-bell change in the site Topbar.

**Tech Stack:** Rust (MSVC), Rune git rev `bda97d8515ee2a397df4a3382dd61e8523d450c8`, reqwest blocking + rustls, serde/serde_json, chrono, keyring, sha2, base64, rfd (image picker); Supabase REST/Auth RPCs; OpenCode HTTP API (Basic auth from `service.json`); site stays Axum + Leptos 0.8.

**Spec:** `docs/superpowers/specs/2026-12-19-admin-desktop-design.md` (read it first; it wins on any conflict).

## Global Constraints

- Work in an isolated worktree on branch `feature/admin-desktop` off `origin/develop` (use `using-git-worktrees`). Never touch D:\EduNexa's uncommitted `feature/inkfolk-studio-avatars` WIP in the main checkout.
- Do **not** git commit or push mid-way (owner rule: one commit/push only when he says "push everything"); never push main; no PR unless asked.
- Do **not** touch the website's `/admin`, `/admin/courses`, `/admin/competitions` routes, pages, or handlers. Course/lesson content is read-only for agents: never save or alter real course/lesson data during development or verification.
- No service_role key; never log/print/commit secrets or the OpenCode service password. Tokens only in Windows Credential Manager (tests use MemoryStore).
- Real data only: no fake numbers or dead buttons; missing backend RPCs show a "Backend update pending" state naming `20261219120000_admin_desktop_control.sql`.
- `admin-desktop` is standalone (not in the site build), `#![forbid(unsafe_code)]`; no Node/Python backend tooling. Rune version pinned to the rev above; bump only if that rev cannot build on Windows MSVC and record why.
- Site checks (for Task 12): ssr `cargo check --features ssr`, hydrate wasm `cargo check --target wasm32-unknown-unknown --features hydrate`, `cargo leptos build --release` (stop running `edunexa.exe` first); never `--all-features`. Paste real command output in reports; never claim an unrun check passed.
- Parallel streams may run only on disjoint path sets: Stream A `admin-desktop/**`, Stream B `supabase/migrations/20261219120000_admin_desktop_control.sql` + `docs/admin-desktop-friend-handoff.md`, Stream C `frontend/leptos-app/src/app.rs` + `frontend/static/assets/raycast/*.css` (bell only).

## Review Focus

- Google loopback rejected by Supabase redirect allowlist → clear actionable message, never an endless wait (tests: `parse_callback_code_maps_errors`, `redirect_not_allowed_maps_to_redirect_error`; error shown on Sign in, Task 3/7).
- Network failure/timeout during any RPC → screen shows error + Retry, never sticks on Loading (tests: `network_error_maps_to_network`, screen state error transitions, Task 4/8).
- Missing migration RPC (404/PGRST202/"Could not find the function") → `BackendPending` state with migration filename, not a generic error (test: `missing_rpc_maps_to_backend_pending`, Task 4/8–10).
- Editing legacy object-format options or duplicate sort order → no data loss / no unique-constraint crash (tests: `options_round_trip_preserves_object_values`, `validate_question_input_*`, reorder test; SQL reorder is atomic, Task 2/6/9).
- OpenCode service missing, stale `service.json`, malformed JSON, or wrong password (401) → friendly offline state with Retry; password never shown/logged (tests: `read_service_info_*`, `opencode_unauthorized_is_readable`, Task 5/11).
- IST datetime edges: deadline == start allowed, deadline > start rejected, end <= start rejected, invalid input rejected (tests: `validate_competition_input_*`, Task 2).

---

### Task 1: Isolated worktree + Rune scaffold that builds and renders headlessly

**Files:**
- Create: `admin-desktop/Cargo.toml`, `admin-desktop/src/main.rs`, `admin-desktop/.gitignore` (`/target`)

**Interfaces:**
- Produces: standalone crate `admin-desktop` (edition 2021, `#![forbid(unsafe_code)]`), pinned Rune rev, window title "EduNexa Admin", 1280x800, dark theme, headless scene CLI working.

- [ ] **Step 1:** Load `using-git-worktrees`, create branch `feature/admin-desktop` from `origin/develop` in an isolated worktree; `git fetch --prune origin` first. Record the worktree path.
- [ ] **Step 2:** Install Rune CLI at the pinned rev (`cargo install --git https://github.com/anomalyco/rune --rev bda97d8515ee2a397df4a3382dd61e8523d450c8 rune-cli`), or scaffold manually from Rune's `examples/hello` if the CLI install fails; keep `rune` pinned in `Cargo.toml`:
  `rune = { git = "https://github.com/anomalyco/rune", rev = "bda97d8515ee2a397df4a3382dd61e8523d450c8" }`
  plus `reqwest = { version = "0.12", default-features = false, features = ["blocking", "json", "rustls-tls"] }`, `serde = { version = "1", features = ["derive"] }`, `serde_json`, `chrono = { version = "0.4", default-features = false, features = ["clock", "std"] }`, `keyring = "3"`, `sha2`, `base64 = "0.22"`, `rand = "0.8"`, `rfd = "0.15"`.
- [ ] **Step 3:** Minimal `main.rs` (hello-style `rune::run(AppSpec::<State>)`) rendering dark window "EduNexa Admin" with a placeholder heading; read Rune examples `hello`, `fetch`, `todo`, `settings` from the cargo git checkout (`~/.cargo/git/checkouts/rune-*`) for exact APIs before writing UI code.
- [ ] **Step 4:** Run from `admin-desktop`: `cargo check` then `cargo run -- --snap target/snaps/hello.png`. Expected: exit 0 and a non-empty PNG at `admin-desktop/target/snaps/hello.png`. Inspect the PNG. Note any API/pin deviation in the task report.
- [ ] **Step 5:** Do not commit.

---

### Task 2: Data types, validation, IST dates, config, theme tokens

**Files:**
- Create: `admin-desktop/src/api_types.rs`, `admin-desktop/src/config.rs`, `admin-desktop/src/theme.rs`
- Modify: `admin-desktop/src/main.rs` (`mod` declarations)

**Interfaces (Produced):**
- `api_types::AdminCompetition { id: String, title: String, description: Option<String>, start_at: Option<String>, end_at: Option<String>, registration_deadline: Option<String>, status: String, points_available: i64, prize_inr: i64, entry_fee_inr: i64, image_url: Option<String>, registered_count: i64, attempt_count: i64, question_count: i64 }` (serde defaults on optional/numeric fields).
- `QuestionOption { label: String, value: String }`; `parse_options(&serde_json::Value) -> Vec<QuestionOption>` (strings → label=value; objects → `value|id` and `label|text|value|id`); `options_to_json(&[QuestionOption]) -> serde_json::Value` (plain strings when `label == value`, else `{"value","label"}`).
- `AdminQuestion { id, question_text, options: serde_json::Value, correct_answer: String, points: i64, sort_order: i64 }`; `CompetitionInput { title, description, start_at, end_at, registration_deadline, points_available: i64, prize_inr: i64, entry_fee_inr: i64, image_url: String }` (dates are local `YYYY-MM-DDTHH:MM` IST strings); `QuestionInput { question_text: String, options: Vec<QuestionOption>, correct_value: String, points: i64 }`; `CompetitionEntry`, `StudentRow`, `AdminAnnouncement`, `Overview` (fields exactly as design section 7), `AdminCourse` (id, title, slug, programming_language, level, price_inr: Option<i64>, price_approved, price_approved_by, price_approved_by_name, price_approved_at, is_published, module_count: i64, lesson_count: i64), `ContentRow` (module_id, module_title, module_description, module_sort_order: i64, lesson_id: Option<String>, lesson_title: Option<String>, lesson_content: Option<String>, lesson_sort_order: Option<i64>, lesson_is_published: Option<bool>).
- `ist_rfc3339(local: &str) -> Result<String, String>` ("2026-12-20T10:00" → "2026-12-20T10:00:00+05:30"); `validate_competition_input(&CompetitionInput) -> Result<(), String>` (title non-empty; valid dates; end > start; deadline <= start; amounts >= 0); `slugify(&str) -> String` (lowercase ascii alnum → `-`, collapse, fallback "competition"); `validate_question_input(&QuestionInput) -> Result<(), String>` (text non-empty, >= 2 options with non-empty distinct values, correct_value matches one value, points >= 0); `validate_announcement(title, body) -> Result<(), String>` (trimmed 1..=120 title, 1..=2000 body); `fmt_ist(iso: &str) -> String` (display helper, falls back to raw).
- `config::Config { static_assets_dir: String, opencode_dir: String, window_w: f32, window_h: f32 }`; `Config::default()` → static dir `D:\EduNexa\frontend\static\assets\competition-images`, opencode dir `D:\EduNexa`, 1280x800; `Config::load()` / `Config::save(&self)` at `%APPDATA%\EduNexaAdmin\config.json`; `Config::load_from(Path) -> Config`, `Config::save_to(&self, Path) -> Result<(),String>`.
- `theme.rs`: color/spacing/type/motion token structs or consts used by all screens (dark near-black canvas, raised panel, hairline, text, muted, accent `#3291FF`, status colors, radius, font sizes, motion constants).

- [ ] **Step 1: Write failing tests** in `api_types.rs` / `config.rs` `#[cfg(test)]` modules:
  - `validate_competition_input_accepts_edge_deadline_equal_to_start` (deadline == start, end 2h later → Ok; `ist_rfc3339("2026-12-20T10:00")` == `"2026-12-20T10:00:00+05:30"`).
  - `validate_competition_input_rejects_bad_windows_and_amounts` (end <= start, deadline > start, invalid date, empty title, negative points/prize/fee → Err).
  - `options_round_trip_preserves_object_values`: input `[{"value":"a","label":"Alpha"}, "Beta"]` → parse gives `[{label:"Alpha",value:"a"},{label:"Beta",value:"Beta"}]`; `options_to_json` gives `[{"value":"a","label":"Alpha"},"Beta"]`.
  - `validate_question_input_rejects_short_duplicate_or_wrong_correct` (1 option; duplicate values; correct_value not in options; negative points; empty text → Err; valid → Ok).
  - `validate_announcement_trims_and_enforces_lengths` (empty/121-char title/2001-char body → Err; 120/2000 → Ok).
  - `slugify_matches_web_rules` (`"Weekly Tech & Logic Sprint!"` → `"weekly-tech-logic-sprint"`, `"!!!"` → `"competition"`).
  - `serde_defaults_tolerate_missing_columns` (deserialize `{"id":"c1","title":"T"}` into `AdminCompetition` without error).
  - `config_roundtrip_in_temp_dir` (save_to/load_from a temp file; defaults contain `competition-images` and `D:\EduNexa`).
- [ ] **Step 2:** Run `cargo test api_types config` → FAIL (unimplemented/missing).
- [ ] **Step 3:** Implement the types/functions; keep all pure and dependency-light.
- [ ] **Step 4:** Run `cargo test` → PASS (record output).

---

### Task 3: Auth client (password, refresh, PKCE Google loopback, recover, keyring) + mock server helper

**Files:**
- Create: `admin-desktop/src/auth.rs`, `admin-desktop/src/test_support.rs` (test-only HTTP mock: binds `127.0.0.1:0`, queue of (method, path-prefix, status, body), records requests, joined on drop)
- Modify: `admin-desktop/src/main.rs`, `admin-desktop/Cargo.toml` if `tempfile` dev-dep needed

**Interfaces (Produced):**
- `Tokens { access_token: String, refresh_token: String, expires_at: i64 }`
- `trait TokenStore: Send + Sync { fn load(&self) -> Option<String>; fn save(&self, refresh: &str) -> Result<(), String>; fn clear(&self); }`; `KeyringStore` (service "EduNexaAdmin", account "supabase-refresh"); `MemoryStore`.
- `enum AuthError { InvalidCredentials(String), RedirectNotAllowed(String), RateLimited(String), Network(String), Message(String) }`
- `AuthClient::new(base_url: String, publishable_key: String, store: Arc<dyn TokenStore>) -> Self` with: `sign_in_password(&self, email, password) -> Result<Tokens, AuthError>`; `refresh(&self, refresh_token: &str) -> Result<Tokens, AuthError>`; `recover(&self, email) -> Result<(), AuthError>`; `logout(&self, access_token: &str) -> Result<(), AuthError>`; `google_flow(&self) -> Result<Tokens, AuthError>` (PKCE S256, opens `{base}/auth/v1/authorize?provider=google&redirect_to=http://127.0.0.1:{port}/callback&code_challenge=...&code_challenge_method=S256&flow_type=pkce` via `cmd /C start "" <url>`, single-request loopback listener with 180s timeout, then `POST /auth/v1/token?grant_type=pkce` body `{auth_code, code_verifier}`); `stored_refresh`, `store_refresh`, `clear_store`.
- Pure helpers: `pkce_pair() -> (String, String)` (43–128 char URL-safe verifier; challenge = base64url-nopad(SHA-256(verifier))); `parse_callback_code(query: &str) -> Result<String, AuthError>`; `pkce_exchange_body(code: &str, verifier: &str) -> serde_json::Value`; `map_auth_error(status: u16, body: &str) -> AuthError`.
- Auth calls send `apikey: <publishable_key>` and json content-type. Supabase URL/key constants live here (copied from site: `https://yloagrmcpgpaxeohinzh.supabase.co`, publishable key string from `frontend/leptos-app/src/app.rs`).

- [ ] **Step 1: Write failing tests:**
  - `pkce_challenge_is_s256_of_verifier`: for fixed verifier `"dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"`, challenge equals `"E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"` (RFC 7636 vector); random pair verifier length in 43..=128.
  - `parse_callback_code_maps_errors`: `"code=abc&state=x"` → `Ok("abc")`; `"error=access_denied&error_description=User+denied"` → Err(message contains "denied").
  - `redirect_not_allowed_maps_to_redirect_error`: `map_auth_error(400, r#"{"error":"invalid_request","error_description":"redirect_uri is not allowed"}"#)` → `AuthError::RedirectNotAllowed` whose text tells admin to use password login or ask for redirect allowlist.
  - `password_sign_in_stores_refresh_and_maps_invalid_credentials`: mock 200 `{"access_token":"at","refresh_token":"rt","expires_at":123,"user":{"id":"u1"}}` → tokens returned and MemoryStore has "rt"; mock 400 `{"error":"invalid_grant","error_description":"Invalid login credentials"}` → `InvalidCredentials`.
  - `refresh_recover_logout_hit_expected_endpoints`: assert paths `/auth/v1/token?grant_type=refresh_token`, `/auth/v1/recover`, `/auth/v1/logout`, `apikey` header present.
  - `network_failure_is_network_error`: unused port → `AuthError::Network`.
- [ ] **Step 2:** `cargo test auth` → FAIL.
- [ ] **Step 3:** Implement `test_support.rs` and `auth.rs`.
- [ ] **Step 4:** `cargo test` → PASS.

---

### Task 4: Supabase RPC client + error mapping + refetch-once-on-401

**Files:**
- Create: `admin-desktop/src/supabase.rs`

**Interfaces (Consumes: Task 2 types, Task 3 `Tokens`/`AuthClient`; Produces):**
- `pub const MIGRATION: &str = "20261219120000_admin_desktop_control.sql";`
- `enum ApiError { Unauthorized, BackendPending { feature: String, migration: String }, Message(String), Network(String) }`
- `SupabaseClient::new(base_url, publishable_key, auth: Arc<AuthClient>, store: Arc<dyn TokenStore>, http: reqwest::blocking::Client) -> Self`; `set_session(Tokens)`, `clear_session()`, `update_tokens(Tokens)` (after refresh).
- `rpc<T: DeserializeOwned>(&self, feature: &str, name: &str, body: serde_json::Value) -> Result<T, ApiError>` and `rpc_list<T: DeserializeOwned>(&self, feature, name, body) -> Result<Vec<T>, ApiError>`.
  - Headers `apikey` + `Authorization: Bearer <access>`; empty/null body maps to `()` via `serde_json::from_str("null")`; 401 → single refresh using `auth.refresh(stored_refresh)` (also tries in-memory refresh token first), save new refresh to store, retry once; refresh fail/second 401 → `Unauthorized` + clear session/store; 404 or body containing `PGRST202`/`Could not find the function` → `BackendPending { feature: feature.to_string(), migration: MIGRATION.to_string() }`; transport error → `Network`; else `Message` from `message`/`error_description`/`error`/`msg` field or raw body trimmed.
- Wrappers (each passes its feature label; JSON keys are Postgres param names): `is_admin` ("is_course_admin"); `overview() -> Result<Overview, ApiError>` (rpc_list, first row, error if empty); `list_competitions`, `create_competition(&CompetitionInput, slug) -> Result<String, ApiError>` (params p_title, p_slug, p_description, p_start_at, p_end_at, p_registration_deadline, p_points_available, p_prize_inr, p_entry_fee_inr, p_image_url; dates via `ist_rfc3339`; empty image → Null), `update_competition(id, &CompetitionInput)` (`p_competition_id` + same fields), `set_competition_cancelled(id, cancelled)`, `list_questions(comp_id)`, `save_question(id: Option<&str>, comp_id, &QuestionInput, sort_order) -> Result<String, ApiError>` (p_id nullable, p_options = `options_to_json`, p_correct_answer = correct_value), `reorder_questions(comp_id, &[String])`, `delete_question(id)`, `list_entries(comp_id)`, `list_students()`, `list_announcements()`, `create_announcement(title, body) -> Result<String, ApiError>`, `set_announcement_active(id, active)`, `delete_announcement(id)`, `list_courses()`, `get_course_content(course_id)`, `set_course_price(course_id, price_inr)`, `approve_course_price(course_id)`, `set_course_published(course_id, published)`, `update_course_module(module_id, title, description, sort_order)`, `update_course_lesson(lesson_id, title, content, sort_order, is_published)`.
- Feature labels: "overview", "competitions", "questions", "entries", "students", "announcements", "courses".

- [ ] **Step 1: Write failing tests** (with mock server + MemoryStore + AuthClient):
  - `rpc_success_decodes_overview_and_void`: overview array `[{"students":3,"courses":4,"published_courses":2,"live_competitions":1,"upcoming_competitions":2,"registrations":10,"attempts":5}]`; a void call with 200 empty body returns `()`; check JSON keys sent for `create_competition` (p_title, p_slug, p_start_at "...+05:30", p_image_url null) and `save_question` (p_id null, p_options array, p_correct_answer).
  - `missing_rpc_maps_to_backend_pending`: 404 body `{"code":"PGRST202","message":"Could not find the function public.admin_overview"}` → `BackendPending { feature: "overview", migration: MIGRATION }`.
  - `error_message_is_extracted`: 400 `{"message":"Administrator access is required."}` → `Message("Administrator access is required.")`.
  - `unauthorized_refreshes_once_then_succeeds`: queue rpc 401, refresh 200 new tokens, rpc retry 200; asserts 2 rpc requests + 1 refresh + store updated; and failure case where refresh 400 → `Unauthorized` and store cleared.
  - `network_error_maps_to_network`.
- [ ] **Step 2:** `cargo test supabase` → FAIL.
- [ ] **Step 3:** Implement `supabase.rs`.
- [ ] **Step 4:** `cargo test` → PASS.

---

### Task 5: OpenCode local service client

**Files:**
- Create: `admin-desktop/src/opencode.rs`

**Interfaces (Produced):**
- `ServiceInfo { url: String, password: String }`; `read_service_info(path: &Path) -> Result<ServiceInfo, String>` (JSON keys `url`, `password`, both non-empty); `default_service_path() -> PathBuf` (`%USERPROFILE%\.local\state\opencode\service.json`); `basic_auth_header(password: &str) -> String` (`Basic ` + base64("opencode:"+password)); errors must never include the password.
- `enum ChatRole { User, Assistant }`; `ChatItem { role: ChatRole, text: String }`; `extract_chat_items(messages: &serde_json::Value) -> Vec<ChatItem>` (reads `data` array: user payload text `payload.text` or `text`; assistant `content` array text parts with `type == "text"` → `text`; ignores tool/other parts; malformed → skip item, never panic).
- `SessionSummary { id: String, title: String, updated_at: Option<String> }`.
- `OpencodeClient::new(info: ServiceInfo, http: reqwest::blocking::Client) -> Self`; `connect_default() -> Result<Self, String>` (read default service path); methods: `info(&self) -> Result<serde_json::Value, String>`; `list_sessions(&self, directory: &str) -> Result<Vec<SessionSummary>, String>` (`GET {url}/api/session?parentID=null&order=desc&directory=<encoded>`); `create_session(&self, directory: &str) -> Result<SessionSummary, String>` (`POST /api/session {location:{directory}}`); `messages(&self, session_id: &str) -> Result<Vec<ChatItem>, String>` (`GET /api/session/{id}/message?order=asc`); `send_prompt(&self, session_id: &str, text: &str) -> Result<(), String>` (`POST /api/session/{id}/prompt {text}`); `interrupt(&self, session_id: &str)`; `active_sessions(&self) -> Result<Vec<String>, String>` (from `{data: {id: ...}}` keys); `pending_permissions(&self, session_id: &str) -> Result<usize, String>` (`GET /api/session/{id}/permission` count of `data`). 401/403 → `Err("OpenCode service rejected the connection")` (no secrets).
- Assumption: `/api/session` items have `id`, `title`, `time.updated`; `location.directory` filter is server-side. Executor verifies the exact JSON shapes with read-only calls against the running local service during development (never print secrets; never send prompts in tests).

- [ ] **Step 1: Write failing tests:**
  - `read_service_info_parses_and_rejects_missing_fields` (temp file; missing password → Err; error text lacks any password).
  - `basic_auth_header_matches_basic_opencode_password`: password `"pw"` → `"Basic " + base64("opencode:pw")`.
  - `extract_chat_items_reads_text_only`: fixture data with user text `"hi"`, assistant content `[{"type":"text","text":"hello"},{"type":"tool","name":"x"}]`, and a malformed item → `[User "hi", Assistant "hello"]`.
  - `mock_endpoints_and_auth_header`: list/create/messages/prompt/interrupt/active/permissions hit expected paths + methods with `Authorization` basic header and encoded directory query.
  - `opencode_unauthorized_is_readable`: 401 → error contains "rejected the connection" and does not contain password; network error → readable string.
- [ ] **Step 2:** `cargo test opencode` → FAIL.
- [ ] **Step 3:** Implement `opencode.rs`.
- [ ] **Step 4:** `cargo test` → PASS.

---

### Task 6 (Stream B — can run in parallel with Tasks 2–5): Supabase migration + friend handoff prompt

**Files:**
- Create: `supabase/migrations/20261219120000_admin_desktop_control.sql`, `docs/admin-desktop-friend-handoff.md`

**Interfaces:**
- Produces the exact RPC names/params/columns consumed by Task 4 and the site (Task 12: `list_active_announcements()`).

- [ ] **Step 1:** Write the migration per spec section 7: repo-required header (Purpose, Idempotency, Verification queries read-only, Rollback), `announcements` table (create table if not exists; RLS enabled; no anon/authenticated grants), and every function: `admin_overview`, `admin_list_competitions`, `admin_update_competition`, `admin_set_competition_cancelled`, `admin_list_competition_questions`, `admin_save_competition_question`, `admin_reorder_competition_questions`, `admin_delete_competition_question`, `admin_list_competition_entries`, `admin_list_students`, `admin_list_announcements`, `admin_create_announcement`, `admin_set_announcement_active`, `admin_delete_announcement`, `list_active_announcements`. Every admin function: `security definer`, `set search_path = ''`, `if not public.is_course_admin() then raise exception 'Administrator access is required' using errcode = '42501';`, revoke all from public/anon/authenticated then grant execute to authenticated. Validate inputs with clear messages (mirroring Task 2 rules; options as strings or objects value/id; correct_answer must equal an option's value; sort orders non-negative; reorder validates exact id set then sets sort_order = index in one transaction). Use `public.competition_effective_status` for status and only proven columns (`student_profiles.id/full_name`, `auth.users.email`, `auth.users.created_at`; schema-qualify `auth.`/`public.` because search_path is empty). Announcements: title trimmed 1..=120, body trimmed 1..=2000, created_by = auth.uid(), list_active returns active rows newest 20 (id,title,body,created_at). `admin_set_competition_cancelled` sets stored `status='cancelled'` or `'upcoming'` (never deletes; restoring allowed; cancelling completed also allowed=false? — cancelling any non-cancelled row is allowed, restoring any cancelled row). Verification queries call every new RPC as admin (with a note they require a logged-in admin SQL session) and read-only catalog checks; rollback drops functions/table.
- [ ] **Step 2:** Mechanical self-checks (run and record counts): `rg -c "security definer" migration` == number of SQL functions; `rg -c "is_course_admin\(\)" migration` >= admin function count (15 with reorder/cancel etc.); `rg -c "set search_path = ''" migration` == function count; `rg -c "grant execute on function" ...` == function count; `rg -c "revoke all on function" ...` == function count; no `drop table`/`delete from`/`update public.` statements. Have a fresh reviewer subagent audit the SQL for privilege leaks, missing guards, idempotency, and valid plpgsql.
- [ ] **Step 3:** Write `docs/admin-desktop-friend-handoff.md` using the `friend-agent-prompt` skill: exact file path, SHA-256 hash of the migration, one clear ask (run in Supabase SQL editor), also ask to add loopback redirect pattern `http://127.0.0.1:*` (and `http://localhost:*`) to Auth Redirect URLs for Google desktop login, read-only verification queries to run after, no secrets, expected report format, and a negative prompt (do not modify course content or rerun old migrations).
- [ ] **Step 4:** Recompute SHA-256 after any SQL edit; do not apply to the DB yourself.

---

### Task 7: App shell, theme/widgets, Sign in, Settings, startup + navigation

**Files:**
- Create: `admin-desktop/src/app.rs`, `admin-desktop/src/ui/mod.rs`, `admin-desktop/src/ui/widgets.rs`, `admin-desktop/src/screens/mod.rs`, `admin-desktop/src/screens/sign_in.rs`, `admin-desktop/src/screens/settings.rs`, `admin-desktop/src/fixtures.rs` (test/snapshot data only)
- Modify: `admin-desktop/src/main.rs` (AppSpec, scenes, window 1280x800 dark)

**Interfaces (Consumes: Tasks 2–5; Produces):**
- `pub enum Screen { SignIn, Overview, Competitions, Announcements, Courses, Students, Opencode, Settings }`.
- Root `AppState` holding screen, auth/session state, config, clients (SupabaseClient, Arc<AuthClient>, optional OpencodeClient), per-screen state, and action/toast state; view dispatch in `app::view`. Use Rune `Latest` worker pools for all I/O; every screen state is `Idle | Loading | Ready(..) | Error(String) | BackendPending(String)` (shared `LoadState<T>` in widgets).
- Startup decision (pure, tested): `startup_step(has_stored_refresh: bool) -> StartupStep` (`RefreshThenGate` vs `ShowSignIn`); after refresh call `is_admin`: false → `SignedInNotAdmin` error + sign out; true → Overview.
- `SignInState { email, password, busy, error }`; `validate_sign_in(&SignInState) -> Result<(), String>` (email contains '@' and non-empty, password non-empty); pure `sign_in_error_line(&AuthError) -> String` (RedirectNotAllowed explains password login / redirect allowlist; InvalidCredentials clear; RateLimited; Network).
- `SettingsState`: edits config fields, Save persists via `Config::save`, shows OpenCode service status (read `read_service_info` + `info()` on worker), sign out button.
- Sidebar: EduNexa lockup text/brand, "Admin" tag, 7 nav items (keys `nav-overview`, `nav-competitions`, `nav-announcements`, `nav-courses`, `nav-students`, `nav-opencode`, `nav-settings`), admin email, sign out. Theme tokens from `theme.rs`; accessible roles/labels; Esc closes dialogs.
- Scenes for headless runs: `sign_in`, `sign_in_error`, `settings`, `shell_overview_fixture` (later tasks add theirs). Snaps go to `admin-desktop/target/snaps/`.

- [ ] **Step 1: Write failing pure tests** (`screens/sign_in.rs`, `app.rs`): `validate_sign_in_requires_email_and_password`; `sign_in_error_line_explains_redirect_not_allowed` (contains "password" and "redirect"); `startup_step_prefers_refresh_when_stored_token_exists`.
  Add one Rune `Runtime` interaction test following `examples/hello` (click `nav-settings` → `state.screen == Screen::Settings`; or click the sign-in submit with empty fields → error state, not navigation).
- [ ] **Step 2:** `cargo test` → FAIL.
- [ ] **Step 3:** Implement app root, widgets, sidebar, Sign in (password, Continue with Google via worker, Forgot password link), Settings, startup refresh/gate flow. Implement `fixtures.rs` sample data for snapshot scenes only (never used in normal run).
- [ ] **Step 4:** Run `cargo test` → PASS. Run headless snaps for `sign_in`, `sign_in_error`, `settings`; check `--tree` includes labels "Email", "Password", "Sign in", "Continue with Google"; inspect PNGs.

---

### Task 8: Overview + Competitions (list, launch, edit, cancel/restore) + image upload

**Files:**
- Create: `admin-desktop/src/screens/overview.rs`, `admin-desktop/src/screens/competitions.rs`, `admin-desktop/src/upload.rs`
- Modify: `admin-desktop/src/app.rs`, `screens/mod.rs`, `fixtures.rs`, `main.rs` scenes

**Interfaces (Consumes: Tasks 2–5, 7; Produces):**
- `upload::validate_image(path: &Path, bytes: &[u8]) -> Result<(String /*ext*/, &'static str /*mime*/), String>` (png/jpg/jpeg/webp, <= 2_000_000 bytes); `save_competition_image(dir: &Path, bytes: &[u8], ext: &str) -> Result<String /* /assets/competition-images/comp-<hex>.<ext> */, String>` (creates dir, unique `comp-<16 hex>` name, same URL shape as web; caller deletes file if RPC fails).
- `enum CompTab { All, Live, Upcoming, Past, Cancelled }`; `filter_competitions(list: &[AdminCompetition], tab: CompTab, query: &str) -> Vec<AdminCompetition>` (status match; case-insensitive title/description search).
- `OverviewScreen` state: loads `overview()` + `list_competitions()`; cards for the 7 real counts; "Live now" and "Next up" lists; quick actions open launch form / announcement composer; `BackendPending` notice replaces counts block with migration filename.
- `CompetitionsScreen` state: tabs, search field, list rows (title, status pill, dates via `fmt_ist`, points, prize/fee ₹, registered/attempts/questions counts), Launch button opening form dialog (all Task 7-style fields + file picker via `rfd` on worker thread reading bytes + optional manual image URL field), Edit dialog prefilled, Cancel/Restore confirm dialog. On launch success: toast + reload list; on failure: delete saved image + show API error; BackendPending for list/RPCs shows pending state with retry.

- [ ] **Step 1: Write failing tests:** `filter_competitions_by_tab_and_query` (live case, "cancelled" excluded from All? — All includes cancelled; Live only effective "live"; query matches title case-insensitively); `validate_image_rejects_bad_type_and_oversize` (gif → Err; 2_000_001 bytes → Err; png 10 bytes → Ok(("png","image/png"))); `save_competition_image_writes_expected_url` (temp dir; file exists; URL starts "/assets/competition-images/comp-" and ends ".png").
- [ ] **Step 2:** `cargo test` → FAIL.
- [ ] **Step 3:** Implement `upload.rs`, `overview.rs`, `competitions.rs`; wire into root and scenes (`overview`, `overview_pending`, `competitions`, `competitions_launch`, `competitions_edit`, `competitions_cancelled`).
- [ ] **Step 4:** `cargo test` → PASS; run headless snaps + inspect PNGs and `--tree` labels; confirm BackendPending notice contains the migration filename.

---

### Task 9: Competition detail — exam questions editor + entries

**Files:**
- Create: `admin-desktop/src/screens/questions.rs`, `admin-desktop/src/screens/entries.rs`
- Modify: `app.rs` (competition detail screen state + tabs Details | Questions | Entries), `screens/mod.rs`, `fixtures.rs`, `main.rs` scenes

**Interfaces (Consumes: Tasks 2–4, 7–8; Produces):**
- `move_question(ids: &[String], index: usize, delta: isize) -> Vec<String>` (no-op at bounds; swaps neighbor).
- `question_to_input(form: &QuestionForm) -> QuestionInput` + `ensure_option_input(options: &mut Vec<QuestionOption>)` helpers.
- Questions tab: list sorted by sort_order (question text, points, option preview, correct answer highlighted), Add question, Edit, Delete (confirm), Up/Down (calls `reorder_questions` when list non-empty), live-competition warning banner ("students taking this exam now may see changed questions"), form dialog: text, options editor (2+, add/remove, label + optional distinct value preserving legacy object options), correct option selector, points, sort order (index based on position). On save: reload list. BackendPending state.
- Entries tab: table from `list_entries` (name, email, registered time, registration status, submitted time, score, correct/total, points), sorted by points desc then name, empty state, BackendPending state.

- [ ] **Step 1: Write failing tests:** `move_question_swaps_and_clamps_at_bounds`; `question_form_normalizes_options_and_correct_value` (object-format legacy option keeps value; validate rejects duplicate values / no correct option).
- [ ] **Step 2:** `cargo test` → FAIL.
- [ ] **Step 3:** Implement; add scenes `questions`, `question_edit`, `questions_pending`, `entries`, `entries_pending`.
- [ ] **Step 4:** `cargo test` → PASS; headless snaps + inspect PNGs.

---

### Task 10: Announcements, Students, Courses (catalog + content editor)

**Files:**
- Create: `admin-desktop/src/screens/announcements.rs`, `screens/students.rs`, `screens/courses.rs`
- Modify: `app.rs`, `screens/mod.rs`, `fixtures.rs`, `main.rs` scenes

**Interfaces (Consumes: Tasks 2–4, 7; Produces):**
- `filter_students(list: &[StudentRow], query: &str) -> Vec<StudentRow>` (case-insensitive name/email).
- `filter_courses(list: &[AdminCourse], query: &str) -> Vec<AdminCourse>` (title/language).
- `ModuleGroup { module_id, title, description, sort_order, lessons: Vec<LessonRow> }`; `group_content(rows: &[ContentRow]) -> Vec<ModuleGroup>` (order by module_sort_order, then lesson_sort_order; skip empty lesson rows for lesson list but keep module).
- Announcements screen: list with Active/Inactive filter, compose dialog (title, body, validation via `validate_announcement`), publish/unpublish, delete with confirm; notice "Active announcements appear in the student site's notification bell."; BackendPending state.
- Students screen: read-only table (name, email, joined via `fmt_ist`, enrollments, attempts, points), search, empty state.
- Courses screen: list with search, badges (approved/published), price edit field + Save price, Approve price, Publish/Unpublish, "Manage content" opening content dialog grouped by module: edit module title/description/sort order; per lesson edit title/content (multiline), sort order, published toggle; save buttons call existing RPCs, reload after save; errors shown in dialog; BackendPending handling (admin_list_courses exists, so only new-announcement paths can be pending; students uses new RPC).

- [ ] **Step 1: Write failing tests:** `filters_match_case_insensitively`; `group_content_orders_modules_and_lessons_and_keeps_empty_modules`; announcement validation reuses Task 2 `validate_announcement` (test 121-char title error rendered in form state).
- [ ] **Step 2:** `cargo test` → FAIL.
- [ ] **Step 3:** Implement; add scenes `announcements`, `announcements_compose`, `announcements_pending`, `students`, `courses`, `courses_content`.
- [ ] **Step 4:** `cargo test` → PASS; headless snaps + inspect PNGs.

---

### Task 11: OpenCode chat screen

**Files:**
- Create: `admin-desktop/src/screens/opencode_chat.rs`
- Modify: `app.rs`, `screens/mod.rs`, `fixtures.rs`, `main.rs` scenes

**Interfaces (Consumes: Tasks 5, 7; Produces):**
- `ChatState`: service status (Connecting | Online | Offline(String)), sessions list, selected session id, messages Vec<ChatItem>, composer text, busy/sending, active flag, pending_permissions count, last poll error. Poll messages + active_sessions ~1.5s while a session is open (use Rune timer/poll mechanism from examples; generation guard so stale results are dropped). `merge_chat_items(prev: &[ChatItem], next: Vec<ChatItem>) -> Vec<ChatItem>` (latest server list wins, dedupe consecutive identical text).
- UI: left column sessions (title/updated, New chat calls create_session with configured directory), right pane message history (roles styled user vs assistant), composer (Enter send → send_prompt, Shift+Enter newline), Stop button → interrupt when active, pending permission banner ("Waiting for approval — open OpenCode to approve"), Offline state with Retry button, connects on screen open using `connect_default()` + `info()`.

- [ ] **Step 1: Write failing tests:** `merge_chat_items_dedupes_and_replaces`; `send_blocked_when_empty_or_no_session`; `offline_state_from_missing_service_file_is_readable` (construct via temp path/missing file; message tells user to open OpenCode).
- [ ] **Step 2:** `cargo test` → FAIL.
- [ ] **Step 3:** Implement; add scenes `opencode_sessions`, `opencode_chat`, `opencode_offline`. Add an `#[ignore]` read-only live test `live_opencode_lists_sessions` that calls `OpencodeClient::connect_default()?.list_sessions("D:\\EduNexa")` against the real local service (no prompts, prints only count).
- [ ] **Step 4:** `cargo test` → PASS; headless snaps + inspect PNGs; run `cargo test -- --ignored live_opencode_lists_sessions` and record result (read-only; if the service isn't running, report that, don't fake it).

---

### Task 12 (Stream C — can start once worktree exists; disjoint paths): Student bell announcements

**Files:**
- Modify: `frontend/leptos-app/src/app.rs` (Topbar notifications block only; add `AnnouncementItem` + ssr loader), `frontend/static/assets/raycast/app-shell.css` (or `app-ui.css`: dot + list styles; smallest existing file/pattern)

**Interfaces:**
- SSR loader `load_active_announcements(user: &SessionUser) -> Vec<AnnouncementItem>` calling `sb_post(&user.token, "/rest/v1/rpc/list_active_announcements", json!({}))`; `AnnouncementItem { id: String, title: String, body: String, created_at: Option<String> }`; non-ssr branch returns empty vec (same pattern as existing topbar loaders). Resource inside `Topbar` mirroring the existing `chip`/`is_admin` Resource pattern; if RPC missing/fails → empty list ("No announcements").
- Bell markup: count of active announcements > 0 → small dot (`.notif-dot`, aria-label "Notifications, new announcements"); popup lists each active announcement's title, body, formatted date; empty → existing "No announcements" line (replace dead text). No `/admin` changes; no new route.

- [ ] **Step 1:** Implement with `git diff` scoped to the Topbar block + CSS. Check `git diff origin/develop -- frontend/leptos-app/src/app.rs | rg "admin"` shows no changed admin lines.
- [ ] **Step 2:** Verify separately (paste output):
  - `cargo check --features ssr` (in `frontend/leptos-app`)
  - `cargo check --target wasm32-unknown-unknown --features hydrate`
  - `cargo leptos build --release` (only after stopping any running `edunexa.exe`; never `--all-features`)
  - Start the site locally briefly and load `/dashboard` signed-out/in? At minimum load `/` and `/login` to confirm no console/build breakage; full bell-with-data browser check happens in Task 13 after the migration is applied.

---

### Task 13: Whole-branch verification, live checks, release build, report

**Files:** none new (scratch snaps under `admin-desktop/target/snaps/`, untracked/ignored).

- [ ] **Step 1:** From `admin-desktop`: `cargo test` (all), `cargo check`, `cargo build --release`; launch `target/release/admin-desktop.exe` briefly to confirm the window opens and closes; record outputs.
- [ ] **Step 2:** Regenerate every headless scene PNG and `--tree` dump; inspect each PNG (sign in, sign in error, settings, overview, overview pending, competitions x4, questions x3, entries x2, announcements x3, students, courses x2, opencode x3). Confirm no clipped text, no fake values, consistent dark OpenCode-Desktop-like styling.
- [ ] **Step 3:** Site checks (ssr, hydrate, cargo leptos build --release) with pasted output; ensure `/admin` diff untouched.
- [ ] **Step 4:** Live smoke: launch the built app and have the owner sign in once (or report "live sign-in pending owner"). Read-only live checks allowed without owner: OpenCode `list_sessions` ignored test. If the migration is applied during the work: verify `admin_overview`, list RPCs, create+delete a temporary announcement (cleanup verified), site bell shows the announcement in browser then returns to empty after delete; never modify course/lesson content; competition/Q write checks only with temporary data that is fully cleaned up or explicitly owner-approved. If migration not applied: verify the BackendPending states live and deliver the friend handoff prompt.
- [ ] **Step 5:** Compute final SHA-256 of `supabase/migrations/20261219120000_admin_desktop_control.sql` and put it in `docs/admin-desktop-friend-handoff.md`. Check `git status` (no secrets, no `tools/`, no target/snap artifacts staged or tracked; `.gitignore` covers `admin-desktop/target`).
- [ ] **Step 6:** Final report to owner: what works, commands+outputs, what waits on the migration + friend prompt, how to launch, what was not verified. Do **not** commit/push; ask if he wants it committed/pushed.
