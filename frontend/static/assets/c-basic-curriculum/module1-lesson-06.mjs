// C Basic - Module 1, Lesson 6: Functions
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Functions",
  minutes: 25,
  objectives: [
    "Define a function with parameters and a return type.",
    "Declare a prototype before first use.",
    "Call functions with arguments and use returned values.",
    "Fix a wrong-return-type function from its compiler error."
  ],
  prerequisites: [
    "C Basic Module 1 Lessons 1-5: programs, variables, operators, decisions and loops."
  ],
  steps: [
    read("hook", "Name a job once, call it forever", `
A function packages a job behind a name: give it inputs (parameters), it hands back a result (return value):

\`\`\`c
int square(int n) {
    return n * n;
}

int main(void) {
    printf("%d\n", square(5));   /* 25 */
    return 0;
}
\`\`\`

Read the header like a contract: takes one \`int\`, returns one \`int\`. The body may use its parameter like any variable. \`return\` hands the value back and ends the call - code after a \`return\` in the same path never runs.

You have been calling functions since lesson 1: \`printf\` is one. Writing your own is the same idea in reverse.
`),
    read("proto", "Declare before use", `
The compiler reads top to bottom (Intermediate revisits why in depth). If \`main\` calls \`square\` before the compiler has seen it, the call needs a **prototype** - the header plus a semicolon, announcing the contract early:

\`\`\`c
int square(int n);        /* prototype */

int main(void) {
    printf("%d\n", square(5));
    return 0;
}

int square(int n) {        /* definition */
    return n * n;
}
\`\`\`

The habit that scales: prototypes at the top of the file (later, in headers), definitions wherever they read best. The return type is part of the contract - a function declared \`int\` that forgets its \`return\` hands back garbage, so always return what you promised.
`),
    read("args", "Arguments, returns and void", `
Arguments are copied into parameters (the deep version comes later); the return value can be used anywhere an expression fits:

\`\`\`c
int add(int a, int b) {
    return a + b;
}

int total = add(2, 3) + add(10, 20);   /* 35 */
\`\`\`

A function with no result declares \`void\` and is called for its effect - like the \`printf\` wrapper below. A function with no parameters declares \`void\` in the parameter list (\`int main(void)\`). The two voids are different slots: return type and parameter list.

Naming completes the contract: \`square\`, \`add\`, \`total\` say what happens; a function named \`process\` that sometimes returns a length and sometimes prints is two functions wearing one name.
`),
    code("guided-cube", "Write and call cube", {
      prompt: "Write a function cube that returns n cubed, and print cube(3). The program prints 27.",
      instructions: [
        "Define int cube(int n) { return n * n * n; } above main.",
        "Print cube(3) with %d.",
        "Keep the prototype habit: definition above main needs no separate prototype."
      ],
      starterCode: `#include <stdio.h>

/* 1) Define cube above main so the compiler sees it first. */

int main(void) {
    /* 2) Print cube(3). */
    return 0;
}`,
      expectedOutput: "27",
      expectedBehaviour: "cube(3) returns 27 and main prints it.",
      hints: [
        "int cube(int n) {\n    return n * n * n;\n}",
        "Place the definition before main - declaration before use.",
        "printf(\"%d\\\\n\", cube(3));"
      ],
      solution: {
        code: `#include <stdio.h>

int cube(int n) {
    return n * n * n;
}

int main(void) {
    printf("%d\\n", cube(3));
    return 0;
}`,
        explanation: "One contract, one definition, one call: cube takes an int and returns an int, and main uses the returned value in printf."
      },
      support: {
        simpler: "Type name(params) { return ...; } - the shape of every value-returning function.",
        example: `int twice(int n) {
    return n * 2;
}`,
        steps: "1. Define cube above main.\n2. Print cube(3).\n3. Run: 27."
      },
      check: {
        exactOutput: "27",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /int\s+cube\s*\(\s*int\s+\w+\s*\)/, message: "Define cube with an int parameter and int return." },
          { pattern: /return\s+\w+\s*\*\s*\w+\s*\*\s*\w+\s*;/, message: "Return n * n * n." }
        ],
        sourceForbids: [],
        failure: "cube(3) must print 27."
      },
      explanation: "Definition above main means the compiler already knows cube when it reads the call."
    }),
    code("independent-average", "Two parameters, one result", {
      prompt: "Write average that takes two ints and returns their midpoint as a double: average(3, 4) contributes 3.5 to the printed line.",
      instructions: [
        "Signature: double average(int a, int b).",
        "Compute (a + b) / 2.0 so the fraction survives.",
        "Print with %.1f in main."
      ],
      starterCode: `#include <stdio.h>

/* Define average here: two int parameters, double result. */

int main(void) {
    printf("%.1f\\n", average(3, 4));
    return 0;
}`,
      expectedOutput: "3.5",
      expectedBehaviour: "average(3, 4) returns 3.5; the division must be floating point.",
      hints: [
        "double average(int a, int b) { return (a + b) / 2.0; }",
        "The 2.0 operand keeps the .5 - lesson 3's rule, now inside a function.",
        "Return the value; printf does the formatting."
      ],
      solution: {
        code: `#include <stdio.h>

double average(int a, int b) {
    return (a + b) / 2.0;
}

int main(void) {
    printf("%.1f\\n", average(3, 4));
    return 0;
}`,
        explanation: "The parameter types (int, int) and return type (double) are all part of the contract callers rely on."
      },
      support: {
        simpler: "Parameters are inputs; the return type is the output's type.",
        example: `double half(int n) {
    return n / 2.0;
}`,
        steps: "1. Define average with the right signature.\n2. Return (a + b) / 2.0.\n3. Run: 3.5."
      },
      check: {
        exactOutput: "3.5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /double\s+average\s*\(\s*int\s+\w+\s*,\s*int\s+\w+\s*\)/, message: "Define average(int, int) returning double." },
          { pattern: /2\.0/, message: "Divide by 2.0 so the fraction survives." }
        ],
        sourceForbids: [],
        failure: "average(3, 4) must yield 3.5."
      },
      explanation: "A function's signature documents the types at its boundaries - the caller sees them in the prototype."
    }),
    debug("debug-wrong-return", "The return type that lied", {
      prompt: "This program should print 3.5, but the compiler warns: returning 'double' from a function with incompatible result type 'int' - and then prints 3.0. Fix average's return type.",
      instructions: [
        "Read the warning: the body returns a double, the header promises int.",
        "The contract must match the body.",
        "Change int average to double average."
      ],
      starterCode: `#include <stdio.h>

int average(int a, int b) {
    return (a + b) / 2.0;
}

int main(void) {
    printf("%.1f\\n", average(3, 4));
    return 0;
}`,
      expectedOutput: "3.5",
      expectedBehaviour: "average returns the real 3.5, and the program prints 3.5.",
      hints: [
        "The header says int; the body computes 3.5.",
        "The int conversion truncates before main ever sees it.",
        "Change the return type to double."
      ],
      solution: {
        code: `#include <stdio.h>

double average(int a, int b) {
    return (a + b) / 2.0;
}

int main(void) {
    printf("%.1f\\n", average(3, 4));
    return 0;
}`,
        explanation: "The return type is the contract's output half: with it corrected, the computed 3.5 reaches printf intact."
      },
      support: {
        simpler: "Header and body must agree on the type of what comes back.",
        example: `double half(int n) { return n / 2.0; }   /* double -> double */`,
        steps: "1. Change int average to double average.\n2. Rebuild: no warning.\n3. Run: 3.5."
      },
      check: {
        exactOutput: "3.5",
        sourceRequires: [
          { pattern: /double\s+average\s*\(/, message: "The return type must be double." }
        ],
        sourceForbids: [
          { pattern: /int\s+average\s*\(/, message: "int average truncates the result - return double instead." }
        ],
        failure: "average must deliver the untruncated 3.5."
      },
      explanation: "The implicit conversion at return is silent; the warning was the compiler doing you a favour."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- A return type that does not match the body - the conversion silently truncates (or the compiler warns).
- Forgetting \`return\` in a non-void function - the result is garbage.
- Calling before declaring, with no prototype in sight.
- Doing two jobs in one function name - split it.

**Summary**

- \`type name(params) { return ...; }\` packages a job behind a contract.
- Prototypes announce the contract before first use.
- Arguments are copied in; one value comes back (or \`void\`).
- The return type is part of the contract - keep it honest.
`),
    choice("review", "Lesson review", {
      prompt: "What does the prototype int add(int a, int b); promise?",
      options: [
        { value: "contract", label: "add takes two ints and returns an int", feedback: "Correct - that is the whole contract; the definition will fulfil it." },
        { value: "body", label: "It also provides the body of add", feedback: "A prototype ends with a semicolon - it declares, it does not define." },
        { value: "print", label: "That add prints its result", feedback: "Nothing about printing: add computes and returns." },
        { value: "call", label: "That add is called somewhere", feedback: "A declaration creates no calls; it enables them." }
      ],
      correct: "contract",
      explanation: "Prototype = promise; definition = delivery. The promise is parameter types plus return type."
    })
  ],
  commonMistakes: [
    { mistake: "Return type mismatches the body", fix: "Make the header's type match what the body actually returns." },
    { mistake: "Missing return in a value-returning function", fix: "Every path must return the promised type." },
    { mistake: "Calling before any declaration", fix: "Define above main or add a prototype." }
  ],
  summary: [
    "Functions package jobs behind typed contracts.",
    "Prototypes declare before use.",
    "Arguments in, one value out (or void).",
    "The return type is part of the promise."
  ]
};