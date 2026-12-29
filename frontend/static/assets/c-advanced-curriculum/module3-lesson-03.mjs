// C Advanced - Module 3, Lesson 3: Inline and Linkage
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Inline and Linkage",
  minutes: 30,
  objectives: [
    "Explain linkage: which names a translation unit exports, and which stay private.",
    "Use static inline for header helpers that every translation unit may include safely.",
    "Separate an extern declaration (the promise) from exactly one definition (the delivery).",
    "Diagnose 'undefined reference' as a promise no translation unit delivered."
  ],
  prerequisites: [
    "C Advanced Module 3 Lesson 1: macros with arguments - the cheaper cousin of inline.",
    "C Basic Module 4 Lesson 1: translation units, headers and the linker's role."
  ],
  steps: [
    read("hook", "inline is a promise about code generation - linkage decides who can call", `
Two words that are constantly confused, because they answer different questions:

- **inline** tells the compiler the function's body may be copied into call sites instead of generating a call. It is a *request*, and modern compilers inline far more aggressively on their own - so today inline mostly means something else entirely: **give this function a body in a header**.
- **linkage** answers *who can see the name*: **external linkage** means other translation units can bind to it at link time; **internal linkage** (\`static\`) means it is private to this file.

In C - unlike C++ - a bare \`inline\` function with external linkage creates a subtle obligation: exactly one translation unit must also provide an external definition, or the program that calls it from elsewhere has **no definition at link time**. The everyday escape from that bookkeeping is \`static inline\`: internal linkage, one copy per translation unit, include it in every header safely.
`),
    read("model", "The three safe patterns", `
\`\`\`c
/* helper.h - safe in every translation unit that includes it */
static inline int clamp(int value, int lo, int hi) {
    if (value < lo) { return lo; }
    if (value > hi) { return hi; }
    return value;
}
\`\`\`

\`\`\`c
/* extern promise in a header; definition in exactly one .c file */
extern int scale_factor;      /* the promise: exists, type int, defined elsewhere */
\`\`\`
\`\`\`c
/* config.c */
int scale_factor = 3;         /* the delivery: the one definition */
\`\`\`

For **objects** (variables), \`extern\` marks a pure declaration; without it, \`int scale_factor;\` at file scope is a *tentative definition* - a definition that allows later initialization. Two translation units both writing \`int scale_factor;\` is already shaky ground; one \`extern\` plus one definition is the unambiguous, professional layout.

For **functions**, the strict standard pattern is: \`inline\` body in the header, plus \`extern inline int f(...);\` in exactly one .c file. It works - but \`static inline\` gives the same convenience with zero bookkeeping, which is why it owns the pragmatic middle ground.
`),
    read("apply", "Reading the two failure messages", `
The two error messages of this lesson name the two halves of the contract:

\`\`\`c
extern int retry_limit;   /* promise made */
/* ... nobody ever wrote: int retry_limit = 3; */
\`\`\`

Linking fails: **undefined reference to \`retry_limit\`** - the promise exists, no one delivered. Compare the compiler's message from the functions lesson (*implicit declaration*) - there the promise was missing; here the delivery is. Same seam, opposite failure, and the fix lives in a different file each time.

The exercises grade the three safe patterns: a \`static inline\` helper, an extern promise with one delivery, and the debug step is the missing delivery itself - because in real multi-file programs, that linker message is the one you will meet weekly.
`),
    code("guided-static-inline", "Guided practice: a static inline helper", {
      prompt: "Implement clamp as static inline and use it in the report loop so the program prints 10, 0 and 7 - the three values clamped into 0..10.",
      instructions: [
        "clamp returns lo below the range, hi above it, and the value itself inside it.",
        "static inline keeps the helper private to this translation unit.",
        "The report loop clamps {15, -3, 7} and prints one per line."
      ],
      starterCode: `#include <stdio.h>

static inline int clamp(int value, int lo, int hi) {
    /* TODO: below the range, above the range, or the value itself */
    return value;
}

int main(void) {
    int inputs[3] = {15, -3, 7};
    for (int i = 0; i < 3; ++i) {
        printf("%d\\n", clamp(inputs[i], 0, 10));
    }
    return 0;
}`,
      expectedOutput: "10\n0\n7",
      hints: [
        "Two comparisons: value < lo returns lo; value > hi returns hi.",
        "static inline is fine to define before main - it is a body in a header-like position.",
        "15 clamps to 10, -3 to 0, 7 passes through."
      ],
      solution: {
        code: `#include <stdio.h>

static inline int clamp(int value, int lo, int hi) {
    if (value < lo) {
        return lo;
    }
    if (value > hi) {
        return hi;
    }
    return value;
}

int main(void) {
    int inputs[3] = {15, -3, 7};
    for (int i = 0; i < 3; ++i) {
        printf("%d\\n", clamp(inputs[i], 0, 10));
    }
    return 0;
}`,
        explanation: "clamp is a textbook header helper: tiny, pure, and static inline so every translation unit that includes it gets its own private copy - no external definition ever needed."
      },
      support: {
        simpler: "Write the two boundary returns first; the pass-through is the last line.",
        example: "if (value < lo) { return lo; }",
        steps: "1. Implement clamp.\n2. Run.\n3. 10, 0, 7."
      },
      check: {
        exactOutput: "10\n0\n7",
        sourceRequires: [
          { pattern: /static inline/, message: "Keep the helper static inline." },
          { pattern: /value < lo/, message: "Handle the below-range case." },
          { pattern: /value > hi/, message: "Handle the above-range case." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The program must print 10, 0 and 7."
      },
      explanation: "static inline is the modern default for header helpers: include everywhere, define nowhere else, link never."
    }),
    code("independent-extern-object", "Independent practice: a promise and its delivery", {
      prompt: "The extern declaration at the top is the promise; deliver it in the implementation section with int scale_factor = 3; then use it in scaled() so the program prints 12 and 30.",
      instructions: [
        "Keep the extern declaration in the header section - it stays.",
        "Add exactly one definition with an initializer in the implementation section.",
        "scaled() multiplies its argument by scale_factor; the demo prints scaled(4) and scaled(10)."
      ],
      starterCode: `#include <stdio.h>

/* config.h role: the promise */
extern int scale_factor;

/* config.c role: the delivery */
/* TODO: define scale_factor here, once, with the value 3 */

static inline int scaled(int value) {
    return value * scale_factor;
}

int main(void) {
    printf("%d\\n", scaled(4));
    printf("%d\\n", scaled(10));
    return 0;
}`,
      expectedOutput: "12\n30",
      hints: [
        "int scale_factor = 3; is the definition - the extern line above stays as the promise.",
        "Without the definition the program does not link: undefined reference.",
        "4 * 3 = 12; 10 * 3 = 30."
      ],
      solution: {
        code: `#include <stdio.h>

/* config.h role: the promise */
extern int scale_factor;

/* config.c role: the delivery */
int scale_factor = 3;

static inline int scaled(int value) {
    return value * scale_factor;
}

int main(void) {
    printf("%d\\n", scaled(4));
    printf("%d\\n", scaled(10));
    return 0;
}`,
        explanation: "The promise and the delivery sit in their proper sections; scaled reads the one definition through the extern declaration, and both values print."
      },
      support: {
        simpler: "extern says 'it exists'; the initializer says 'and here it is'.",
        example: "int scale_factor = 3;",
        steps: "1. Add the definition.\n2. Run.\n3. 12, then 30."
      },
      check: {
        exactOutput: "12\n30",
        sourceRequires: [
          { pattern: /extern int scale_factor;/, message: "Keep the promise in place." },
          { pattern: /int scale_factor = 3;/, message: "Deliver the definition exactly once." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The program must print 12 then 30."
      },
      explanation: "One promise, one delivery - the extern pattern that keeps multi-file state unambiguous."
    }),
    debug("debug-undelivered-promise", "Fix the undefined reference", {
      prompt: "This program compiles but the linker refuses: 'undefined reference to retry_limit'. The header section promises it with extern, but no translation unit delivers a definition. Add the delivery - retry_limit is 3 - so the program prints 3.",
      instructions: [
        "Read the error: the promise (extern int retry_limit;) exists, the definition does not.",
        "The delivery is one line in the implementation section: int retry_limit = 3;",
        "The extern declaration stays - promises and deliveries are both part of the pattern."
      ],
      starterCode: `#include <stdio.h>

/* policy.h role: the promise */
extern int retry_limit;

/* policy.c role: the delivery */
/* BUG: nobody ever defined retry_limit */

int main(void) {
    printf("%d\\n", retry_limit);
    return 0;
}`,
      expectedOutput: "3",
      hints: [
        "The compiler was satisfied - this is the linker speaking.",
        "extern declares; a line with an initializer defines.",
        "After the delivery, the promise binds and 3 prints."
      ],
      solution: {
        code: `#include <stdio.h>

/* policy.h role: the promise */
extern int retry_limit;

/* policy.c role: the delivery */
int retry_limit = 3;

int main(void) {
    printf("%d\\n", retry_limit);
    return 0;
}`,
        explanation: "The promise was never the problem - the missing delivery was. One definition in one translation unit completes the contract and the link succeeds."
      },
      support: {
        simpler: "Say it as two files: the header says it exists, policy.c says what it is.",
        example: "int retry_limit = 3;",
        steps: "1. Add the definition.\n2. Rebuild - the link now succeeds.\n3. Run: 3."
      },
      check: {
        exactOutput: "3",
        sourceRequires: [
          { pattern: /int retry_limit = 3;/, message: "Deliver the definition the promise needs." }
        ],
        sourceForbids: [],
        failure: "The program must link and print 3."
      },
      explanation: "Every extern promise needs exactly one delivery; the linker's error message is the receipt for the missing one."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Bare inline in headers with no external definition anywhere - a link-time trap unique to C.",
- Treating 'undefined reference' as a compiler problem and rechecking syntax.",
- Two tentative definitions of the same object across files.

**Summary**
- inline is about code generation; linkage is about visibility.",
- static inline: the everyday safe pattern for header helpers.",
- extern declares an object; exactly one file defines it.",
- Compiler errors are missing promises; linker errors are missing deliveries.
`),
    choice("review", "Lesson review", {
      prompt: "Why is static inline the pragmatic default for small helpers in headers?",
      options: [
        { value: "no-bookkeeping", label: "Each translation unit gets its own private copy - no external definition to coordinate anywhere.", feedback: "Correct - it removes C's inline bookkeeping entirely." },
        { value: "always-inlined", label: "The compiler is guaranteed to inline the calls.", feedback: "inline is a request, never a guarantee - and not the reason for the pattern." },
        { value: "smaller-binary", label: "It makes the final binary smaller.", feedback: "One copy per translation unit can be larger; the reason is linkage hygiene." }
      ],
      correct: "no-bookkeeping",
      explanation: "static inline trades a possibly-duplicated body for zero coordination - the trade a header helper wants."
    })
  ],
  commonMistakes: [
    { mistake: "Header helpers declared inline without static and without any external definition.", fix: "Use static inline, or add extern inline in exactly one .c file." },
    { mistake: "Confusing undefined reference (linker) with implicit declaration (compiler).", fix: "Compiler errors are promises; linker errors are deliveries." }
  ],
  summary: [
    "inline requests inlined code; linkage decides who can see the name.",
    "static inline is the everyday header-helper pattern in C.",
    "extern promises an object; one file delivers the definition.",
    "Undefined reference = a promise no translation unit delivered."
  ]
};