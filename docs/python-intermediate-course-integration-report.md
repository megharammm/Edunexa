# Python Intermediate Course Integration Report

**Status:** Implemented and verified in an isolated worktree. Uncommitted and unpushed.
**Date:** 2026-12-23
**Branch:** `feat/python-intermediate-course-integration`
**Worktree:** `D:\Edunexa-intermediate-integration`
**Base:** `897788f` (`feat/python-oop-runner-phase3`, PR #37 against `develop`, not merged)

---

## 1. Summary

The authored Python Intermediate Module 2 curriculum (6 lessons, 60 steps) is now integrated into the existing student app under its own course slug, `python-programming-intermediate`.

- Course-aware guided lesson lookup, route resolution, execution, validation, assessment handling, completion and progress persistence are wired through the real app path.
- Python Basics (`python-programming-basic`) behavior is unchanged; its 20 lessons and 237 steps remain in the generated curriculum as before.
- The generated Rust curriculum now contains 297 steps total (237 Basics + 60 Intermediate Module 2).
- Intermediate uses the existing legacy slide player (`GuidedLessonView`), not the Beginner V2 authored specs, and posts guided execution to `/courses/{course_slug}/{lesson_slug}/guided-run`, which reaches the server-side restricted OOP runner.
- No Beginner content, Intermediate lesson content, browser worker, UI/CSS, Secure Exam Mode, competition work, Supabase data, DB schema or migration was modified.

The known blocker documented in section 6 is the authored `assess-shapes-loop` checker: its solution prints two lines through one `print()` inside a loop, while the authored check declares `minPrintCalls: 2`. Per direction, the checker was left unchanged and the blocker is recorded instead of relaxing pass criteria.

---

## 2. Implementation

### 2.1 Curriculum registration and generator

- `scripts/generate-rust-curriculum.mjs` now imports the Intermediate Module 2 lesson list from `frontend/static/assets/python-intermediate-curriculum/index.mjs` and emits:
  - `course_slug` on every generated `GuidedLesson`
  - `PYTHON_INTERMEDIATE_COURSE_SLUG`
  - `PYTHON_INTERMEDIATE_MODULE_TWO_SORT_ORDER`
  - `PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS`
  - `lesson_by_course_module(course_slug, module_sort_order, sort_order)`
- `lesson_by_course_module` is gated to Python Basics modules 1–3 and Intermediate module 2 only. Intermediate content outside Module 2 is not registered.
- The content files under `frontend/static/assets/python-intermediate-curriculum/` are byte-identical copies from the source worktree; only the integration registration shim `index.mjs` was added. The generator is deterministic.

### 2.2 Course-aware routing and no cross-course fallback

- `is_guided_course_slug(Some(slug))` accepts `python-programming-basic` and `python-programming-intermediate`.
- Guided lookups now require the course slug:
  - `guided_lesson_for_course(course_slug, module, lesson)`
  - `guided_lessons_for_course(course_slug)`
  - `guided_lesson_by_route_slug(course_slug, lesson_slug)`
  - `is_python_guided_lesson(course_slug, module, lesson)`
- Old global `guided_lesson_in_module` production usage was removed. `lesson_by_module` remains only as the Beginner-only helper behind the course-aware lookup.
- `guided_lesson_for_selection` and `guided_lesson_for_route` use the selected course slug and selected course lesson numbers. There is no silent fallback from Intermediate to a Beginner lesson with the same module/lesson numbers or title.
- The real cross-course collision is handled explicitly:
  - `module-2-assessment` in `python-programming-basic` resolves to module 2, lesson 5.
  - `module-2-assessment` in `python-programming-intermediate` resolves to module 2, lesson 6.
- Server-side lesson resolution (`resolve_lesson_from_payloads` in `main.rs`) finds the selected published course first and resolves the lesson only within that course's published lessons.

### 2.3 Player, execution and validation

- `GuidedLessonView` is course-aware and receives the selected course slug.
- `build_guided_lesson_page` checks `learn_v2::lesson_spec_for(Some(course_slug), ...)`. V2 specs are Beginner-only, so Intermediate Module 2 renders through the existing legacy slide player.
- The player's `endpoint_url` is `/courses/{course_slug}/{lesson_slug}/guided-run`.
- The server route `["courses", course, lesson, "guided-run"]` calls `guided_run_handler` -> `guided_run_with_session` -> course-aware lesson lookup -> `run_python_sandbox` (the SSR restricted OOP runner).
- Validators are course/module-aware:
  - `validate_guided_text_for_course`
  - `validate_guided_code_for_course`
  - `validate_guided_activity_for_course`
  - `validate_guided_activity_with_behavior_for_course`
- Beginner custom validators, Beginner comment minimums and Module 3 behavior checks are gated to `python-programming-basic`. Intermediate exercises use their authored generic code/debug checks.
- Beginner V2 authored code activities and project definitions are gated to `python-programming-basic`. Intermediate at the same module/lesson numbers cannot borrow Beginner V2 scenes, authored activities, project hosts or validators.
- Intermediate lessons use the neutral `Instructions` slide visual; they do not borrow Beginner lesson diagrams. No CSS or UI files were changed.

### 2.4 Progress isolation dependency

Progress is isolated by lesson UUID, not by module/lesson numbers:

- Browser storage keys:
  - `edunexa:python-guided:v1:{student}:{lesson_id}`
  - `edunexa:python-project:v1:{user}:{lesson_id}`
- Server tables:
  - `lesson_progress(student_id, lesson_id)`
  - `learning_state(student_id, lesson_id, kind)`

`resolve_lesson_from_payloads` returns the DB `lesson_id` for the selected course, and completion/learning-state handlers use that UUID. Therefore the two courses must have **distinct lesson UUIDs**, even where titles/slugs/module numbers look similar. No schema change was made.

### 2.5 Assessment handling

- The shared `module-2-assessment` route resolves independently per course to Beginner (2, 5) and Intermediate (2, 6).
- Intermediate assessment steps are read from the Intermediate compiled lesson only and validated with the course-aware generic validator.
- Beginner assessment activities, authored cases and custom behavior checks are not reachable from the Intermediate course.

---

## 3. Changed files

| File | Change |
|---|---|
| `scripts/generate-rust-curriculum.mjs` | Imports Intermediate Module 2, emits `course_slug`, Intermediate constants and `lesson_by_course_module` |
| `frontend/leptos-app/src/python_curriculum.rs` | Regenerated (237 Basics steps + 60 Intermediate Module 2 steps = 297 steps) |
| `frontend/leptos-app/src/app.rs` | Course-aware guided helpers, validator/project/V2 gating, progress isolation tests, 19-exercise coverage test |
| `frontend/leptos-app/src/app/guided_slides.rs` | Course-aware player/route/selection lookups, Intermediate visual isolation, regression tests |
| `frontend/leptos-app/src/main.rs` | Course-aware server lesson resolution, guided/project endpoint guards, endpoint/progress tests |
| `frontend/leptos-app/src/app/learn_v2/mod.rs` | Beginner-only V2 spec/activity/project gating; course-aware minute lookup and isolation tests |
| `frontend/leptos-app/src/app/learn_v2/home.rs` | Course-aware guided/minute lookups |
| `frontend/static/assets/python-intermediate-curriculum/` | Copied authored Module 2 content (byte-identical) plus integration `index.mjs` registration shim |
| `docs/python-intermediate-course-integration-report.md` | This report |

No lesson content, browser worker, UI/CSS, Supabase seed/migration, auth/security policy or secure exam code was modified.

---

## 4. Verification

### 4.1 Node suites

Command:

`node --test frontend/tests/python-curriculum.test.mjs frontend/tests/python-guided.test.mjs frontend/tests/python-learning.test.mjs`

Result: all 56 tests pass, exit 0.

```
python-curriculum.test.mjs: tests 25, pass 25, fail 0, EXIT:0
python-guided.test.mjs:     tests 14, pass 14, fail 0, EXIT:0
python-learning.test.mjs:   tests 17, pass 17, fail 0, EXIT:0
```

### 4.2 Rust tests

Command: `cargo test --features ssr`

Result: exit 0.

```
test result: ok. 189 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.79s
test result: ok. 42 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s
test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
EXIT:0
```

Key new coverage includes:

- Intermediate curriculum registration: 6 lessons, 60 steps, course-scoped lookup, no V2/project/validator borrowing.
- Shared `module-2-assessment` slug resolving to (2, 5) in Basics and (2, 6) in Intermediate.
- Intermediate guided endpoint executing `guided-rectangle` through the server runner and returning `12`.
- Project endpoint rejecting Intermediate lesson positions.
- Per-course lesson UUID resolution for progress keys.
- All 19 Intermediate Module 2 code/debug exercises executed through the server runner and output comparison; 18/19 pass authored checker validation; all 6 debug starters are rejected (see section 4.6).

### 4.3 SSR check

Command: `cargo check --features ssr`

Result: exit 0 (`SSR_EXIT:0`), `Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 44.41s`, 20 pre-existing warnings, no errors.

### 4.4 Hydrate/WASM check

Command: `cargo check --features hydrate --target wasm32-unknown-unknown`

Result: exit 0 (`HYDRATE_EXIT:0`), `Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 5m 10s`, 42 pre-existing warnings, no errors.

### 4.5 Release build

Command: `cargo leptos build --release` (with the GNU toolchain environment used on this machine)

Result: exit 0 (`LEPTOS_EXIT:0`). Frontend JS/WASM generated (`Finished generating JS/WASM for front in 118.919335s`) and the SSR binary built (`Finished \`release\` profile [optimized] target(s) in 14m 29s`, `cargo build --package=edunexa --bin=edunexa --no-default-features --features=ssr --release`). Artifacts: `target/release/edunexa.exe` (93,421,215 bytes) and `target/site/pkg/edunexa.wasm` (4,325,343 bytes) with `edunexa.js`.

Note: `--all-features` was never used; SSR and hydrate were checked separately.

### 4.6 Intermediate Module 2 exercise coverage

All 19 code/debug exercises were exercised by `intermediate_module_two_exercises_match_runner_and_validate_except_known_content_blocker` using `run_python_sandbox` and the course-aware validator.

| Lesson | Exercises | Runner/output | Authored checker |
|---|---|---|---|
| L1 Classes and Objects | guided-rectangle, independent-temperature, debug-missing-self | 3/3 | 3/3 |
| L2 Methods, Class Attributes and Properties | guided-circle, independent-player-score, debug-property-recursion | 3/3 | 3/3 |
| L3 Dunder Methods | guided-money, independent-playlist, debug-str-returns-none | 3/3 | 3/3 |
| L4 Inheritance and Polymorphism | guided-square, independent-cat, debug-super-missing | 3/3 | 3/3 |
| L5 Composition and Dataclasses | guided-phone, independent-point, debug-shared-members | 3/3 | 3/3 |
| L6 Module 2 Assessment | assess-account, assess-temperature, assess-eq-guard, assess-shapes-loop | 4/4 | 3/4 |
| **Total** | **19** | **19/19** | **18/19** |

The one checker blocker is `assess-shapes-loop` (see section 6.1). All 6 debug starters fail validation: 5 fail to run and `debug-shared-members` runs with the wrong shared-list output.

### 4.7 Browser/player integration inspection

Inspected the actual student player path:

1. `/courses/python-programming-intermediate/classes-and-objects` loads the selected course/detail and calls `guided_lesson_for_selection`, which resolves the Intermediate lesson by course slug.
2. `build_guided_lesson_page` falls through to legacy `GuidedLessonView` because Intermediate has no V2 spec.
3. Run/Check sends a JSON POST via `guided_post_json` to `/courses/python-programming-intermediate/classes-and-objects/guided-run`.
4. The Axum route dispatches to `guided_run_handler`, which resolves the lesson and calls `run_python_sandbox`.
5. The endpoint test `guided_endpoint_runs_intermediate_code_with_server_runner` confirms the server response is `ok: true`, `passed: true`, stdout normalized to `12`.

No browser worker change is needed; `frontend/static/assets/python-execution.worker.mjs` and `python-runner.mjs` were untouched. A live browser session with a real Intermediate enrollment remains blocked by the unpublished Intermediate Supabase rows described in section 6.2.

### 4.8 Other checks

- `git diff --check`: exit 0 (CRLF line-ending notices only).
- Generator deterministic re-run: same SHA-256; written output reports 237 Basics steps and includes Intermediate 60 steps.
- Content parity: all copied Intermediate Module 2 lesson files match the source worktree byte-for-byte; `index.mjs` is the only added registration file.

---

## 5. Beginner regression protection

- Existing Basics lesson/step counts and lookup behavior remain unchanged.
- Basics-only custom validators, Module 3 behavior checks, authored V2 specs/activities, project hosts and lesson visuals remain gated to `python-programming-basic`.
- Existing Basics tests passed in the full `cargo test --features ssr` run and the Node suites.
- New regression tests cover cross-course route collisions, shared assessment slug resolution, no fallback, project/validator/V2 isolation, Intermediate visual isolation, per-course lesson UUID resolution and Intermediate endpoint execution.

---

## 6. Known blockers and follow-ups

### 6.1 Authored content blocker: `assess-shapes-loop`

- Lesson: Intermediate Module 2 Lesson 6 (Module 2 Assessment), step `assess-shapes-loop`.
- Authored solution prints two lines at runtime through one `print(...)` inside a loop:
  ```python
  for shape in [Circle(2), Square(3)]:
      print(shape.name, round(shape.area(), 2))
  ```
- Authored check in `module2-lesson-06.mjs` declares `minPrintCalls: 2`.
- The generic static checker counts one `print` call in the source and rejects the authored solution with `Use print() at least 2 times so the required output appears.`
- Per read-only content/pass-criteria policy, the integration keeps the checker unchanged and pins this outcome in the test. A student cannot pass this step until the content owner changes the authored check (for example `minPrintCalls: 1`) or explicitly authorizes a different checker rule. If that change is made, update the test to expect 19/19 checker passes.
- Every other authored solution in all 19 exercises passes its authored check, and all 19 produce the expected output.

### 6.2 Supabase rows and publishing dependency

Real students cannot access `python-programming-intermediate` yet. The repository seed currently:

- Defines the course `python-programming-intermediate` with `is_published = false`.
- Has module rows including module 2 (`Classes and Object Modeling`).
- Seeds only two placeholder lesson rows for module 2 (`Classes and Invariants`, `Dataclasses and Composition`), unpublished, which do not match the six authored lesson titles/slugs.

Required before student access (outside this integration task; requires content/DB owner action and approval):

1. Six course module 2 lesson rows with `sort_order` 1–6 and titles matching the authored lessons:
   - Classes and Objects
   - Methods, Class Attributes and Properties
   - Dunder Methods
   - Inheritance and Polymorphism
   - Composition and Dataclasses
   - Module 2 Assessment
2. A **distinct lesson UUID** for each of the six Intermediate lesson rows (and distinct from Basics lesson UUIDs), because browser progress keys and `lesson_progress`/`learning_state` rows key on `lesson_id`.
3. Published course/lesson rows when approved (keep unpublished until approval), plus active/completed enrollment rows for students who should access the course.
4. No schema migration is required for isolation, but any Supabase content update must follow the project's migration/seed process and remain outside this agent's read-only content change scope.

### 6.3 Incomplete Intermediate content outside Module 2

- Only Module 2 (6 lessons) is registered in the compiled curriculum.
- Module 1 `.mjs` files exist in the copied content folder but have no V2 specs and are not registered.
- Modules 3+ exist only as outline material.
- Content is read-only; this remains a content-authoring follow-up.

### 6.4 Runner limitations

The restricted OOP runner remains unchanged and retains its security invariants and caps. Its documented limitations (no multiple inheritance, metaclasses, general descriptors/dunder protocol beyond the allowlist, monkey-patching, some class-body statements) do not block Module 2.

---

## 7. Git/worktree status and approval gate

- Branch: `feat/python-intermediate-course-integration`, based on `897788f` (stacked on PR #37 `feat/python-oop-runner-phase3`, open against `develop` and not merged).
- All work is uncommitted and unpushed. No PR, merge, deployment, rebase or reset was performed.
- Other worktrees (`D:\Edunexa` and `D:\Edunexa-oop-phase3`) were not modified.
- Next step requires explicit user approval before staging/committing/pushing the feature branch. Do not open a PR unless requested.
