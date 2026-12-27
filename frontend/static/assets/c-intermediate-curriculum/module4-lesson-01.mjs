import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";
function activity(kind, id, title, prompt, instructions, starterCode, solutionCode, expectedOutput, hints, sourceRequires, explanation) {
  const makeStep = kind === "debug" ? debug : code;
  return makeStep(id, title, { prompt, instructions, starterCode, expectedOutput, expectedBehaviour: explanation, hints,
    solution: { code: solutionCode, explanation }, support: { simpler: "Keep declarations in the guarded header region and one definition in the source region.", example: solutionCode, steps: hints.join(" ") },
    check: { exactOutput: expectedOutput, exampleOutput: "", outputPattern: "", patternMessage: "", minOutputLines: 0, minComments: 0, minPrintCalls: 1, sourceRequires, sourceForbids: [], failure: explanation }, explanation });
}
export const lesson = {
  sortOrder: 1,
  title: "Headers and Translation Units",
  minutes: 30,
  objectives: ["Separate shared declarations from function definitions.", "Protect a header's declarations with an include guard.", "Use static at file scope to keep a helper private to its translation unit."],
  prerequisites: ["C Intermediate Module 1: prototypes and scope; Module 3: include guards."],
  steps: [
    read("translation-unit", "Each source file is a translation unit", `
A translation unit is the source file after preprocessing, including the headers it brings in. The compiler translates each translation unit separately; the linker later joins object files and resolves external names.

A function used from another source file needs a declaration visible to its caller and one external definition in the program. A header is the normal place to share declarations, not to duplicate function bodies.`),
    read("header-guard", "A header describes an interface", `
A header typically contains types, constants, and function prototypes. An include guard uses #ifndef, #define, and #endif to keep the same header contents from being processed repeatedly in one translation unit.

A guard name should be distinctive and consistent. It prevents duplicate declarations from repeated inclusion; it does not prevent two separate source files from defining the same external function.`),
    read("static-private", "Use static for translation-unit privacy", `
At file scope, static gives a function or object internal linkage: other translation units cannot refer to that name. This is a useful way to keep implementation helpers private while exposing only the public declarations in a header.

For a one-file exercise, a guarded declaration region and its implementation can be shown together. In a real project, put the guarded interface in a .h file and its one definition in a .c file.`),
    activity("code", "guided-header-interface", "Guard a small interface", "Add an include guard around the prototype, provide one definition, and print the helper's result.", ["Use a unique guard macro around the declaration.", "Keep the implementation definition outside the guarded declaration block.", "Mark the file-private helper static and call it from main."], `#include <stdio.h>

#ifndef DOUBLER_INTERFACE_H
#define DOUBLER_INTERFACE_H
/* TODO: declare the file-private function here. */
#endif

/* TODO: define the helper once. */

int main(void) {
    printf("%d\\n", double_value(9));
    return 0;
}`, `#include <stdio.h>

#ifndef DOUBLER_INTERFACE_H
#define DOUBLER_INTERFACE_H
static int double_value(int value);
#endif

static int double_value(int value) {
    return value * 2;
}

int main(void) {
    printf("%d\\n", double_value(9));
    return 0;
}`, "18", ["A guard starts with #ifndef and defines the same identifier.", "The prototype and definition must have matching types.", "static keeps this helper private to this translation unit."], [{ pattern: /#ifndef\s+DOUBLER_INTERFACE_H[\s\S]*?#define\s+DOUBLER_INTERFACE_H[\s\S]*?static\s+int\s+double_value\s*\(int\s+value\)\s*;/, message: "Guard the helper's prototype." }, { pattern: /static\s+int\s+double_value\s*\(int\s+value\)\s*\{/, message: "Define the private helper once." }, { pattern: /#endif/, message: "Close the include guard." }], "The prototype is inside a consistent guard, while one static definition supplies the implementation."),
    activity("code", "independent-public-api", "Expose one public function", "Create a guarded public prototype for add_tax, keep the formatting helper private, and print the final amount.", ["Place the add_tax prototype inside the public header guard.", "Define add_tax once with external linkage.", "Use a static helper to calculate the five-unit fee."], `#include <stdio.h>

#ifndef PRICE_API_H
#define PRICE_API_H
/* TODO: declare add_tax. */
#endif

/* TODO: define a private fee helper and add_tax. */

int main(void) {
    printf("%d\\n", add_tax(20));
    return 0;
}`, `#include <stdio.h>

#ifndef PRICE_API_H
#define PRICE_API_H
int add_tax(int price);
#endif

static int fee(void) {
    return 5;
}

int add_tax(int price) {
    return price + fee();
}

int main(void) {
    printf("%d\\n", add_tax(20));
    return 0;
}`, "25", ["The API declaration is visible before main calls add_tax.", "Only add_tax needs external linkage in this example.", "The private helper is static and used by the public function."], [{ pattern: /#ifndef\s+PRICE_API_H[\s\S]*?#define\s+PRICE_API_H[\s\S]*?int\s+add_tax\s*\(int\s+price\)\s*;/, message: "Put the public prototype inside a guard." }, { pattern: /static\s+int\s+fee\s*\(void\)/, message: "Keep implementation detail private." }, { pattern: /int\s+add_tax\s*\(int\s+price\)\s*\{/, message: "Provide exactly one external definition." }], "The header-style region declares the public API; one source-level definition calls a translation-unit-private helper."),
    activity("debug", "debug-prototype-mismatch", "Debug a conflicting declaration", "The compiler reports conflicting types: the guarded prototype says long, but the definition and caller use int. Make the interface match the implementation.", ["Compare the prototype and function definition parameter types.", "Change only the prototype to match the implementation.", "Keep the guard and static linkage unchanged."], `#include <stdio.h>

#ifndef COUNT_API_H
#define COUNT_API_H
static int count_items(long count);
#endif

static int count_items(int count) {
    return count + 1;
}

int main(void) {
    printf("%d\\n", count_items(4));
    return 0;
}`, `#include <stdio.h>

#ifndef COUNT_API_H
#define COUNT_API_H
static int count_items(int count);
#endif

static int count_items(int count) {
    return count + 1;
}

int main(void) {
    printf("%d\\n", count_items(4));
    return 0;
}`, "5", ["The declaration is a promise checked against the later definition.", "Both signatures must use the same parameter type.", "Keep the function's one definition and its internal linkage."], [{ pattern: /static\s+int\s+count_items\s*\(int\s+count\)\s*;/, message: "Make the prototype's parameter match the definition." }, { pattern: /static\s+int\s+count_items\s*\(int\s+count\)\s*\{/, message: "Keep the implementation signature consistent." }, { pattern: /#ifndef\s+COUNT_API_H[\s\S]*?#define\s+COUNT_API_H[\s\S]*?#endif/, message: "Preserve the include guard." }], "The corrected prototype and definition now have identical signatures, so the compiler accepts the call."),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Putting a non-inline function body in a header included by several source files.
- Using different guard identifiers at #ifndef and #define.
- Declaring one function type and defining another.

**Summary**
- Headers share declarations; source files provide definitions.
- Include guards prevent repeated processing in one translation unit.
- File-scope static makes an implementation name private to its translation unit.`),
    choice("review", "Lesson review", { prompt: "What does file-scope static do to a helper function?", options: [
      { value: "private", label: "Gives it internal linkage, so other translation units cannot name it", feedback: "Correct: static keeps the helper private to this translation unit." },
      { value: "global", label: "Makes it visible to every source file", feedback: "External linkage is the default for a non-static file-scope function." },
      { value: "inline", label: "Automatically places its body in every header", feedback: "static does not move or duplicate a function body." }
    ], correct: "private", explanation: "At file scope, static gives a name internal linkage; it is not exported for other translation units to resolve." })
  ],
  commonMistakes: [
    { mistake: "Defining a shared external function in a widely included header", fix: "Put its declaration in the header and one definition in a source file." },
    { mistake: "Mismatched or missing include-guard names", fix: "Use the same distinctive identifier in #ifndef and #define." },
    { mistake: "Leaving private helpers externally visible", fix: "Mark file-local functions static." }
  ],
  summary: ["Headers define interfaces; source files define behavior.", "Include guards protect repeated inclusion.", "static file-scope names are private to a translation unit."]
};