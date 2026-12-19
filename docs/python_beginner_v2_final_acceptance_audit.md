# Python Beginner V2 — Batch 5 Final Acceptance Audit

**Audit date:** 2026-12-19
**Checkout audited:** `D:\Edunexa-develop`
**Branch / HEAD:** `feature/python-course-player-v2-pilot` / `80057f2`
**Mode:** Read-only educational and engineering acceptance audit. The only repository change made by this audit is this report. No application code, curriculum/lesson content, project definitions, SQL/migrations, or `docs/batch4_module3_content_proposals.md` were modified. No Supabase SQL was run and no production data was touched. No commit, push, merge, or pull request was made.

## 1. Verdict and headline scores

| Area | Score |
|---|---:|
| Module 1 | **7.4 / 10** |
| Module 2 | **8.2 / 10** |
| Module 3 | **7.4 / 10** |
| **Overall** | **7.6 / 10** |

The overall figure is the lesson-weighted mean of the 20 weighted lesson scores (`7.59`, displayed as 7.6). For transparency, weighting the three module scores equally gives `7.66`.

**Acceptance verdict: conditionally acceptable as a continued pilot, not yet a 9+/10 final acceptance.** The course has a coherent 20-lesson progression, real run/check flows, genuine changed-input checks in Module 2, stable activity identities, persistent drafts/attempts, accessible replayable visuals, three accessible projects, and separate project state. Those are real strengths, not merely test-count artifacts.

The ceiling is below 9+ because several high-value claims are weaker than they appear:

1. **Course-home accounting is wrong for Module 1's project-only host** (`P1-1`): the home page counts the project host as an eighth lesson, showing `0/21` instead of the stated twenty lessons, and `Continue` can route into a project host. This is also a project/lesson separation defect in the displayed course progress.
2. **Module 3 still relies on fixed-sample legacy Code/Debug checks** (`P1-2`): L1–L8 have no authored V2 changed-input behavior checks. Passing those checks is not strong evidence that a learner can write reusable functions/loops/dictionaries for changed inputs.
3. **Project briefs and validators disagree, and project checks do not consistently verify behavior rather than sample output** (`P1-3`): Module 1 says it is not automatically graded while the workspace auto-gates steps; Module 2 allows own values while requiring fixed sample lines; Module 3 allows changed consistent values while requiring exact sample lines, and its textual helper checks can be satisfied without the helper actually producing the printed output.
4. **Several authored checks restrict valid solutions or have weaker behavior coverage** (`P2-1`–`P2-3`): Module 1 Lesson 1 requires one exact assignment spelling and has no server changed-input run; changed-input rewriting rejects equivalent solutions using expressions or multiple assignments; some early authored checks are only output-shape/non-empty checks.
5. **Assessment reporting is not yet consistent or transfer-oriented** (`P2-4`): Module 2 has a readiness panel only after every gate passes, while Module 3's assessment has no equivalent result panel and relies on fixed-sample coding checks.

No P0 defect (release-stopping crash, data loss, security break, or wholly unusable course) was identified within the audited scope. The remaining gaps are prioritized in Section 6.

**Evidence boundary:** This was a source, artifact, and automated-test audit. No interactive browser session, formal learner study, or production database query was performed. Automated tests passing are software evidence only; they are not proof of student learning outcomes.

## 2. Scoring method

Each lesson was scored from 1–10 on ten dimensions with fixed weights summing to 100:

| Code | Dimension | Weight |
|---|---|---:|
| C | Beginner clarity | 10 |
| E | Concept explanations and examples | 12 |
| P | Correct learning progression | 10 |
| V | Visual teaching quality | 6 |
| H | Hands-on coding opportunities | 12 |
| I | Independent problem-solving | 12 |
| D | Debugging and error understanding | 10 |
| A | Activity and assessment quality | 14 |
| F | Feedback and hints | 8 |
| N | Connection to previous lessons | 6 |

Rules applied to avoid inflated scores:

- Scene/activity count alone never raised a score. A lesson with many fixed-output tasks scored lower on independence and assessment quality than a lesson with fewer but genuinely varied behavior checks.
- Passing automated tests or using `cargo check` never counted as educational effectiveness.
- A score of 9+ requires strong transfer evidence, multiple valid solutions where appropriate, meaningful debugging, non-spoiling feedback, and consistent activity/project/assessment alignment.
- Module scores are the mean of weighted lesson scores in that module. The overall score uses all 20 lessons equally.
- Where a threshold or mastery standard does not exist in code/content, none was invented for this audit.

## 3. Lesson-by-lesson scores and evidence

### 3.1 Dimension score matrix

