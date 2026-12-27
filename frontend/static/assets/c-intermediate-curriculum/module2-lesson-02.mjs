// C Intermediate - Module 2, Lesson 2: Unions and Enums
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated C runner
// passes its security review and the owner approves exposing it. Content
// targets C17 and compiles clean with -std=c17 -Wall -Wextra -Werror.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Unions and Enums",
  minutes: 30,
  objectives: [
    "Explain that all union members share one storage, sized by the largest member.",
    "Use an enum to replace magic numbers with named integer constants and predictable values.",
    "Combine an enum tag with a union into a tagged union, and only read the member the tag names.",
    "Diagnose a program that reads whichever union member is not currently active."
  ],
  prerequisites: [
    "C Intermediate Module 2 Lesson 1: structs and whole-struct assignment.",
    "C Basic: int and double types, sizeof, and switch statements."
  ],
  steps: [
    read("hook", "One storage, several views: the union", `
A **union** is a struct whose members do not sit side by side - they all map onto the **same bytes**:

\`\`\`c
union Value {
    int i;
    double d;    /* i and d occupy the same memory */
};

union Value v;
v.i = 42;
printf("%d %zu\\n", v.i, sizeof(v));   /* 42 8 */
\`\`\`

The size of the union is the size of its **largest member** (here double, 8 bytes on this platform), rounded up to that member's alignment. Writing one member replaces the bytes; reading a *different* member afterwards reinterprets those bytes as another type. The C standard calls reading an inactive member implementation-defined - on gcc/x86-64 it shows you the raw bits, but portable code never relies on it. The safe pattern, in the third reading, is to carry a tag that remembers which member is active.
`),
    read("enums", "Enums: names for integer constants", `
An **enum** gives names to a set of related integer constants, so code reads \`KIND_TEXT\` instead of a bare \`2\`:

\`\`\`c
enum Colour { RED, GREEN = 5, BLUE };
/* RED is 0, GREEN is 5, BLUE is 6 - numbering resumes after the explicit value */

enum Kind { KIND_INT, KIND_TEXT };   /* 0 and 1, ready to index a table */
\`\`\`

Rules that surprise people: after an explicit value like \`GREEN = 5\`, the next enumerator continues from there (\`BLUE\` is 6, not 2). Enumerators not given a value count up from the previous one, starting at 0. An enum constant is just an integer constant at compile time - it is not a string, and two enumerators may share a value. The win is readability and refusal to guess: \`item.kind == KIND_TEXT\` instead of \`item.kind == 1\`.
`),
    read("tagged", "The tagged union: tag first, member second", `
Real code pairs the two ideas: a struct holding an enum **tag** beside a union **payload**. The tag records which member was last written, and reads follow the tag:

\`\`\`c
enum Kind { KIND_INT, KIND_TEXT };

struct Item {
    enum Kind kind;
    union {
        int number;
        char text[16];
    } value;
};

struct Item a = { KIND_INT, .value.number = 7 };
if (a.kind == KIND_INT) {
    printf("%d\\n", a.value.number);   /* only the active member is read */
}
\`\`\`

Write the tag and the member together, and read only the member the tag names. That discipline is what makes a union safe to use portably: the storage overlaps, but the logic never looks at the wrong view of it.
`),
    code("guided-union", "One storage, named constants", {
      prompt: "Set v.i to 42 so the program prints the stored int, the enum constant BLUE, and sizeof the union. The output should be: 42 6 8",
      instructions: [
        "Change the assignment so v.i holds 42 before the printf.",
        "Leave the enum and the printf alone - BLUE and sizeof(v) are already computed there.",
        "Run it: the int, the constant and the union's size should all appear."
      ],
      starterCode: `#include <stdio.h>

enum Colour { RED, GREEN = 5, BLUE };

union Value {
    int i;
    double d;
};

int main(void) {
    union Value v;
    v.i = 0;
    /* TODO: store 42 in the active member v.i. */
    printf("%d %d %zu\\n", v.i, BLUE, sizeof(v));
    return 0;
}`,
      expectedOutput: "42 6 8",
      expectedBehaviour: "v.i is 42, BLUE is 6 (numbering continues after GREEN = 5), and sizeof the union is 8 because double is its largest member.",
      hints: [
        "Only the active member matters here: write 42 into v.i, the member that is then read.",
        "Enum numbering resumes after the last explicit value: RED is 0, GREEN is 5, so BLUE is 6.",
        "A union is sized by its largest member - double wins over int, so sizeof(v) is 8."
      ],
      solution: {
        code: `#include <stdio.h>

enum Colour { RED, GREEN = 5, BLUE };

union Value {
    int i;
    double d;
};

int main(void) {
    union Value v;
    v.i = 42;
    printf("%d %d %zu\\n", v.i, BLUE, sizeof(v));
    return 0;
}`,
        explanation: "Writing v.i makes int the active member, so it reads back 42. BLUE continues the enum count after GREEN = 5, giving 6. The union is as large as its largest member, double: 8 bytes. Output: 42 6 8."
      },
      support: {
        simpler: "Union members share bytes; the enum name is just a number with a label.",
        example: `enum Fruit { APPLE, PEAR = 10, PLUM };   /* APPLE 0, PEAR 10, PLUM 11 */
union Small { char c; int i; };        /* sizeof is 4: int is the largest member */`,
        steps: "1. Set v.i = 42;\n2. Leave BLUE and sizeof(v) to the existing printf.\n3. Run: the console shows 42 6 8."
      },
      check: {
        exactOutput: "42 6 8",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /v\.i\s*=\s*42\s*;/, message: "Store 42 in the active member v.i." },
          { pattern: /sizeof\(v\)/, message: "Print sizeof(v) - the union takes its largest member's size." }
        ],
        sourceForbids: [],
        failure: "v.i must hold 42, BLUE must be the enum constant, and sizeof(v) must be printed; the output is 42 6 8."
      },
      explanation: "One assignment chooses the active view of the shared storage; the enum supplies the named value 6; the union's size follows its largest member."
    }),
    code("independent-tagged", "Read the member the tag names", {
      prompt: "Complete describe so it switches on item.kind: for KIND_INT print num=<number>, for KIND_TEXT print text=<text>. The program should print: num=7 on the first line and text=hi on the second.",
      instructions: [
        "Switch on item.kind inside describe; do not change main or the Item layout.",
        "In the KIND_INT case, print item.value.number; in the KIND_TEXT case, print item.value.text.",
        "Each case prints exactly one line ending with a newline."
      ],
      starterCode: `#include <stdio.h>
#include <string.h>

enum Kind { KIND_INT, KIND_TEXT };

struct Item {
    enum Kind kind;
    union {
        int number;
        char text[16];
    } value;
};

static void describe(struct Item item) {
    (void)item;
    /* TODO: switch on item.kind and print for the active member. */
}

int main(void) {
    struct Item a = { KIND_INT, .value.number = 7 };
    struct Item b = { KIND_TEXT, .value.text = "hi" };
    describe(a);
    describe(b);
    return 0;
}`,
      expectedOutput: "num=7\ntext=hi",
      expectedBehaviour: "describe follows the tag: the int item prints num=7 and the text item prints text=hi, each on its own line.",
      hints: [
        "The tag decides: switch (item.kind) with a case per enumerator.",
        "Read only the member the case names: item.value.number for KIND_INT, item.value.text for KIND_TEXT.",
        "printf(\"num=%d\\n\", ...) and printf(\"text=%s\\n\", ...) produce the two lines."
      ],
      solution: {
        code: `#include <stdio.h>
#include <string.h>

enum Kind { KIND_INT, KIND_TEXT };

struct Item {
    enum Kind kind;
    union {
        int number;
        char text[16];
    } value;
};

static void describe(struct Item item) {
    switch (item.kind) {
        case KIND_INT:
            printf("num=%d\\n", item.value.number);
            break;
        case KIND_TEXT:
            printf("text=%s\\n", item.value.text);
            break;
    }
}

int main(void) {
    struct Item a = { KIND_INT, .value.number = 7 };
    struct Item b = { KIND_TEXT, .value.text = "hi" };
    describe(a);
    describe(b);
    return 0;
}`,
        explanation: "The switch reads the tag first, then touches only the active member of the union: number for KIND_INT, text for KIND_TEXT. Output: num=7 then text=hi."
      },
      support: {
        simpler: "Tag tells you the shape. Then read exactly that shape - nothing else.",
        example: `if (item.kind == KIND_INT) {
    printf("%d\\n", item.value.number);
} else {
    printf("%s\\n", item.value.text);
}`,
        steps: "1. Open switch (item.kind) in describe.\n2. KIND_INT prints the number, KIND_TEXT prints the text.\n3. Run: the console shows num=7 and text=hi."
      },
      check: {
        exactOutput: "num=7\ntext=hi",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /item\.kind/, message: "Branch on item.kind, the tag." },
          { pattern: /item\.value\.number/, message: "Read item.value.number for the int case." },
          { pattern: /item\.value\.text/, message: "Read item.value.text for the text case." }
        ],
        sourceForbids: [],
        failure: "describe must switch on the tag and read only the active member; the output is num=7 then text=hi."
      },
      explanation: "A tagged union is safe when the tag and the payload are always read together: the enum chooses which view of the shared storage is meaningful."
    }),
    debug("debug-inactive", "Fix the read of the inactive member", {
      prompt: "The program stores 0.1 in the double member but prints v.i, producing a meaningless integer instead of the stored value. The output should be: 0.100000",
      instructions: [
        "Notice which member was written last: v.d. That makes double the active member.",
        "Change the printf to read v.d with %f instead of v.i with %d.",
        "Do not change the stored value."
      ],
      starterCode: `#include <stdio.h>

union Value {
    int i;
    double d;
};

int main(void) {
    union Value v;
    v.d = 0.1;
    printf("%d\\n", v.i);
    return 0;
}`,
      expectedOutput: "0.100000",
      expectedBehaviour: "The printf reads the active double member, printing 0.100000.",
      hints: [
        "The last write decides the active member: v.d = 0.1 made double active.",
        "Reading v.i reinterprets the double's bytes as an int - the garbage negative number.",
        "Match the format to the active member: %f for v.d."
      ],
      solution: {
        code: `#include <stdio.h>

union Value {
    int i;
    double d;
};

int main(void) {
    union Value v;
    v.d = 0.1;
    printf("%f\\n", v.d);
    return 0;
}`,
        explanation: "v.d was the last member written, so double is active. Printing v.i reinterpreted those bytes as an int; printing v.d with %f reads the stored value. Output: 0.100000."
      },
      support: {
        simpler: "Write and read must agree on the member. The code wrote d and read i.",
        steps: "1. Change %d to %f in the printf.\n2. Change v.i to v.d.\n3. Run: the console shows 0.100000."
      },
      check: {
        exactOutput: "0.100000",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /%f.*v\.d/, message: "Print the active double member v.d with %f." }
        ],
        sourceForbids: [
          { pattern: /%d.*v\.i/, message: "Remove the inactive-member read of v.i." }
        ],
        failure: "The printf must read the active member v.d as a double; the output is 0.100000."
      },
      explanation: "In a union, only the most recently written member has a defined value. Reading another member reinterprets its bytes - portable code tracks the active member with a tag."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Expecting BLUE to be 2 after GREEN = 5: numbering continues from the explicit value, so BLUE is 6.
