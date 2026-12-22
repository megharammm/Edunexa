# Settings and usernames implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every student a unique handle and make remaining Settings controls effective.

**Architecture:** Store handles against authenticated account IDs. Check username status on protected student requests and share it with the rendered account menu.

**Tech Stack:** Rust, Axum, Leptos, Supabase.

**Spec:** ../specs/2026-12-22-settings-usernames-design.md

## Global constraints

No course edits, Danger Zone actions, live account mutations for testing, commits or pushes. Run server and browser builds separately.

## Review focus

- Concurrent claims: only one winner.
- Failed lookup: retry without overwriting a handle.
- Direct links: require setup and retain destination.
- Renames: refresh avatar labels without changing personal details.
- Disabled announcements: survive reload without affecting another account.

### Task 1: Account storage

- [x] Add supabase/tests/student_handles.sql with two test identities; verify case collisions, invalid length, ownership, rename and no email disclosure. Run against a disposable database before migration; expect missing relations.
- [x] Add supabase/migrations/20261222120100_student_handles.sql with ownership checks, unique normalized handle, announcement preference, verification and rollback notes. Reapply and rerun tests, including simultaneous claims.

### Task 2: Sign-in and identity

- [x] In frontend/leptos-app/src/main.rs test valid, missing and failed lookups, direct navigation, sign-out and recovery exemptions. Run cargo test --features ssr username before and after implementation.
- [x] Implement authenticated lookup, availability and save; reject invalid submissions and unsafe return paths. In frontend/leptos-app/src/app.rs and style/main.scss implement keyboard-accessible setup, stale-response protection, Account editing and shared avatar labels.
- [ ] Test verified signup, returning account, refresh, duplicate and rename with isolated accounts. Check history and profile details remain intact.

### Task 3: Settings

- [x] Reproduce switches saving without affecting announcements. Check SettingsPage, Topbar and preference handling in the same Rust files. Remove obsolete controls, connect the bell to the saved preference and respect system motion settings.
- [ ] Verify persistence across accounts, navigation, email display, password recovery and local logout with test accounts. Inspect mobile and desktop layouts; leave Danger Zone untouched.
- [ ] From frontend/leptos-app run cargo check --features ssr, cargo check --features hydrate --target wasm32-unknown-unknown and cargo leptos build --release. Record output and any blocked tests.

## Local verification
- PostgreSQL 17 with disposable auth fixtures: migration repeated, concurrent claims, rename, ownership, per-account preferences and score preservation.
- Browser with a simulated account service: mandatory setup, availability, rename, bell opt-out after reload, reset request and local sign-out. Real signup, email delivery and live database activation remain unverified.
- Apply the migration before running the new server. Ship frontend/static/assets alongside the compiled site.