| Lesson | C | E | P | V | H | I | D | A | F | N | Weighted |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| M1 L1 Understanding Programming and Algorithms | 9 | 8 | 8 | 9 | 7 | 6 | 6 | 7 | 8 | 7 | **7.40** |
| M1 L2 Introduction to Python and Its Applications | 8 | 8 | 8 | 7 | 8 | 6 | 7 | 7 | 8 | 8 | **7.46** |
| M1 L3 Installing and Running Python | 8 | 8 | 8 | 6 | 6 | 5 | 8 | 6 | 8 | 8 | **7.00** |
| M1 L4 Print, Comments and Clean Output | 9 | 9 | 8 | 9 | 8 | 7 | 8 | 7 | 8 | 8 | **8.02** |
| M1 L5 Variables, Values and Comparisons | 8 | 8 | 8 | 8 | 7 | 6 | 7 | 8 | 8 | 8 | **7.54** |
| M1 L6 Indentation, Decisions and Errors | 8 | 8 | 7 | 7 | 6 | 5 | 8 | 6 | 8 | 8 | **6.96** |
| M1 L7 Putting It All Together | 8 | 8 | 8 | 6 | 8 | 7 | 7 | 8 | 8 | 9 | **7.72** |
| M2 L1 Conditions and Truth Values | 8 | 9 | 8 | 8 | 9 | 8 | 8 | 9 | 9 | 8 | **8.46** |
| M2 L2 Decisions with `if`, `elif` and `else` | 8 | 8 | 8 | 7 | 9 | 8 | 8 | 9 | 9 | 8 | **8.28** |
| M2 L3 Loops and Repeated Work | 8 | 8 | 8 | 8 | 9 | 8 | 7 | 9 | 9 | 8 | **8.24** |
| M2 L4 While Loops, `break` and `continue` | 8 | 8 | 8 | 7 | 9 | 8 | 8 | 8 | 8 | 8 | **8.06** |
| M2 L5 Module 2 Assessment | 8 | 8 | 8 | 5 | 9 | 8 | 7 | 8 | 8 | 8 | **7.84** |
| M3 L1 Functions and Return Values | 8 | 9 | 8 | 8 | 8 | 6 | 8 | 6 | 7 | 8 | **7.52** |
| M3 L2 Parameters, Defaults and Scope | 8 | 8 | 8 | 7 | 8 | 6 | 8 | 6 | 7 | 8 | **7.34** |
| M3 L3 Lists and Dictionaries | 8 | 8 | 8 | 8 | 8 | 6 | 7 | 6 | 7 | 8 | **7.30** |
| M3 L4 Iterating Collections and Accumulating Results | 8 | 9 | 8 | 8 | 8 | 6 | 7 | 6 | 7 | 8 | **7.42** |
| M3 L5 Strings and Text Processing | 8 | 8 | 8 | 8 | 8 | 6 | 8 | 6 | 7 | 8 | **7.40** |
| M3 L6 Nested Data and Safe Lookups | 8 | 8 | 8 | 7 | 8 | 6 | 8 | 6 | 7 | 8 | **7.34** |
| M3 L7 Debugging Functions and Collections | 8 | 8 | 8 | 6 | 8 | 7 | 9 | 6 | 7 | 9 | **7.56** |
| M3 L8 Module 3 Assessment | 8 | 7 | 8 | 5 | 7 | 6 | 8 | 6 | 7 | 8 | **6.98** |

Module weighted means: **Module 1 7.44**, **Module 2 8.18**, **Module 3 7.36**. Overall: **7.59** (7.6).

### 3.2 Concrete lesson evidence

#### Module 1

- **L1 — 7.40.** Six scenes: a real first-run task (`Hello, Python!` console check), three animated explanations (InstructionTurtle, ValueFlow, AlgorithmProgram), the authored `plan-to-program-profile-total` activity, and a quiz. Strength: especially clear first-run framing and strong concrete metaphors for instructions/input-processing-output/algorithm-vs-program. Limits: the increment activity uses an exact source regex and derives expected output only from the starting number with no server changed-input runs (`P2-1`); there is no debugging step after the first run.
- **L2 — 7.46.** Five V2 scenes (three explanations with one CodeLines visual, one quiz, authored `say-something-with-print` using `NonEmptyOutput`) plus two legacy practice steps (`guided`, `debug`). Strength: applications are explained concretely and the learner writes their own message. Limits: both legacy steps have fixed exact expected output, and there is no changed-input behavior check (`P2-3`).
- **L3 — 7.00.** Six scenes: two explanations, embedded legacy `guided` and `debug` code scenes, an optional installation appendix, and a quiz; zero separate practice steps. Strength: run-first browser experience lowers setup friction, and the optional appendix clearly covers Python/VS Code/PATH. Limits: only fixed-output guided/debug work, no independent variation, and the path/install material is mostly text-focused (`P2-3`).
- **L4 — 8.02.** Seven V2 scenes: explanations covering print/separators/end/comments, a quiz, embedded `guided` and `debug-comment`, and authored `join-output-with-end` (`CheckDefinition`, exact `Loading... done`, `min_print_calls=2`, `end=` required). Three additional legacy practice steps remain (`guided-sep`, `debug-sep`, `independent`). Strength: the richest M1 practice set, with several concrete output-control concepts and debugging. Limits: `CheckDefinition` only checks the one exact sample, all three practice extras are fixed-output checks, and several activities overlap in the same basic output space.
- **L5 — 7.54.** Five V2 scenes: three explanations (CodeLines and CompareValues visuals), a quiz, and authored `compare-a-score-at-the-boundary` (`ComparisonBoundary`, server cases at 59/60/61). Two legacy practice steps remain (`guided-variables`, `debug-variable`). Strength: explicit boundary prediction and server-run cases. Limits: practice extras are fixed-output, and there is only one quiz check of comparison semantics.
- **L6 — 6.96.** Six scenes: three explanations, a quiz, embedded legacy `guided` and `debug-indent`; no extra practice. Strength: clear indentation/block/error explanation with an embedded repair task. Limits: no independent practice extension, and the embedded checks use fixed exact expected output (`P2-3`). This is the lowest-scoring M1 lesson because the learner has the least opportunity to solve an unfamiliar variant independently.
- **L7 — 7.72.** Five V2 scenes: three synthesis explanations (one CodeLines visual), a quiz, and authored `write-a-score-decision` (`DecisionBoundary`, server cases 59/60/61). Three legacy practice steps remain (`guided-mixed`, `debug-mixed`, `independent-mixed`). Strength: strongest integration of comments/variables/conditions and multi-error repair. Limits: all three practice extras use fixed sample outputs, so “independent” practice still does not validate changed inputs (`P2-1`, `P2-2`).

