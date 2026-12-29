import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";
function activity(kind, id, title, prompt, instructions, starterCode, solutionCode, expectedOutput, hints, sourceRequires, explanation) {
  const makeStep = kind === "debug" ? debug : code;
  return makeStep(id, title, { prompt, instructions, starterCode, expectedOutput, expectedBehaviour: explanation, hints,
    solution: { code: solutionCode, explanation }, support: { simpler: "Expand the macro by hand, then add parentheses around its parameter and whole expression.", example: solutionCode, steps: hints.join(" ") },
    check: { exactOutput: expectedOutput, exampleOutput: "", outputPattern: "", patternMessage: "", minOutputLines: 0, minComments: 0, minPrintCalls: 1, sourceRequires, sourceForbids: [], failure: explanation }, explanation });
}
export const lesson = {
  sortOrder: 3,
  title: "Macros with Arguments",
  minutes: 25,
  objectives: ["Define function-like macros with arguments.", "Parenthesize each macro parameter and the complete replacement expression.", "Recognize repeated evaluation and prefer an inline function when arguments have side effects."],
  prerequisites: ["C Intermediate Module 1: functions; C Basic: expressions and operators."],
  steps: [
    read("macro-shape", "A function-like macro is text substitution", `
A function-like macro is introduced with #define NAME(parameter) replacement. The preprocessor substitutes the argument tokens before the compiler parses the program. Unlike a function call, a macro has no type checking or call boundary of its own.

The opening parenthesis must immediately follow the macro name in the definition: MAX(a, b) is function-like, while MAX (a, b) defines an object-like macro whose replacement starts with parentheses.`),
    read("macro-parentheses", "Parenthesize every boundary", `
A safe expression macro parenthesizes each parameter where it is used and wraps the whole replacement: #define SQUARE(x) ((x) * (x)). Without these boundaries, operator precedence from the caller can change the result.

Parentheses do not make repeated evaluation safe. SQUARE(i++) expands to an expression that modifies i more than once without sequencing; that is undefined behavior. Use a static inline function when callers may pass expressions with side effects.`),
    read("macro-choice", "Macros are not small functions", `
Macros can also control conditional compilation and produce compile-time constants, but they do not obey scope or evaluate arguments exactly once. Avoid hiding complicated control flow in macros. For type-checked, single-evaluation operations, a static inline function is usually easier to reason about.

In these examples, arguments are plain variables or integer constants. Never test a repeated-evaluation macro with an increment, function call, or other side effect.`),
    activity("code", "guided-square-macro", "Write a parenthesized square macro", "Define SQUARE(value) so it safely computes the square of a simple expression, then print the square of 6.", ["Parenthesize the parameter in both occurrences.", "Wrap the whole replacement in parentheses.", "Keep the call argument free of side effects."], `#include <stdio.h>

/* TODO: define SQUARE(value). */

int main(void) {
    printf("%d\\n", SQUARE(6));
    return 0;
}`, `#include <stdio.h>

#define SQUARE(value) ((value) * (value))

int main(void) {
    printf("%d\\n", SQUARE(6));
    return 0;
}`, "36", ["The replacement should look like ((value) * (value)).", "The outer parentheses keep the whole expansion together.", "Repeated evaluation is safe here because 6 has no side effect."], [{ pattern: /#define\s+SQUARE\s*\(\s*value\s*\)\s+\(\(value\)\s*\*\s*\(value\)\)/, message: "Define SQUARE with parameter and whole-expression parentheses." }, { pattern: /SQUARE\(6\)/, message: "Use the macro with the constant argument 6." }], "The macro groups both the argument uses and the full multiplication expression; its constant argument has no side effect."),
    activity("code", "independent-max-macro", "Create a two-argument maximum", "Complete a MAX2 macro and use it to print the larger of 14 and 9.", ["Parenthesize both parameters in the comparison and both result branches.", "Wrap the conditional expression as a whole.", "Use simple values so the macro does not repeat side effects."], `#include <stdio.h>

/* TODO: define MAX2(a, b) with parentheses. */

int main(void) {
    printf("%d\\n", MAX2(14, 9));
    return 0;
}`, `#include <stdio.h>

#define MAX2(a, b) (((a) > (b)) ? (a) : (b))

int main(void) {
    printf("%d\\n", MAX2(14, 9));
    return 0;
}`, "14", ["Use a conditional expression to select the greater argument.", "The entire replacement needs an outer pair of parentheses.", "MAX2 evaluates one selected result in addition to the comparison; do not pass side-effecting expressions."], [{ pattern: /#define\s+MAX2\s*\(\s*a\s*,\s*b\s*\)\s+\(\(\(a\)\s*>\s*\(b\)\)\s*\?\s*\(a\)\s*:\s*\(b\)\)/, message: "Define MAX2 with all macro boundaries parenthesized." }, { pattern: /MAX2\(14,\s*9\)/, message: "Call MAX2 with the two specified values." }], "The replacement respects precedence by grouping both arguments and the complete conditional expression."),
    activity("debug", "debug-macro-precedence", "Debug a precedence leak", "The macro intends to double its argument, but multiplication by the macro call produces 8 instead of 12. Parenthesize the replacement.", ["Expand DOUBLE(2) as the preprocessor would.", "Keep the intended expression grouped as one operand.", "Run 3 times the doubled value."], `#include <stdio.h>

#define DOUBLE(value) value + value

int main(void) {
    printf("%d\\n", 3 * DOUBLE(2));
    return 0;
}`, `#include <stdio.h>

#define DOUBLE(value) ((value) + (value))

int main(void) {
    printf("%d\\n", 3 * DOUBLE(2));
    return 0;
}`, "12", ["The broken expansion becomes 3 * 2 + 2.", "Parenthesize each occurrence of value.", "Wrap the full addition so multiplication sees one grouped operand."], [{ pattern: /#define\s+DOUBLE\s*\(\s*value\s*\)\s+\(\(value\)\s*\+\s*\(value\)\)/, message: "Group the complete replacement and each argument use." }, { pattern: /3\s*\*\s*DOUBLE\(2\)/, message: "Preserve the expression that exposed the precedence bug." }], "DOUBLE now expands to a grouped addition, so the multiplication applies to the whole doubled value."),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Leaving macro parameters unparenthesized and inheriting caller precedence.
- Omitting parentheses around the complete replacement expression.
- Passing an expression with side effects to a macro that uses it more than once.

**Summary**
- Function-like macros substitute tokens before compilation.
- Parenthesize each parameter use and the complete replacement.
- Prefer static inline functions when type checking or single evaluation matters.`),
    choice("review", "Lesson review", { prompt: "Why is SQUARE(i++) unsafe when SQUARE(x) expands to ((x) * (x))?", options: [
      { value: "repeat", label: "The argument is evaluated more than once, modifying i without sequencing", feedback: "Correct: this expression has undefined behavior; parenthesizing does not fix repeated evaluation." },
      { value: "types", label: "Macros always convert every argument to double", feedback: "Macros do not perform a function-style type conversion." },
      { value: "scope", label: "The preprocessor makes i local to the macro", feedback: "Macros create no scope or local variable." }
    ], correct: "repeat", explanation: "The macro duplicates its argument tokens. A side effect such as i++ is therefore applied more than once in one unsequenced expression." })
  ],
  commonMistakes: [
    { mistake: "Unparenthesized parameter substitution", fix: "Wrap every parameter use in parentheses." },
    { mistake: "Unparenthesized whole replacement", fix: "Wrap the entire macro expression." },
    { mistake: "Repeatedly evaluating a side-effecting argument", fix: "Use a static inline function for single evaluation." }
  ],
  summary: ["Macros are preprocessor substitution, not function calls.", "Parenthesize every parameter and the whole replacement.", "Do not pass side effects to macros that evaluate arguments repeatedly."]
};