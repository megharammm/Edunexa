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

---

## 8. Completion addendum (2026-12-25) - full Intermediate course

Supersedes section 6.3 and the status line above. Work continued on
`feat/complete-course-catalogue` (based on this branch merged with
`origin/develop` @ `3e37612`, PRs #36/#37; merge commit `4a0a1f0`) after
explicit owner authorization to author content for the eight non-Basics
courses and to extend the restricted runners under security review.
Python Basics content, UI and progress behavior are unchanged
(`git diff` over `frontend/static/assets/python-curriculum/` is empty).

### 8.1 Completed Intermediate content

| Module | Lessons | Guided steps | Exercises executed + validated | Debug starters correctly rejected |
|---|---|---|---|---|
| 1 Advanced Functions and Functional Programming | 7 | 70 | 23/23 | 7/7 |
| 2 Object-Oriented Programming (pre-existing) | 6 | 60 | 19/19 run + output; 18/19 authored checks (known `assess-shapes-loop` blocker, section 6.1) | 6/6 |
| 3 File Handling and Exception Handling | 6 | 53 | 20/20 | 6/6 |
| 4 Modules and Packages | 5 | 44 | 17/17 | 5/5 |
| 5 Data Structures and Algorithms | 6 | 53 | 20/20 | 6/6 |
| 6 Databases and SQL | 6 | 53 | 20/20 | 6/6 |
| Final project: Personal Finance Manager (host M6L7) | 1 project, 7 checkpoints | - | Cumulative validation passes all 7 steps; step-1-only code fails the final step; endpoint gating tested for Intermediate (pass) and Basics (404) | n/a |

Total registered Intermediate guided lessons: 36 (333 steps) plus the
final project workspace. Every exercise solution was executed through
the real server runner (`run_python_sandbox` via
`validate_guided_activity_with_behavior_for_course`) and compared with
`normalize_guided_output`; no validator was weakened.

### 8.2 Runner extensions delivered (all security-reviewed in place)

- Functional subset: lambda + first-class closures with captured scopes,
  nonlocal shared cells, decorator application, eager generators with
  shared consumption cursor, `sorted(key=...)`, `map`/`filter`,
  builtin-type `isinstance`, function `__name__`.
- Exceptions/files/JSON: try/except/else/finally with typed builtin and
  custom exceptions, bare-raise reraise, `with` protocol
  (`__enter__`/`__exit__`), in-memory text files behind `open()`,
  `import json` only (dumps/loads; `preserve_order` enabled).
- Proper `set` values: literals, comprehensions, `set()` builtin,
  membership, add/discard/remove/clear/copy/union/intersection/difference.
- Hardening: every sandbox case now runs on a 64 MB-stack thread so
  bounded deep recursion (MAX_CALL_DEPTH = 100) cannot overflow a
  worker stack; depth/step/output caps unchanged.
- Validator accepts exactly the constructs the interpreter now executes
  (decorators on plain functions, lambda/yield expressions, Try/Raise/
  With, whitelisted json imports). Class decorators and imports other
  than json remain rejected.

Known runner limitations: eager (not lazy) generator evaluation;
snapshot closure capture for non-nonlocal reads; custom regex engine
has no lookahead (one authored check pattern was corrected to drop it -
the separate forbids rule covers the case); set equality is
order-insensitive via `values_equal`, display order is insertion order;
file positions are char indices (identical for ASCII lesson data).

### 8.3 Content corrections made for demonstrated defects

- Module 1 `debug-key-call` check pattern dropped the unsupported
  lookahead; the existing `source_forbids` rule for `len()` preserves the intent.
- Module 5 `debug-sort-mutates` expected output corrected from
  space-separated numbers to the actual list reprs.
- Module 6 Lessons 3/6 mutation exercises rewritten to the
  validate-copy-return pattern (helper functions return the new table;
  callers assign it), matching the transactional model taught there.
  The interpreter clones list/dict parameters, so in-place helper
  mutation cannot reach the caller's table.
- Module 6 Lessons 5/6 injection forbids patterns narrowed to call
  sites (`print(db.execute_raw(...))`) so the FakeDB method definition
  in starter code no longer false-positives.

### 8.4 Verification at completion

- Node suites: 56/56 pass.
- Rust: lib 196 passed, bin 43 passed, 0 failed (`cargo test --features ssr`).
- SSR check and hydrate/WASM check: exit 0 (run per increment).
- Release build (`cargo leptos build --release`): exit 0 on the
  completed tree (2026-12-25), wasm-release + ssr release binaries built.
- Generator deterministic; Basics generated lines unchanged except the
  Intermediate lookup additions.

### 8.5 Remaining before Intermediate is publication-ready

1. **V2 lesson specs:** Intermediate still renders through the legacy
   slide player (`GuidedLessonView`), not authored V2 `LessonSpec`
   scenes like Basics. Authoring 36 V2 specs is the next chunk; until
   then the learning experience is functionally complete but not the
   approved V2 presentation.
2. **Database registration:** staging rows per
   `docs/python-intermediate-staging-registration-plan.md` (revision 8,
   untracked in this worktree): 6 modules with planned UUIDs, 36 lesson
   rows with fixed UUIDs plus the final-project host row (M6 sort 7,
   marker `# Final Project -- Personal Finance Manager`), published
   only through the admin price-approval workflow. Nothing was executed
   against Supabase by this programme.
3. **Known content blocker (unchanged):** Module 2 `assess-shapes-loop`
   authored check (`minPrintCalls: 2` vs one print in a loop). Needs a
   content-owner decision; the test pins the behaviour.
4. **Browser acceptance:** nine-route browser pass (desktop/mobile,
   progress persistence) requires a signed-in staging session with the
   rows above; not performed in this environment.

### 8.6 Programme status beyond Intermediate

- Python Advanced: not yet authored (no files exist).
- C / Java runners: not implemented (security-reviewed design required
  before any subprocess execution infrastructure is exposed).
- C Basic/Intermediate/Advanced, Java Basic/Intermediate/Advanced:
  not yet authored.
- No course is published or price-approved by this work; production
  Supabase was never touched.

---

## 9. V2 completion addendum (2026-12-25) - Intermediate at Basics V2 standard

Supersedes the V2-spec item in section 8.5(1). All 36 Intermediate guided
lessons now have authored V2 `LessonSpec` scenes and render through the
same V2 player, course home, navigation and progress machinery as Python
Basics.

### 9.1 How the specs are produced and wired

- `scripts/generate-intermediate-v2-specs.mjs` deterministically generates
  `frontend/leptos-app/src/app/learn_v2/intermediate_specs.rs` (203,364
  bytes; 36 lessons, 287 scenes) from the authored Intermediate lessons.
  Re-run it after any lesson-content edit. Scene derivation mirrors the
  Basics specs: read steps become condensed Explain scenes (fenced code
  blocks stripped, at most 3 paragraphs), code/debug steps embed in
  lesson order as `CodeSpec::Curriculum`, choice steps become Quiz scenes,
  and the summary step becomes an Appendix (summary text plus the first
  common mistakes). Scenes are capped at 8 per lesson (the Basics validity
  bound): Explain scenes merge first, then trailing code scenes demote to
  the player's practice tail (`practice_steps` appends non-embedded
  code/debug steps automatically) - demoted steps keep the same stable
  step activity IDs, so progress keys are unaffected. Explain visuals are
  `None` (the model treats visuals as optional; Basics specs likewise mix
  `None` scenes). Takeaways are the first three lesson summary lines.