#### Module 2

- **L1 — 8.46.** Six scenes: three explanations with CompareValues/CodeLines visuals, two quizzes, and authored `write-a-boolean-boundary-check` (`ComparisonBoundary`, server 59/60/61); three legacy practice extras (`guided-compare`, `debug-compare`, `independent-conditions`). Strength: truth tables, comparisons, Boolean operators, prediction, and server-run boundary cases work well together. Limits: legacy extras are fixed-output, so only the authored check proves transfer.
- **L2 — 8.28.** Six scenes: three explanations (including BranchPath), a quiz, embedded legacy `guided-branch`, and authored `test-score-bands-at-boundaries` (`InputCases` at 59, 60, 89, 90, 95); two legacy practice extras (`debug-elif`, `independent-branch`). Strength: boundary cases include both the 60 pass threshold and the 90 excellence threshold; the branch visual supports tracing. Limits: legacy steps are fixed-output, and the server rewrite restricts valid assignment forms (`P2-2`).
- **L3 — 8.24.** Six scenes: three explanations (LoopTrack/CodeLines visuals), a quiz, and two authored `InputCases` activities (`independent-range-bounds` with range variation including an empty range, and `accumulate-a-changed-range` with multiple input triples); three legacy practice extras. Strength: changed-input validation is pedagogically aligned, including empty-range behavior and accumulator state. Limits: legacy extras are fixed-output, and the harness rejects computed/multiple initial assignments (`P2-2`).
- **L4 — 8.06.** Six scenes: three explanations, a quiz, and two authored `InputCases` activities (`trace-break-and-continue` with two control-flow configurations, and `repair-while-loop-progress` with cases including zero iterations when `count == limit`); three legacy practice extras. Strength: directly validates `break`, `continue`, while-loop progress, and termination behavior rather than one memorized trace. Limits: fixed-output legacy extras and the same literal-assignment rewrite constraint (`P2-2`).
- **L5 — 7.84.** Seven V2 scenes: readiness explanation, three quizzes (`trace-a-loop`, `accumulate`, `choose-a-condition`), three authored changed-input checks (`assessment-condition-behavior` with score/attendance boundary cases, `assessment-decision-boundaries` with five score bands, `assessment-loop-accumulator` with multiple cases), plus three legacy practice steps. Strength: the broadest assessment in the course; a dedicated result panel reports readiness only after all six coding checks and three quizzes pass. Limits: half the coding checks remain fixed-output legacy steps, a single readiness label is not independent evidence of mastery, and the visual score is lower because this lesson has fewer concept visuals (`P2-4`).

#### Module 3

All M3 L1–L7 lessons have four V2 scenes (three explanations with CodeLines visuals and one quiz) plus four legacy Code/Debug practice steps. Every step has three hints and runs against a fixed expected output/source rule; none has server-run changed-input behavior tests (`P1-2`). That common structure is why independence and activity-quality scores remain around 6 rather than 8–9, despite good topic coverage and debugging variety.

- **L1 — 7.52.** `guided-function`, `debug-return`, `independent-function`, `safe-divide`. Clear treatment of return vs print and a real `None` debugging scenario, but fixed arguments/outputs and no changed-argument check.
- **L2 — 7.34.** `guided-default`, `debug-comma`, `independent-default`, `clamp`. Covers defaults, keyword-style calls, scope, and a clamp helper; checks are fixed-call/fixed-output, and the comma debug error is narrow.
- **L3 — 7.30.** `guided-list`, `debug-key`, `independent-list`, `student-dict`. Covers indexing, length, keys, and dictionary records; no changed list/dictionary contents, one-item case, or hardcoding rejection in V2.
- **L4 — 7.42.** `guided-average`, `debug-keyerror`, `independent-count`, `passing-count`. Strong debugging exposure to `KeyError` and counting logic; fixed sample lists, with no explicit empty-input average behavior defined or tested.
- **L5 — 7.40.** `guided-username`, `debug-unpack`, `independent-words`, `initials`. Good split/unpack debugging and text transformations; fixed words/spacing, no changed-input or malformed-input case.
- **L6 — 7.34.** `guided-profile`, `debug-nested-index`, `independent-students`, `update-nested`. Nested data is explained and debugged through a concrete path; validator checks one fixed nested record and cannot verify changed names/scores/list sizes.
- **L7 — 7.56.** `debug-average`, `debug-two-bugs`, `fix-count`, `robust-average`. Strongest M3 debugging lesson with multiple repair attempts and two interacting defects; still fixed sample inputs/outputs, so repair transfer is unverified.
- **L8 — 6.98.** Four V2 scenes (readiness explanation plus three quizzes) and three legacy code checks (`guided-task-a`, `debug-return-place`, `independent-task-b`). Covers assessment objectives across functions/returns/lists/dicts, but has no changed-input behavior runs, no Module 2-style assessment result panel, and only the generic completion summary for attempted/passed counts (`P2-4`).

## 4. Coding activities, validators, projects, and assessments

### 4.1 What works in the activity/validator system

