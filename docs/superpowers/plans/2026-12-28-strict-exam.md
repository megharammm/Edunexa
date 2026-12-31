# Strict Exam Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver the approved fullscreen competition flow with automatic submission on departure two.

**Architecture:** Leptos renders the workspace. Rust handlers forward authenticated state changes to a transactional database function. The browser reports events; the server owns acknowledged state and deadlines.

**Tech Stack:** Rust, Leptos 0.8, Axum, browser events, PostgreSQL.

**Spec:** docs/superpowers/specs/2026-12-28-strict-exam-design.md

## Global Constraints
Preserve scoring, registration and scheduled cutoff. No course edits, remote changes or commits without approval. Separate SSR and hydration builds.

## Review Focus
- Duplicate incident requests count once.
- Concurrent finish requests award points once.
- A delayed timer never admits a late answer.
- Lost acknowledgements recover without resetting strikes.
- Fullscreen denial before entry costs no strike.

### Task 1: Persist and finalize
- [ ] Add supabase/tests/strict_exam.sql. In an isolated test database run with psql -v ON_ERROR_STOP=1 -f supabase/tests/strict_exam.sql; expect missing function initially. Assert duplicate incident IDs yield 1, distinct second yields a single attempt, concurrent finish yields one award, and expiry ignores late writes.
- [ ] Add supabase/migrations/20261228000300_strict_exam.sql with verification and rollback notes. Implement exam_event(uuid,jsonb) returning JSON state: revision, answers, flags, strikes, deadline, server time, submission status. Authenticate, validate membership and choices, lock per attempt, reject stale writes and deduplicate events. Restrict direct scoring bypass. Reuse scoring logic behind a private finalizer for frozen drafts; the existing live-only RPC rejects expiry. Finalize on deadline request or next access.
- [ ] Apply twice locally and rerun SQL tests; expect all assertions true.

### Task 2: Serve and monitor
- [ ] Add frontend/tests/strict-exam.test.mjs; run node --test frontend/tests/strict-exam.test.mjs expecting missing module. Assert blur + hidden + fullscreen exit = 1, explicit return then blur = 2, denied entry = 0, dropped response retries same event ID.
- [ ] Add POST /competitions/{id}/event in frontend/leptos-app/src/main.rs forwarding to exam_event with session credentials. Return structured failures. In frontend/static/assets/strict-exam.js implement the tested state transitions, ordered autosave, retry, recovery and terminal lock. Reconcile against server time.
- [ ] Rerun tests expecting pass. Check unauthenticated requests fail.

### Task 3: Student workspace
- [ ] Check existing ExamPage against the spec: all questions currently render together. Verify the new flow fails before edits.
- [ ] Update frontend/leptos-app/src/app.rs entry link and ExamPage plus frontend/static/assets/strict-exam.css. Connect the rules, Continue, navigation, warning and submission states to Task 2. Require a fresh gesture if navigation loses fullscreen.
- [ ] In frontend/leptos-app run cargo check --features ssr, cargo check --target wasm32-unknown-unknown --features hydrate and cargo leptos build --release separately. Expect successful exits.
- [ ] Verify at 1440/1120/960/640/420 on port 3013 using a disposable attempt. Check keyboard, direct link, refresh, offline retry, timer expiry and two departures. Verify one result and no re-entry.