- Reading whichever union member was not written last and trusting the reinterpreted bytes.
- Expecting a union's size to be the sum of its members - it is the largest member, plus alignment padding.
- Treating enum constants as strings or as a runtime-checked type - they are plain integer constants.

**Summary**

- Union members overlap: one storage, size of the largest member, last write is the active view.
- Enums name integer constants with predictable numbering, resuming after explicit values.
- A tagged union (enum tag + union payload) is the portable way to use overlapping storage.
- Always read the member your tag says is active.
`),
    choice("review", "Lesson review", {
      prompt: "Which statement about a union is correct?",
      options: [
        { value: "shared", label: "All members share the same storage, and the union is sized by its largest member.", feedback: "Correct - that is the defining property of a union." },
        { value: "sum", label: "Each member gets its own storage, so the size is the sum of the member sizes.", feedback: "That describes a struct. Union members overlap on one storage." },
        { value: "names", label: "Members are stored one after another in declaration order.", feedback: "Sequential storage is a struct. In a union every member starts at the same address." },
        { value: "strings", label: "Enum constants are stored as strings at runtime.", feedback: "Enumerators are integer constants known at compile time, not strings." }
      ],
      correct: "shared",
      explanation: "A union overlays all members on one storage sized by the largest member; the member last written is the active one."
    })
  ],
  commonMistakes: [
    { mistake: "Expecting BLUE = 2 after GREEN = 5", fix: "Numbering resumes after the explicit value: BLUE is 6." },
    { mistake: "Reading the inactive union member", fix: "Track the active member with an enum tag and read only what the tag names." },
    { mistake: "Believing union size is the sum of its members", fix: "Size is the largest member (with alignment padding), because the storage overlaps." }
  ],
  summary: [
    "Union members share one storage; size follows the largest member.",
    "Enums are named integer constants; numbering resumes after explicit values.",
    "Tagged unions - enum tag plus union payload - make overlap safe and portable.",
    "Write tag and member together; read only the active member."
  ]
};