- V2 authored activities use stable IDs and render real run/check controls. Server-side checks return objective feedback plus Python error guidance rather than only pass/fail.
- `authored_code_test_sources` + `validate_authored_code_with_test_runs` exist and are used for Module 1 comparison/decision boundaries and Module 2 authored boundary and `InputCases` activities. M2 cases cover real threshold and edge variation (59/60/89/90/95; empty range; zero-iteration while loop; multi-variable score/attendance combinations).
- All reviewed authored and legacy Code/Debug activities provide three progressive hints. Drafts, code attempts, quiz answers, and completed IDs persist under stable activity keys; the player gates continuation on prior completion and restores saved attempts/drafts without auto-passing new activities.
- `TypedInputCases` exists in the model/validator architecture, although the current M1/M2 authored activities reviewed use the integer-case path.
- Visual components cover InstructionTurtle, ValueFlow, AlgorithmProgram, CodeLines, CompareValues, BranchPath, and LoopTrack. They require a learner action to replay, expose captions with `role="status"` and SVG/button accessibility attributes, and `learn-v2.css` includes a `prefers-reduced-motion` rule. The visual approach is sound, though many scenes are still essentially annotated code lines (`P3-1`).

### 4.2 Validator limitations found

**`P2-1` — Module 1 L1 `plan-to-program-profile-total` is overly exact and not changed-input tested.**
`AuthoredOutputRule::IncrementCurrent` derives the expected value from the learner's starting integer and compares stdout, but `authored_code_test_sources` returns no server test programs for this rule. The source rules in `lesson_one.rs:80-107` require exactly a line matching `^\s*number\s*=\s*number\s*\+\s*2\s*(?:#.*)?$` and `print(number)`. Valid equivalent solutions such as `number += 2`, `number = 2 + number`, or printing an expression directly are rejected. The activity never server-runs a changed starting number, so it does not independently prove the “changing the starting value changes the output” objective.

**`P2-2` — Changed-input rewriting rejects valid equivalent code.**
`replace_authored_integer_assignment` (`app.rs:8825-8873`) rewrites only a variable whose assigned value parses directly as an integer, requires exactly one such assignment, and otherwise returns `None`. The learner then sees “Set *variable* to one whole-number value…”. This affects boundary checks and M2 `InputCases`: for example, setting a computed expression, using multiple assignments/reassignment, or initializing through another expression cannot be tested even when the program behavior is correct. Source rules are also checked on the original source, and the generated test source only replaces literals. This is a meaningful multiple-valid-solutions restriction; the current error feedback is at least specific.

**`P2-3` — Early authored checks and M1 independent practice are uneven.**
M1 L2 `NonEmptyOutput` checks only that stdout is non-empty with one print call; M1 L4 `CheckDefinition` checks one exact line and `end=`. Those are reasonable introductory tasks, but they do not validate transfer to changed values. M1 L3 and L6 have no extra independent practice beyond embedded guided/debug steps, and M1's legacy independent extras are fixed-output checks. The M1 trajectory is coherent, but independence is concentrated in only a few lessons.

**Legacy fixed-output checks dominate Module 3.**
`python_curriculum.rs` legacy checks use fixed `exactOutput`, fixed source regex/forbidden patterns, and fixed hints. They are aligned to lesson topics and offer real debugging experiences, but a learner can often satisfy them by reproducing the sample rather than implementing reusable behavior. For M3 L1–L8, `activity_ids` preserves those legacy steps, but there are zero authored M2-style changed-input checks (`P1-2`).

**`P2-5` — Some hints reveal too much.**
Three-step hints exist everywhere, which is a strength, but several hint sequences give a near-complete line or the target output rather than a diagnostic nudge. Examples from the inspected curriculum include M1 L3's debug hint giving the fixed line `print("Profile saved")`, M1 L2 authored hint 3 giving an example `print("I want to learn Python")`, and M1 L4 authored hint 3 naming the near-exact calls. This reduces independence and makes hint usage a weaker diagnostic signal. Retry feedback is generally specific, but project feedback can also disclose exact target lines (`P1-3`).

### 4.3 Projects: access, validation, persistence, and completion

| Project | Host / access | Step validation | Persistence | Completion/accounting |
|---|---|---|---|---|
| **Personal Introduction Generator** (M1) | Published host row at M1 sort 10 (`PROJECT_DEFS`, `?project=personal-introduction`); direct/project-only routes and home link tested. | 7 steps; cumulative line/comment/source checks in `project_requirement_passed` and `validate_project_step_for`; accepts learner-chosen profile values for many fields; step 6 requires an encouraging final line; step 7 requires separators around the heading. | Per-project `ProjectProgress` in browser storage and account `learning_state` kind `project`; validated step count; local/account merge rule (`should_restore_project_progress`) avoids overwriting newer local drafts. | `finish` requires all 7 saved checkpoints and re-runs validation on each saved checkpoint; failure returns `failed_step` and truncates progress to that step. Project completion is separate from lesson completion. **Contract defect:** `FINAL_PROJECT_BRIEF.no_solution_note` says “not automatically graded,” while the workspace automatically validates and gates steps. |
| **Study Session Tracker** (M2) | Hosted by M2 L5 assessment lesson (`?project=study-session-tracker`); course-home link and direct route tested. | 6 steps; `module2_project_requirement_passed` checks fixed lines including `Session 1`–`Session 4 complete`, `Countdown: 3/2/1`, `Even total: 30`, plus required loop/`continue` source patterns and closing/separator rules. Step 2 accepts any of the three result labels with `elif`, but the brief says users may prefer their own values. | Same per-project browser + account persistence and finish revalidation as M1. | All 6 checkpoints required and revalidated. **Contract defects:** brief allows own values with the same labels, but the validator still requires fixed sample lines; brief forbids extra output lines, but validator does not reject extra lines. It does not verify output derives from the computed values, so fixed sample lines can pass. |
| **Study Progress Tracker** (M3) | Hosted by M3 L8 assessment lesson (`?project=study-progress-tracker`); course-home link and direct route tested. | 7 steps; `final_project_requirement_passed_hardened` first runs fixed-line checks, strips comments, forbids string literals for computed outputs, and requires source patterns/call counts such as `greet(`, `grade_for(`, `total_score(`, `passed_count(`, `summary_line(`, loops, returns, indexing, `+=`, and `round(`. | Same per-project browser + account persistence and finish revalidation as M1/M2. | All 7 checkpoints required and revalidated. **Contract/validity defects:** brief says values may be changed consistently, but exact sample lines and fixed values (`Asha`, `[70, 82, 65, 90]`, `307`, `76.75`, `4 of 4`) are mandatory; textual helper counts do not prove the helpers produce the output, so unused helpers plus integer literals or multi-argument prints can still evade the intended hardcoding resistance. Feedback names exact target values. |

