// C Basic - Module 2, Lesson 4: Pointers and Arrays
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// execution of C steps stays gated on the approved C runner. Content is C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Pointers and Arrays",
  minutes: 32,
  objectives: [
    "State the decay rule: an array name used as a value becomes a pointer to its first element.",
    "Rewrite arr[i] as *(arr + i) and explain why the two forms are identical.",
    "Walk an array with a pointer, stopping at the one-past-the-end pointer without dereferencing it.",
    "Count elements between two pointers in one array using pointer subtraction."
  ],
  prerequisites: [
    "Module 2 Lesson 1 (Arrays) and Lesson 3 (Pointers): &, *, indexing and loops."
  ],
  steps: [
    read("hook", "The decay rule: an array name is a pointer to its first element", `
Passing an array to a function, or storing it in a pointer, uses a shortcut called **decay**: the array name converts to a pointer to its first element.

\`\`\`c
int scores[] = {90, 80, 70, 85};

int *p = scores;        /* same as int *p = &scores[0]; */
printf("%d\\n", *p);      /* 90 : the first element */
\`\`\`

- \`scores\` in this context already means **&scores[0]**. No \`&\` is needed, and writing \`&scores\` would give the address of the whole array (a different type, even though it starts at the same address).
- Decay happens in most expressions. Two places it does **not**: \`sizeof(scores)\` measures the whole array, and \`&scores\` keeps the array type. \`sizeof(scores) / sizeof(scores[0])\` is therefore the reliable way to count elements.

This one rule is why functions can receive arrays through a pointer parameter: the caller decays the array, the callee gets a pointer to element 0.
`),
    read("pattern", "arr[i] is *(arr + i): indexing is pointer arithmetic", `
Subscripting is defined in terms of pointers, so the two spellings are not merely similar - they are the same operation:

\`\`\`c
scores[2]        /* the third element */
*(scores + 2)    /* exactly the same value */
scores + 2       /* the address of the third element: &scores[2] */
\`\`\`

Pointer arithmetic is **scaled by the element type**. For an \`int *\`, adding 2 advances past two \`int\` elements (8 bytes where an int is 4 bytes), not two bytes. For a \`char *\`, adding 2 advances two \`char\` elements. The compiler multiplies by \`sizeof\` the pointed-to type for you.

Three moves cover most array walking:

- \`p + 2\` peeks two elements ahead; \`p\` itself does not move.
- \`p++\` moves \`p\` to the next element.
- \`p - q\` (both in the same array) counts the elements between them: for \`int *end = scores + 4;\`, \`end - scores\` is 4.
`),
    read("apply", "Walking an array with a pointer - and the one-past-the-end rule", `
The walking loop mirrors the index loop, with the end pointer playing the role of the size:

\`\`\`c
int total = 0;
for (int *p = scores; p < scores + 4; p++) {
    total += *p;
}
\`\`\`

The pointer \`scores + 4\` is the **one-past-the-end** pointer. Forming it and comparing against it are legal and essential; **dereferencing it is not**, because no element lives there. This is the pointer form of \`i < size\`: the \`<\` bound is what keeps every dereference inside the array.

Two walking warnings:

1. **Count your increments.** \`*p++\` prints the current element and then advances. Using it inside a loop that also does \`p++\` in the header skips every second element - the debug step is exactly this bug.
2. **Stay in one array.** Pointer subtraction and ordering comparisons are only meaningful for pointers into the same array. Subtracting pointers of unrelated objects is undefined behaviour.
`),
    code("guided-sum-pointer", "Guided practice: sum with a walking pointer", {
      prompt: "Print each value in nums {5, 10, 15, 20} on its own line by walking a pointer p, then print Sum: 50. Start p at nums and stop before nums + 4.",
      instructions: [
        "Declare int *p = nums; (decay: p starts at the first element).",
        "Loop while p < nums + 4, printing *p and adding *p to total.",
        "Advance p once per trip, then print the Sum line."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int nums[] = {5, 10, 15, 20};
    int total = 0;

    /* TODO: walk nums with a pointer p, print each *p and sum them. */

    return 0;
}`,
      expectedOutput: "5\n10\n15\n20\nSum: 50",
      expectedBehaviour: "The program prints 5, 10, 15, 20 on separate lines, then Sum: 50.",
      hints: [
        "int *p = nums; needs no &: the array decays to &nums[0].",
        "The end pointer nums + 4 is compared with <, never dereferenced.",
        "p++ in the for header advances exactly once per element."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int nums[] = {5, 10, 15, 20};
    int total = 0;

    for (int *p = nums; p < nums + 4; p++) {
        printf("%d\\n", *p);
        total += *p;
    }
    printf("Sum: %d\\n", total);

    return 0;
}`,
        explanation: "p starts at &nums[0] by decay, visits each element once while p < nums + 4, and the accumulator gathers 5 + 10 + 15 + 20 = 50. The end pointer is only compared, never dereferenced."
      },
      support: {
        simpler: "Instead of an index i, p itself moves from element to element. *p is the current element, p++ steps to the next.",
        example: "p = nums points at 5. *p is 5. After p++, *p is 10.",
        steps: "1. Write for (int *p = nums; p < nums + 4; p++).\n2. Inside, print *p and do total += *p;\n3. Print Sum: and total after the loop.\n4. Run: 5, 10, 15, 20, Sum: 50."
      },
      check: {
        exactOutput: "5\n10\n15\n20\nSum: 50",
        sourceRequires: [
          { pattern: /int\s*\*\s*p\s*=\s*nums/, message: "Start the walker at the first element: int *p = nums;" },
          { pattern: /p\s*<\s*nums\s*\+\s*4/, message: "Stop at the one-past-the-end pointer: p < nums + 4." },
          { pattern: /total\s*\+=\s*\*p/, message: "Add the pointed-to value: total += *p;" }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be 5, 10, 15, 20 on separate lines, then Sum: 50."
      },
      explanation: "Decay gives p the first element for free, pointer arithmetic steps it element by element, and the one-past-the-end bound keeps every dereference valid."
    }),
    code("independent-reverse", "Independent practice: walk backwards", {
      prompt: "Print the values in nums {3, 8, 14, 21} in reverse order, one per line: 21, 14, 8, 3. Start a pointer at the last element and walk it backwards to nums.",
      instructions: [
        "Set int *p = nums + 3; so p points at the last element.",
        "While p >= nums, print *p and then do p--.",
        "Stop at nums itself; do not step before the first element."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int nums[] = {3, 8, 14, 21};

    /* TODO: start p at the last element and print backwards to nums[0]. */

    return 0;
}`,
      expectedOutput: "21\n14\n8\n3",
      expectedBehaviour: "The program prints 21, 14, 8, 3 on separate lines.",
      hints: [
        "The last element is *(nums + 3), so p starts as nums + 3.",
        "The condition p >= nums includes the first element but excludes anything before it.",
        "Print first, then step p--, so the element under p is shown before moving."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int nums[] = {3, 8, 14, 21};
    int *p = nums + 3;

    while (p >= nums) {
        printf("%d\\n", *p);
        p--;
    }

    return 0;
}`,
        explanation: "p starts on 21 and p-- steps it 14, 8, 3. p >= nums lets the loop print the first element, then p-- steps to one before nums[0] - a pointer formed but never dereferenced, so the loop stops safely."
      },
      support: {
        simpler: "Walking backwards is walking forwards with the steps reversed: start at the far end, print, step down, stop at the start pointer.",
        steps: "1. int *p = nums + 3;\n2. while (p >= nums) { print *p; p--; }\n3. Run: 21, 14, 8, 3."
      },
      check: {
        exactOutput: "21\n14\n8\n3",
        sourceRequires: [
          { pattern: /int\s*\*\s*p\s*=\s*nums\s*\+\s*3/, message: "Start at the last element: int *p = nums + 3;" },
          { pattern: /p\s*>=\s*nums/, message: "Continue while p >= nums so the first element is included." },
          { pattern: /p--/, message: "Step the pointer backwards with p-- after printing." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be 21, 14, 8, 3 each on its own line."
      },
      explanation: "Starting at nums + 3 and decrementing to nums visits every element in reverse, with the loop condition guarding the first element."
    }),
    debug("debug-double-step", "Debug: every second element is skipped", {
      prompt: "This program should print Sum: 30 for nums {4, 9, 6, 11}, but it prints Sum: 10. The loop steps the pointer twice per trip - remove the extra step.",
      instructions: [
        "Trace p's value at the top and bottom of the first two trips.",
        "List which elements get added before the loop exits.",
        "Delete the duplicate step, leaving exactly one advance per trip."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int nums[] = {4, 9, 6, 11};
    int total = 0;

    for (int *p = nums; p < nums + 4; p++) {
        total += *p;
        p++;
    }
    printf("Sum: %d\\n", total);

    return 0;
}`,
      expectedOutput: "Sum: 30",
      expectedBehaviour: "The program prints Sum: 30, the sum of all four elements.",
      hints: [
        "p++ appears twice per trip: once in the loop body, once in the header.",
        "Only indexes 0 and 2 (values 4 and 6) are ever added: 4 + 6 = 10.",
        "One advance per trip is enough; delete the p++ inside the body."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int nums[] = {4, 9, 6, 11};
    int total = 0;

    for (int *p = nums; p < nums + 4; p++) {
        total += *p;
    }
    printf("Sum: %d\\n", total);

    return 0;
}`,
        explanation: "With p++ inside the body and p++ in the header, p jumped two elements per trip and only 4 and 6 were summed. Removing the inner p++ visits all four elements: 4 + 9 + 6 + 11 = 30."
      },
      support: {
        simpler: "A for loop already steps once per trip. A second step inside the body makes every trip stride over an element.",
        steps: "1. Trace trip 1: add 4, p++ (body), p++ (header) - now at 6.\n2. Trip 2 adds 6 and lands past the end.\n3. Delete the inner p++;.\n4. Run: Sum: 30."
      },
      check: {
        exactOutput: "Sum: 30",
        sourceRequires: [
          { pattern: /p\s*<\s*nums\s*\+\s*4/, message: "Keep the one-past-the-end bound p < nums + 4." },
          { pattern: /total\s*\+=\s*\*p/, message: "Keep summing the pointed-to values." }
        ],
        sourceForbids: [
          { pattern: /total\s*\+=\s*\*p;\s*p\+\+;/, message: "Do not advance p again inside the loop body; one step per trip." }
        ],
        failure: "The output should be Sum: 30, summing all four elements exactly once."
      },
      explanation: "Double-stepping is the pointer form of an index loop that adds 2 to i. Exactly one advance per trip visits each element once."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Dereferencing the one-past-the-end pointer such as \`nums + 4\` for a four-element array; form it and compare with it, never read through it.
- Advancing the pointer twice per trip (body and header), skipping every second element.
- Adding byte counts to a pointer; \`p + 2\` already means two elements because arithmetic scales by the element type.
- Writing \`&scores\` when the decayed \`scores\` (pointer to element 0) was meant.
- Subtracting pointers from different arrays; pointer arithmetic is only defined inside one array.

**Summary**

- An array name decays to \`&arr[0]\`; \`sizeof\` is the exception that sees the whole array.
- \`arr[i]\` and \`*(arr + i)\` are the same dereference, scaled by element size.
- Walk with \`p < arr + size\`, step once per element, and never dereference one-past-the-end.
`),
    choice("review", "Lesson review", {
      prompt: "For int scores[] = {10, 20, 30, 40}; which expression has the same value as scores[2]?",
      options: [
        { value: "derefplus", label: "*(scores + 2)", feedback: "Correct. Subscripting is defined as *(scores + 2): move two elements, then dereference." },
        { value: "firstplus", label: "*scores + 2", feedback: "That dereferences first (10) and then adds 2, giving 12 - a different value." },
        { value: "ptrplus", label: "scores + 2", feedback: "That is the address of the third element, not its value; it needs a * to read 30." },
        { value: "addr", label: "&scores[2] + 2", feedback: "That moves two elements past the third element's address; it is an address, and beyond the value asked for." }
      ],
      correct: "derefplus",
      explanation: "scores[2] is shorthand for *(scores + 2). The pointer arithmetic scales by sizeof(int), landing on the third element before dereferencing."
    })
  ],
  commonMistakes: [
    { mistake: "Dereferencing the one-past-the-end pointer arr + size", fix: "Compare against arr + size with <; only dereference pointers strictly inside the array." },
    { mistake: "Stepping the pointer in both the loop body and the header", fix: "Advance exactly once per trip - either p++ in the header or *p++ style in the body, never both." },
    { mistake: "Expecting p + 2 to move two bytes", fix: "Pointer arithmetic scales by the element type: int *p + 2 moves past two ints." },
    { mistake: "Confusing &scores with the decayed scores", fix: "scores decays to &scores[0]; &scores is the address of the whole array, a different type." }
  ],
  summary: [
    "Array decay: scores in an expression means &scores[0], except under sizeof and &.",
    "arr[i] is *(arr + i); arithmetic scales by the element type.",
    "Walk while p < arr + size and never dereference the one-past-the-end pointer."
  ]
};