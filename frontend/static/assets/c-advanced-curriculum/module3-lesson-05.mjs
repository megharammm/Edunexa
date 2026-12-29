// C Advanced - Module 3, Lesson 5: Module 3 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Module 3 Assessment",
  minutes: 40,
  objectives: [
    "Drive a whole program from one X-macro list: enum, labels and a function-pointer table.",
    "Keep generated tables and their consumers the same size by construction.",
    "Wrap tiny helpers in static inline where a macro would evaluate twice.",
    "Diagnose a consumer loop that walks past the end of a generated table."
  ],
  prerequisites: [
    "C Advanced Module 3 Lessons 1-4: argument macros, X-macros, inline/linkage and header sections."
  ],
  steps: [
    read("hook", "The assessment: one list to rule the whole program", `
Module 3 was four tools for one goal: **stop parallel structures from drifting apart**. The assessment builds a program where a single X-macro list is the only place an operation is ever named:

- the **enum** comes from the list,
- the **label table** comes from the list,
- the **dispatch table** of function pointers comes from the list,
- and the **count** the loops trust comes from the list.

Add an operation = add one line to the list. Rename one = change one line. Everything else - the switch you would have hand-written, the array you would have hand-synced - is generated. That is the whole point of the preprocessor chapter, assembled.
`),
    read("model", "Three expansions, one list", `
\`\`\`c
#define OP_LIST(X) \\
    X(ADD, "add", add) \\
    X(SUB, "sub", sub)

#define AS_ENUM(name, label, fn) OP_##name,
#define AS_LABEL(name, label, fn) label,
#define AS_FN(name, label, fn) fn,

enum Op { OP_LIST(AS_ENUM) OP_COUNT };

static const char *const op_labels[] = { OP_LIST(AS_LABEL) };

static int add(int a, int b) { return a + b; }
static int sub(int a, int b) { return a - b; }
static int (*const op_fns[])(int, int) = { OP_LIST(AS_FN) };
\`\`\`

Three passes over the same list, three differently-shaped tables - and because all three come from the same rows in the same order, \`op_fns[OP_ADD]\`, \`op_labels[OP_ADD]\` and the enum itself can never disagree. The assessment's exercises use \`static inline\` helpers for the small arithmetic (the macro chapter's rule: a helper that would evaluate its argument twice must be a function), and the tables stay \`const\` - generated or not, read-only is read-only.
`),
    read("apply", "The one hand-written part: the loop that walks the table", `
The list generates the tables; the **consumer** is still yours, and it is where the last bug hides. The dispatch loop runs over \`enum Op\`:

\`\`\`c
for (int op = 0; op < OP_COUNT; ++op) {
    printf("%s=%d\\\\n", op_labels[op], op_fns[op](6, 4));
}
\`\`\`

\`OP_COUNT\` is generated too - the list literally produced the sentinel - so the loop bound and the table size share one source. The failure mode is writing that bound by hand (\`<= OP_COUNT\`, or a hardcoded 3) and stepping off the end of a perfectly generated table: the preprocessor kept every table honest, and the consumer undid it. The debug step is exactly that bug, and its fix is one character - plus a lesson you keep for every table you ever generate.
`),
    code("guided-dispatch-table", "Guided practice: the three-pass program", {
      prompt: "Complete the two static inline operations and keep the X-macro list as the single source, so the program prints add=10 then sub=2 - each label and result from its generated table.",
      instructions: [
        "add and sub are static inline functions taking two ints.",
        "The list stays exactly as written: it feeds the enum, the labels and the dispatch table.",
        "The consumer loop stays within OP_COUNT, printing 'label=result' per operation."
      ],
      starterCode: `#include <stdio.h>

#define OP_LIST(X) \\
    X(ADD, "add", add) \\
    X(SUB, "sub", sub)

#define AS_ENUM(name, label, fn) OP_##name,
#define AS_LABEL(name, label, fn) label,
#define AS_FN(name, label, fn) fn,

enum Op { OP_LIST(AS_ENUM) OP_COUNT };

static const char *const op_labels[] = { OP_LIST(AS_LABEL) };

static inline int add(int a, int b) {
    /* TODO: the sum */
    return 0;
}

static inline int sub(int a, int b) {
    /* TODO: the difference */
    return 0;
}

static int (*const op_fns[])(int, int) = { OP_LIST(AS_FN) };

int main(void) {
    for (int op = 0; op < OP_COUNT; ++op) {
        printf("%s=%d\\n", op_labels[op], op_fns[op](6, 4));
    }
    return 0;
}`,
      expectedOutput: "add=10\nsub=2",
      hints: [
        "The list order is ADD then SUB, so the loop prints add first.",
        "6 + 4 = 10; 6 - 4 = 2.",
        "Nothing outside the TODO bodies needs to change - the generation is already correct."
      ],
      solution: {
        code: `#include <stdio.h>

#define OP_LIST(X) \\
    X(ADD, "add", add) \\
    X(SUB, "sub", sub)

#define AS_ENUM(name, label, fn) OP_##name,
#define AS_LABEL(name, label, fn) label,
#define AS_FN(name, label, fn) fn,

enum Op { OP_LIST(AS_ENUM) OP_COUNT };

static const char *const op_labels[] = { OP_LIST(AS_LABEL) };

static inline int add(int a, int b) {
    return a + b;
}

static inline int sub(int a, int b) {
    return a - b;
}

static int (*const op_fns[])(int, int) = { OP_LIST(AS_FN) };

int main(void) {
    for (int op = 0; op < OP_COUNT; ++op) {
        printf("%s=%d\\n", op_labels[op], op_fns[op](6, 4));
    }
    return 0;
}`,
        explanation: "The list generated the enum, the labels and the dispatch table in one order; the two inline helpers deliver the arithmetic, and the loop trusts OP_COUNT - the sentinel the list itself produced."
      },
      support: {
        simpler: "Implement the two helpers; the generation is already wired.",
        example: "static inline int add(int a, int b) { return a + b; }",
        steps: "1. Implement add and sub.\n2. Run.\n3. add=10, sub=2."
      },
      check: {
        exactOutput: "add=10\nsub=2",
        sourceRequires: [
          { pattern: /X\(ADD, "add", add\)/, message: "Keep the list as the single source." },
          { pattern: /op < OP_COUNT/, message: "The consumer loop must stay inside OP_COUNT." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The program must print add=10 then sub=2."
      },
      explanation: "One list, three generated tables, one honest loop - the preprocessor chapter assembled."
    }),
    code("independent-grow-the-list", "Independent practice: grow the program by one line", {
      prompt: "Extend the list with MUL: X(MUL, \"mul\", mul), implement the static inline mul, and the program prints all three rows in list order - add=10, sub=2, mul=24 - with no other edits.",
      instructions: [
        "Add exactly one row to OP_LIST between SUB and the end.",
        "Implement static inline int mul returning the product.",
        "Do not touch the enum, the tables or the loop - the list grows them for you."
      ],
      starterCode: `#include <stdio.h>

#define OP_LIST(X) \\
    X(ADD, "add", add) \\
    X(SUB, "sub", sub)
    /* TODO: one more row - MUL */

#define AS_ENUM(name, label, fn) OP_##name,
#define AS_LABEL(name, label, fn) label,
#define AS_FN(name, label, fn) fn,

enum Op { OP_LIST(AS_ENUM) OP_COUNT };

static const char *const op_labels[] = { OP_LIST(AS_LABEL) };

static inline int add(int a, int b) {
    return a + b;
}

static inline int sub(int a, int b) {
    return a - b;
}

/* TODO: static inline mul */

static int (*const op_fns[])(int, int) = { OP_LIST(AS_FN) };

int main(void) {
    for (int op = 0; op < OP_COUNT; ++op) {
        printf("%s=%d\\n", op_labels[op], op_fns[op](6, 4));
    }
    return 0;
}`,
      expectedOutput: "add=10\nsub=2\nmul=24",
      hints: [
        "The row needs a backslash continuation to stay inside the macro body.",
        "6 * 4 = 24.",
        "OP_COUNT grows to 3 by itself - that is the payoff."
      ],
      solution: {
        code: `#include <stdio.h>

#define OP_LIST(X) \\
    X(ADD, "add", add) \\
    X(SUB, "sub", sub) \\
    X(MUL, "mul", mul)

#define AS_ENUM(name, label, fn) OP_##name,
#define AS_LABEL(name, label, fn) label,
#define AS_FN(name, label, fn) fn,

enum Op { OP_LIST(AS_ENUM) OP_COUNT };

static const char *const op_labels[] = { OP_LIST(AS_LABEL) };

static inline int add(int a, int b) {
    return a + b;
}

static inline int sub(int a, int b) {
    return a - b;
}

static inline int mul(int a, int b) {
    return a * b;
}

static int (*const op_fns[])(int, int) = { OP_LIST(AS_FN) };

int main(void) {
    for (int op = 0; op < OP_COUNT; ++op) {
        printf("%s=%d\\n", op_labels[op], op_fns[op](6, 4));
    }
    return 0;
}`,
        explanation: "One list row extended the enum, the label table, the dispatch table and OP_COUNT together - the consumer loop needed no change at all, which is the entire argument for generation."
      },
      support: {
        simpler: "Copy the SUB row and edit three fields: name, label, function.",
        example: "X(MUL, \"mul\", mul) \\\\",
        steps: "1. Add the row with its continuation backslash.\n2. Implement mul.\n3. Run: add=10, sub=2, mul=24."
      },
      check: {
        exactOutput: "add=10\nsub=2\nmul=24",
        sourceRequires: [
          { pattern: /X\(MUL, "mul", mul\)/, message: "Add the MUL row to the list." },
          { pattern: /int mul\(int a, int b\)/, message: "Implement the mul helper." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The program must print add=10, sub=2 and mul=24."
      },
      explanation: "Adding a feature by adding one line is the maintainability the whole module chapter was buying."
    }),
    debug("debug-consumer-overrun", "Fix the loop that distrusts its own tables", {
      prompt: "This program prints a third line of garbage or crashes: the consumer loop uses <= OP_COUNT and walks one past the end of both generated tables. The list built two honest tables and a sentinel - fix the loop bound so it prints exactly add=10 and sub=2.",
      instructions: [
        "The tables have exactly OP_COUNT entries, indices 0..OP_COUNT-1.",
        "<= OP_COUNT reads index OP_COUNT - past the end.",
        "One character fixes the whole program; the generation was never wrong."
      ],
      starterCode: `#include <stdio.h>

#define OP_LIST(X) \\
    X(ADD, "add", add) \\
    X(SUB, "sub", sub)

#define AS_ENUM(name, label, fn) OP_##name,
#define AS_LABEL(name, label, fn) label,
#define AS_FN(name, label, fn) fn,

enum Op { OP_LIST(AS_ENUM) OP_COUNT };

static const char *const op_labels[] = { OP_LIST(AS_LABEL) };

static inline int add(int a, int b) {
    return a + b;
}

static inline int sub(int a, int b) {
    return a - b;
}

static int (*const op_fns[])(int, int) = { OP_LIST(AS_FN) };

int main(void) {
    for (int op = 0; op <= OP_COUNT; ++op) {   /* BUG: one past the end */
        printf("%s=%d\\n", op_labels[op], op_fns[op](6, 4));
    }
    return 0;
}`,
      expectedOutput: "add=10\nsub=2",
      hints: [
        "OP_COUNT is a sentinel value, not a valid index - it exists to be compared against.",
        "op < OP_COUNT keeps the loop on real entries.",
        "The garbage line was the consumer's promise to read memory the list never generated."
      ],
      solution: {
        code: `#include <stdio.h>

#define OP_LIST(X) \\
    X(ADD, "add", add) \\
    X(SUB, "sub", sub)

#define AS_ENUM(name, label, fn) OP_##name,
#define AS_LABEL(name, label, fn) label,
#define AS_FN(name, label, fn) fn,

enum Op { OP_LIST(AS_ENUM) OP_COUNT };

static const char *const op_labels[] = { OP_LIST(AS_LABEL) };

static inline int add(int a, int b) {
    return a + b;
}

static inline int sub(int a, int b) {
    return a - b;
}

static int (*const op_fns[])(int, int) = { OP_LIST(AS_FN) };

int main(void) {
    for (int op = 0; op < OP_COUNT; ++op) {
        printf("%s=%d\\n", op_labels[op], op_fns[op](6, 4));
    }
    return 0;
}`,
        explanation: "With the bound corrected, the loop prints exactly the two generated rows - the sentinel does its only job, which is being reached and stopping the loop."
      },
      support: {
        simpler: "A sentinel is a wall, not a shelf: compare against it, never read it.",
        example: "for (int op = 0; op < OP_COUNT; ++op)",
        steps: "1. Change <= to <.\n2. Run.\n3. add=10, sub=2 - nothing else."
      },
      check: {
        exactOutput: "add=10\nsub=2",
        sourceRequires: [
          { pattern: /op < OP_COUNT/, message: "Stop the loop before the sentinel." }
        ],
        sourceForbids: [
          { pattern: /op <= OP_COUNT/, message: "The <= bound is the bug - remove it." }
        ],
        failure: "The program must print exactly add=10 and sub=2."
      },
      explanation: "Generation keeps the tables honest; the consumer keeps the loop honest - both halves are yours."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Hand-syncing tables the list already generates.",
- Helpers as macros where an argument would be evaluated twice.",
- Consumer loops that read the sentinel index.

**Summary**
- One X-macro list can drive enum, labels, dispatch and count.",
- static inline for small helpers; macros for shape, functions for evaluation.",
- The generated sentinel is for comparing, never for reading.",
- Growing the program means growing the list, not the tables."
  `),
    choice("review", "Lesson review", {
      prompt: "What is the strongest argument for driving a program from one X-macro list?",
      options: [
        { value: "no-drift", label: "Structures generated from one source cannot disagree with each other.", feedback: "Correct - drift between parallel tables was the bug this whole chapter attacks." },
        { value: "less-code", label: "The program has fewer lines of C.", feedback: "It has *different* lines - the saving is in edits, not length." },
        { value: "faster", label: "Macro-generated code runs faster.", feedback: "It compiles to the same code; the win is correctness, not speed." }
      ],
      correct: "no-drift",
      explanation: "Hand-maintained parallel structures drift; generated ones cannot - that is the entire contract of the preprocessor chapter."
    })
  ],
  commonMistakes: [
    { mistake: "Hand-editing generated tables instead of the list.", fix: "The list is the single source; grow it there." },
    { mistake: "Consumer loops that include the sentinel index.", fix: "Compare with OP_COUNT, never read it." }
  ],
  summary: [
    "One X-macro list can generate enum, labels, dispatch table and count.",
    "static inline helpers keep evaluation semantics where macros would fail.",
    "The sentinel exists for comparison; reading it is the classic overrun.",
    "New operations are new list rows - not new hand-synced tables."
  ]
};