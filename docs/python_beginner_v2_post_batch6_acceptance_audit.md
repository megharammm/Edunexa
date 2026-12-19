# Python Beginner V2 - Post-Batch 6 Educational Acceptance Audit

**Date:** 2026-12-19
**Branch:** `feature/python-course-player-v2-pilot`
**Worktree:** `D:\Edunexa-develop`
**Scope:** Educational quality of the Python Beginner course only. Launch readiness, website completeness, business readiness, authentication, payments and unrelated platform features were not assessed.

## Method

- Read the V2 lesson specs (`module_one.rs`, `module_two.rs`, `module_three.rs`, `lesson_one.rs`), the guided curriculum (`python_curriculum.rs`), the player/progress code and the validators in `app.rs`.
- Inventoried all 20 lessons: 7 in Module 1, 5 in Module 2, 8 in Module 3.
- Cross-checked every Module 3 Code/Debug activity (31) against its server behavior cases.
- Compared all three project briefs with their actual validators.
- Used the existing verification results on this tree: `cargo test --features ssr` = 121 lib + 27 server tests passed, 0 failed; Node suite = 56 passed, 0 failed. No test result is used as proof of educational quality by itself.

---

## 1. Executive verdict

This is a coherent, carefully sequenced beginner course with real code execution, progressive hints and unusually broad practice. Its strongest part is Module 3, which moves from functions to collections, text and nested data and then forces independent debugging. Its weakest parts are assessment integrity in the Module 2 project, client-visible changed-input data for authored V2 activities, and source-shape rules that reject some correct implementations.

It is a good course, but it does **not** yet genuinely deserve 9+/10. The fair overall estimate is **8.4/10**: strong teaching, incomplete assessment hardening and a few compatibility/UX gaps.

No P0 defect was found. Two P1 issues and several P2 issues remain (section 4).

---

## 2. Module-by-module review

### Module 1 - Foundations (7 lessons + Personal Introduction Generator)

**What works**
- Lesson 1 deliberately starts with algorithms, precise instructions and input -> processing -> output before any syntax. That is the right beginner order, and the turtle/calculator visuals give concrete mental models.
- Lessons then introduce the interpreter, running code, `print()`/`sep`/`end`, comments, variables/types/comparisons, indentation and error reading, and finally combine them.
- Every lesson has at least one V2 knowledge check; quizzes carry per-option feedback and a post-answer explanation.
- Coding begins in the first lesson and every Code/Debug step has three progressive hints.
- The project reuses exactly the module ideas (heading, profile lines, goal, comments, `sep`, separators, closing line).

**Deductions**
- Several Explain scenes are only one sentence (for example the whole `print()` anatomy scene is 120 characters). The guided lesson text is much richer, so the V2 scene sometimes acts as a caption rather than an explanation.
- The project brief says the project is *not* automatically graded, while the workspace validates all seven steps automatically (see P2-1).
- Some guided source rules require one particular code shape (see P2-2).

**Score: 8.5/10**

### Module 2 - Decisions and loops (5 lessons + Study Session Tracker)

**What works**
- Clear progression: conditions/truthiness -> if/elif/else order -> `for`/`range` -> `while`/`break`/`continue` -> assessment.
- Boundary reasoning is taught explicitly (`>` versus `>=` at 60, range stop exclusion, off-by-one tracing).
- The assessment mixes three prediction quizzes with three authored code tasks that are re-run with changed values.
- The project briefs are concrete and the project steps are cumulative.

**Deductions**
- The Module 2 project validator is output-presence plus source-regex based, and no changed-input execution is applied to non-final projects. A learner can pass key steps with hardcoded output and a token `elif`/`while`/`continue` (see P1-1).
- Explanations are accurate but frequently 1-2 sentences; the deeper teaching is in the guided steps.
- `range` and loop tracing are well covered, but there is no exercise with interactive input or file data.

**Score: 8.1/10**

### Module 3 - Functions and collections (8 lessons + Study Progress Tracker)

**What works**
- The sequence is well designed: functions/return -> parameters/defaults/scope -> lists/dictionaries -> iteration/accumulation -> strings -> nested data/safe lookup -> debugging -> assessment.
- There are 31 Code/Debug activities, each with three hints, and all 31 now have server-side behavior cases. The remediation closed the two L4 hardcoding holes: `debug-keyerror` now seeds three different dictionaries (including a missing key and different present values), and `independent-count` now runs four server-owned word lists.
- The debugging lesson is genuine methodology (read tracebacks bottom-up, classify four error types, reproduce/inspect/change one thing), not just "fix this typo".
- The final assessment combines prediction quizzes with coding and debugging, and its practice steps receive changed-input checks.
- Progression from guided demonstration to independent tasks within every lesson is consistent.

**Deductions**
- V2 Explain scenes are very terse: body text for M3 scenes ranges from roughly 90 to 175 characters, usually one sentence. Concepts such as slicing, mutability and nested lookup get a definition but little worked depth in the scene itself.
- Equivalent implementations are constrained by regex source requirements (for example `clamp` must literally assign `low = 0` and `high = 100`), even when a direct comparison is correct.
- Text answers are graded by keyword heuristics, which can reject a valid paraphrase and accept keyword stuffing.

