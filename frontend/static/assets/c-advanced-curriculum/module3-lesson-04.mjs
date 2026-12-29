// C Advanced - Module 3, Lesson 4: Cross-Cutting Headers
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Cross-Cutting Headers",
  minutes: 30,
  objectives: [
    "Organize declarations so each header section could be extracted verbatim into its own file.",
    "Use forward declarations and incomplete types so headers do not need each other's internals.",
    "Keep headers self-contained: everything they use is declared before it is used.",
    "Diagnose 'unknown type name' as a missing forward declaration."
  ],
  prerequisites: [
    "C Basic Module 4 Lesson 1: include guards and prototypes.",
    "C Advanced Module 3 Lesson 3: linkage and the header/implementation split."
  ],
  steps: [
    read("hook", "A header is a contract, not a filing cabinet", `
As a program grows past a handful of files, its headers stop being a convenience and become its **architecture**. Three properties decide whether that architecture holds:

- **Self-contained**: a header declares everything it uses before using it - any file including it compiles, in any order, without prerequisites the includer must guess.",
- **Guarded**: the ifndef/define/endif pattern makes including twice harmless.",
- **Minimal**: a header exposes what consumers need - types, prototypes, constants - and hides implementation through incomplete types and static helpers.

The discipline this lesson builds is thinking of the single file's *sections* as real headers: comment-delimited regions that could each be lifted into a .h file without moving a single line. When the sections already obey the header rules, the multi-file split is a copy-paste - not a redesign.
`),
    read("model", "Incomplete types: the pointer that needs no details", `
The sharpest tool for minimal headers is the **incomplete type**:

\`\`\`c
typedef struct Report Report;      /* the name exists; the layout does not */

int report_total(const Report *report);     /* consumers pass pointers around */
void report_free(Report *report);           /* without ever touching members */
\`\`\`

Consumers can declare pointers to \`Report\` all day - the compiler needs no layout for a pointer. Only the implementation file that defines \`struct Report { ... }\` and the functions that touch its members ever need the details. This is how a header exposes *behaviour* while hiding *structure* - the closest C gets to encapsulation.

The rule that makes it all work: **declare before use, everywhere**. A prototype before main, a forward typedef before a pointer - and the error message when you forget reads exactly:

\`\`\`c
unknown type name 'Node'
\`\`\`
`),
    read("apply", "Reading the dependency graph", `
A cross-cutting header often needs a type another header defines. The amateur fix is to include one header inside another and hope the order works out; the professional fix is one of:

1. **Forward-declare** the type if only pointers and prototypes cross the boundary (incomplete type - no include needed).
2. **Include the dependency** in the header that truly needs the full layout, and let the guard make the double-inclusion harmless.

Order of preference: a forward declaration when it suffices, an include when it must. And whichever you choose, the header itself must still compile alone - if \`report.h\` uses \`size_t\`, then \`report.h\` includes \`<stddef.h>\` (or provides the declaration); it never assumes the includer included something first.

The exercises grade exactly this: sections that would extract cleanly, an incomplete-type API, and the debug step is the missing forward declaration behind \`unknown type name\`.
`),
    code("guarded-sections", "Guided practice: sections that extract cleanly", {
      prompt: "The two guarded sections could each be lifted into its own file as-is. Keep them that way: implement report_total using the implementation struct below, so the program prints 247 - and the Report the consumer holds stays an incomplete type.",
      instructions: [
        "The header section stays untouched: it only knows the incomplete type and the promise.",
        "The implementation section defines struct Report and report_total over its scores.",
        "main allocates on the stack, fills via the returned total... no - main uses only the promise: build_total does the filling."
      ],
      starterCode: `#include <stdio.h>

/* ===== report.h: extractable verbatim ===== */
#ifndef REPORT_H
#define REPORT_H

typedef struct Report Report;          /* incomplete type: the name only */

int report_total(const Report *report);

#endif

/* ===== report.c: the implementation ===== */
struct Report {
    int scores[3];
};

int report_total(const Report *report) {
    /* TODO: sum report->scores */
    return 0;
}

int main(void) {
    Report report = {{82, 91, 74}};
    printf("%d\\n", report_total(&report));
    return 0;
}`,
      expectedOutput: "247",
      hints: [
        "82 + 91 + 74 = 247.",
        "report_total sees the full struct - it is in the implementation section.",
        "The header section itself must keep compiling with no struct layout."
      ],
      solution: {
        code: `#include <stdio.h>

/* ===== report.h: extractable verbatim ===== */
#ifndef REPORT_H
#define REPORT_H

typedef struct Report Report;          /* incomplete type: the name only */

int report_total(const Report *report);

#endif

/* ===== report.c: the implementation ===== */
struct Report {
    int scores[3];
};

int report_total(const Report *report) {
    int total = 0;
    for (size_t i = 0; i < sizeof report->scores / sizeof report->scores[0]; ++i) {
        total += report->scores[i];
    }
    return total;
}

int main(void) {
    Report report = {{82, 91, 74}};
    printf("%d\\n", report_total(&report));
    return 0;
}`,
        explanation: "The header promises behaviour over an incomplete type; the implementation owns the layout and the loop - and each section lifts into its own file without edits."
      },
      support: {
        simpler: "Treat the guard block as untouchable public API; write code only below it.",
        example: "for (size_t i = 0; i < sizeof report->scores / sizeof report->scores[0]; ++i)",
        steps: "1. Implement report_total.\n2. Run.\n3. 247."
      },
      check: {
        exactOutput: "247",
        sourceRequires: [
          { pattern: /typedef struct Report Report;/, message: "Keep the incomplete type in the header section." },
          { pattern: /#ifndef REPORT_H/, message: "Keep the include guard." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The program must print 247 with the header section untouched."
      },
      explanation: "Incomplete types are the hinge: consumers see a contract, the implementation sees a struct, and the boundary between them is a clean line."
    }),
    code("independent-self-contained", "Independent practice: a second extractable header", {
      prompt: "Add a guarded metrics.h section that promises int metrics_count(void) and int metrics_scale(int value), then implement both below it. The demo must print count=3 then the scaled values 24 and 30 - with each section still self-contained.",
      instructions: [
        "The new section declares only what it promises; no struct details leak.",
        "metrics_count returns 3; metrics_scale multiplies by a static implementation constant 6.",
        "main prints 'count=%d' then two '%d' lines: metrics_scale(4) and metrics_scale(5)."
      ],
      starterCode: `#include <stdio.h>

/* ===== metrics.h: extractable verbatim ===== */
/* TODO: the guard, the two promises */

/* ===== metrics.c: the implementation ===== */
static const int SCALE = 6;

/* TODO: implement metrics_count and metrics_scale */

int main(void) {
    printf("count=%d\\n", metrics_count());
    printf("%d\\n", metrics_scale(4));
    printf("%d\\n", metrics_scale(5));
    return 0;
}`,
      expectedOutput: "count=3\n24\n30",
      hints: [
        "The guard pattern is three lines: ifndef, define, endif.",
        "SCALE is static - internal linkage keeps it out of the header.",
        "4 * 6 = 24; 5 * 6 = 30."
      ],
      solution: {
        code: `#include <stdio.h>

/* ===== metrics.h: extractable verbatim ===== */
#ifndef METRICS_H
#define METRICS_H

int metrics_count(void);
int metrics_scale(int value);

#endif

/* ===== metrics.c: the implementation ===== */
static const int SCALE = 6;

int metrics_count(void) {
    return 3;
}

int metrics_scale(int value) {
    return value * SCALE;
}

int main(void) {
    printf("count=%d\\n", metrics_count());
    printf("%d\\n", metrics_scale(4));
    printf("%d\\n", metrics_scale(5));
    return 0;
}`,
        explanation: "The header carries two promises and nothing else; SCALE stays static inside the implementation - each section compiles alone, so the future split into metrics.h and metrics.c is mechanical."
      },
      support: {
        simpler: "Write the guard first, then one prototype per promise.",
        example: "int metrics_scale(int value);",
        steps: "1. Add the guarded promises.\n2. Implement both.\n3. Run: count=3, 24, 30."
      },
      check: {
        exactOutput: "count=3\n24\n30",
        sourceRequires: [
          { pattern: /#ifndef METRICS_H/, message: "Guard the metrics section." },
          { pattern: /int metrics_count\(void\);/, message: "Promise metrics_count with no parameters." },
          { pattern: /static const int SCALE/, message: "Keep the constant static inside the implementation." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The demo must print count=3, 24 and 30."
      },
      explanation: "Self-contained sections are the whole game: a header that needs nothing from its includer is a header any file can include safely."
    }),
    debug("debug-missing-forward-decl", "Fix the unknown type name", {
      prompt: "This file does not compile: 'unknown type name Node' - the struct refers to itself through a pointer before its own name exists. Add the forward declaration so the link-building program prints 1 then 2.",
      instructions: [
        "Read the error: the struct body mentions Node *next while Node is being invented.",
        "typedef struct Node Node; before the struct gives the name to the compiler first.",
        "The struct definition then uses struct Node ... or Node freely."
      ],
      starterCode: `#include <stdio.h>

typedef struct {
    int value;
    Node *next;      /* error: unknown type name 'Node' */
} Node;

int main(void) {
    Node second = {2, NULL};
    Node first = {1, &second};
    Node *cursor = &first;
    while (cursor != NULL) {
        printf("%d\\n", cursor->value);
        cursor = cursor->next;
    }
    return 0;
}`,
      expectedOutput: "1\n2",
      hints: [
        "A struct cannot use its own typedef before the typedef exists.",
        "typedef struct Node Node; then struct Node { int value; Node *next; };",
        "The list is 1 -> 2 -> NULL; the walk prints both."
      ],
      solution: {
        code: `#include <stdio.h>

typedef struct Node Node;

struct Node {
    int value;
    Node *next;
};

int main(void) {
    Node second = {2, NULL};
    Node first = {1, &second};
    Node *cursor = &first;
    while (cursor != NULL) {
        printf("%d\\n", cursor->value);
        cursor = cursor->next;
    }
    return 0;
}`,
        explanation: "The forward declaration gives the compiler the name Node before the struct needs it for its own pointer member - the same incomplete-type trick headers use, applied to self-reference."
      },
      support: {
        simpler: "Two steps: name the type, then define it.",
        example: "typedef struct Node Node;",
        steps: "1. Add the forward declaration.\n2. Change the struct to struct Node.\n3. Run: 1, 2."
      },
      check: {
        exactOutput: "1\n2",
        sourceRequires: [
          { pattern: /typedef struct Node Node;/, message: "Forward-declare Node before the struct body." }
        ],
        sourceForbids: [],
        failure: "The program must compile and print 1 then 2."
      },
      explanation: "'Unknown type name' is the missing forward declaration - the incomplete type earning its keep inside a single file."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Headers that only compile if something else was included first.",
- Leaking struct layouts into headers when pointers would do.",
- Forgetting the forward declaration a self-referencing struct needs.

**Summary**
- A header is self-contained: everything it uses, it declares.",
- Guards make double inclusion harmless.",
- Incomplete types expose behaviour and hide layout.",
- Declare before use - structs included."
  `),
    choice("review", "Lesson review", {
      prompt: "report.h needs to let consumers call report_total but must not reveal the struct's fields. What does it contain?",
      options: [
        { value: "incomplete", label: "A forward typedef and a prototype: the type name exists, the layout does not.", feedback: "Correct - pointers cross the boundary, details stay home." },
        { value: "full-struct", label: "The complete struct definition, so consumers can allocate it themselves.", feedback: "That reveals the layout and couples every consumer to it." },
        { value: "nothing", label: "Nothing - consumers declare their own extern prototype.", feedback: "That abandons the header's whole job: one shared contract." }
      ],
      correct: "incomplete",
      explanation: "Incomplete types are C's encapsulation: behaviour in the header, structure in the implementation."
    })
  ],
  commonMistakes: [
    { mistake: "Headers assuming their includer included something else first.", fix: "Every header declares all of its own dependencies." },
    { mistake: "Self-referencing structs without a forward declaration.", fix: "typedef struct Node Node; before the struct body." }
  ],
  summary: [
    "Sections that obey header rules extract into files for free.",
    "Guards first, promises only, details never.",
    "Incomplete types hide layout behind pointer-taking prototypes.",
    "Declare before use - the rule that removes 'unknown type name'."
  ]
};