# Admin Course Layout Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the approved layout to /admin/courses.
**Architecture:** Use the existing server-rendered catalog and hydrate its controls. Preserve server ownership of permissions and writes.
**Tech Stack:** Rust, Leptos 0.8, CSS, cargo-leptos.
**Spec:** ../specs/2026-12-28-admin-course-layout-design.md

## Global Constraints
Branch feat/admin-course-layout from origin/develop. No live writes, course content changes, server restarts, commits or pushes. Keep both running servers intact.

## Review Focus
- A deep link with q restores search.
- Combined filters can be cleared from zero results.
- Long titles leave actions aligned.
- Zero price requires explicit approval.
- Cancel and Escape send no request and restore focus.

### Task 1: Catalog
Modify and test frontend/leptos-app/src/app.rs in AdminCoursesPage. Scope styles in frontend/static/assets/raycast/page-admin.css.
- [ ] Add Rust tests for course_matches(course: &AdminCourse, query: &str, language: &str, level: &str, status: &str) -> bool. Assert a pending unpublished Python Basic course matches lowercase python and pending, fails published and Java, and matches empty filters.
- [ ] From frontend/leptos-app run cargo test --features ssr course_matches. Expect missing helper.
- [ ] Implement the predicate and bind filters to the loaded list. Derive summary counts before filtering. Keep GET search fallback, clear all controls together, and show a zero-result message. Style the toolbar and equal-height cards per spec.
- [ ] Repeat tests expecting pass. Check q=Python and zero-result recovery in browser.

### Task 2: Manage and confirm
Modify admin_course_card(course: &AdminCourse) -> AnyView in the same file and stylesheet.
- [ ] With local fixture data verify the current card lacks a single Manage trigger. Assert no approval occurs when opening or dismissing it.
- [ ] Group existing forms in a native dialog. Preserve form fields, price approval, module links and error messages. Name each confirmation and disable publishing until approved. Keep Cancel and Escape safe.
- [ ] Test cancel, focus return, unapproved zero, changed price and denied access with fixtures. Check widths 1440/1120/960/825/640/420 for overflow and aligned buttons.
- [ ] Run cargo check --features ssr, cargo check --no-default-features --features hydrate --target wasm32-unknown-unknown and cargo leptos build --release separately. Expect exit 0. Report results and git diff --check before requesting commit approval.