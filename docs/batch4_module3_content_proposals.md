# Batch 4 — Module 3 content proposals for human review

These are authoring proposals only. They do not change student-facing lesson content or pass criteria. The existing curriculum in `frontend/leptos-app/src/python_curriculum.rs` and current V2 scenes in `frontend/leptos-app/src/app/learn_v2/module_three.rs` remain untouched. The content owner should draft and approve any lesson text, starter code, hints, examples, expected output, and validators before those are added.

## Shared authoring guardrails

- Keep every existing Module 3 Code/Debug activity ID and order. Current practice coverage is already complete: L1–L7 expose four coding/debugging steps each; L8 exposes three.
- Give each proposed new activity its own stable ID; do not derive progress identity from its position.
- Make checks respond to changed inputs rather than one memorized sample. Prefer multiple changed values and, where relevant, empty, one-item, and multi-item collections.
- Keep retries instructive: identify the observed mismatch and suggest a next debugging action without revealing the full solution.
- Keep project completion independent from lesson completion. Do not revise the Study Progress Tracker specification or its existing checkpoints.
- Preserve all Module 1/2 activities, the Module 2 Study Session Tracker, and unrelated avatar work.

## Lesson-by-lesson proposals

### 1. Functions and Return Values

- **Practice:** Compare a helper that prints with one that returns; have the caller store, combine, and display a returned value.
- **Debugging:** Trace a caller receiving `None`, then diagnose a return placed inside a loop or conditional when the scenario requires a later return.
- **Behavior checks:** Change the function argument across at least two values and verify the result changes. Reject output-only hardcoding when the task asks for a reusable function.
- **Retry focus:** Distinguish the function's return value from terminal output and trace which line runs first.

### 2. Parameters, Defaults and Scope

- **Practice:** Exercise positional and keyword arguments, an omitted default, and an explicit override; inspect which names are local to a call.
- **Debugging:** Repair a call/definition mismatch and a scope mistake without requiring a single memorized greeting or person name.
- **Behavior checks:** Run both the default call and an override, and vary the name/value supplied by the caller.
- **Retry focus:** Identify which argument was omitted, which parameter receives each value, and where the local name is assigned.

### 3. Lists and Dictionaries

- **Practice:** Use list position and length, then select dictionary values by key; finish with a record represented as a dictionary.
- **Debugging:** Diagnose an off-by-one/index issue and a key lookup that does not match the stored key.
- **Behavior checks:** Change list contents and dictionary values, including a one-item or empty-list case where the operation is defined. Check that the output follows the changed data.
- **Retry focus:** Separate list indexes from dictionary keys and point learners toward the exact lookup or boundary to inspect.

### 4. Counting and Averages

- **Practice:** Build a function that loops over values, counts qualifying entries, and returns a computed result; compare it with a total/average calculation.
- **Debugging:** Use a `KeyError`/missing-record scenario to discuss safe lookup, then trace a counter that is not updated for every qualifying item.
- **Behavior checks:** Vary list length and values, including zero qualifying items and one item. For averages, define and validate the intended empty-input behavior with the content owner before authoring.
- **Retry focus:** Trace each loop pass, the counter update, and the returned value; report the input set that did not match.

### 5. Strings, Splitting and Unpacking

- **Practice:** Transform several names/words, split text into parts, and use unpacking only when the data shape supports it.
- **Debugging:** Repair an unpacking mismatch by comparing the number of produced parts with the number of target names.
- **Behavior checks:** Use different words, spacing, and lengths; include a changed valid input and a clearly specified malformed-input case if error handling is in scope.
- **Retry focus:** Show which values were produced before unpacking and invite the learner to inspect the split result and target count.

### 6. Nested Records

- **Practice:** Read, update, and return values in a nested student/profile structure; keep the function parameter as the source of the data.
- **Debugging:** Diagnose a nested-index path one level at a time, distinguishing an absent key from an incorrect nesting level.
- **Behavior checks:** Re-run with changed names, scores, and at least one differently sized nested list. Reject a hardcoded name or score.
- **Retry focus:** Identify the failing path component and suggest printing or inspecting the outer value before indexing deeper.

### 7. Debugging Review

- **Practice:** A staged repair sequence that starts with observable output, isolates a failure, applies one fix, and re-runs the program.
- **Debugging:** Cover a misplaced return, a count/average defect, and two interacting mistakes in separate attempts so feedback can isolate each cause.
- **Behavior checks:** Re-run each repair on changed input after the original example; avoid passing code that only prints the sample answer.
- **Retry focus:** Give one prioritized next check (indentation, update, lookup, or branch condition) based on the observed result.

### 8. Module 3 Assessment

- **Assessment:** Two or more independent tasks spanning function definition/return, a list or dictionary, and a caller that uses the returned result. Add a focused debug item that checks reasoning about control flow or data shape.
- **Behavior checks:** Vary function arguments and collection contents; use nested data on at least one case. Keep sample output, changed-input expectations, and source requirements aligned.
- **Feedback:** Report attempted and passed work separately. For a failed item, show the changed input and actual-versus-expected result, then link the learner to the relevant lesson concept.
- **Project handoff:** Preserve the direct and course-outline links to the Study Progress Tracker. Do not imply that passing the lesson assessment completes the project, or that project progress changes lesson completion.

## Human review checklist

Before any proposal becomes course content, the content owner should approve: exact prompt wording; examples and solutions; hints and explanations; changed-input cases; empty/malformed-input behavior; and the educational rubric. After approval, add activities with stable IDs and tests in a separate content-authoring change.
