import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";
function activity(kind, id, title, prompt, instructions, starterCode, solutionCode, expectedOutput, hints, sourceRequires, explanation) {
  const makeStep = kind === "debug" ? debug : code;
  return makeStep(id, title, { prompt, instructions, starterCode, expectedOutput, expectedBehaviour: explanation, hints,
    solution: { code: solutionCode, explanation }, support: { simpler: "Work outward from the public prototype, the implementation, and main's call.", example: solutionCode, steps: hints.join(" ") },
    check: { exactOutput: expectedOutput, exampleOutput: "", outputPattern: "", patternMessage: "", minOutputLines: 0, minComments: 0, minPrintCalls: 1, sourceRequires, sourceForbids: [], failure: explanation }, explanation });
}
export const lesson = {
  sortOrder: 2,
  title: "Building Programs",
  minutes: 25,
  objectives: ["Describe preprocessing, compilation, and linking as separate build stages.", "Compile source files into object files and link them into an executable.", "Understand that build tools rebuild outputs when declared inputs change."],
  prerequisites: ["C Intermediate Module 4 Lesson 1: headers and translation units; C Basic: compiler invocation."],
  steps: [
    read("stages", "A build has distinct stages", `
A C build commonly preprocesses each source file, compiles it to an object file, and links object files into an executable. The compiler may combine stages for convenience, but understanding the stages helps locate errors: syntax and type errors are compile-stage problems; unresolved external names are link-stage problems.

For multiple source files, compile each translation unit and link all required object files. A prototype lets one file compile without seeing another file's definition; the linker later resolves that function name.`),
    read("commands", "Make dependencies explicit", `
A direct build command can compile and link several sources together, for example gcc -std=c17 -Wall -Wextra -Werror main.c contacts.c -o contacts. For larger projects, a build tool records which source and header files each output depends on, so changed inputs trigger rebuilding.

An object file is not the final program. If a source file changes but an old object is linked accidentally, the executable may contain stale behavior. Clean, reproducible commands reduce that risk.`),
    read("rebuild", "Separate build configuration from program behavior", `
Use explicit compiler flags, output names, and source lists instead of relying on a developer's remembered command. Keep generated files separate from source and avoid linking unrelated object files.

The editor's C exercise compiles a single source string per task, so its examples model prototypes and definitions in one translation unit. The multi-file build workflow here is described conceptually; no shell command is executed by a lesson solution.`),
    activity("code", "guided-build-prototype", "Compile a caller and helper", "Complete a prototype and definition so the single translation unit builds cleanly and prints the total.", ["Declare add_values before main.", "Define add_values after main with the same signature.", "Return the sum and keep the call unchanged."], `#include <stdio.h>

/* TODO: prototype */

int main(void) {
    printf("%d\\n", add_values(7, 8));
    return 0;
}

/* TODO: definition */`, `#include <stdio.h>

static int add_values(int left, int right);

int main(void) {
    printf("%d\\n", add_values(7, 8));
    return 0;
}

static int add_values(int left, int right) {
    return left + right;
}`, "15", ["A declaration must appear before the first call.", "The definition can follow main when the prototype is visible.", "Use the same return type and parameter types in both signatures."], [{ pattern: /static\s+int\s+add_values\s*\(int\s+left,\s*int\s+right\)\s*;/, message: "Declare the helper before its caller." }, { pattern: /static\s+int\s+add_values\s*\(int\s+left,\s*int\s+right\)\s*\{/, message: "Define the helper with the matching signature." }], "The prototype makes the call type-checked, and the matching definition is compiled and linked into this executable."),
    activity("code", "independent-build-target", "Make a build target explicit", "Use a compile-time BUILD_NAME string to make this executable identify its selected target.", ["Provide a default BUILD_NAME if one was not supplied.", "Print the selected build name and a stable version number.", "Keep the fallback branch valid C."], `#include <stdio.h>

#ifndef BUILD_NAME
/* TODO: choose the default string. */
#endif

int main(void) {
    printf("%s %d\\n", BUILD_NAME, 3);
    return 0;
}`, `#include <stdio.h>

#ifndef BUILD_NAME
#define BUILD_NAME "contact-tool"
#endif

int main(void) {
    printf("%s %d\\n", BUILD_NAME, 3);
    return 0;
}`, "contact-tool 3", ["#ifndef supplies a value only when the build did not define one.", "A string literal works with the %s conversion.", "The required command uses the fallback because it passes no -D option."], [{ pattern: /#ifndef\s+BUILD_NAME\s*#define\s+BUILD_NAME\s+"contact-tool"/s, message: "Provide a stable default build target." }, { pattern: /printf\("%s %d/, message: "Print the selected target and version." }], "With no -DBUILD_NAME flag, the guarded default identifies the executable deterministically."),
    activity("debug", "debug-build-loop-bound", "Debug a stale-looking total", "The executable compiles, but its total omits the last value because the loop stops one element early. Correct the bound.", ["Count the three elements in values.", "The loop must visit indices 0, 1, and 2.", "Keep the array and accumulation unchanged."], `#include <stdio.h>

int main(void) {
    const int values[] = {3, 4, 5};
    int total = 0;
    for (int i = 0; i < 2; i++) {
        total += values[i];
    }
    printf("%d\\n", total);
    return 0;
}`, `#include <stdio.h>

int main(void) {
    const int values[] = {3, 4, 5};
    int total = 0;
    for (int i = 0; i < 3; i++) {
        total += values[i];
    }
    printf("%d\\n", total);
    return 0;
}`, "12", ["The loop's exclusive upper bound should equal the number of elements.", "There are three values, so the condition should allow i values 0 through 2.", "Do not change the condition to i <= 3; that would access outside the array."], [{ pattern: /for\s*\(int\s+i\s*=\s*0;\s*i\s*<\s*3;\s*i\+\+\)/, message: "Iterate over all three valid elements." }, { pattern: /total\s*\+=\s*values\[i\]/, message: "Accumulate each indexed value." }], "The loop now visits exactly the three valid array indices and includes the final value in the total."),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Treating an object file as if it were the final executable.
- Omitting a required source or object file at link time.
- Reusing stale objects or forgetting a changed header dependency.

**Summary**
- Preprocessing, compiling, and linking are distinct stages.
- A prototype supports separate compilation; the linker resolves the definition.
- Reproducible build commands and explicit dependencies prevent stale outputs.`),
    choice("review", "Lesson review", { prompt: "Which stage resolves a call to a function defined in another object file?", options: [
      { value: "link", label: "The linker", feedback: "Correct: the linker resolves external symbols across object files." },
      { value: "preprocess", label: "The preprocessor", feedback: "Preprocessing expands macros and includes headers; it does not resolve object symbols." },
      { value: "runtime", label: "The program's first runtime statement", feedback: "An unresolved external reference normally prevents the executable from linking." }
    ], correct: "link", explanation: "The caller compiles using a declaration; the linker later connects that reference to the one external definition." })
  ],
  commonMistakes: [
    { mistake: "Omitting an implementation object at link time", fix: "List every required source or object in the link command." },
    { mistake: "Assuming changed headers automatically rebuild every object", fix: "Declare header dependencies in the build system." },
    { mistake: "Using implicit local compiler flags", fix: "Record a reproducible command with explicit flags and outputs." }
  ],
  summary: ["Builds preprocess, compile, and link source into an executable.", "Separate translation units communicate through declarations and external symbols.", "Explicit dependencies and commands make rebuilds reproducible."]
};