**Four distinct states are kept separate in the implementation (with one display bug):**

1. **Workspace opening:** route resolves `ProjectDef` by lesson/project ID; project endpoints require a session and reject non-project lessons. Tests cover direct and project-only URL resolution. Opening alone completes no step.
2. **Steps completed:** `ProjectProgress.completed_code` records validated checkpoints; `run` executes code without validating (`passed=false` in the UI flow), while `check` validates the accumulated program through the current step.
3. **Code passing validation:** a current step can pass validation and be saved as a checkpoint without the project being complete.
4. **True project completion:** `finish` requires the exact project step count, re-runs every saved checkpoint through its project validator, returns `failed_step` on failure, and only then reports completion. Tests include `project_finish_requires_all_seven_checkpoints` and `module_projects_validate_and_run`.

Project completion does **not** mark lesson completion: `finish_project` explicitly tells the learner that project checkpoints do not change course progress, and project state is stored separately from lesson progress. However, `P1-1` makes the course home count the M1 project-only host as an uncompleted row/lesson, so the displayed course-home completion cannot reach all done even after the seven M1 lessons are complete.

**Course-home counting bug detail (`P1-1`):** `home.rs:36-86` builds rows from raw `module.lessons` instead of using the project-only filtering used by `module_student_lessons` (`app.rs:1262-1286`, dashboard code); `student_visible_lessons` keeps published rows, and migration `20261214130000_module1_seven_lesson_consolidation.sql` keeps sort-10 project host published. Consequently the home page has 21 rows for 20 lessons, module 1 shows an extra project row, `Continue` can pick the project host as `next_row`, and the headline still says “twenty lessons.” Existing tests (`enrolled_course_home_exposes_all_three_project_workspaces`, `module_lesson_counts_exclude_only_project_only_hosts`) verify links/counts on other paths but do not test home totals/next-row with the host present.

### 4.4 Assessment review

- **Module 2 Assessment (M2 L5):** V2 scenes include a readiness explanation, three quizzes, three authored changed-input coding checks, and three legacy practice checks. Coding checks and quizzes are all gated before completion. The dedicated readiness panel (`module_two_assessment_result`, `player.rs:779-791`) appears only after every coding check and quiz passes and says readiness applies to the Study Session Tracker while keeping project progress separate. The generic completion summary reports coding attempts/passed and quiz passed separately. **Limits:** half the coding checks are fixed-output legacy checks; readiness is an all-gates completion label, not an empirically validated mastery threshold; there are no thresholds defined or invented here.
- **Module 3 Assessment (M3 L8):** four V2 scenes (readiness explanation plus three quizzes) plus three fixed-output legacy code checks. Objective coverage touches functions/returns, collections, and debugging, but there are no changed-input coding cases, no equivalent result/readiness panel, and no changed-input actual-vs-expected feedback for the coding checks. The project handoff links are present and completion remains separate from project completion. This inconsistency with M2 should be addressed before claiming 9+ assessment quality (`P2-4`).
- Lesson quizzes generally have four options with specific per-option feedback and explanations, and M2/M3 assessments add several knowledge checks. Most quiz content is recall/prediction rather than applied transfer; transfer evidence comes from the authored coding checks where they exist. No external mastery cut score was found or assumed.

## 5. Batches 1–4 preservation and proposal classification

### 5.1 Confirmed preservation

- **Stable IDs and order:** `activity_ids` derives keys from authored IDs or `step_activity_id(lesson, legacy_step_id)`; tests include `activity_ids_are_stable_unique_and_never_position_based`, `batch_two_embedded_curriculum_steps_preserve_saved_progress_and_drafts`, `m1_l3_embedded_practice_keeps_legacy_step_ids_and_progress`, `batch_three_module_two_activities_are_registered_with_stable_ids`, and `batch_four_keeps_every_module_three_code_and_debug_step_in_order`. M3 L1–L7 expose the expected four legacy Code/Debug steps each and L8 exposes three; IDs/order are retained.
- **Progress/draft compatibility:** `progress.rs` uses V2 storage version 1 with namespace prefix `edunexa:python-v2`; legacy `s<index>` map keys and numeric `done` entries migrate in memory to stable activity IDs, with legacy guided data archived; drafts are bounded and retained only for current activities; attempts/answers persist by stable ID. Tests cover reload/round-trip, migration, and non-auto-passing of new activities (`restoring_practice_keeps_saved_step_progress_without_auto_passing_new_steps`, `batch_three_keeps_module_two_scene_practice_progress_and_drafts`, `module_three_saved_attempts_and_drafts_restore_without_passing_unchecked_steps`).
- **Batch 1–4 improvements retained:** Batch 2 embedded M1 steps and Batch 3 M2 authored checks remain registered; M2 assessment result panel is present; Batch 4 added no M3 authored content and left `docs/batch4_module3_content_proposals.md` as an untracked proposal document. Module 2 and Module 3 project access is preserved through `?project=<id>` links, direct routes, and the home page's project links (tests passed).
- **Lesson/project separation:** lesson completion uses lesson progress; project completion uses separate `ProjectProgress` (local cache plus account `learning_state`), with separate step counts (7/6/7) and explicit finish revalidation. The M1 home-row counting bug is a display/accounting gap, not a merging of the two persistence stores.
- **Avatar migration and proposal document untouched:** `supabase/migrations/20261219040137_profile_avatar_choice.sql` and `docs/batch4_module3_content_proposals.md` remain untracked baseline files; this audit did not edit, move, or execute either. The avatar migration's correctness was not audited in this Python V2 review.

