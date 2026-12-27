// C Intermediate - Module 1, Lesson 4: Arrays and Pointer Arithmetic
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Arrays and Pointer Arithmetic",
  minutes: 25,
  objectives: [
    "Explain array-to-pointer decay.",
    "Traverse an array with a pointer and p + i.",
    "Compute distances with pointer subtraction.",
    "Diagnose an off-by-one pointer walk from its output."
  ],
  prerequisites: [
    "C Intermediate Module 1 Lesson 3: pointers as references."
  ],
  steps: [
    read("hook", "An array name mostly is a pointer", `
An array is a contiguous block of same-typed elements. In almost every expression, its name **decays** to a pointer to its first element:

\`\`\`c
int data[5] = {2, 4, 6, 8, 10};
int *p = data;          /* same as &data[0] */

printf("%d\n", *p);     /* 2 - the first element */
\`\`\`

Decay is why arrays hand off to functions as pointers (the length never travels with them - which is why every array function in C takes an \`n\` too). Two places keep array-ness: \`sizeof data\` (the whole block) and \`&data\` (pointer to the array type). Everywhere else: it is a pointer.
`),
    read("walk", "p + i moves in elements, not bytes", `
Pointer arithmetic is scaled by the pointed-to type:

\`\`\`c
int data[5] = {2, 4, 6, 8, 10};
int *p = data;

printf("%d\n", *(p + 2));   /* 6 - two ints forward */
printf("%d\n", p[2]);       /* 6 - identical: [] is pointer arithmetic */
\`\`\`

\`p + 1\` advances by \`sizeof(int)\` bytes under the hood, but you think in **elements**. And the bracket syntax is defined in terms of pointers: \`data[i]\` means \`*(data + i)\` - which is why \`2[data]\` also compiles (harmless party trick, never write it).

The classic traversal uses the scaled arithmetic directly:

\`\`\`c
for (int *p = data; p < data + 5; p++) {
    printf("%d\n", *p);
}
\`\`\`

\`data + 5\` is one-past-the-end: legal to *compute and compare*, illegal to *dereference* - the loop stops exactly there.
`),
    read("distance", "Pointer subtraction measures elements", `
Subtracting two pointers into the same array yields the count of elements between them:

\`\`\`c
int data[5] = {2, 4, 6, 8, 10};
int *first = data;
int *last  = data + 4;

printf("%td\n", last - first);   /* 4 elements between them */
\`\`\`

This is the idiom behind size-out-parameters and half-open ranges: \`begin\` and \`end\` pointers where \`end\` is one past the last element - \`end - begin\` is the length. Comparing or subtracting pointers into *different* arrays is undefined; the rule only means something within one block.
`),
    code("guided-sum", "Sum by walking a pointer", {
      prompt: "Sum the array by walking a pointer from data to one-past-the-end. The program prints 30.",
      instructions: [
        "Start a pointer at data, stop at data + 5.",
        "Add *p to total each step.",
        "Advance with p++ - one element per step."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int data[5] = {2, 4, 6, 8, 10};
    int total = 0;
    /* Walk a pointer from data to data + 5, adding each element. */
    printf("%d\\n", total);
    return 0;
}`,
      expectedOutput: "30",
      expectedBehaviour: "The pointer visits all five elements; their sum is 30.",
      hints: [
        "for (int *p = data; p < data + 5; p++)",
        "total += *p;",
        "data + 5 is one past the end - the loop must stop there, not dereference it."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int data[5] = {2, 4, 6, 8, 10};
    int total = 0;
    for (int *p = data; p < data + 5; p++) {
        total += *p;
    }
    printf("%d\\n", total);
    return 0;
}`,
        explanation: "p steps element by element; the one-past-the-end address ends the loop before any invalid dereference."
      },
      support: {
        simpler: "A pointer walk: start, keep going while in range, step one element.",
        example: `int *p = data;
p++;        /* now data[1] */
printf("%d\\n", *p);   /* 4 */`,
        steps: "1. Write the pointer loop.\n2. Add *p inside.\n3. Run: 30."
      },
      check: {
        exactOutput: "30",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /int\s*\*\s*\w+\s*=\s*data/, message: "Start the walk at data." },
          { pattern: /data\s*\+\s*5/, message: "Stop at data + 5 (one past the end)." },
          { pattern: /total\s*\+=\s*\*\s*\w+/, message: "Add *p to the total." }
        ],
        sourceForbids: [],
        failure: "The pointer must visit every element: the sum is 30."
      },
      explanation: "The pointer walk is the raw form underneath every array loop you have written."
    }),
    code("independent-distance", "How far between two pointers", {
      prompt: "Print the number of elements between a pointer to data[1] and one to data[4]. The program prints 3.",
      instructions: [
        "int *from = &data[1]; int *to = &data[4];",
        "Print to - with %td - the difference to - from.",
        "No loop needed - subtraction is the answer."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int data[5] = {2, 4, 6, 8, 10};
    /* 1) from -> &data[1], to -> &data[4].
       2) Print to - from. */
    return 0;
}`,
      expectedOutput: "3",
      expectedBehaviour: "Pointer subtraction yields the element count between the two addresses.",
      hints: [
        "The addresses: &data[1] and &data[4].",
        "printf(\"%td\\\\n\", to - from);",
        "Elements between index 1 and index 4: 3."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int data[5] = {2, 4, 6, 8, 10};
    int *from = &data[1];
    int *to = &data[4];
    printf("%td\\n", to - from);
    return 0;
}`,
        explanation: "Subtraction is scaled by the element size: 3 ints apart, printed as 3 - not bytes."
      },
      support: {
        simpler: "Pointer difference = element count, not byte count.",
        example: `int *start = data;
int *end = data + 5;
printf("%td\\n", end - start);   /* 5 */`,
        steps: "1. Create both pointers.\n2. Print the difference.\n3. Run: 3."
      },
      check: {
        exactOutput: "3",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /&\s*data\s*\[\s*1\s*\]/, message: "Point from at &data[1]." },
          { pattern: /&\s*data\s*\[\s*4\s*\]/, message: "Point to at &data[4]." },
          { pattern: /to\s*-\s*from/, message: "Print the pointer difference." }
        ],
        sourceForbids: [],
        failure: "The element distance must print: 3."
      },
      explanation: "Half-open ranges and size computations all run on this one operation."
    }),
    debug("debug-past-end", "The walk that read one too many", {
      prompt: "This program should print five elements, but a sixth garbage value appears: the loop dereferences the one-past-the-end address. Fix the loop's stopping condition.",
      instructions: [
        "Count the printed lines - one extra came from somewhere.",
        "p <= data + 5 lets p dereference the one-past-the-end address.",
        "Stop the loop BEFORE that address: p < data + 5."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int data[5] = {2, 4, 6, 8, 10};
    for (int *p = data; p <= data + 5; p++) {
        printf("%d\\n", *p);
    }
    return 0;
}`,
      expectedOutput: "2\n4\n6\n8\n10",
      expectedBehaviour: "Exactly the five elements print - nothing more.",
      hints: [
        "data + 5 is one past the end: comparing is legal, dereferencing is not.",
        "p <= data + 5 lets the sixth iteration run - and read garbage.",
        "The idiom is p < data + 5: five elements, boundary at the legal address."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int data[5] = {2, 4, 6, 8, 10};
    for (int *p = data; p < data + 5; p++) {
        printf("%d\\n", *p);
    }
    return 0;
}`,
        explanation: "The half-open condition p < data + 5 visits exactly the five real elements and stops at the one-past-the-end address - legal to compare, never dereferenced."
      },
      support: {
        simpler: "Half-open ranges: [begin, end) where end is one past the last element.",
        example: `for (int *p = begin; p < end; p++) { ... }`,
        steps: "1. Rewrite the condition as p < data + 5.\n2. Run: exactly five lines."
      },
      check: {
        exactOutput: "2\n4\n6\n8\n10",
        sourceRequires: [
          { pattern: /p\s*<\s*data\s*\+\s*5/, message: "Use the half-open form: p < data + 5." }
        ],
        sourceForbids: [
          { pattern: /p\s*<=\s*data\s*\+\s*5/, message: "p <= data + 5 dereferences one-past-the-end - use p < data + 5." }
        ],
        failure: "Exactly five elements, no garbage sixth line."
      },
      explanation: "The one-past-the-end pointer is legal to compare and never legal to dereference - half-open loops make that boundary load-bearing."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Dereferencing the one-past-the-end pointer - legal to compute, illegal to read.
- Assuming pointer arithmetic counts bytes - it counts elements, scaled by the type.
- Subtracting or comparing pointers into different arrays - undefined.
- Forgetting that decay loses the length: array parameters always need an \`n\` alongside.

**Summary**

- Array names decay to pointers to their first element in almost all expressions.
- \`p + i\` and \`p[i]\` move and index in elements; \`[]\` is defined as pointer arithmetic.
- Pointer subtraction measures the element gap; one-past-the-end ends half-open loops.
- Length never travels with an array - it is a separate value, always.
`),
    choice("review", "Lesson review", {
      prompt: "Given int data[4]; which expression is illegal to evaluate (not just to dereference)?",
      options: [
        { value: "deref", label: "*(data + 4)", feedback: "Correct - data + 4 is one past the end; comparing is fine, dereferencing is undefined." },
        { value: "cmp", label: "data + 4", feedback: "Computing the one-past-the-end address is explicitly legal." },
        { value: "sub", label: "(data + 4) - data", feedback: "Subtraction within the array (including its one-past-the-end) is defined: 4." },
        { value: "idx", label: "data[3]", feedback: "The last element - perfectly legal." }
      ],
      correct: "deref",
      explanation: "The one-past-the-end pointer exists to be a boundary; only dereferencing it crosses the line."
    })
  ],
  commonMistakes: [
    { mistake: "Dereferencing one-past-the-end", fix: "Half-open loops: p < end stops before the illegal dereference." },
    { mistake: "Thinking p + 1 is one byte", fix: "It is one element - the type scales the step." },
    { mistake: "Cross-array pointer math", fix: "Compare and subtract only within one array." }
  ],
  summary: [
    "Array names decay to &array[0].",
    "Pointer arithmetic is element-scaled; [] is *(p + i).",
    "Subtraction yields element counts.",
    "One-past-the-end: compare yes, dereference no."
  ]
};