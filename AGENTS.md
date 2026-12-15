# EduNexa agent guide

Read docs/senior_engineer.md before implementing: investigate first, then produce Goal / Blocking questions / Assumptions / Plan, and wait for approval on anything beyond a small fix.

## Stack
- UI: Rust + Leptos 0.8 (SSR + hydration) built with cargo-leptos, hosted inside Axum.
- Backend: Axum 0.8, PostgreSQL 17, Cargo workspace (where a Cargo.toml declares it). SQLx 0.8 is server-only and only where wired in — `frontend/leptos-app/Cargo.toml` at `main@9e4b109` declares no sqlx/reqwest/argon2 and there is no root workspace; check `Cargo.toml`/`Cargo.lock` before proposing it.
- Design reference: frontend/static/pages/*.html (must stay pixel-identical during migration).

## Rules
- COURSE CONTENT IS READ-ONLY for agents: never create, edit, delete, or "fix" course/lesson content — lesson markdown, practice prompts, hints, options, answers, explanations, starter code, expected outputs, pass criteria, curriculum files (frontend/static/assets/python-curriculum/**), or Supabase content rows — even if the content looks wrong, duplicated, or impossible to pass. Report content problems to the user instead of changing them; content is owned by the user and their content contributor. If a code fix would alter pass criteria or taught content, stop and ask first.
- ssr and hydrate features are mutually exclusive; never run --all-features.
- Server-only crates (sqlx, axum, tokio, argon2) must never enter the wasm build.
- Ports: app 3000, live reload 3001, legacy static reference 3100, Postgres 5432.
- Verify visual parity at 1440/1120/960/640/420 before deleting a legacy page.
- Parallel subagents: one workstream = one path set; never edit another stream's files.
- Never commit tools/rea or tools/archive (gitignored).
- Before starting any work in this repo: git fetch and pull origin/main first. Work on a feature branch, never push directly to main. When development is finished, ask the user before pushing anything to GitHub; once they approve, push the branch. Do not open a Pull Request unless the user asks.

## Rust-first rule (mandatory, overrides all other stack assumptions)
- All new backend/server code is Rust only (Axum 0.8, Cargo workspace). NO Node/Express, NO Python services, NO JS backend tooling, NO new JS/TS backend dependencies.
- The main app is frontend/leptos-app (Leptos 0.8 SSR+hydration inside Axum) serving :3000, built ONLY with cargo-leptos (`cargo leptos build --release`). The backend/ crate, when present on the target branch, targets :3100 only as a drop-in replacement for the legacy frontend/server.mjs static server — it is NOT the main app or main API unless an approved plan says so. Until it exists in-tree, :3100 remains the legacy static reference (see Ports above).
- `ssr` and `hydrate` features are mutually exclusive; NEVER build with --all-features. Server-only crates (sqlx, axum, tokio, argon2, reqwest) must never enter the wasm build.
- Final binaries must be built with cargo-leptos, never plain `cargo build --features ssr`: cargo-leptos injects compile-time env (LEPTOS_WASM_OUTPUT_NAME) and a plain build bakes the wrong wasm filename (edunexa_bg.wasm 404 — this bug already happened once).
- Database changes ONLY as migration files under supabase/migrations/, each with: purpose, idempotency, a verification query, and a rollback note. No ad-hoc dashboard-only schema changes without a matching migration file.
- Secrets (service_role key, DB password, SMTP password, test passwords) are env-only on the developer's machine. NEVER commit them, print them, log them, or ask for them in chat. Check .gitignore coverage before creating any .env file.
- Before implementing beyond a small fix: read docs/senior_engineer.md and produce Goal / Blocking questions / Assumptions / Plan, then wait for approval.
- Git: git fetch and fast-forward pull origin/main first; work on a feature branch; NEVER push directly to main; ask the user before pushing anything; no Pull Request unless the user asks. Never commit tools/rea or tools/archive (gitignored).
- Verify per feature, separately: ssr cargo check, hydrate wasm cargo check, and cargo leptos build --release for the final binary. Paste actual command output - never claim a check passed without showing it.

## Rule enforcement (`correct` log)
| Rule | Enforcement |
|---|---|
| Continue/resume courses have one owner: the dashboard (`#courseProgressList`). Do not rebuild an enrolled-courses/continue section on other pages (Courses had a duplicate `#myCourses`). | Eliminated 2026-12-15: both `#myCourses` sections, the `my_courses` derivation and `my_course_card` deleted from CoursesPage. Check: `rg myCourses frontend/leptos-app/src/app.rs` stays empty. |
| Error redirects that preserve submitted form values must echo ALL fields back, not only the invalid ones. | Fixed 2026-12-15 in ProfilePage (`has_form_err`): per-field echo (`if err_mobile`) silently reverted valid typed values when another field failed (degree). Degree is also optional on profile edit so a blank degree cannot block phone/college updates. |
