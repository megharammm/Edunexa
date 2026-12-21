# Batch 7 - Python Beginner V2 Assessment Integrity Report

**Date:** 2026-12-19
**Branch:** `feature/python-course-player-v2-pilot`
**Worktree:** `D:\Edunexa-develop`
**Scope:** The two P1 findings from the post-Batch-6 educational acceptance audit, plus investigation-only notes for the P2 items.

## Verdict

Both P1 findings are genuinely resolved on this tree:

- **P1-1 (Module 2 project):** the project is now re-executed with server-owned changed values for every behavioural checkpoint (branch, session loop, countdown loop, `continue` accumulator, and a combined final run). A source that passes the old output/token checks but hardcodes the sample is rejected; a differently written correct implementation is accepted.
- **P1-2 (authoritative assessment data):** authored case inputs, expected results and acceptance rules are now server-only fields. The rebuilt hydration wasm contains **zero** occurrences of the previously exposed hidden strings (previously 1 and 2 occurrences), while legitimate displayed content remains.

No lesson content, project objective, migration or database record was changed. The only new file is this report.

---

## P1-1 - Module 2 project validation

### Checkpoints and actual objectives

| Step | Objective | Behavioural scenario added |
|---|---|---|
| 1. Heading and facts | Display the tracker heading and labelled session facts | Base display check only; there is no input to vary at this step |
| 2. Best-score decision | Use `best_score` in an ordered `if/elif/else` chain | Override `best_score` to 95, 59 and 60; require `Result: Excellent`, `Retry` and `Pass` respectively |
| 3. Session loop | Print one line per value from `range()` | Override the range to `[10, 11]`; require exactly `Session 10 complete` and `Session 11 complete` |
| 4. Countdown loop | Print the variable and decrease it each pass | Override `remaining` to 2; require exactly `Countdown: 2` and `Countdown: 1` |
| 5. Even total with `continue` | Skip odds and accumulate evens | Supply two range sequences (`[1,2,3,4]` then `[2,4,6]`); require `Even total: 12` |
| 6. Polish and consistency | Keep the whole report consistent and shaped correctly | Combined run: `best_score=95`, `remaining=2`, ranges `[10,11]` and `[2,4,6]`; require Excellent, sessions 10/11, countdown 2/1, even total 12, surrounded heading and encouraging last line |

### Implementation

- `validate_project_step_for_with_behavior` (`app.rs`) now routes `study-session-tracker` to `validate_module2_project_with_behavior` after the existing base checks pass. The base checks are unchanged and still run first.
- `run_module2_project_case` executes the student's actual source through the existing restricted `Interp`; no new interpreter capability was added.
- `Interp` range overrides are now a **queue** consumed in call order, so both the session loop and the even-total loop can be varied independently. The queue is bounded by the existing collection and execution limits.
- `labelled_values` reads the produced lines (session/countdown) so checks compare actual output, not source text.
- No new regex requirement was added; the old source checks remain as a minimum.

### Regression tests

`module_two_project_behavior_rejects_hardcoded_output_and_accepts_alternatives ... ok`

The test proves four things in one run:

1. The existing sample project passes the behavioural validation.
2. An equivalent implementation passes: f-string output, `remaining = remaining - 1`, `total = total + value`, and `if value % 2 != 0: continue`.
3. A hardcoded program that **passes** `validate_project_step_for` (fixed lines plus token `elif`, `while`, `continue` and `range`) **fails** `validate_project_step_for_with_behavior`.
4. Swapping the 90/60 branch order still matches the sample output but **fails** when `best_score` becomes 95.

The full SSR suite passes with this test: **123 lib tests + 28 server tests, 0 failed**.

---

## P1-2 - Authoritative assessment data stays server-side

### Data flow traced

1. Authored activities are declared in `module_one.rs`, `module_two.rs`, `lesson_one.rs` and `app.rs` as `AuthoredCodeSpec` values inside `LessonSpec` static arrays.
2. Before this change, `AuthoredCodeSpec` carried `output_rule` (changed-input cases) and `check` (exact output, source rules, failure text) in the shared model. The same static data was therefore compiled into both the SSR server and the hydration wasm.
3. The server uses that data in `authored_code_test_sources` / `validate_authored_code_with_test_runs`; the client player only needs prompt, instructions, starter, expected sample output/behaviour, hints and explanation.
4. The client request carries only `action`, `step_id`, `answer` and `source` (`main.rs`, `SandboxRequest`).

### Data that must remain confidential

- Changed-input values (case inputs).
- Expected results for those inputs.
- Source/acceptance rules and failure messages used to decide a pass.
- Any server-selected case list.

Public learner-facing content remains: prompt, instructions, starter code, the displayed sample `expected_output`, `expected_behaviour`, hints and explanation.

### Implementation