- `learn_v2::lesson_spec_for` now resolves per course slug: Basics specs
  for `python-programming-basic` (unchanged), Intermediate specs for
  `python-programming-intermediate`, `None` otherwise. No course can
  resolve another course's spec at the same module/lesson numbers.
- The V2 course-home gate in `app.rs` now accepts both Python course
  slugs; `render_home` was already course-generic (course-aware guided
  lookups and `lesson_minutes`, project host rows detected via
  `guided.is_none()`).
- Final project rendering is unchanged and now reachable through the V2
  home as a project row (host M6 sort 7, `guided.is_none()`), gated by
  the marker in its DB lesson content as before.

### 9.2 Verification (actual outputs)

- `cargo test --features ssr -- learn_v2`: 38 passed, including the new
  `every_intermediate_lesson_has_a_valid_v2_spec` (all 36 lessons:
  3..=8 scenes, non-empty takeaways, at least one Quiz, spec title equals
  guided title, every code/debug step reachable embedded-or-practice,
  activity IDs unique) and the updated isolation test (Intermediate
  resolves its own specs/titles/IDs, never Basics specs or authored
  activities; unknown slugs and out-of-range positions return `None`).
- Full suite `cargo test --features ssr`: lib 197 passed, bin 43 passed,
  0 failed.
