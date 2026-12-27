// C Basic - Module 2, Lesson 3: Pointers
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// execution of C steps stays gated on the approved C runner. Content is C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Pointers",
  minutes: 32,
  objectives: [
    "Take a variable's address with & and store it in a pointer variable.",
    "Read and write the pointed-to value by dereferencing with *.",
    "Explain the difference between the pointer (p) and the value it points to (*p).",
    "Tell reseating a pointer (p = &other) apart from changing its value (*p = ...)."
  ],
  prerequisites: [
    "Module 1: variables, assignment and printf format specifiers.",
    "Module 2 Lesson 1 (Arrays): elements live side by side in memory."
  ],
  steps: [
    read("hook", "Every variable lives at an address", `
When a variable is created, the computer reserves a memory location for it and that location has a number: its **address**. The \`&\` operator ("address-of") produces it:

\`\`\`c
int score = 72;
printf("%p\\n", (void *)&score);   /* the address of score, shown as %p */
\`\`\`

A **pointer variable** is a variable whose value is an address. Declaring \`int *p\` means "p is a pointer to an int", and the usual way to fill it is with \`&\`:

\`\`\`c
int score = 72;
int *p = &score;    /* p now holds the address of score */
printf("%p\\n", (void *)p);
\`\`\`

\`\`\`text
score: [ 72 ] at some address, say 0x...1000
p:     [ 0x...1000 ]     (the same address)
\`\`\`

Addresses differ between runs and machines, so programs print them to inspect them, never to compare them against a fixed expected value. The \`(void *)\` cast is how you pass a pointer to \`%p\` cleanly.
`),
    read("pattern", "Dereferencing: reading and writing through *", `
The \`* \` operator on a pointer ("value at address") reaches the variable it points to. Writing through it changes that variable itself:

\`\`\`c
int score = 72;
int *p = &score;

printf("%d\\n", *p);   /* 72 : read through p */
*p = 95;               /* write through p: score itself becomes 95 */
printf("%d\\n", score);/* 95 */
\`\`\`

Keep the two names straight:

| Expression | Meaning |
|---|---|
| \`p\` | the address stored in the pointer |
| \`&score\` | the same address, produced by \`&\` |
| \`*p\` | the value at that address - which is \`score\` |

So \`*p += 8;\` adds 8 to \`score\` without ever naming \`score\` again. That is the whole point of a pointer: code holding \`p\` can work with the variable \`p\` points to, whichever variable that is.
`),
    read("apply", "Pointer discipline: initialise, and know what you point at", `
Pointers are powerful precisely because they can reach any variable, so they need three habits from day one:

1. **Initialise the pointer when you declare it** whenever you can: \`int *p = &score;\`. A bare \`int *p;\` holds no meaningful address yet. Dereferencing it (\`*p\`) reads or writes a random location - a crash at best, silent corruption at worst.
2. **Match the type.** An \`int *\` points to \`int\` values. Writing \`int *p, q;\` makes \`p\` a pointer but \`q\` a plain \`int\` - the \`*\` belongs to the declared name, so write \`int *p, *q;\` for two pointers.
3. **\`NULL\` means "points to nothing".** Checking \`if (p != NULL)\` before using \`p\` is the standard guard when a pointer might not have been set. Dereferencing \`NULL\` is a crash, never a value.

One distinction prevents most beginner bugs: \`p = &other;\` **reseats** the pointer so it points at a different variable, while \`*p = 95;\` keeps the target and **changes the value** there. The debug step below is built on exactly this trap.
`),
    code("guided-change", "Guided practice: change a value through a pointer", {
      prompt: "score starts at 72 and p points at it. Increase the value through the pointer so score becomes 80, then print score.",
      instructions: [
        "Declare p as a pointer to score using &score.",
        "Add 8 to the value through the pointer with *p += 8;",
        "Print score itself (not p) after the change."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int score = 72;

    /* TODO: make p point at score, add 8 through p, then print score. */

    return 0;
}`,
      expectedOutput: "80",
      expectedBehaviour: "The program prints 80: the write through *p changed score itself.",
      hints: [
        "The declaration is int *p = &score;",
        "Writing *p += 8; changes the value at the address in p.",
        "Printing p would show an address; print score to show the new value."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int score = 72;
    int *p = &score;

    *p += 8;
    printf("%d\\n", score);

    return 0;
}`,
        explanation: "p holds &score, so *p is score. *p += 8 stores 80 back into score, and printing score shows 80 even though score was never named again after p was set."
      },
      support: {
        simpler: "*p means 'the value p points to'. Since p points at score, *p and score are two names for the same storage.",
        example: "int x = 10; int *q = &x; *q = 25;  /* now x is 25 */",
        steps: "1. Write int *p = &score;\n2. Write *p += 8;\n3. Print score with %d.\n4. Run: 80."
      },
      check: {
        exactOutput: "80",
        sourceRequires: [
          { pattern: /int\s*\*\s*p\s*=\s*&score/, message: "Point p at score: int *p = &score;" },
          { pattern: /\*p\s*(\+=|=)/, message: "Change the pointed-to value through *p (for example *p += 8;)." },
          { pattern: /printf\s*\(\s*"%d\\n"\s*,\s*score\s*\)/, message: "Print score itself, not the pointer p." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be exactly 80."
      },
      explanation: "Dereferencing is not copying: *p += 8 writes back through the address, so score gains the 8."
    }),
    code("independent-swap", "Independent practice: swap two values through pointers", {
      prompt: "a starts at 15 and b at 30, with pa pointing at a and pb at b. Swap their values using the pointers only, then print a = 30 and b = 15 on separate lines.",
      instructions: [
        "Save *pa in temp before overwriting anything.",
        "Copy *pb into *pa, then copy temp into *pb.",
        "Print a and b after the swap using %d."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int a = 15;
    int b = 30;
    int *pa = &a;
    int *pb = &b;
    int temp;

    /* TODO: swap the values through pa and pb, then print a and b. */

    return 0;
}`,
      expectedOutput: "a = 30\nb = 15",
      expectedBehaviour: "The program prints a = 30 on the first line and b = 15 on the second.",
      hints: [
        "Without temp, the first copy destroys the only copy of a's value.",
        "Work with *pa and *pb, not with a and b directly.",
        "Order: temp = *pa; then *pa = *pb; then *pb = temp;"
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int a = 15;
    int b = 30;
    int *pa = &a;
    int *pb = &b;
    int temp;

    temp = *pa;
    *pa = *pb;
    *pb = temp;

    printf("a = %d\\n", a);
    printf("b = %d\\n", b);

    return 0;
}`,
        explanation: "temp saves 15, *pa = *pb writes 30 into a, and *pb = temp writes the saved 15 into b. The swap happens through the pointers; the prints simply report the results."
      },
      support: {
        simpler: "Swapping through pointers is the classic three-step dance: save one, copy the other over, restore the saved one.",
        example: "x=1, y=2 -> t=x (1) -> x=y (2) -> y=t (1). Result x=2, y=1.",
        steps: "1. temp = *pa;\n2. *pa = *pb;\n3. *pb = temp;\n4. Print a and b.\n5. Run: a = 30 then b = 15."
      },
      check: {
        exactOutput: "a = 30\nb = 15",
        sourceRequires: [
          { pattern: /temp\s*=\s*\*pa/, message: "Save *pa in temp before overwriting it." },
          { pattern: /\*pa\s*=\s*\*pb/, message: "Write b's value into a through the pointers: *pa = *pb;" },
          { pattern: /\*pb\s*=\s*temp/, message: "Restore the saved value into b: *pb = temp;" }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be a = 30 on the first line and b = 15 on the second."
      },
      explanation: "Writes through *pa and *pb land in a and b themselves, which is why printing a and b shows the swapped values."
    }),
    debug("debug-reseat", "Debug: reseating is not changing the value", {
      prompt: "This program should print 30: score (25) increased by bonus (5). Instead it prints 25. The pointer p is being used wrongly - fix the one wrong assignment.",
      instructions: [
        "Trace what each assignment does to p and to score.",
        "Ask whether the program needs a new target for p or a new value at the old target.",
        "Change only the wrong assignment, then run again."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int score = 25;
    int bonus = 5;
    int *p = &score;

    p = &bonus;
    printf("%d\\n", score);

    return 0;
}`,
      expectedOutput: "30",
      expectedBehaviour: "The program prints 30, because score itself was increased by bonus.",
      hints: [
        "p = &bonus does not touch score at all; it points p at bonus instead.",
        "To change the value p points to, assign through the dereference: *p.",
        "The fix keeps p aimed at score and writes *p += bonus;"
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int score = 25;
    int bonus = 5;
    int *p = &score;

    *p += bonus;
    printf("%d\\n", score);

    return 0;
}`,
        explanation: "p = &bonus reseated the pointer, leaving score at 25. *p += bonus writes through the pointer at score, so score becomes 30 and that is what prints."
      },
      support: {
        simpler: "p = &bonus changes where p points. *p += bonus changes the value at the place p already points.",
        steps: "1. Notice score is never assigned in the buggy code.\n2. Replace p = &bonus; with *p += bonus;\n3. Run: 30."
      },
      check: {
        exactOutput: "30",
        sourceRequires: [
          { pattern: /\*p\s*\+=|\*p\s*=\s*\*p\s*\+\s*bonus/, message: "Change score through the pointer: *p += bonus; (or *p = *p + bonus;)." }
        ],
        sourceForbids: [
          { pattern: /p\s*=\s*&bonus/, message: "Do not reseat p at bonus; that leaves score unchanged." }
        ],
        failure: "The output should be exactly 30."
      },
      explanation: "Assigning to p moves the pointer; assigning to *p changes the pointed-to variable. The program needed the second."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Dereferencing an uninitialised pointer such as \`int *p;\` before it points anywhere.
- Printing \`p\` with \`%d\` and expecting the value; \`p\` is an address (print it with \`%p\` and a \`(void *)\` cast, or print \`*p\` for the value).
- Writing \`p = &other;\` when the value at the existing target should change; that reseats the pointer.
- Declaring \`int *p, q;\` and assuming \`q\` is also a pointer; it is a plain \`int\`.

**Summary**

- \`&\` takes an address; \`int *p = &score;\` stores it in a pointer.
- \`*p\` reads or writes the pointed-to variable itself.
- Initialise pointers at declaration, and separate "move the pointer" from "change the value".
`),
    choice("review", "Lesson review", {
      prompt: "What does this code print?\nint score = 40;\nint *p = &score;\n*p = 55;\nprintf(\"%d\\n\", *p);",
      options: [
        { value: "55", label: "55", feedback: "Correct. *p = 55 changes score itself, and *p reads back 55." },
        { value: "addr", label: "The address of score", feedback: "The address is p (or &score). *p is the value stored at that address." },
        { value: "40", label: "40", feedback: "40 was the value before the assignment through *p replaced it with 55." },
        { value: "error", label: "A compile error, because *p cannot be assigned", feedback: "Assigning through a dereferenced pointer is the normal way to change the pointed-to variable." }
      ],
      correct: "55",
      explanation: "*p names the same storage as score, so writing 55 through *p makes both *p and score read 55."
    })
  ],
  commonMistakes: [
    { mistake: "Dereferencing a pointer before it points at anything", fix: "Initialise every pointer at declaration (int *p = &score;) and check for NULL before use when it may be unset." },
    { mistake: "Confusing p (the address) with *p (the value)", fix: "Print p with %p for the address and *p with %d for the value." },
    { mistake: "Reseating p when the pointed-to value should change", fix: "Use p = &other only to aim at a new variable; use *p = ... to change the current target." },
    { mistake: "Assuming int *p, q declares two pointers", fix: "Write int *p, *q; - the * belongs to each pointer name declared." }
  ],
  summary: [
    "&score is the address of score; int *p = &score stores it in a pointer.",
    "*p reads and writes score itself through the pointer.",
    "p = &other reseats the pointer; *p = ... changes the value it points to."
  ]
};