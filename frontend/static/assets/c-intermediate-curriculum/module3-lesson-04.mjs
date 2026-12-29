import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";
function activity(kind, id, title, prompt, instructions, starterCode, solutionCode, expectedOutput, hints, sourceRequires, explanation) {
  const makeStep = kind === "debug" ? debug : code;
  return makeStep(id, title, { prompt, instructions, starterCode, expectedOutput, expectedBehaviour: explanation, hints,
    solution: { code: solutionCode, explanation }, support: { simpler: "Inspect which preprocessor condition is true before compilation.", example: solutionCode, steps: hints.join(" ") },
    check: { exactOutput: expectedOutput, exampleOutput: "", outputPattern: "", patternMessage: "", minOutputLines: 0, minComments: 0, minPrintCalls: 1, sourceRequires, sourceForbids: [], failure: explanation }, explanation });
}
export const lesson = {
  sortOrder: 4,
  title: "Conditional Compilation",
  minutes: 25,
  objectives: ["Select source regions with #if, #ifdef, and #else.", "Use defined(...) for portable feature checks.", "Understand that preprocessing selects code before the compiler sees it."],
  prerequisites: ["C Intermediate Module 3 Lesson 3: preprocessor macros; C Basic: if/else."],
  steps: [
    read("preprocess-first", "The preprocessor runs before the compiler", `
Conditional compilation decides which tokens reach the compiler. #if evaluates an integer constant expression; #ifdef tests whether a macro name is defined; #else and #endif delimit the alternatives. A branch excluded by preprocessing is not compiled.

This differs from an ordinary if statement: both branches of a runtime if must still be valid C, while an excluded preprocessor branch can contain platform-specific code that is not available on the current build.`),
    read("defined-test", "Test configuration explicitly", `
Use #if defined(NAME) when testing whether an option was supplied, or #if NAME when the option has a numeric value. Keeping the distinction clear avoids treating the token 0 as if a macro were absent: #ifdef NAME is true even when NAME was defined as 0.

A compiler command can define a configuration macro with -DNAME=value. These small exercises define configuration in the source so their output remains deterministic with the required compiler command.`),
    read("guards", "Include guards prevent duplicate declarations", `
A header normally wraps its declarations in #ifndef HEADER_NAME, #define HEADER_NAME, and #endif. If the same header is included more than once in a translation unit, the guard makes its contents effective only the first time.

An include guard protects against repeated inclusion; it does not make definitions with external linkage safe to place in multiple source files. Headers usually declare shared functions, while one source file provides each definition.`),
    activity("code", "guided-config-branch", "Choose the configured output", "Complete the conditional so the enabled numeric configuration prints metric and the disabled branch prints imperial.", ["Keep the configuration macro numeric.", "Use #if and #else around the two print statements.", "Close the conditional with #endif."], `#include <stdio.h>

#define USE_METRIC 1

int main(void) {
#if USE_METRIC
    /* TODO: print metric. */
#else
    puts("imperial");
#endif
    return 0;
}`, `#include <stdio.h>

#define USE_METRIC 1

int main(void) {
#if USE_METRIC
    puts("metric");
#else
    puts("imperial");
#endif
    return 0;
}`, "metric", ["#if evaluates the value of USE_METRIC.", "Only one of these source branches reaches the compiler.", "Use puts for a deterministic one-line message."], [{ pattern: /#define\s+USE_METRIC\s+1/, message: "Enable the numeric metric configuration." }, { pattern: /#if\s+USE_METRIC[\s\S]*?puts\("metric"\)/, message: "Print metric in the enabled branch." }, { pattern: /#endif/, message: "Terminate the conditional region." }], "The preprocessor sees USE_METRIC equal to 1 and includes only the metric branch."),
    activity("code", "independent-defined-branch", "Test whether a feature is defined", "Use #if defined(TRACE_OUTPUT) to include an extra trace line while retaining a normal ready message.", ["Define TRACE_OUTPUT before the conditional.", "Always print ready.", "Print trace only when defined(TRACE_OUTPUT) is true."], `#include <stdio.h>

/* TODO: define TRACE_OUTPUT. */

int main(void) {
    puts("ready");
#if defined(TRACE_OUTPUT)
    puts("trace");
#endif
    return 0;
}`, `#include <stdio.h>

#define TRACE_OUTPUT

int main(void) {
    puts("ready");
#if defined(TRACE_OUTPUT)
    puts("trace");
#endif
    return 0;
}`, "ready\ntrace", ["A defined-only feature flag does not need a numeric replacement value.", "#if defined(NAME) tests presence, not the value of NAME.", "The normal output remains outside the conditional."], [{ pattern: /#define\s+TRACE_OUTPUT\b/, message: "Define the trace feature before testing it." }, { pattern: /#if\s+defined\s*\(\s*TRACE_OUTPUT\s*\)/, message: "Use a defined check for the optional feature." }, { pattern: /puts\("ready"\)/, message: "Keep the normal ready line." }, { pattern: /puts\("trace"\)/, message: "Include the trace line when enabled." }], "The macro is present at preprocessing time, so both deterministic output lines are compiled."),
    activity("debug", "debug-wrong-feature-name", "Debug the inactive feature branch", "The program should print verbose, but it defines QUIET while testing VERBOSE. Correct the configuration name.", ["Compare the defined macro with the name tested by #ifdef.", "Make the intended option visible before the conditional.", "Do not change the branch output."], `#include <stdio.h>

#define QUIET

int main(void) {
#ifdef VERBOSE
    puts("verbose");
#else
    puts("brief");
#endif
    return 0;
}`, `#include <stdio.h>

#define VERBOSE

int main(void) {
#ifdef VERBOSE
    puts("verbose");
#else
    puts("brief");
#endif
    return 0;
}`, "verbose", ["#ifdef checks the exact macro identifier.", "QUIET cannot make VERBOSE true.", "Rename the definition to match the tested configuration."], [{ pattern: /#define\s+VERBOSE\b/, message: "Define the macro that the conditional actually tests." }, { pattern: /#ifdef\s+VERBOSE[\s\S]*?puts\("verbose"\)/, message: "Keep the verbose branch associated with VERBOSE." }], "The matching macro is defined before #ifdef, so preprocessing selects the verbose branch."),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Confusing #ifdef presence checks with #if numeric-value checks.
- Defining one configuration name and testing a different one.
- Putting ordinary external definitions in guarded headers and including them from multiple source files.

**Summary**
- Preprocessor conditions select tokens before C compilation.
- Use #if for numeric values and #if defined(NAME) for presence.
- Include guards prevent repeated inclusion, not duplicate external definitions.`),
    choice("review", "Lesson review", { prompt: "A macro is defined as 0. Is #ifdef FEATURE true?", options: [
      { value: "true", label: "Yes: #ifdef checks whether FEATURE exists", feedback: "Correct: its replacement value does not matter to #ifdef." },
      { value: "false", label: "No: zero means the macro is undefined", feedback: "A macro defined as 0 is still defined." },
      { value: "runtime", label: "Only if a runtime if statement evaluates it", feedback: "The preprocessor makes this decision before C runtime." }
    ], correct: "true", explanation: "#ifdef checks only whether the macro name has been defined; use #if FEATURE to test its numeric value." })
  ],
  commonMistakes: [
    { mistake: "Using #ifdef for a numeric option", fix: "Use #if OPTION when the option's value matters." },
    { mistake: "Mismatching configured and tested macro names", fix: "Keep each feature name identical at definition and test." },
    { mistake: "Assuming include guards prevent linker duplicates", fix: "Keep shared definitions in one source file and declarations in headers." }
  ],
  summary: ["Preprocessor branches are selected before compilation.", "Test numeric values with #if and presence with defined.", "Include guards prevent repeated inclusion in one translation unit."]
};