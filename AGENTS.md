# EduNexa agent guide

## Development build storage
- Before a large build, check free space on the target drive (`Get-PSDrive D` for the default checkout). Warn below 20 GiB; below 15 GiB pause and report cleanup candidates. Never delete artifacts without approval.
- Reuse the current checkout's build directory for repeated checks. Keep concurrent worktrees and staging/production outputs separate. Avoid routine clean builds.
- For local variable inspection only, set `CARGO_PROFILE_DEV_DEBUG=full` for the debugging session, then restore the previous value. Changing debug settings can trigger recompilation.

Read docs/senior_engineer.md before implementing: investigate first, then produce Goal / Blocking questions / Assumptions / Plan, and wait for approval on anything beyond a small fix.

## Stack
- UI: Rust + Leptos 0.8 (SSR + hydration) built with cargo-leptos, hosted inside Axum.
- Backend: Axum 0.8, PostgreSQL 17, Cargo workspace (where a Cargo.toml declares it). SQLx 0.8 is server-only and only where wired in — `frontend/leptos-app/Cargo.toml` at `main@9e4b109` declares no sqlx/reqwest/argon2 and there is no root workspace; check `Cargo.toml`/`Cargo.lock` before proposing it.
- Design reference: frontend/static/pages/*.html (must stay pixel-identical during migration).

## Rules
- COURSE CONTENT PROTECTION: Agents must never rewrite,
  enhance, simplify, generate, or modify educational content,
  including theories, questions, answers, explanations,
  hints, starter code, and assessment criteria.

  Agents ARE permitted to migrate and synchronize existing
  courses, modules, lessons, and associated curriculum records
  from staging to production when explicitly authorized by
  the project owner.

  Migration must preserve original educational content exactly.
  Protect existing student progress, enrollments, and account
  records. Never overwrite existing production content blindly.
  Back up affected records and verify migration integrity.
  Pricing changes require separate owner approval.

- ssr and hydrate features are mutually exclusive; never run --all-features.
- Server-only crates (sqlx, axum, tokio, argon2) must never enter the wasm build.
- Ports: staging 3010 (default for development and previews), production 3000 (approval required), live reload 3001, legacy static reference 3100, Postgres 5432.
- Verify visual parity at 1440/1120/960/640/420 before deleting a legacy page.
- Parallel subagents: one workstream = one path set; never edit another stream's files.
- Never commit tools/rea or tools/archive (gitignored).
- Before starting any work in this repo: git fetch and pull origin/main first. Never push to main — no exceptions, no matter what changed. All work stays on a feature branch; when development is finished, ask the user before pushing anything to GitHub, and only push the feature branch after explicit approval. Do not open a Pull Request unless the user asks.

## Staging first (both developers and both agents)
- Develop, test and show all changes on staging first. Set `EDUNEXA_ENV=staging` and `LEPTOS_SITE_ADDR=127.0.0.1:3010` explicitly. Verify the startup environment and staging Supabase project before testing. If staging is unavailable, stop and report it; never fall back to production.
- Before starting or replacing a preview, share the branch, checkout and affected files. Check who owns port 3010 on this machine. If another workstream is using it, coordinate a handoff before restarting it. On separate machines, use each machine's own 3010.
- Keep staging builds, served assets and configuration separate from production. Check for shared paths before editing so changes cannot reach 3000 through shared files.
- Share the 3010 preview links, tested changes and outstanding issues. Only promote the reviewed changes to 3000 after the user's explicit approval. Do not copy staging data into production. Git push and PR approvals remain separate.

## Team workflow (two developers, two agents on one repo)
- One branch = one workstream = one path set. Before starting: `git fetch` and `git pull --ff-only origin/main`, then create a feature branch. Never edit files owned by another active stream; say which files you will touch before starting.
- Commit in small steps and push the feature branch early (only after the user approves pushing) so the other side can `git fetch` + `git checkout <branch>` and run it. Local servers are not shared — review happens by checking out the branch, or via a PR preview URL when one exists.
- Pushing different branches in parallel is safe. Two pushes to the same branch are not: the second one must pull/merge first (non-fast-forward).
- After pushing, report the branch name, a short summary, and the files changed so the other developer knows what to review.
- Before opening a PR: `git fetch origin && git merge origin/main` into the feature branch, resolve conflicts there, build/verify, then open the PR (only when the user asks). Never push to main; never merge a PR without the user's explicit approval.
- After a PR merges: both sides `git fetch && git pull --ff-only origin/main` before the next task.
- Conflicts are normal: resolve them locally, keep both sides' intent, never force-push, reset, or discard the other developer's work. If the same file must change on both sides, agree on it before starting.

## Rust-first rule (mandatory, overrides all other stack assumptions)
- All new backend/server code is Rust only (Axum 0.8, Cargo workspace). NO Node/Express, NO Python services, NO JS backend tooling, NO new JS/TS backend dependencies.
- The main app is frontend/leptos-app (Leptos 0.8 SSR+hydration inside Axum) serving :3010 for staging and :3000 for production, built ONLY with cargo-leptos (`cargo leptos build --release`). The backend/ crate, when present on the target branch, targets :3100 only as a drop-in replacement for the legacy frontend/server.mjs static server — it is NOT the main app or main API unless an approved plan says so. Until it exists in-tree, :3100 remains the legacy static reference (see Ports above).
- `ssr` and `hydrate` features are mutually exclusive; NEVER build with --all-features. Server-only crates (sqlx, axum, tokio, argon2, reqwest) must never enter the wasm build.
- Final binaries must be built with cargo-leptos, never plain `cargo build --features ssr`: cargo-leptos injects compile-time env (LEPTOS_WASM_OUTPUT_NAME) and a plain build bakes the wrong wasm filename (edunexa_bg.wasm 404 — this bug already happened once).
- Database changes ONLY as migration files under supabase/migrations/, each with: purpose, idempotency, a verification query, and a rollback note. No ad-hoc dashboard-only schema changes without a matching migration file.
- Secrets (service_role key, DB password, SMTP password, test passwords) are env-only on the developer's machine. NEVER commit them, print them, log them, or ask for them in chat. Check .gitignore coverage before creating any .env file.
- Before implementing beyond a small fix: read docs/senior_engineer.md and produce Goal / Blocking questions / Assumptions / Plan, then wait for approval.
- Git: git fetch and fast-forward pull origin/main first; work on a feature branch; NEVER push to main under any circumstances or instruction; ask the user before pushing anything; no Pull Request unless the user asks. Never commit tools/rea or tools/archive (gitignored).
- Verify per feature, separately: ssr cargo check, hydrate wasm cargo check, and cargo leptos build --release for the final binary. Paste actual command output - never claim a check passed without showing it.

## Rule enforcement (`correct` log)
| Rule | Enforcement |
|---|---|
| Continue/resume courses have one owner: the dashboard (`#courseProgressList`). Do not rebuild an enrolled-courses/continue section on other pages (Courses had a duplicate `#myCourses`). | Eliminated 2026-12-15: both `#myCourses` sections, the `my_courses` derivation and `my_course_card` deleted from CoursesPage. Check: `rg myCourses frontend/leptos-app/src/app.rs` stays empty. |
| Error redirects that preserve submitted form values must echo ALL fields back, not only the invalid ones. | Fixed 2026-12-15 in ProfilePage (`has_form_err`): per-field echo (`if err_mobile`) silently reverted valid typed values when another field failed (degree). Degree is also optional on profile edit so a blank degree cannot block phone/college updates. |