**Score: 8.7/10**

---

## 3. Strengths that should be preserved

1. **Algorithm-first opening and consistent input -> processing -> output model.** It gives beginners a reason for syntax before syntax.
2. **Practice volume with real execution.** Run/Check, drafts, hints and a real sandbox across dozens of activities, not just multiple-choice.
3. **Progressive three-level hints** on every Code/Debug step, plus per-option quiz feedback and explanations.
4. **Boundary teaching in Module 2 and return/debugging teaching in Module 3.** These are the concepts beginners usually get wrong.
5. **Server-owned changed-input checks for M3 guided code.** The case data is SSR-only and the client sends only `action`, `step_id`, `answer` and `source`.
6. **Three cumulative projects with milestones and self-review**, plus a hardened final project whose checks derive totals, averages and grades from the displayed data and are re-run with changed names and score lists.
7. **Stable step activity IDs and draft/progress persistence**, including the new embedded-scene alias mapping.

---

## 4. Remaining defects

### P0
None.

### P1

**P1-1 - Module 2 project can be completed with hardcoded sample output and token source constructs.**
Evidence: `app.rs:2814` (`module2_project_requirement_passed`) accepts a `Result:` line of any valid band plus `regex_search("\\belif\\b", "", source)`; later steps accept the exact countdown/even-total lines plus any `while`, `continue` or `for range` anywhere in the source. `app.rs:3112` returns early from `validate_project_step_for_with_behavior` unless the project is `study-progress-tracker`, so the M2 project is never executed with changed inputs. A learner can print the sample lines and include unused constructs. The brief promises a step-by-step automatic check, not a self-review.

**P1-2 - Hidden changed-input case data for authored V2 activities is shipped in the hydration wasm.**
Evidence: `AuthoredTestCase`, `AuthoredTypedTestCase` and `AuthoredOutputRule` live in the shared `model.rs:79-190`; case constants such as `DECISION_BAND_CASES`, `TOTAL_CASES` and `TRACE_CONTROL_CASES` are in `module_two.rs:5-280`. A byte search of the built `target/site/pkg/edunexa.wasm` found the hidden expected string `"Check 0\nKeep 0\nCheck 1\nSkip 1"` (1 occurrence) and `"Check 2\nKeep 2\nCheck 3\nKeep 3"` (2 occurrences). The server-only project string `"Passed 2 of 3 subjects"` was absent (0), which confirms the difference. Anyone can extract wasm strings in devtools and target the cases.

### P2

**P2-1 - Module 1 project brief contradicts its validator.**
`python_curriculum.rs:100` says "This project is not automatically graded. Use the self-review checklist yourself." Yet `PROJECT_STEPS` (`app.rs:2230`) and `project_requirement_passed` (`app.rs:2667`) check all seven steps, and the workspace advances on them.

**P2-2 - Source-shape rules reject some correct implementations.**
Examples from `python_curriculum.rs`: `clamp` requires `low = 0`, `high = 100`, `return low`, `return high`; `independent-default` requires `times = 2` and `return word * times`; `student-dict` requires an exact initial dictionary literal and key order. `replace_authored_integer_assignment`/`replace_authored_typed_assignment` also require exactly one literal assignment, so `name = get_name()` is rejected even when correct (explicitly asserted by `typed_behavior_cases_reject_hardcoded_output_and_nonliteral_inputs`).

**P2-3 - Old index-based V2 progress is still migrated by position.**
`parse_v2_progress` (`progress.rs:203`) maps numeric/`s<index>` entries into the current activity list. Expanding practice lists from at most three to every Code/Debug step changes positions; layout 0 records can therefore be attributed to a different activity. Stable-id records are safe, and the scene -> step aliases now cover the renamed embedded scenes, but index records are not covered by a layout bump or a frozen legacy list.

**P2-4 - Module 3 V2 reading scenes are too terse for the concepts they introduce.**
Measured body text is roughly 90-175 characters per Explain scene (for example the strings lesson explains indexing, slicing, `strip`/`split`/`join` and immutability in four one-sentence scenes). The guided lesson compensates, but a learner reading only the V2 scenes gets definitions rather than worked examples.

**P2-5 - No practice with interactive input or files.**
`input()` is mentioned in reading text (Module 3 debugging) but no activity uses it; there is no file read/write exercise. This is a reasonable scope choice for a browser sandbox, but it limits "practical" Python.

**P2-6 - Text-answer validation is keyword-based.**
`custom_text_validator` (`app.rs`) accepts or rejects free text using word groups and length. This can reject a correct paraphrase and can be satisfied by keyword stuffing. It is understandable for automated grading, but it is not genuine semantic assessment.

---

## 5. Educational improvements required to reach 9+/10

