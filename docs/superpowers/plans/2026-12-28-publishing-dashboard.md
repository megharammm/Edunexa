# Publishing Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Make existing records searchable and publishing deliberate.

**Architecture:** Keep the existing admin URLs and course approval controls. Use private exam drafts and publish through one checked transaction.

**Tech Stack:** Existing Rust web app and Supabase migrations.

**Spec:** docs/superpowers/specs/2026-12-28-publishing-dashboard-design.md

## Global Constraints
Preserve local edits. No student page changes, live writes, course content edits, commits or pushes. Course creation stays in the owner’s code workflow, outside the dashboard. Check schema compatibility before deployment.

## Review Focus
- Failed reads show Retry.
- Non-admins cannot see tags or drafts.
- Case and whitespace variants reuse tags.
- Repeated confirmation publishes once.
- Incomplete or started exams cannot publish.

### Task 1: Inventory and tags
Files: frontend/leptos-app/src/{app.rs,main.rs,publishing.rs}, supabase/migrations/20261228000100_admin_inventory.sql, supabase/tests/admin_inventory.sql.
- [ ] Add inline tests asserting normalize_tag(" Rust ") == Ok("rust".to_owned()), blank and over 48 characters fail, and failed loads render Retry. Assert unauthorized reads and writes fail in rollback-only SQL tests.
- [ ] Run cargo test --features ssr publishing from frontend/leptos-app; expect missing helpers.
- [ ] Implement normalize_tag(&str) -> Result<String,String> and change load_admin_courses(&SessionUser) to return Result<Vec<AdminCourse>,String> on both builds. Cache successes only. Add guarded tag storage and picker, published-first rows, search, tabs, status, details and empty states. Preserve existing course links.
- [ ] Repeat tests and run SQL checks against an isolated database. Confirm matching filters and no private data in public responses.

### Task 2: Creation and publication
Files: same Rust files, supabase/migrations/20261228000200_admin_drafts.sql and supabase/tests/admin_drafts.sql.
- [ ] Test missing questions, invalid schedules, unauthorized creation, duplicate confirmation, kickoff locks and unapproved prices. Run isolated SQL tests; expect missing draft operations.
- [ ] Add admin-only draft creation, preview and admin_publish_exam(uuid) returning the competition ID. Lock the draft, validate questions and schedule, insert competition and questions atomically, return prior ID on repeat. Guard legacy launch path. Include migration purpose, idempotency, verification and rollback notes in both migrations.
- [ ] Connect Create exam, questions, preview and title-specific confirmation. Retain input on failure. Keep existing course approvals; exclude course creation from the UI, HTTP handler and migrations. Use Task 1 tags.
- [ ] Repeat SQL tests; verify private drafts and one publication. Run cargo test --features ssr publishing, cargo check --features ssr, cargo check --target wasm32-unknown-unknown --features hydrate and cargo leptos build --release separately. Verify keyboard, mobile and desktop layouts at 420/640/960/1120/1440 with isolated records. Report any unavailable checks.