### 5.2 Classification of every proposal in `docs/batch4_module3_content_proposals.md`

Because these proposals change student-facing lesson content, prompts, examples, expected behavior, hints, or pass criteria, implementation is owned by the course owner. The classifications below distinguish current implementation status from approval status.

| # | Proposal | Classification | Current status and rationale |
|---:|---|---|---|
| 1 | Functions and Return Values | **Needs course-owner approval** | **Not implemented; still needed.** Current L1 has fixed-output steps `guided-function`, `debug-return`, `independent-function`, `safe-divide`; no changed-argument check, no reusable-function anti-hardcoding check. Proposed compare-print-vs-return and caller-use tasks are educationally sound but require authoring/owner approval, stable IDs, and preserved legacy steps. |
| 2 | Parameters, Defaults and Scope | **Needs course-owner approval** | **Not implemented; still needed.** Current L2 uses fixed calls/strings (`guided-default`, `debug-comma`, `independent-default`, `clamp`); it does not exercise omitted defaults, explicit overrides, keyword calls, and local scope across varied values. Requires owner-approved prompts/solutions/cases. |
| 3 | Lists and Dictionaries | **Needs course-owner approval** | **Not implemented; still needed.** Current L3 has list/dict and key debugging, but fixed sample data and no one-item/empty-list or changed-value behavior validation. Proposals are aligned; owner must define edge-case behavior and approve content. |
| 4 | Counting and Averages | **Needs course-owner approval** | **Not implemented; still needed.** Current L4 covers averages, `KeyError`, counting, and passing count on fixed samples. Proposal's zero-item/one-item and empty-average cases require the course owner to define intended empty-input behavior before any validator or content is written; no behavior should be invented by an engineer. |
| 5 | Strings, Splitting and Unpacking | **Needs course-owner approval** | **Not implemented; still needed.** Current L5 has fixed word/split/unpack tasks (`guided-username`, `debug-unpack`, `independent-words`, `initials`). Changed spacing/word cases and any malformed-unpack case require owner-approved wording and pass criteria. |
| 6 | Nested Records | **Needs course-owner approval** | **Not implemented; still needed.** Current L6 has nested-index debugging and fixed nested tasks (`guided-profile`, `debug-nested-index`, `independent-students`, `update-nested`). Proposal's varied names/scores/nested list sizes and hardcoding rejection are not present and require owner approval. |
| 7 | Debugging Review | **Needs course-owner approval** | **Not implemented; still needed.** Current L7 already has four debugging/fix activities, including two interacting bugs, but all use fixed samples. A staged repair sequence re-run on changed inputs is a content/assessment redesign and must preserve stable IDs/order and owner-approved pass criteria. |
| 8 | Module 3 Assessment | **Needs course-owner approval** | **Not implemented; still needed** for changed-input tasks, multiple independent tasks, changed-input feedback, and reporting parity. Current L8 has three quizzes + three fixed-output legacy tasks. The **project handoff links** and lesson/project progress separation are already implemented and must be preserved; do not replace them. |

**Already implemented (shared guardrail, not a full lesson proposal):** existing M3 Code/Debug IDs and order are locked; project handoff links exist; project completion is separate from lesson completion. **Not recommended:** implementing any proposal without course-owner approval, replacing existing IDs/order, reintroducing fixed-sample-only checks as the sole evidence of transfer, or inventing an empty-input average policy/threshold. No proposal is rejected as educationally unsound; all eight belong in a future owner-approved authoring batch.

## 6. Prioritized remaining gaps (P0–P3)

**P0 — none found within the audited Python V2 scope.** No crash, data-loss, security-critical, or wholly unusable-course defect was found.

