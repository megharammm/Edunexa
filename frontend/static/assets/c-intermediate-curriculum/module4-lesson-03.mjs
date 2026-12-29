import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";
function activity(kind, id, title, prompt, instructions, starterCode, solutionCode, expectedOutput, hints, sourceRequires, explanation) {
  const makeStep = kind === "debug" ? debug : code;
  return makeStep(id, title, { prompt, instructions, starterCode, expectedOutput, expectedBehaviour: explanation, hints,
    solution: { code: solutionCode, explanation }, support: { simpler: "Compile with warnings enabled, follow the first useful diagnostic, and make the smallest correct fix.", example: solutionCode, steps: hints.join(" ") },
    check: { exactOutput: expectedOutput, exampleOutput: "", outputPattern: "", patternMessage: "", minOutputLines: 0, minComments: 0, minPrintCalls: 1, sourceRequires, sourceForbids: [], failure: explanation }, explanation });
}
export const lesson = {
  sortOrder: 3,
  title: "Debugging Practice",
  minutes: 30,
  objectives: ["Use compiler warnings as actionable evidence.", "Reduce a failure to a small reproducible case before changing code.", "Distinguish a safe logic bug from an invalid memory access or type mismatch."],
  prerequisites: ["C Intermediate Module 4 Lessons 1-2: translation units and builds; C Basic: arrays and loops."],
  steps: [
    read("read-diagnostic", "Read the first diagnostic carefully", `
A compiler diagnostic usually identifies a file, line, and category. Start at the first meaningful message: later errors can be consequences of one earlier typo. With -Wall -Wextra -Werror, warnings also stop the build, which catches many mistakes before a program runs.

Do not silence a warning by casting away information or deleting a useful check. First ask what type or control-flow assumption the diagnostic says is wrong.`),
    read("minimal-case", "Reduce the failure, not the evidence", `
A minimal reproducible case keeps the smallest inputs and code path that still show the problem. For a wrong result, state the expected and actual values, then trace one value at a time. For a compiler failure, preserve the exact relevant diagnostic and inspect the declaration or expression it names.

Change one thing, rebuild with the same flags, and compare the result. This distinguishes a real fix from a coincidental change.`),
    read("safe-debug", "Do not debug by invoking undefined behavior", `
An out-of-bounds read, mismatched printf argument, use-after-free, or unsequenced side effect is not a reliable debugging technique: the C standard places no useful requirement on the result. Compiler warnings, sanitizers, and careful range checks help expose these defects, but a passing run never proves undefined behavior safe.

Practice on defined programs with a logical error, then repair the cause. This lesson's examples use valid array accesses even when the result is wrong.`),
    activity("code", "guided-size-format", "Match a size type to its format", "Print the element count using the correct format for size_t.", ["Keep the array and sizeof calculation unchanged.", "Store the count in size_t.", "Use the matching printf conversion."], `#include <stdio.h>
#include <stddef.h>

int main(void) {
    int values[] = {4, 8, 12};
    size_t count = sizeof values / sizeof values[0];
    /* TODO: print count with the correct conversion. */
    return 0;
}`, `#include <stdio.h>
#include <stddef.h>

int main(void) {
    int values[] = {4, 8, 12};
    size_t count = sizeof values / sizeof values[0];
    printf("%zu\\n", count);
    return 0;
}`, "3", ["sizeof produces a size_t value.", "%zu is the printf conversion for size_t.", "Do not cast the count to int just to silence a format warning."], [{ pattern: /size_t\s+count\s*=\s*sizeof\s+values\s*\/\s*sizeof\s+values\[0\]/, message: "Keep the count in size_t." }, { pattern: /printf\("%zu\\n",\s*count\)/, message: "Use the matching size_t format." }], "The count and its printf conversion both use size_t's correct type contract."),
    activity("code", "independent-check-invariant", "Check a loop invariant", "Count the positive values in the array and print the count without reading outside the array.", ["Use sizeof to calculate the number of elements.", "Visit indices strictly below count.", "Increment only when the current value is positive."], `#include <stdio.h>
#include <stddef.h>

int main(void) {
    const int values[] = {-2, 5, 0, 7};
    size_t count = sizeof values / sizeof values[0];
    size_t positive = 0;
    /* TODO: count positive values safely. */
    printf("%zu\\n", positive);
    return 0;
}`, `#include <stdio.h>
#include <stddef.h>

int main(void) {
    const int values[] = {-2, 5, 0, 7};
    size_t count = sizeof values / sizeof values[0];
    size_t positive = 0;
    for (size_t i = 0; i < count; i++) {
        if (values[i] > 0) positive++;
    }
    printf("%zu\\n", positive);
    return 0;
}`, "2", ["The valid indices are 0 through count - 1.", "Use i < count, not i <= count.", "Compare each value with zero before incrementing positive."], [{ pattern: /for\s*\(size_t\s+i\s*=\s*0;\s*i\s*<\s*count;\s*i\+\+\)/, message: "Iterate only through valid array indices." }, { pattern: /if\s*\(values\[i\]\s*>\s*0\)\s*positive\+\+/, message: "Count only positive values." }, { pattern: /printf\("%zu\\n",\s*positive\)/, message: "Print the size_t count with %zu." }], "The loop preserves the bounds invariant and counts the two positive elements."),
    activity("debug", "debug-missing-element", "Debug a missing array element", "The loop exits successfully but misses the final array element. Fix its bound while keeping every access in range.", ["There are four values at indices 0 through 3.", "Use the array length as the exclusive bound.", "Do not use <= count."], `#include <stdio.h>
#include <stddef.h>

int main(void) {
    const int values[] = {2, 4, 6, 8};
    size_t count = sizeof values / sizeof values[0];
    int total = 0;
    for (size_t i = 0; i < count - 1; i++) {
        total += values[i];
    }
    printf("%d\\n", total);
    return 0;
}`, `#include <stdio.h>
#include <stddef.h>

int main(void) {
    const int values[] = {2, 4, 6, 8};
    size_t count = sizeof values / sizeof values[0];
    int total = 0;
    for (size_t i = 0; i < count; i++) {
        total += values[i];
    }
    printf("%d\\n", total);
    return 0;
}`, "20", ["The loop currently stops before index count - 1.", "Use the exclusive upper bound count.", "An inclusive count bound would be out of range."], [{ pattern: /for\s*\(size_t\s+i\s*=\s*0;\s*i\s*<\s*count;\s*i\+\+\)/, message: "Visit every valid index with an exclusive count bound." }, { pattern: /total\s*\+=\s*values\[i\]/, message: "Include each value in the total." }], "The corrected loop adds indices 0 through 3 exactly once and never reads outside the array."),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Ignoring the first useful diagnostic and fixing unrelated later messages.
- Casting a value to suppress a type warning instead of matching the real type.
- Changing a loop bound to an inclusive length and introducing an out-of-range access.

**Summary**
- Treat warnings as evidence and follow types through the expression.
- Reduce a failure to a small reproducible case and change one thing at a time.
- Debug defined behavior; undefined behavior is not a stable test case.`),
    choice("review", "Lesson review", { prompt: "A printf format warning says size_t is passed where int is expected. What is the best first fix?", options: [
      { value: "format", label: "Use the conversion that matches size_t, such as %zu", feedback: "Correct: keep the value's type and choose its matching format." },
      { value: "cast", label: "Cast it to int without checking the range", feedback: "That can lose information and hides the actual type mismatch." },
      { value: "disable", label: "Disable warnings for the whole build", feedback: "The diagnostic is useful evidence; fix the mismatch instead." }
    ], correct: "format", explanation: "The format string must describe the argument's actual type. %zu is the correct printf conversion for size_t." })
  ],
  commonMistakes: [
    { mistake: "Treating all compiler messages as unrelated", fix: "Start with the first diagnostic and follow its referenced declaration or expression." },
    { mistake: "Suppressing a type warning with an arbitrary cast", fix: "Choose the correct type and matching format or API." },
    { mistake: "Testing an alleged fix by reading out of bounds", fix: "Keep every reproduction defined and preserve explicit range checks." }
  ],
  summary: ["Compiler diagnostics are evidence; warnings catch defects early.", "Reduce failures and change one cause at a time.", "Never rely on undefined behavior to reproduce or explain a bug."]
};