1. **Give the Module 2 project changed-input execution.** Override `best_score`, the session range and the even-total inputs, and verify derived output; do not accept a hardcoded band line plus an unused `elif`.
2. **Remove hidden case data from the client bundle.** Keep authored case inputs/expected outputs SSR-only (as the M3 behavior cases already are) or derive expectations server-side.
3. **Reconcile the Module 1 project brief with the validator** - either make it self-review only or state that it is checked step by step.
4. **Make validation behavior-first.** Keep the structural checks that the lesson genuinely teaches, but stop rejecting correct alternatives (for example direct boundary comparisons in `clamp`, `return word * 2`, or a named helper instead of a literal assignment). Where a shape is required, say so in the prompt.
5. **Add a layout migration for index-based progress** (layout bump with a frozen legacy activity list) instead of remapping old indices onto an expanded list.
6. **Deepen the M3 V2 Explain scenes** with one worked trace or example each, especially slicing, mutability, nested lookup and `items()`.
7. **Decide and document the sandbox scope** (no `input()`/files) or add a small guided input/file experience.
8. **Add at least one non-multiple-choice, non-code assessment item per module** (short explanation with a rubric) so understanding is not measured only by option matching.

---

## 6. Exact evidence for major findings

| Finding | Evidence |
|---|---|
| M3 L4 hardcoding holes closed | `m3_behavior_cases` seeds `counts` with `{Java:41}`, `{}`, `{Python:10, C:-2, Java:7}` and overrides four word lists; test `module_three_l4_dictionary_activities_reject_hardcoded_answers_and_accept_equivalents ... ok` |
| M3 hidden inputs are server-owned | `m3_behavior_cases` is in `app.rs` under `#[cfg(feature = "ssr")]`; request fields in `main.rs:73-110` are only action, step_id, answer, source |
| All 31 M3 Code/Debug steps covered | 31 steps parsed from `python_curriculum.rs` match 31 arms in `m3_behavior_cases`; `module_three_code_solutions_pass_server_changed_input_checks ... ok` |
| M2 project hardcodable | `app.rs:2814` band check + `elif` regex; `app.rs:3112` early return for non-final projects |
| Client-visible hidden cases | byte search of `target/site/pkg/edunexa.wasm`: hidden TRACE strings found 1 and 2 times; server-only project string 0 |
| M1 brief mismatch | `python_curriculum.rs:100` no_solution_note vs `app.rs:2230`, `app.rs:2667` |
| Scene -> step compatibility | `player.rs:879` `activity_aliases`; `progress.rs:231` `parse_v2_progress_with_aliases`; test `embedded_code_scene_aliases_restore_old_progress_and_drafts ... ok` (7 scenes) |
| Equivalent solutions constrained | `clamp`, `independent-default`, `student-dict` source rules; non-literal input rejection test |
| All 20 lessons reachable in V2 | `guided_slides.rs:3197` selects `learn_v2::build_lesson_page` whenever a V2 spec exists; `home.rs` links all three projects; test asserts 3 project links |

---

## 7. Scores

| Area | Score | Justification |
|---|---:|---|
| **Module 1** | **8.5/10** | Strong algorithm-first sequence, frequent checks, early coding and a well-aligned project. Loses points for thin one-sentence V2 explanations and the brief/validator contradiction. |
| **Module 2** | **8.1/10** | Excellent conditions -> branches -> loops -> while progression and boundary teaching; assessment uses changed inputs. The hardcodable project and thin explanations hold it back. |
| **Module 3** | **8.7/10** | Deepest module: 31 code/debug activities, three hints each, server-side changed-input checks, a real debugging methodology and a changed-input assessment. Constrained equivalents and terse V2 scenes keep it below 9+. |
| **Explanations and conceptual clarity** | **8.0/10** | Accurate, beginner-friendly, good analogies and no factual errors found. Many V2 scenes are one sentence; depth is uneven between guided text and scene text. |
| **Practical learning and coding experience** | **8.7/10** | Real sandbox execution, run/check, drafts, many exercises and three projects. No input/file practice and some source-shape constraints. |
| **Assessment and feedback quality** | **8.0/10** | Per-option feedback, explanations, changed-input code in assessments, server-owned M3 cases. M2 project loophole, client-visible authored cases and keyword text grading lower it. |
| **Project-based learning** | **8.1/10** | Three cumulative projects with milestones and self-review; the final project is genuinely hardened. The M2 project is not behaviorally checked and M1's brief is inconsistent. |
| **Overall educational quality** | **8.4/10** | A strong, coherent beginner course that needs assessment hardening and compatibility work before it is a 9+. |

---

## 8. Does it genuinely meet 9+/10?

**No.** The teaching sequence and practice volume are close, but the two P1 issues (M2 project hardcodability and client-visible hidden cases) and the P2 equivalent-implementation/migration issues prevent a 9+ verdict. Automated tests passing does not change this: the defects are in what the validators accept and what the client can see, not in whether the suite is green.

## What remains before final educational acceptance

1. Close P1-1 (behavioral M2 project checks).
2. Close P1-2 (server-only authored case data).
3. Either fix or explicitly accept each P2, with the M1 brief mismatch and index-based progress migration resolved first.
4. Re-run the educational audit on the changed validators - the current 8.4 score should not be carried forward by assumption.
