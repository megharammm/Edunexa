// C Intermediate - Module 1, Lesson 2: Scope and Storage Classes
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Scope and Storage Classes",
  minutes: 25,
  objectives: [
    "Trace block scope and name shadowing.",
    "Explain the difference between lifetime and visibility.",
    "Use a function-local static counter.",
    "Declare a name in one file and define it in another with extern."
  ],
  prerequisites: [
    "C Intermediate Module 1 Lesson 1: functions and prototypes."
  ],
  steps: [
    read("hook", "Two questions for every variable", `
Every variable answers two independent questions: **where can you see it** (scope) and **how long does it exist** (lifetime). Beginners treat them as one thing; C keeps them separate, and the split explains almost every surprising variable behaviour:

\`\`\`c
int main(void) {
    int value = 5;          /* scope: rest of main; lifetime: the whole call */
    {
        int value = 10;     /* a NEW variable that shadows the outer one */
        printf("%d\n", value);   /* 10 - the inner name wins here */
    }
    printf("%d\n", value);        /* 5  - the outer one was there all along */
}
\`\`\`

The inner block declares a *different* variable that happens to share the name. Its scope ends at the closing brace - the name disappears, and the outer \`value\` becomes visible again.
`),
    read("what", "static: local scope, program lifetime", `
A \`static\` local keeps its scope but gets an unbounded lifetime: it is initialised **once**, when the program starts, and remembers its value between calls:

\`\`\`c
int next_id(void) {
    static int count = 0;   /* initialised once, not per call */
    count = count + 1;
    return count;
}
\`\`\`

First call returns 1, second 2 - the variable survives both. Storage classes combine the two axes:

| Declaration | Scope | Lifetime |
|---|---|---|
| local \`int x\` | block | one call |
| \`static int x\` in a function | block | whole program |
| \`int x\` at file scope | whole file (and beyond via extern) | whole program |
| \`static int x\` at file scope | one file only | whole program |

\`static\` at file scope means *private to this translation unit* - the linker will not share it. That is how you keep helpers out of a public header's namespace.
`),
    read("extern", "One definition, many declarations", `
Functions were the warm-up: you already know a declaration can be shared while the definition lives elsewhere. Variables work the same way through \`extern\`:

\`\`\`c
/* settings.h */
extern int retries;        /* declaration: the name exists somewhere */

/* settings.c */
int retries = 3;           /* the ONE definition with storage */
\`\`\`

Every file that includes the header may *use* \`retries\`; exactly one file *defines* it. The same single-definition discipline you saw with function prototypes, applied to data - and the linker enforces it the same way (*multiple definition of ...* if you get it wrong).
`),
    code("guided-next-id", "A counter that remembers", {
      prompt: "Complete next_id so each call returns a number one higher than the last, starting at 1. Do not change main.",
      instructions: [
        "Declare count as static inside next_id, initialised to 0.",
        "Add one to count.",
        "Return the new value."
      ],
      starterCode: `#include <stdio.h>

int next_id(void) {
    /* 1) A static int count, initialised to 0.
       2) Increase it.
       3) Return it. */
}

int main(void) {
    printf("%d\\n", next_id());
    printf("%d\\n", next_id());
    printf("%d\\n", next_id());
    return 0;
}`,
      expectedOutput: "1\n2\n3",
      expectedBehaviour: "Three calls print 1, 2, 3 - the counter persists between calls.",
      hints: [
        "static int count = 0; runs its initialisation only once.",
        "count = count + 1; then return count;",
        "Without static, count would restart at 0 on every call."
      ],
      solution: {
        code: `#include <stdio.h>

int next_id(void) {
    static int count = 0;
    count = count + 1;
    return count;
}

int main(void) {
    printf("%d\\n", next_id());
    printf("%d\\n", next_id());
    printf("%d\\n", next_id());
    return 0;
}`,
        explanation: "static lifts the variable's lifetime to the whole program while keeping it invisible outside the function - perfect private state."
      },
      support: {
        simpler: "static = same name visibility, permanent storage.",
        example: `void note(void) {
    static int calls = 0;
    calls++;
}`,
        steps: "1. Add static int count = 0;\n2. Increment it.\n3. Run: 1, 2, 3."
      },
      check: {
        exactOutput: "1\n2\n3",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /static\s+int\s+count\s*=\s*0\s*;/, message: "Declare the counter with static int count = 0;" }
        ],
        sourceForbids: [],
        failure: "The counter must persist between calls: 1, 2, 3."
      },
      explanation: "A static local is the smallest possible persistent state in C - one variable, one owner, no globals."
    }),
    code("independent-shadow", "Shadow, then step back out", {
      prompt: "In main, declare value = 5 at the top. Inside an inner block, declare a new value = 10 and print it. After the block, print the outer value. The program prints 10 then 5.",
      instructions: [
        "int value = 5; at the top of main.",
        "Open a block { } and declare int value = 10; inside it, then print.",
        "Close the block and print value again."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    /* 1) Outer value = 5.
       2) Inner block: a new value = 10; print it.
       3) After the block: print the outer value. */
    return 0;
}`,
      expectedOutput: "10\n5",
      expectedBehaviour: "The inner declaration shadows the outer name; after the block, the outer value is untouched.",
      hints: [
        "Braces create a new scope anywhere a statement can go.",
        "The inner value is a different variable, not an assignment.",
        "The outer print sees 5 - nothing wrote to it."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int value = 5;
    {
        int value = 10;
        printf("%d\\n", value);
    }
    printf("%d\\n", value);
    return 0;
}`,
        explanation: "Each declaration creates a new variable in its own scope. Shadowing hides; it never writes through to the outer name."
      },
      support: {
        simpler: "Inner block, inner variable, same name - the inner one wins until the brace closes.",
        example: `int n = 1;
{
    int n = 2;   /* shadows */
}
/* n is 1 again */`,
        steps: "1. Declare and print the inner 10 inside braces.\n2. Print the outer 5 after the braces.\n3. Run: 10 then 5."
      },
      check: {
        exactOutput: "10\n5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /int\s+value\s*=\s*10\s*;/, message: "Declare the shadowing variable inside the block." },
          { pattern: /int\s+value\s*=\s*5\s*;/, message: "Keep the outer int value = 5;" }
        ],
        sourceForbids: [],
        failure: "10 inside the block, 5 after it - shadowing must not change the outer variable."
      },
      explanation: "Shadowing shows scope at a glance: the name you can see is the name declared closest to you."
    }),
    debug("debug-reset", "The counter that forgets", {
      prompt: "next_id should print 1 then 2, but it prints 1 then 1. One line defeats the static. Find it and remove it.",
      instructions: [
        "Trace what happens on the second call.",
        "Ask what the extra assignment does to the saved count.",
        "Delete the smallest number of lines that fixes it."
      ],
      starterCode: `#include <stdio.h>

int next_id(void) {
    static int count = 0;
    count = 0;
    count = count + 1;
    return count;
}

int main(void) {
    printf("%d\\n", next_id());
    printf("%d\\n", next_id());
    return 0;
}`,
      expectedOutput: "1\n2",
      expectedBehaviour: "The counter persists: 1 then 2.",
      hints: [
        "The initialiser static int count = 0; runs once - that is correct.",
        "count = 0; is a normal assignment - it runs on EVERY call.",
        "Remove the plain assignment line."
      ],
      solution: {
        code: `#include <stdio.h>

int next_id(void) {
    static int count = 0;
    count = count + 1;
    return count;
}

int main(void) {
    printf("%d\\n", next_id());
    printf("%d\\n", next_id());
    return 0;
}`,
        explanation: "Initialisation of a static happens once; assignment happens every time. The stray assignment reset the persistent state on each call."
      },
      support: {
        simpler: "static initialises once. Ordinary assignment executes every call.",
        steps: "1. Find count = 0; below the declaration.\n2. Delete it.\n3. Run: 1 then 2."
      },
      check: {
        exactOutput: "1\n2",
        sourceRequires: [
          { pattern: /static\s+int\s+count\s*=\s*0\s*;/, message: "Keep the static declaration with its initialiser." }
        ],
        sourceForbids: [
          { pattern: /^\s*count\s*=\s*0\s*;/m, message: "Remove the plain count = 0; assignment - it wipes the saved state on every call." }
        ],
        failure: "The counter must survive between calls: 1 then 2."
      },
      explanation: "Initialise-once vs assign-every-call is exactly the lifetime/visibility distinction this lesson is about."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Resetting a static inside the function with a plain assignment - initialisation runs once, assignment runs every call.
- Shadowing by accident: re-declaring a name in an inner block and expecting to change the outer variable.
- Defining a global in a header - every includer creates a definition and the linker reports multiple definitions.
- Confusing scope with lifetime: a static local is invisible outside but never dies.

**Summary**

- Scope = where a name is visible; lifetime = how long the storage exists.
- static locals: block scope, program lifetime, one-time initialisation.
- static at file scope: private to the translation unit.
- extern declares; exactly one file defines.
`),
    choice("review", "Lesson review", {
      prompt: "A function declares static int seen = 0; and the program calls it three times. How many times does the initialiser run?",
      options: [
        { value: "once", label: "Once, before the first call completes", feedback: "Correct - a static local initialises exactly once, then keeps its value between calls." },
        { value: "three", label: "Three times, once per call", feedback: "That is ordinary local behaviour; static initialisation happens once." },
        { value: "never", label: "Never; static variables start with garbage", feedback: "Static storage is zero-initialised and the explicit initialiser runs once." },
        { value: "zero", label: "Zero times, because static means constant", feedback: "static is about lifetime and linkage, not constancy - it can still be assigned." }
      ],
      correct: "once",
      explanation: "Static locals live for the whole program, so their initialisation happens exactly once."
    })
  ],
  commonMistakes: [
    { mistake: "Assigning to a static inside the function to 'reset' it", fix: "Remove the assignment; keep only the one-time initialiser." },
    { mistake: "Expecting shadowing to modify the outer variable", fix: "Give the inner block its own name unless shadowing is the point." },
    { mistake: "Defining variables in headers", fix: "Declare with extern in the header; define in exactly one .c file." }
  ],
  summary: [
    "Scope is visibility; lifetime is storage duration.",
    "static locals persist between calls and initialise once.",
    "File-scope static keeps symbols private to the file.",
    "extern shares a declaration; definition happens once."
  ]
};