// C Intermediate - Module 1, Lesson 1: Functions and Prototypes
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated C runner
// (services/c-runner) passes its security review and the owner approves
// exposing it. Content targets C17, compiles clean with -Wall -Wextra.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Functions and Prototypes",
  minutes: 25,
  objectives: [
    "Distinguish a function declaration (prototype) from a definition.",
    "Explain why the compiler must see a declaration before the first call.",
    "Trace parameters passed by value.",
    "Fix a missing-prototype error from its compiler message."
  ],
  prerequisites: [
    "C Basic: functions, loops, arrays and strings."
  ],
  steps: [
    read("hook", "Tell the compiler what exists before you use it", `
A function has two halves: the **prototype** - a line that announces the name, return type and parameter types - and the **definition** - the body with the actual code:

\`\`\`c
int twice(int n);              /* prototype: declares the interface */

int main(void) {
    printf("%d\n", twice(21)); /* legal: the compiler already knows twice */
    return 0;
}

int twice(int n) {             /* definition: provides the behaviour */
    return n * 2;
}
\`\`\`

The rule is one-sided: the compiler reads your file **top to bottom**, and every call must appear *after* a declaration of the thing it calls. A prototype satisfies that without moving code around, which is exactly what headers are for at scale.
`),
    read("what", "Definitions are declarations, but not the reverse", `
A **definition** creates the function; a **declaration** merely promises it exists. One function has exactly one definition but may be declared many times - in every file that calls it:

\`\`\`c
double average(int a, int b);   /* declaration */
double average(int a, int b);   /* same declaration again: fine */
\`\`\`

The signature in the declaration must match the definition exactly: return type, name, number of parameters and their types. If they disagree, the build stops with *conflicting types for ...* - the compiler comparing your promise with what you actually delivered.

Prototypes also catch wrong calls. With \`double average(int a, int b);\` visible, \`average("four")\` fails at compile time instead of corrupting the stack at run time. That is the point of the declaration: **errors move from runtime into the build.**
`),
    read("byvalue", "Parameters are copies", `
C passes arguments **by value**: each parameter is a fresh copy, scoped to one call:

\`\`\`c
void try_to_change(int x) {
    x = 99;                      /* changes the copy, not the caller's value */
}

int main(void) {
    int n = 5;
    try_to_change(n);
    printf("%d\n", n);           /* still 5 */
    return 0;
}
\`\`\`

This is a safety property: a function cannot damage state it cannot see. When a change must reach the caller, you pass the *address* of the value and the function writes through the pointer - that is the next lesson, and it is how C gets by-reference behaviour with by-value mechanics.

The same discipline applies to return values: a function returns one value (or \`void\`), and **a function that forgets its return statement returns garbage** - always initialise results you care about.
`),
    code("guided-add", "Declare, then define", {
      prompt: "Add a prototype for add above main so the program compiles, then complete add so it returns the sum of its two parameters.",
      instructions: [
        "Write the prototype int add(int a, int b); before main.",
        "Inside add, return a + b.",
        "Do not change main."
      ],
      starterCode: `#include <stdio.h>

/* 1) Prototype for add goes here. */

int main(void) {
    printf("%d\\n", add(2, 3));
    return 0;
}

/* 2) Complete the definition. */
int add(int a, int b) {
    /* return the sum */
}`,
      expectedOutput: "5",
      expectedBehaviour: "The program compiles with no implicit-declaration warning and prints 5.",
      hints: [
        "A prototype is the signature with a semicolon: int add(int a, int b);",
        "The definition lives below main; that is fine once the prototype is seen.",
        "return a + b; is the whole body."
      ],
      solution: {
        code: `#include <stdio.h>

int add(int a, int b);

int main(void) {
    printf("%d\\n", add(2, 3));
    return 0;
}

int add(int a, int b) {
    return a + b;
}`,
        explanation: "The prototype satisfies the compiler before the call; the definition below main supplies the code. Output: 5."
      },
      support: {
        simpler: "Prototype = promise. Definition = delivery. The promise must come first.",
        example: `int square(int n);        /* promise */

int square(int n) {       /* delivery */
    return n * n;
}`,
        steps: "1. Add int add(int a, int b); above main.\n2. Replace the comment in the definition with return a + b;\n3. Run: the console shows 5."
      },
      check: {
        exactOutput: "5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /int\s+add\s*\(\s*int\s+a\s*,\s*int\s+b\s*\)\s*;/, message: "Declare add with a prototype before main: int add(int a, int b);" },
          { pattern: /return\s+a\s*\+\s*b\s*;/, message: "Return a + b from the definition." }
        ],
        sourceForbids: [],
        failure: "The prototype must appear before the first call, and add must return the sum; the output is 5."
      },
      explanation: "Declarations before calls are how C keeps single-pass compilation and still allows definitions in any order."
    }),
    code("independent-max", "Reuse the recipe for a second function", {
      prompt: "Add a function max2 that returns the larger of its two int parameters, using the same prototype-then-definition pattern. Do not change main.",
      instructions: [
        "Prototype max2 above main.",
        "Return the larger parameter; ties can return either one.",
        "main already calls max2(7, 12) - make it print 12."
      ],
      starterCode: `#include <stdio.h>

int max2(int a, int b);

int main(void) {
    printf("%d\\n", max2(7, 12));
    return 0;
}

/* Define max2 below. */`,
      expectedOutput: "12",
      expectedBehaviour: "The program prints 12 with no warnings.",
      hints: [
        "A single return with the conditional expression is enough: return a > b ? a : b;",
        "An if/else also works.",
        "Keep the parameter names consistent with the prototype."
      ],
      solution: {
        code: `#include <stdio.h>

int max2(int a, int b);

int main(void) {
    printf("%d\\n", max2(7, 12));
    return 0;
}

int max2(int a, int b) {
    return a > b ? a : b;
}`,
        explanation: "The conditional expression picks the larger value; the prototype above main keeps the compiler informed."
      },
      support: {
        simpler: "The ? : operator reads: condition ? value-if-true : value-if-false.",
        example: `int min2(int a, int b) {
    return a < b ? a : b;
}`,
        steps: "1. Add the definition int max2(int a, int b) { ... } below main.\n2. Return the larger parameter.\n3. Run: the console shows 12."
      },
      check: {
        exactOutput: "12",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /int\s+max2\s*\(\s*int\s+\w+\s*,\s*int\s+\w+\s*\)/, message: "Define max2(int, int) with matching signature." },
          { pattern: /return\s+/, message: "Return a value from max2." }
        ],
        sourceForbids: [],
        failure: "max2 must exist, be declared before use, and return the larger value; the output is 12."
      },
      explanation: "The prototype-definition pattern scales: every function you write from now on follows it."
    }),
    debug("debug-missing-prototype", "Fix the implicit declaration", {
      prompt: "This program should print 42, but the compiler warns that twice is implicitly declared - and in modern C that is an error. Fix it with a declaration, not by moving code.",
      instructions: [
        "Read the compiler message before changing anything.",
        "Note that main is defined above twice.",
        "Add the missing prototype; change nothing else."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    printf("%d\\n", twice(21));
    return 0;
}

int twice(int n) {
    return n * 2;
}`,
      expectedOutput: "42",
      expectedBehaviour: "The program compiles with no warnings and prints 42.",
      hints: [
        "The compiler reads top to bottom: at the call, twice has not been declared yet.",
        "Add a line above main that announces twice.",
        "A prototype is the signature plus a semicolon."
      ],
      solution: {
        code: `#include <stdio.h>

int twice(int n);

int main(void) {
    printf("%d\\n", twice(21));
    return 0;
}

int twice(int n) {
    return n * 2;
}`,
        explanation: "One declaration line makes the call legal. The definition stays where it is; order of definitions is free, order of declarations is not."
      },
      support: {
        simpler: "implicit declaration means: you called a function I have never heard of.",
        steps: "1. Add int twice(int n); between the include and main.\n2. Rebuild.\n3. The console shows 42."
      },
      check: {
        exactOutput: "42",
        sourceRequires: [
          { pattern: /int\s+twice\s*\(\s*int\s+\w+\s*\)\s*;/, message: "Add the prototype int twice(int n); before main." }
        ],
        sourceForbids: [],
        failure: "The build must succeed without implicit-declaration warnings and print 42."
      },
      explanation: "Every call needs a visible declaration first - that single rule is what headers formalise in larger programs."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Calling a function before any declaration of it appears; modern compilers reject the call outright.
- Prototype and definition disagreeing in return type or parameters - the *conflicting types* error follows.
- Forgetting the return statement and using the function's result anyway.
- Expecting a function to change the caller's variables through its parameters: parameters are copies.

**Summary**

- A declaration promises a function; a definition provides it. One definition, many declarations.
- The compiler reads top to bottom: calls must follow a declaration.
- Matching signatures are enforced: declarations and definitions must agree exactly.
- Arguments are passed by value; changing a parameter changes only the copy.
`),
    choice("review", "Lesson review", {
      prompt: "main calls helper, and helper is defined below main. What does the program need so it compiles cleanly?",
      options: [
        { value: "proto", label: "A declaration (prototype) of helper above main", feedback: "Correct - announce the signature before the first call; the definition can stay below." },
        { value: "move", label: "Nothing, as long as the definition exists somewhere in the file", feedback: "The compiler has not reached it at the call; existence later is not enough." },
        { value: "header", label: "Moving the definition of helper above main is the only fix", feedback: "That works, but it is not the only fix - a prototype is the standard solution." },
        { value: "extern", label: "Declaring helper inside main's body", feedback: "Declarations inside a function are local; put the prototype at file scope." }
      ],
      correct: "proto",
      explanation: "The rule is order of declarations, not order of definitions: any declaration the compiler has already seen makes the call valid."
    })
  ],
  commonMistakes: [
    { mistake: "Calling a function with no visible declaration", fix: "Add a prototype above the first call or in a header." },
    { mistake: "Prototype and definition disagree", fix: "Keep signatures identical; copy-paste the prototype and add a body." },
    { mistake: "Expecting parameters to change caller state", fix: "Parameters are copies; pass an address to affect the caller." }
  ],
  summary: [
    "Declarations promise; definitions deliver.",
    "Calls must appear after a declaration.",
    "Signatures must match exactly across all declarations.",
    "Arguments are passed by value."
  ]
};