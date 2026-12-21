# Hybrid Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Give students one clear next lesson, visible milestones and an honest picture of recent effort.

**Architecture:** Extend only the dashboard snapshot with student-scoped daily counts. Use pure IST calculations and server-rendered components with CSS interactions.

**Tech Stack:** Existing Rust, Leptos SSR/hydrate, Supabase and Raycast tokens.

**Spec:** docs/superpowers/specs/2026-12-20-dashboard-hybrid-design.md

## Global Constraints

Preserve navigation, course material, grading, completion behavior, database schema and legacy CSS. No writes, new dependencies, commits or pushes. Work in feature/dashboard-raycast. Run cargo commands from frontend/leptos-app. Never combine SSR and hydrate.

## Review Focus

1. Repeat saves replace dates; count each lesson once.
2. A missing page must never become zero activity.
3. Monday and midnight boundaries follow IST.
4. A finished course must not displace unfinished work.
5. Top-ten results can omit the nearest competitor.

---

### Task 1: Recorded activity

**Files:** frontend/leptos-app/src/app.rs (load_snapshot, SnapshotData, dashboard_tests).

**Interfaces:** Use ist_day_of and authenticated sb_get. Produce recorded_days(rows: &[(String,String)], today: i64) -> Option<std::collections::BTreeMap<i64,usize>>.

- [ ] Add dashboard_recorded_days: for two saves of A before and at 2026-12-20T18:30Z and B at midnight IST assert counts.get(&dec21)==Some(&2), counts.get(&dec20)==None. Assert malformed, future and failed second page yield None; valid empty yields Some(empty).
- [ ] Run cargo test --lib --features ssr dashboard_ and confirm new tests fail.
- [ ] Page by ordered lesson_id scoped to authenticated student, fetching only lesson_id and completed_at until empty. Reject stalled or failed pages. Reconcile with tracked lesson totals; suppress inconsistent history. Send daily aggregates only. Explain dates reflect latest saves. No lifetime streak claims without immutable history.
- [ ] Re-run dashboard tests; require zero failures.

### Task 2: Resume, goals and milestones

**Files:** frontend/leptos-app/src/app.rs (DashboardPage, dashboard_tests).

**Interfaces:** Consume ranked_course_rows, recorded_days, leaderboard. Produce next_target(done: usize,total: usize) -> Option<usize> and dashboard views.

- [ ] Test dashboard_targets: assert_eq!(next_target(1,20),Some(5)); (1,2) gives Some(2), (0,0) and (2,2) give None. Verify unfinished wins over completed, empty offers Browse, complete offers Review. Test missing rank and nonadjacent scores hide gap.
- [ ] Test dashboard_calendar: Monday 21 Dec 2026 starts final column, Sunday 20 ends preceding week; 7-day windows exclude day 14 back. Assert missing history hides goal, valid zero shows open goal, today shows check.
- [ ] Confirm red with Task 1 command. Implement quarter ceilings, one resume CTA, dated seven-day strip, current and best recorded runs only when reliable, 12 Monday-first weeks without future cells, weekly comparison and three badges per spec. Show verified own rank only and gap only with proven adjacent higher score. Keep course breakdown and competition controls.
- [ ] Exercise populated/empty chart and event markup with SSR render tests using in-memory fixtures. Run cargo test --lib --features ssr; expect zero failures.

### Task 3: Responsive presentation and preview

**Files:** frontend/static/assets/raycast/page-overview.css; dashboard markup in frontend/leptos-app/src/app.rs.

**Interfaces:** Style Task 2 views with DESIGN.md tokens.

- [ ] Verify new components lack styling before changes. Use a wide course panel alongside today's goal, calendar alongside progress, then achievements and competition details. Stack at narrow widths. Map 0/1/2/3+ to four neutral levels; expose date/count on focus, hover and tap. Use one-shot track fills and check transitions with reduced-motion overrides.
- [ ] Run cargo check --features ssr and cargo check --lib --no-default-features --features hydrate --target wasm32-unknown-unknown separately. Require exit 0 and git diff --check clean.
- [ ] Stop only the worktree preview before cargo leptos build --release; expect exit 0. Restart on 127.0.0.1:3000. Verify real data, date filters, resume link, keyboard and reduced motion, fresh loads at 1440/1120/960/640/420, signed-out redirect and no content changes. Leave preview open.
