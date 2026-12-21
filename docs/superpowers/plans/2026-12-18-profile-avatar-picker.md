# Profile avatar picker — implementation plan

> **For agentic workers:** implement task-by-task, TDD per task (test first, watch it fail, then implement).

**Goal:** Students pick their profile picture from six Inkfolk Studio presets or upload their own photo; the choice shows in the profile header, topbar chip and leaderboards.

**Architecture:** One new nullable pair of columns on `student_profiles` (`avatar_id`, `avatar_image_path`). Presets are rendered server-side as inline SVG by the existing Inkfolk Studio port; uploads go to a Supabase Storage bucket `avatars` at `avatars/<student_id>/avatar.<ext>`. Two POST endpoints: `/profile/avatar` (preset) and `/profile/avatar/upload` (multipart photo).

**Tech Stack:** Rust, Axum 0.8, Leptos 0.8 (SSR + hydration), reqwest (raw body to Supabase Storage), Supabase Postgres + Storage.

**Spec:** approved in conversation (Goal / Assumptions / Plan, 2026-12-18). Repository rules in `AGENTS.md` + `docs/senior_engineer.md` govern.

## Global Constraints
- Rust only. No new dependencies. `ssr` and `hydrate` are mutually exclusive; server crates never enter wasm.
- Avatar circle sizes unchanged: 28px topbar, 56px profile.
- Course content is read-only. Nothing under `frontend/static/assets/python-curriculum/**` is touched.
- DB changes only as a migration file with purpose / idempotency / verification / rollback.
- No commit or push without the user's explicit approval.
- Secrets are env-only; never print cookies or keys.

## Review Focus
- Unknown `avatar_id` from the client must be rejected, not rendered.
- An upload that is not a PNG/JPEG/WEBP/GIF (magic bytes, not the declared MIME) must be rejected.
- Upload over 2 MB must be rejected before it reaches Supabase.
- Picking a preset must clear a previously uploaded photo, and uploading must clear a preset.
- A student with no choice must still get the initials circle everywhere.

---

### Task 1: Preset table in the Inkfolk Studio renderer
**Files:** `frontend/leptos-app/src/inkfolk_studio.rs`
**Interfaces:** produces `pub const AVATAR_PRESETS: [AvatarPreset; 6]`, `pub fn studio_svg_for_preset(id: &str) -> Option<String>`, `pub fn is_valid_preset_id(id: &str) -> bool`.

- [ ] Write failing tests: six presets with ids `june|axel|kora|skyler|anas|mae`; each renders an SVG; unknown id returns `None`.
- [ ] Run `rustc --edition 2021 --test src/inkfolk_studio.rs -o inkfolk_tests.exe` → expect compile failure (missing functions).
- [ ] Implement the preset table (`id`, `label`, `seed`, trait) and the two functions.
- [ ] Re-run the test binary → expect all tests pass.
- [ ] Remove the old gender→trait API (no caller after Task 3/4).

### Task 2: Migration
**Files:** `supabase/migrations/20261219040137_profile_avatar_choice.sql` (create)
- [ ] Add `avatar_id text` + `avatar_image_path text` with check constraints.
- [ ] Create the public `avatars` bucket in the SQL file. Create four owner-only policies (SELECT/INSERT/UPDATE/DELETE) in Dashboard **Storage > Policies**, because SQL Editor `postgres` cannot create policies on `storage.objects`. SELECT is required for the frontend's `x-upsert: true` uploads; see `supabase/README.md`.
- [ ] Recreate `get_leaderboard(integer)` returning `avatar_id` and `avatar_image_path`.
- [ ] Header: purpose, idempotency, verification queries, rollback.
- [ ] Rehearse on PGlite (Postgres 17) with a mock `storage` schema: applies clean, applies twice, constraints hold.

### Task 3: Server endpoints
**Files:** `frontend/leptos-app/src/main.rs`
- [ ] `POST /profile/avatar`: form field `avatar_id`; reject anything not in the preset list; PATCH `avatar_id`, clear `avatar_image_path`; redirect `/profile`.
- [ ] `POST /profile/avatar/upload`: multipart field `photo`; magic-byte check (PNG/JPEG/WEBP/GIF); 2 MB cap; upload raw bytes to `avatars/<sub>/avatar.<ext>` with the student's token and `x-upsert: true`; PATCH `avatar_image_path`, clear `avatar_id`; redirect `/profile`.
- [ ] Both endpoints invalidate the SSR user cache and report failures as a query message on `/profile`.

### Task 4: UI
**Files:** `frontend/leptos-app/src/app.rs`
- [ ] Chip carries `avatar_id` + `avatar_image_path`; topbar renders photo → preset → initials.
- [ ] Profile picture becomes a button that opens `#avatarPickerDialog` (six preset tiles + an upload tile); current pick marked.
- [ ] Leaderboard rows render photo → preset → initials (RPC fields replace `avatar_trait`).
- [ ] Profile form keeps its original fields; no gender/DOB fields, no required setup popup.

### Task 5: CSS
**Files:** `frontend/static/assets/raycast/app-shell.css`, `app-ui.css`
- [ ] Replace the `.setup-dialog` rules with `.avatar-picker` grid rules; add `.avatar img` crop (`object-fit: cover`).

### Task 6: Verification
- [ ] `cargo check --no-default-features --features ssr --lib` → exit 0.
- [ ] `cargo check --no-default-features --features hydrate --lib --target wasm32-unknown-unknown` → exit 0.
- [ ] `cargo leptos build --release` → exit 0.
- [ ] Renderer unit tests pass.
- [ ] PGlite migration rehearsal passes.
- [ ] Live browser: picker opens, preset saves, upload saves, avatar swaps in profile + topbar, no console errors.