- `AuthoredCodeSpec.output_rule` and `AuthoredCodeSpec.check` are now `#[cfg(feature = "ssr")]` fields (`model.rs`). The hydration build has no such fields.
- All 15 authored literals (30 fields) were annotated with `#[cfg(feature = "ssr")]`.
- `validate_authored_code`, `authored_code_test_sources` and `validate_authored_code_with_test_runs` are `#[cfg(feature = "ssr")]`.
- Failure feedback no longer echoes hidden inputs or expected outputs. It now says that a changed-input check failed and asks the learner to trace values/branches. The leak assertions in the existing tests were updated to assert the opposite (no hidden value in feedback).
- The client cannot supply expectations: a new test posts a request containing forged `expected_output`, `test_cases` and `passed` fields and asserts the parser keeps only the real action/step/source fields.
- A server test asserts case data is looked up only by server-owned activity/step IDs and that an invented client ID resolves to `None`.

### Rebuilt wasm inspection

Byte search of `target/site/pkg/edunexa.wasm` (3,766,852 bytes) and the raw front wasm:

| Needle | Before | After |
|---|---:|---:|
| Hidden TRACE case 1 (`Check 0\nKeep 0\nCheck 1\nSkip 1`) | 1 | **0** |
| Hidden TRACE case 2 (`Check 2\nKeep 2\nCheck 3\nKeep 3`) | 2 | **0** |
| Server-only source rule `\bif\s+score\s*>=\s*60\s*:` | present in shared data | **0** |
| Displayed sample output `Loading... done` | present | **3** (preserved) |
| Displayed quiz text `Which value is falsy` | present | **1** (preserved) |

This confirms useful learner content is preserved while hidden assessment data is not in the client bundle.

---

## P2 investigation (documented only; nothing changed)

1. **M1 project brief vs automatic grading.** The brief says the project is not automatically graded, but seven steps are validated. Recommended resolution: the course owner chooses one source of truth - either update the brief to state stepwise automatic checks plus self-review, or stop auto-advancing and keep it purely self-review. This is authored content, so it needs owner approval.
2. **Index-based legacy progress migration.** `parse_v2_progress` still maps `s<index>`/numeric entries by position against the expanded activity list. Recommended resolution: bump the layout version and migrate through a frozen legacy activity list per lesson, archiving unmapped entries instead of reassigning them.
3. **Source-shape restrictions rejecting equivalents.** Recommended resolution: keep only rules tied to an explicitly stated objective, state the required shape in the prompt when it matters, and let behaviour checks decide correctness. Examples needing review: `clamp` literal bounds, `independent-default` `return word * times`, exact initial dict literals.
4. **M3 reading-scene depth.** Recommended resolution: add one worked trace or example per Explain scene (slicing, mutability, nested lookup, `items()`). This is lesson content and needs owner approval.
5. **Missing input/file practice.** Recommended resolution: decide the sandbox scope explicitly. Either add a small supported `input()` or file lesson, or state that these belong to the Intermediate course. The current sandbox has no interactive stdin.
6. **Keyword-based text grading.** Recommended resolution: publish a rubric of required idea groups with accepted paraphrases, or move open answers to review. The current validator can reject valid paraphrases and accept keyword stuffing.

No P2 code or content was changed in this batch.

---

## Verification evidence

Environment: `RUSTUP_TOOLCHAIN=stable-x86_64-pc-windows-gnu`, linker `D:\mingw64\bin\gcc.exe`.

- Compiler: **rustc 1.100.1 (20ddd0171 2026-11-25)**, host `x86_64-pc-windows-gnu`; cargo 1.100.1; cargo-leptos 0.3.11; wasm-bindgen 0.2.130.
- Targets: `wasm32-unknown-unknown` (frontend) and `x86_64-pc-windows-gnu` (server).

| Check | Result |
|---|---|
| `cargo test --features ssr` | **PASS** - 123 lib + 28 server tests, 0 failed, exit 0 |
| Node tests (3 files) | **PASS** - 56 passed, 0 failed, exit 0 |
| `cargo check --features ssr` | **PASS** - exit 0 |
| `cargo check --features hydrate --target wasm32-unknown-unknown` | **PASS** - exit 0 |
| `cargo leptos build --release` | **PASS** - exit 0 |
| `git diff --check` | **PASS** - exit 0 |
| WASM hidden-string inspection | **PASS** - hidden strings 0/0, source rule 0, displayed content preserved |

Release artifacts: `target/release/edunexa.exe` (79,339,258 bytes) and `target/site/pkg/edunexa.wasm` (3,766,852 bytes).

## Remaining limitations / honestly unverified

- The P2 items above remain unchanged by instruction.
- Word-list overrides apply to list iteration; a while/index-only implementation that never iterates the list would not receive the server list.
- No browser walkthrough of every lesson was performed in this batch. Lesson/project reachability was verified from the V2 routing code and the existing route tests, not by clicking through all 20 lessons.
- Passing tests do not by themselves establish a 9+/10 educational quality score. This batch is an integrity remediation, and no score is claimed from it.

## Resolution statement

**P1-1: resolved.** **P1-2: resolved.** Both are backed by regression tests and the rebuilt-wasm inspection above.