| ID | Priority | Scope | Evidence | Educational / acceptance impact | Recommended fix |
|---|---|---|---|---|---|
| **P1-1** | P1 | Course home / progress accounting (M1 project host) | `home.rs:36-86`, `199-206` builds rows from raw visible lessons and counts them; migration `20261214130000...sql` keeps sort-10 host published; `app.rs:1262-1286` defines host as project-only and other paths exclude it. Tests cover project links but not home totals/next-row. | Home shows `0/21`, promises twenty lessons, module 1 shows an extra row, and `Continue` can route to a project host after lessons; displayed completion conflicts with separate lesson/project progress. | Build home rows via the same project-only filtering as `module_student_lessons`/dashboard, exclude project hosts from lesson totals and `next_row`, keep explicit project links separate; add a regression test with 7 M1 lessons + published project host, including completed-lessons state. |
| **P1-2** | P1 | Module 3 L1–L8 and assessment | `module_three.rs` has 3 explanation scenes + quiz per lesson and only legacy fixed-output Code/Debug steps; `python_curriculum.rs` checks use exact expected output/source rules; no authored changed-input activities or server test runs in M3. | Learners can pass sample-specific M3 tasks without demonstrating reusable functions, changed arguments/lists/dicts, or transfer; M3 assessment evidence is weaker than M2. | With course-owner approval, add stable-ID authored activities for proposals 1–8 using changed-input server cases (arguments, list/dict sizes, zero/one-item edge cases where defined, nested records), keep existing IDs/order/progress, and add non-spoiling retry feedback. |
| **P1-3** | P1 | Projects M1, M2, M3 contracts and validators | M1 `no_solution_note` says not auto-graded vs auto-gating workspace; M2 validator hardcodes `Session 1..4`, `Countdown: 3/2/1`, `Even total: 30` despite own-values brief and does not reject extras; M3 validator requires fixed sample literals/lines and only textual helper-call checks, while brief permits consistent changed values. | Contradictory student instructions, false expectation of accepted own values, and sample-hardcoding paths weaken project validity and fairness; completion is technically gated but not strong behavior evidence. | Pick and state one honest project contract per project (sample-constrained or behavior-based); align brief, hints, feedback, and validator. Prefer changed-input project validation where own values are promised; explicitly reject extra lines if required; verify helper results are used in output; correct M1 auto-grading copy. |
| **P2-1** | P2 | M1 L1 increment check | `lesson_one.rs:80-107` requires exact `number = number + 2` regex and `print(number)`; `authored_code_test_sources` returns no test runs for `IncrementCurrent`; output derived only from starting value. | Rejects valid equivalent arithmetic solutions and never server-runs a changed initial value, limiting multiple-solutions fairness and objective evidence. | Add server-run changed starting-value cases and replace exact increment regex with behavior check (allow `+=`, commuted addition, or printed computed value when objective allows); keep at least one hint nudge. |
| **P2-2** | P2 | Changed-input test harness across M1/M2 authored checks | `replace_authored_integer_assignment` (`app.rs:8825-8873`) requires exactly one direct integer literal assignment per variable; computed expressions/multiple assignments fail with “Set variable to one whole-number value…”. | Valid learner code can be rejected for style rather than behavior, especially in M1 boundaries and M2 `InputCases`; error feedback does not explain the underlying rewrite constraint well. | Broaden test-case injection to handle equivalent initialization forms (e.g., safely identify/rewrite assignment expression or evaluate with isolated setup), preserve source-rule checks on meaningful code, and test equivalent valid solutions plus multiple assignments. |
| **P2-3** | P2 | M1 early authored checks and independent practice | M1 L2 `NonEmptyOutput` and L4 `CheckDefinition` do not vary inputs; M1 L3/L6 have no extra practice beyond embedded guided/debug; M1 legacy extras are fixed-output. | M1 independence is uneven; learners get fewer opportunities to solve unfamiliar variants or transfer print/comment/indent ideas. | Course-owner-approved additions to M1 L2/L3/L4/L6 with stable IDs and changed-input/edge checks; preserve existing embedded IDs; keep introductory difficulty appropriate. |
| **P2-4** | P2 | Assessment parity and reporting (M2 L5 / M3 L8) | Player adds `module_two_assessment_result` only when `spec.id == "module-2-assessment"` (`player.rs:478-519`); M3 L8 falls back to generic completion summary and fixed legacy checks. No explicit mastery threshold exists. | M3 learners receive less specific assessment feedback and no M2-style readiness panel; attempted/passed are reported only in generic completion text; assessment quality is inconsistent. | Add an owner-approved M3 result/feedback treatment after all gates, including attempted/passed and changed-input actual-vs-expected feedback for authored tasks; link failed concepts to lessons; keep project handoff and separate progress explicit; do not invent a numeric mastery cut score. |
| **P2-5** | P2 | Hints/feedback independence | Legacy and some authored hints reveal exact target lines/examples (e.g., M1 L3 debug hint `print("Profile saved")`, M1 L2 authored hint example, M1 L4 authored hint near-exact calls); project feedback names exact expected target lines. | Learners can copy the answer from optional hints or tune to disclosed values, reducing independence and diagnostic value of hint/attempt data. | Rewrite hints into progressive diagnosis: identify error class, prompt inspection of relevant line/value, then offer a minimal concrete nudge only on the last hint; keep project feedback focused on observed mismatch and next debugging action. |
| **P3-1** | P3 | Visual teaching variety | Visuals are accessible/replayable and include eight visual kinds, but many M1/M3 scenes use CodeLines only; no interactive tracing for some loop/branch/nested-data scenes. | Good clarity but limited alternative representations for abstract execution models, especially M3. | Add more concept-specific CompareValues/LoopTrack/BranchPath-style visuals and keyboard-friendly controls where owner-approved; preserve reduced-motion and captions; do not replace legacy pages without visual parity checks. |
| **P3-2** | P3 | Learning-outcome evidence | Automated tests cover software/regression behavior only; no learner pilot or error-pattern analysis was performed. | Scores cannot validate actual learning gains or hint effectiveness from tests alone. | Run a small read-only learner usability/efficacy pilot after P1/P2 fixes: task completion, hint use, retry patterns, transfer performance on changed inputs; review with course owner before claiming 9+ educational quality. |
| **P3-3** | P3 | Build warning hygiene | `cargo check --features ssr` reports 13 warnings; hydrate wasm check reports 18 warnings (dead code/unused Results etc.); both exit 0. | Non-blocking maintenance noise; can hide new warnings. | Clean warnings in a separate approved change; keep SSR/hydrate checks and no `--all-features` rule intact. |

## 7. Smallest roadmap to 9+/10