- Node suites: 56/56 pass. Hydrate/WASM check (`cargo check --features
  hydrate --target wasm32-unknown-unknown`): exit 0.
- Release build (`cargo leptos build --release`): exit 0
  (wasm-release 10m10s, ssr release 16m20s) on the committed tree.
- Python Basics: content diff empty; Basics V2 tests all pass unchanged.

### 9.3 Browser acceptance - BLOCKED in this environment (not performed)

The in-app browser is attached but has zero tabs and no authenticated
session, and this worktree contains no staging configuration (no `.env*`
files; staging mode fails closed without `EDUNEXA_ENV=staging` plus the
staging Supabase URL and publishable key). Per the staging-only
instruction, no production-backed server was substituted and no live
Intermediate page was claimed as verified. Lesson rendering, navigation,
exercise execution, assessment validation, progress persistence and
final-project gating are instead verified by the Rust suites above
(including endpoint tests through the real Axum handlers). Browser QA
remains outstanding until a staging-configured server and a signed-in
staging session are available; it must cover desktop/mobile layouts for
the Intermediate home, all six module stage pages, representative V2
lessons per module, the final-project workspace, and progress
persistence across reload.

### 9.4 Staging registration plan - Revision 9 (prepared, not executed)

`docs/python-intermediate-staging-registration-plan.md` gained Revision 9
(untracked, uncommitted, as instructed; SHA-256 after Revision 9:
`7D14866D238B5DCC769163AA0669DDA59D132CDF918136689985D24F797B5232`;
pre-revision hash `CD6B8090D19BDBF74BE4BAFBBAFF05C0FD6DF7D553B144F3079942DE2799E044`
recorded in the plan). It reconciles the plan with the completed course:
all 36 lesson UUIDv5 literals and titles, modules 4-6 UUIDs, the
final-project host row (M6 sort 7, marker
`# Final Project -- Personal Finance Manager`), generalized read-only
preflight (inventory, collision, progress and enrollment checks), the
final registration SQL pattern (Revision 8 per-module guards generalized,
host-row insert with exact-state assertion, default `ROLLBACK`), updated
verification assertions, and the generalized guarded rollback.
No SQL was executed and Supabase (staging or production) was not modified.

### 9.5 Remaining for Intermediate publication

1. Execute Revision 9 registration on staging under separate owner
   authorization (owner runs the SQL), then complete price approval and
   publication through the admin workflow only.
2. Browser acceptance per 9.3 once staging configuration and a signed-in
   session exist.
3. Known content blocker unchanged: Module 2 `assess-shapes-loop`
   authored check (`minPrintCalls: 2` vs one print in a loop) - content
   owner decision required; pinned in tests.
4. Next programme phase: Python Advanced curriculum on the same
   generator + V2 architecture, then the security-reviewed C/Java
   runners and their six courses. No push, merge, publication or price
   approval has been performed by this work.

---

## 10. Final acceptance addendum (2026-12-25) - staging-mode browser pass

### 10.1 Staging configuration located and server started explicitly in staging mode

- Located by presence only (values never printed): an env file in the main
  worktree carrying names `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and
  `EDUNEXA_SUPABASE_PUBLISHABLE_KEY`. No `.env*` file exists in this
  worktree and no `EDUNEXA_*`/`SUPABASE_*` variables were present in the
  session environment.
- Started the release binary (built from the committed V2 tree) with
  `EDUNEXA_ENV=staging` and `EDUNEXA_ENV_FILE` pointing at that file, mapping
  `SUPABASE_URL` to `EDUNEXA_SUPABASE_URL` in-process. The runtime validator
  confirmed the staging project reference (`xdamlrvffgywbxwhacsv`) before
  listening - production configuration would have been refused. Server log:
  `runtime environment: staging`, `listening on http://127.0.0.1:3000`
  (PID recorded in the session report; left running for owner sign-in).
- HTTP checks: `GET /` 200, `GET /login` 200,
  `GET /courses/python-programming-intermediate` 303.

### 10.2 Browser acceptance performed (unauthenticated surface)

In-app browser, zero console errors on home and login:

- Home renders completely (`docs/intermediate-acceptance/home-staging.png`):
  hero, search, quick actions - no hydration errors.
- `/courses/python-programming-intermediate` correctly redirects
  (303) to `/login?redirect=/courses/python-programming-intermediate`
  (screenshot `docs/intermediate-acceptance/login-staging.png`): auth
  gating works and the redirect target is preserved.
- Login form renders with email/password/Google options.

