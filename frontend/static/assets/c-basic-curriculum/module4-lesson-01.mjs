// C Basic - Module 4, Lesson 1: Multi-File Programs
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Multi-File Programs",
  minutes: 25,
  objectives: [
    "Explain what a translation unit is and why headers exist to share declarations between them.",
    "Write a header with an include guard and the prototypes it promises.",
    "Use static to keep a helper private to its translation unit.",
    "Diagnose an 'implicit declaration' error as a missing promise in a header."
  ],
  prerequisites: [
    "C Basic Module 1 Lesson 6: Functions, prototypes and scope.",
    "C Basic Module 3 Lesson 1: Structs - the data headers will describe."
  ],
  steps: [
    read("hook", "One file teaches; several files build", `
Every program so far has been **one translation unit** - one .c file handed to the compiler. Real programs are dozens of them: \`gradebook.c\`, \`report.c\`, \`main.c\`, each compiled on its own, then glued by the **linker** into one executable.

That split creates one problem: \`report.c\` needs to call \`average\`, which lives in \`gradebook.c\`. The compiler of \`report.c\` has never seen it. The solution is a **header** (\`gradebook.h\`): a file of promises - declarations without bodies - that any .c file can include:

\`\`\`c
/* gradebook.h */
#ifndef GRADEBOOK_H        /* include guard: pasting twice is harmless */
#define GRADEBOOK_H
int average(int a, int b); /* the promise; gradebook.c keeps the body */
#endif
\`\`\`

The guard makes including the header twice - directly and via another header - a no-op instead of a duplicate-declaration error.
`),
    read("model", "Declarations promise, definitions deliver, static hides", `
Three keywords run the whole show:

- A **declaration** (prototype) says a function exists with this signature. Headers are made of them.
- A **definition** provides the body. Exactly one translation unit may define each function; the linker matches uses to it.
- \`static\` on a function keeps it **private to its translation unit** - other files cannot see it even with a declaration, and two files may each have their own \`static int scale(...)\` without a name clash.

\`\`\`c
/* gradebook.c */
#include "gradebook.h"

static int scale(int value, int factor) {   /* private helper */
    return value * factor;
}

int average(int a, int b) {                 /* the promised definition */
    return (a + b) / 2;
}
\`\`\`

The exercises simulate this layout inside one file - prototypes at the top playing the header, a static helper playing the private implementation - because the rules are identical: promise what others need, hide what they don't.
`),
    read("apply", "Reading the compiler's missing-symbol message", `
The error this structure prevents is the most common multi-file failure:

\`\`\`c
int bonus = extra_credit(3);   /* error: implicit declaration of function */
\`\`\`

The compiler is not confused - it is telling you precisely that no promise exists. The fix is never to invent the body at the call site; it is to add the declaration to the header (or the top of the file) and let the linker find the definition. In small programs the message is \`-Wimplicit-function-declaration\`; in a multi-file build the equivalent linker message is *undefined reference to \`extra_credit\`* - the promise existed, but no .c file delivered a body. Both errors point at the same seam: **promises and bodies must meet**.
`),
    code("guided-promises", "Guided practice: promises, a private helper, delivery", {
      prompt: "Treat the top of the file as gradebook.h: keep the two prototypes, implement average and print_scaled so the program prints 86 then 42. scale stays static - it is this file's private helper.",
      instructions: [
        "average returns (a + b) / 2.",
        "print_scaled prints scale(value, factor) - it must use the static helper.",
        "The prototypes at the top stay untouched: they are the header's promises."
      ],
      starterCode: `#include <stdio.h>

/* gradebook.h role: the promises */
int average(int a, int b);
void print_scaled(int value, int factor);

/* private to this translation unit */
static int scale(int value, int factor) {
    /* TODO: return value multiplied by factor */
    return 0;
}

int average(int a, int b) {
    /* TODO: the middle of the two values */
    return 0;
}

void print_scaled(int value, int factor) {
    /* TODO: print scale(value, factor) on one line */
}

int main(void) {
    printf("%d\\n", average(82, 90));
    print_scaled(21, 2);
    return 0;
}`,
      expectedOutput: "86\n42",
      hints: [
        "average(82, 90) is (82 + 90) / 2 = 86 - integer division is fine here.",
        "scale(21, 2) is 42; print_scaled does the printing, scale does the math.",
        "Keep scale static - other translation units have no business calling it."
      ],
      solution: {
        code: `#include <stdio.h>

/* gradebook.h role: the promises */
int average(int a, int b);
void print_scaled(int value, int factor);

/* private to this translation unit */
static int scale(int value, int factor) {
    return value * factor;
}

int average(int a, int b) {
    return (a + b) / 2;
}

void print_scaled(int value, int factor) {
    printf("%d\\n", scale(value, factor));
}

int main(void) {
    printf("%d\\n", average(82, 90));
    print_scaled(21, 2);
    return 0;
}`,
        explanation: "main only knows the two promises from the header section; scale does its work unseen, exactly as a static helper behaves in a real two-file build."
      },
      support: {
        simpler: "Implement the static helper first; then the two promised functions.",
        example: "return value * factor;",
        steps: "1. Implement scale.\n2. Implement average and print_scaled.\n3. Run: 86, then 42."
      },
      check: {
        exactOutput: "86\n42",
        sourceRequires: [
          { pattern: /int average\(int a, int b\);/, message: "Keep the promise (prototype) in place." },
          { pattern: /static int scale/, message: "Keep scale static and private." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The program must print 86 then 42."
      },
      explanation: "The header promises, the implementation delivers, and static keeps the machinery private - the whole multi-file contract in miniature."
    }),
    code("independent-guarded-header", "Independent practice: a guarded header section", {
      prompt: "The header section at the top is guarded like a real .h file. Keep it intact and implement subject_bonus so MATH earns 5 bonus points and SCIENCE earns 10: the demo prints math=5 then science=10.",
      instructions: [
        "Do not remove the ifndef/define/endif guard - it makes double inclusion harmless.",
        "subject_bonus switches on the enum and returns 5 for MATH, 10 for SCIENCE.",
        "main stays as written; it consumes only the header's promises."
      ],
      starterCode: `#include <stdio.h>

/* gradebook.h role */
#ifndef GRADEBOOK_H
#define GRADEBOOK_H

typedef enum {
    MATH,
    SCIENCE
} Subject;

int subject_bonus(Subject subject);

#endif

int subject_bonus(Subject subject) {
    /* TODO: 5 for MATH, 10 for SCIENCE */
    return 0;
}

int main(void) {
    printf("math=%d\\n", subject_bonus(MATH));
    printf("science=%d\\n", subject_bonus(SCIENCE));
    return 0;
}`,
      expectedOutput: "math=5\nscience=10",
      hints: [
        "A switch over the enum with one case per subject reads best.",
        "Cover both enum values - -Wall demands it.",
        "The guard changes nothing at runtime; it is compile-time plumbing."
      ],
      solution: {
        code: `#include <stdio.h>

/* gradebook.h role */
#ifndef GRADEBOOK_H
#define GRADEBOOK_H

typedef enum {
    MATH,
    SCIENCE
} Subject;

int subject_bonus(Subject subject);

#endif

int subject_bonus(Subject subject) {
    switch (subject) {
        case MATH:
            return 5;
        case SCIENCE:
            return 10;
    }
    return 0;
}

int main(void) {
    printf("math=%d\\n", subject_bonus(MATH));
    printf("science=%d\\n", subject_bonus(SCIENCE));
    return 0;
}`,
        explanation: "The guarded header pastes once no matter how many files include it; the switch covers every enum value, which keeps -Wall silent."
      },
      support: {
        simpler: "Write the two cases first; the trailing return 0 is unreachable but required by the shape.",
        example: "case MATH: return 5;",
        steps: "1. Implement subject_bonus.\n2. Run.\n3. math=5, science=10."
      },
      check: {
        exactOutput: "math=5\nscience=10",
        sourceRequires: [
          { pattern: /#ifndef GRADEBOOK_H/, message: "Keep the include guard." },
          { pattern: /switch/, message: "Switch over the subject enum." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The demo must print math=5 then science=10."
      },
      explanation: "Include guards plus prototypes are everything a header needs - data descriptions and promises, no bodies."
    }),
    debug("debug-missing-promise", "Fix the missing declaration", {
      prompt: "This file does not compile: the compiler reports 'implicit declaration of function extra_credit'. No promise for extra_credit exists. Add the prototype at the top (the header's job) and the definition below it, so the program prints 6.",
      instructions: [
        "Read the error first - it names the missing symbol exactly.",
        "Add int extra_credit(int bonus); near the top, with the other promises.",
        "Define extra_credit to return bonus * 2; main stays untouched."
      ],
      starterCode: `#include <stdio.h>

/* promises live here - extra_credit has none */

int main(void) {
    printf("%d\\n", extra_credit(3));   /* error: implicit declaration */
    return 0;
}`,
      expectedOutput: "6",
      hints: [
        "The prototype is one line: int extra_credit(int bonus);",
        "The definition follows the same signature plus a body.",
        "With promise and body in place, the compiler and linker both get what they need."
      ],
      solution: {
        code: `#include <stdio.h>

/* promises live here */
int extra_credit(int bonus);

int extra_credit(int bonus) {
    return bonus * 2;
}

int main(void) {
    printf("%d\\n", extra_credit(3));
    return 0;
}`,
        explanation: "The prototype declares the promise before main uses it and the definition delivers it; with both present the call compiles and links, printing 6."
      },
      support: {
        simpler: "A declaration and a definition of the same function may coexist; only the body counts once.",
        example: "int extra_credit(int bonus);   /* the header's one line */",
        steps: "1. Add the prototype.\n2. Add the definition.\n3. Run: 6."
      },
      check: {
        exactOutput: "6",
        sourceRequires: [
          { pattern: /int extra_credit\(int bonus\);/, message: "Add the missing prototype." }
        ],
        sourceForbids: [],
        failure: "The program must compile cleanly and print 6."
      },
      explanation: "'Implicit declaration' is the compiler's way of saying: someone used a function nobody promised."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Using a function from another file without including its header.
- Forgetting the include guard, then hitting duplicate declarations.
- Making everything visible instead of keeping helpers static.

**Summary**
- A translation unit is one .c file; the linker joins them.
- Headers carry promises (declarations); exactly one file delivers each body.
- static keeps helpers private to their translation unit.
- 'Implicit declaration' and 'undefined reference' are the two seam errors.
`),
    choice("review", "Lesson review", {
      prompt: "The linker reports 'undefined reference to average'. What is missing?",
      options: [
        { value: "definition", label: "A definition of average in some translation unit - the promise exists, nobody delivered a body.", feedback: "Correct - the linker found the call but no body to bind it to." },
        { value: "declaration", label: "The declaration in the header.", feedback: "A missing declaration is a compiler error (implicit declaration), not a linker one." },
        { value: "include", label: "The #include line in main.c.", feedback: "That too would be a compiler error, before the linker ever runs." }
      ],
      correct: "definition",
      explanation: "Compiler errors are about promises; linker errors are about delivery. The seam is where the two must meet."
    })
  ],
  commonMistakes: [
    { mistake: "Calling cross-file functions without a header declaration.", fix: "Include the header; prototypes are the contract." },
    { mistake: "Omitting include guards in headers.", fix: "#ifndef / #define / #endif around the whole header." }
  ],
  summary: [
    "Translation units compile independently; the linker binds calls to bodies.",
    "Headers hold guarded declarations - promises with no bodies.",
    "static keeps helpers private to their file.",
    "Compiler errors point at missing promises; linker errors at missing deliveries."
  ]
};