1. **Fix P1-1 first (smallest code-only change):** filter project-only hosts from home rows/totals/next-row and add the missing regression test. This directly restores honest course completion and Continue routing.
2. **Align project contracts (P1-3):** decide with the course owner whether each project is sample-constrained or own-values; make brief, hints, feedback, and validator identical; close hardcoding holes and fix M1 “not automatically graded” wording. Verify all three finish paths and changed-value behavior with tests.
3. **Harden authored validator fairness (P2-1/P2-2):** replace M1 L1 exact source restriction with behavior validation + changed starting values; broaden changed-input rewriting or add a safe initialization strategy; add tests for equivalent valid solutions, invalid hardcoding, and edge cases.
4. **Bring Module 3 and M3 assessment to M2 parity (P1-2/P2-4/P2-5):** after owner approval, author stable-ID V2 activities for M3 proposals 1–8 with changed-input/edge cases and non-spoiling hints; add M3 result/readiness feedback that reports attempted/passed and actual-vs-expected per changed input; preserve legacy IDs/order, project handoff links, and separate project progress.
5. **Fill M1 independence gaps and add P3 polish (P2-3/P3-1/P3-2):** owner-approved changed-input extensions for M1 L2/L3/L4/L6, visual variety where useful, then a small learner pilot and warning cleanup. Re-score with the same ten dimensions. Only after steps 1–4 and learner evidence should 9+ be claimed.

## 8. Verification commands and actual outputs

All commands below were run read-only from `D:\Edunexa-develop` (or `frontend/leptos-app` for Cargo) using the required GNU/MinGW toolchain environment. Logs used during this audit: `C:\Users\R rahul\AppData\Local\Temp\opencode\cargo_test_audit.log`, `cargo_check_ssr_audit.log`, `cargo_check_hydrate_audit.log`; Node output was freshly re-run for the combined test files.

### 8.1 Node tests (56 pass, 0 fail)

Command:
```
node --test frontend/tests/python-curriculum.test.mjs frontend/tests/python-guided.test.mjs frontend/tests/python-learning.test.mjs
```
Actual tail:
```
✔ project closing message must be the final line (1.4147ms)
✔ project separators must surround the heading (1.11ms)
✔ comment practice requires the student's own comment (1.953ms)
✔ project progress is isolated by student and rejects invalid stored steps (4.4804ms)
✔ Module 1 practice gives immediate, requirement-specific checks (0.8697ms)
✔ the project launch is scoped to the published Python Module 1 final-project lesson (0.7319ms)
✔ student reading removes only the embedded project and its checklist entries (2.6296ms)
✔ the actual Lesson 10 curriculum keeps its revision and hides the embedded project brief (4.4117ms)
✔ the separate project entry resolves to the existing Lesson 10 without adding a lesson (4.9759ms)
✔ project completion comes from local checkpoints, not lesson progress (1.7928ms)
ℹ tests 56
ℹ suites 0
ℹ pass 56
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 552.2202
NODE_EXIT=0
```

### 8.2 Rust tests (112 lib + 27 bin pass, 0 fail)

Command from `frontend/leptos-app`:
```
cargo test --features ssr
```
Actual result lines:
```
    Finished `test` profile [unoptimized + debuginfo] target(s) in 2.04s
running 112 tests
test result: ok. 112 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 1.36s
running 27 tests
test result: ok. 27 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s
running 0 tests
test result: ok. 0 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s
```

### 8.3 SSR check

Command from `frontend/leptos-app`:
```
cargo check --features ssr
```
Actual output tail:
```
warning: `edunexa` (lib) generated 13 warnings (run `cargo fix --lib -p edunexa` to apply 3 suggestions)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 3.07s
```
Exit code: 0.

### 8.4 Hydrate wasm check

Command from `frontend/leptos-app`:
```
cargo check --features hydrate --target wasm32-unknown-unknown
```
Actual output tail:
```
warning: `edunexa` (lib) generated 18 warnings (run `cargo fix --lib -p edunexa` to apply 6 suggestions)
    Finished `dev` profile [unoptimized + debuginfo] target(s) in 2.27s
```
Exit code: 0. `--all-features` was not used, preserving the mutual exclusivity of `ssr` and `hydrate`.

### 8.5 Whitespace check

Command:
```
git diff --check
```
Actual output:
```
warning: in the working copy of 'frontend/leptos-app/src/app.rs', CRLF will be replaced by LF the next time Git touches it
warning: in the working copy of 'frontend/leptos-app/src/main.rs', CRLF will be replaced by LF the next time Git touches it
EXIT=0
```

### 8.6 Working-tree verification

Baseline before the audit report was written: 11 modified tracked files, plus these two pre-existing untracked files:
```
 M frontend/leptos-app/public/learn-v2.css
 M frontend/leptos-app/src/app.rs
 M frontend/leptos-app/src/app/learn_v2/home.rs
 M frontend/leptos-app/src/app/learn_v2/lesson_one.rs
 M frontend/leptos-app/src/app/learn_v2/mod.rs
 M frontend/leptos-app/src/app/learn_v2/model.rs
 M frontend/leptos-app/src/app/learn_v2/module_one.rs
 M frontend/leptos-app/src/app/learn_v2/module_two.rs
 M frontend/leptos-app/src/app/learn_v2/player.rs
 M frontend/leptos-app/src/app/learn_v2/progress.rs
 M frontend/leptos-app/src/main.rs
?? docs/batch4_module3_content_proposals.md
?? supabase/migrations/20261219040137_profile_avatar_choice.sql
```

Expected final working tree after this report is written is identical except for the new audit file:
```
?? docs/python_beginner_v2_final_acceptance_audit.md
```

The Batch 1–4 uncommitted work and both pre-existing untracked files are preserved unchanged. No commit, push, merge, PR, or Supabase SQL execution was performed.