Not performed (blocked, not claimed): signed-in navigation of all six
modules, V2 lesson interactions, coding workspace execution, assessment
validation, progress persistence / refresh-resume, and final-project
gating in the browser. Reason: no disposable student credentials exist in
this environment (the dedicated QA student has no locally stored password,
and no secret-bearing file was read for credentials). The staging server
was left running with the browser tab on `/login` so the owner can sign
in personally, after which the authenticated pass can continue in the
same session. Staging catalogue rows also do not exist yet (Revision 9
registration not executed), so Intermediate lesson pages cannot render
student data until an administrator registers them.

Mobile-width iframe probe was inconclusive (blank frame in the harness)
and is not counted as a pass; no layout/CSS code changed in this
increment - the V2 home gate is a slug condition only.

### 10.3 Revision 9 preflight - NOT executed (no SQL channel)

No staging SQL access exists in this environment: no Supabase CLI or
`psql`, and the located env file carries only the project URL and
publishable key (no database credentials), while RLS blocks anonymous
catalogue reads. The read-only preflight in Revision 9 section 17.2 was
therefore desk-reviewed only (it generalizes the Revision 8 checks
already reviewed five times). No INSERT/UPDATE/DELETE was attempted,
nothing was published or approved, and production was not touched.

### 10.4 Defects and gates

- Defects found in the reachable surface: none. No code changed during
  this acceptance pass, so the gates already run on this exact tree stand:
  Rust lib 197 + bin 43 passed, Node 56/56, hydrate/WASM exit 0, release
  build exit 0 (section 9.2).
- Intermediate status: **code-side ready for administrator staging
  registration** (Revision 9). Remaining before student access, in order:
  (1) owner executes Revision 9 on staging (or directs otherwise);
  (2) owner signs in on the running staging server tab and the
  authenticated browser pass completes (modules, lessons, workspace,
  assessments, progress, final project, mobile widths);
  (3) price approval + publication via the admin workflow;
  (4) content-owner decision on the pinned `assess-shapes-loop` blocker.
- Python Advanced has not been started: per the agreed sequencing it
  follows a passing browser gate, which is outstanding for the reasons
  above - not for any code defect found.

---

## 11. Authenticated acceptance addendum (2026-12-25) - staging inventory proven, Intermediate rows absent

### 11.1 Authenticated session established

The owner signed in on the staging server (in-app browser tab). The
session is administrator-capable: it landed on `/admin/courses` and can
reach both student and admin surfaces. No credentials were read, printed
or entered by the agent.

### 11.2 Staging inventory (Revision 9 preflight, UI-equivalent evidence)

Admin catalog (`admin_list_courses` UI) contains exactly **one** course:

- Python Programming - Basic - 3 modules, 30 lessons, Free,
  Price approved, Published.

There is **no** `python-programming-intermediate` course row, module or
lesson in staging at all - the repository seed was never applied to the
staging project. The student catalogue likewise lists only Python Basic,
and `/courses/python-programming-intermediate` falls back to the courses
list. Mapped to the Revision 9 preflight:

- P1 (course/modules): course absent -> the insert-if-absent path in
  17.3 is the operative one; planned course UUID is free for use.
- P2 (lessons/progress): zero Intermediate lessons, placeholders,
  progress or learning-state rows exist -> nothing to archive, nothing
  at risk; the archive branches of 17.3 will correctly no-op/abort per
  their guards when the owner runs them (execution-time SQL preflight
  still required - UUIDs are not visible in the admin UI, so P3
  collision checks can only be completed in SQL).
- P4 (enrollments): none possible without the course row.

### 11.3 Python Basics V2 spot-check (signed-in, read-only)

`/courses/python-programming-basic/understanding-programming-and-algorithms`
renders Scene 1 (FirstRun editor, expected output, Run/Reset, console,
scene progress buttons) with **zero console errors**
(`docs/intermediate-acceptance/basics-v2-lesson.png`). At 390px width
(same-origin iframe probe, measured then removed): `scrollWidth ==
clientWidth == 390`, no horizontal overflow. No interaction was performed
that writes progress; Basics content and behavior are untouched.

### 11.4 Intermediate authenticated acceptance - BLOCKED by absent staging rows

