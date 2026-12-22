# Dashboard polish implementation plan

**Goal:** Restore the approved hybrid dashboard on port 3000 with a clearer learning-first layout.

**Architecture:** Keep existing data and controls; coordinate view and stylesheet as a single responsive layout change.

**Tech Stack:** Existing Rust Leptos and CSS.

**Spec:** docs/superpowers/specs/2026-12-20-dashboard-hybrid-design.md plus the approved polish below.

## Global Constraints

Only dashboard presentation and tests in frontend/leptos-app/src/app.rs and frontend/static/assets/raycast/page-overview.css. Preserve shell, course content, lesson rules, shared code, real data, resume and date filtering, fallback states, legacy CSS and other uncommitted work. Follow DESIGN.md. No commits, pushes, migrations or new dependencies.

## Review Focus

Missing history, no enrollments, completed courses, narrow calendar targets, and competition empty states must all remain usable.

### Task 1: Coordinated dashboard hierarchy and interactions

- [ ] Inspect current markup and styles. Add failing SSR assertions for singular labels and goal/achievement fallback placement before editing behavior. Run cargo test --lib --features ssr dashboard_ from frontend/leptos-app.
- [ ] Design a polished premium course hero with confident title, quieter date, clear milestone track and prominent resume action. Give the course visual identity using an original restrained decorative motif in tokens. Combine daily goal and achievements compactly with earned/upcoming states, preserving achievements even without history. Keep learning calendar beside overall progress in consistent DOM/mobile order before competition controls. Refine calendar density, readable date feedback, keyboard/tap interaction and subtle reduced-motion safe transitions. Compact empty competitions and schedule, secondary Apply controls. Fix singular count wording. Preserve all existing functionality.
- [ ] Test rendered states against the five review risks, run full SSR library tests and git diff --check. Controller verifies SSR/hydrate, builds release and verifies mobile and desktop views on port 3000.
