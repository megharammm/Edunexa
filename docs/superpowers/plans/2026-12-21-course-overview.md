# Python course overview implementation plan

**Goal:** Apply the approved centered dark reference design to /courses/python-programming-basic.

**Architecture:** Adapt only existing course home renderer and scope styles to .lv-home. Preserve real progress, login, enrollment, stage, lesson and project destinations.

**Tech Stack:** Existing Rust Leptos, native details and CSS.

**Spec:** DESIGN.md plus user image C:/Users/Lenovo/.local/share/opencode/blobs/2d69401f563136126ec3a7d6660336ffc9c3f1c26e833d5ebf74db073773a9e0 and approved requirements below.

## Global Constraints

Never change syllabus, course/lesson text, assessments, grading, progress, entitlement or ordering. No invented locks, XP, rewards or certificate claims. Only frontend/leptos-app/src/app/learn_v2/home.rs and frontend/leptos-app/public/learn-v2.css. No commits or pushes.

## Review Focus

Signed out, unenrolled, partial, complete, and stage-specific views must retain their behavior.

### Task 1: Course overview presentation

- [ ] Inspect existing renderer, styles and SSR tests. Extend tests first for collapsible modules, next-lesson action, completion, real links and access states. Verify red with cargo test --lib --features ssr course_home.
- [ ] Build a centered reading column with compact back navigation, dark course summary with Python icon, existing title and description, progress count, percentage and animated bar. Reference-like collapsible module headers with counts and chevrons, default current module open, honor stage selection. Use clear icons for distinct lesson/project/assessment types, subtle separators, completed checks, and one prominent full-width Mist action on the current row for enrolled students. Keep all accessible lesson links and three project routes, review when complete, sign-in and enrollment. Add a refined original certificate illustration and honest progress footer, no claim button or promises. Use scoped DESIGN.md dark surfaces, blue accents sparingly, visible keyboard focus, responsive layout, reduced motion. Preserve existing shared lesson UI.
- [ ] Run full SSR library tests and git diff --check. Controller handles SSR, hydrate, release build and browser checks at 1440/1120/960/640/420 and port 3000.