All-six-module navigation, V2 interactions, coding workspace, exercise
validation, assessments, progress persistence/refresh-resume and
final-project gating could not be exercised live because no Intermediate
rows exist in staging to render. This is a data-provisioning blocker,
not a code defect: the same V2 player renders Basics correctly (11.3),
and Intermediate rendering, exercise execution and endpoint gating are
covered by the Rust suites (sections 8-10: 36-lesson spec coverage test,
119 exercises executed through the real runner, endpoint tests).
Defects found in the reachable authenticated surface: none. No code was
changed in this pass, so the section 9/10 gates stand unchanged
(lib 197 + bin 43, Node 56, hydrate exit 0, release exit 0).

### 11.5 Exact unblock sequence

1. Owner executes Revision 9 (`docs/python-intermediate-staging-registration-plan.md`
   section 17) on staging `xdamlrvffgywbxwhacsv` only, after its SQL
   preflight (17.2) - insert-if-absent paths are now known to be the
   operative ones; placeholder archives should find zero rows.
2. Restart the staging server (the in-memory catalogue cache is
   per-process; PID recorded in the session report) or wait out its TTL,
   then reload `/admin/courses`: Intermediate should appear unpublished,
   price unapproved, 6 modules / 37 lesson rows (36 guided + host).
3. Continue this acceptance in the same signed-in tab: Intermediate
   home, one V2 lesson per module end-to-end (quiz + code check),
   assessment lesson, final-project workspace checkpoint 1, refresh/
   resume, and 390px mobile widths.
4. Only then: price approval + publication through the admin workflow,
   followed by Python Advanced.

Production was not contacted or modified at any point; no database
writes, publications or approvals were performed by the agent.

---

## 12. Registration execution addendum (2026-12-25) - Revision 9 executed on staging

Executed under explicit owner authorization for the staging project
`xdamlrvffgywbxwhacsv` only, via the Supabase Dashboard SQL Editor
(signed-in owner session; project identity double-checked by URL ref and
in-DB staging marker). The exact executed script is committed at
`docs/python-intermediate-rev9-registration.sql`
(SHA-256 `FB25424DB12DBEC7CCC26DE14AE0D0E6F8E7EF8D93884C75D3ED9BA322E9E04D`). Production was never contacted.

### 12.1 Preflight (section 17.2, each statement run and read back)

- Identity: `current_database() = postgres`, staging marker tables = 1.
- All courses: exactly one row - `python-programming-basic`
  (`f7b751ab-...`), published, price-approved, price 0.
- P1 modules for Intermediate: 0 rows (seed never applied to staging).
- P2 lessons/progress: 0 rows; no placeholders, progress or state at risk.
- P3 UUID collisions for all 44 planned literals: 0 rows.
- P4 enrollments for Intermediate: 0.
Every precondition passed; the insert-if-absent paths were operative.

### 12.2 Execution - first attempt rolled back safely, second committed

First execution failed inside the transaction at the final whole-course
assertion (`expected 36 matching authored lessons, found 0`) due to a
sign error in the generated assertion (`content IS DISTINCT FROM ''`
instead of `IS NOT DISTINCT FROM ''`). Re-query confirmed complete
rollback (0 courses / 0 modules / 0 lessons) - atomicity worked as
designed. The one-line correction (+4 chars) was applied, the script
reloaded byte-exact (75,550 chars, head/tail verified), and re-executed
successfully.

### 12.3 Verification (independent re-queries + signed-in UI)

- Counts: 1 course / 6 modules / 37 lessons (36 guided + host).
- Course row: `38e9a3bc-214b-57cb-82d9-4890bf8ad141|Intermediate|0|false|false`
  (planned UUID, Intermediate level, free, price unapproved, unpublished).
- Per-module lessons (published count 0 everywhere): M1 7, M2 6, M3 6,
  M4 5, M5 6, M6 7 (6 guided + host), titles exactly as authored.
- Host row: `933205b4-...`, Final Project, sort 7, unpublished, marker
  present. No duplicate (module, sort) rows. M1 titles/order spot-checked.
- Admin UI after server restart: Intermediate card present -
  "Price not approved", "Unpublished", 6 modules, 37 lessons.
- Student route while unpublished: lesson shows
  "This lesson is not available right now" (correct unpublished gate).

### 12.4 State now

Intermediate is registered on staging, free, price-unapproved and
unpublished. Student-facing authenticated acceptance (all-module
navigation, V2 interactions, workspace, assessments, progress, final
project) remains gated on the owner's separate publish decision; the
staging server was restarted after registration (new PID in the session
report) with the signed-in tab preserved. No price approval or
publication was performed. Python Advanced is the next phase once the
publish decision is made.