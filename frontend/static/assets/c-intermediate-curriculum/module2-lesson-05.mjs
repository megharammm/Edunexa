// C Intermediate - Module 2, Lesson 5: Function Pointers
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated C runner
// passes its security review and the owner approves exposing it. Content
// targets C17 and compiles clean with -std=c17 -Wall -Wextra -Werror.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Function Pointers",
  minutes: 30,
  objectives: [
    "Declare a function pointer with the parentheses form and call through it.",
    "Pass a function as a callback argument behind a typedef-ed signature.",
    "Select behaviour by indexing a table of function pointers.",
    "Diagnose the classic declaration bug where int *op(...) declares a function, not a pointer."
  ],
  prerequisites: [
    "C Intermediate Module 2 Lessons 1-4: structs, tagged unions, and dynamic arrays.",
    "C Basic: function declarations, prototypes, and return types."
  ],
  steps: [
    read("hook", "Functions have addresses too", `
A function name decays to a pointer to the function, and you can store it in a variable - provided the declaration says so with parentheses:

\`\`\`c
static int add(int a, int b) { return a + b; }

int (*op)(int, int) = add;   /* pointer to a function (int, int) -> int */
printf("%d\\n", op(2, 3));    /* 5 - call through the pointer */
printf("%d\\n", (*op)(2, 3)); /* 5 - the same call, spelled out */
\`\`\`

The parentheses are load-bearing. \`int *op(int, int);\` groups as a **function** returning \`int *\`, because \`()\` binds tighter than \`*\`. Wrapping \`(*op)\` forces the pointer reading: op is a pointer, and what it points at is a function taking (int, int) and returning int. The signature must match exactly - a function with different parameters or return type cannot be stored in this pointer, and the compiler enforces that.
`),
    read("callbacks", "Callbacks: functions passed as arguments", `
A function pointer parameter lets one function borrow another's behaviour. The pattern is a **callback**: the caller chooses which function runs, the callee just invokes it through the pointer. A typedef keeps the parameter readable:

\`\`\`c
typedef int (*BinaryOp)(int, int);

static int apply(int a, int b, BinaryOp op) {
    return op(a, b);         /* whichever operation the caller picked */
}

printf("%d\\n", apply(6, 7, add));   /* 13 */
printf("%d\\n", apply(6, 7, mul));   /* 42 */
\`\`\`

The same signature did not change across the two calls - only the function handed over did. This is how \`qsort\` works in the standard library (you pass a comparator callback), and how generic algorithms stay generic: the variation point is a function pointer, checked by the compiler.
`),
    read("tables", "Tables of functions: dispatch by index", `
Line function pointers up in an array and an index selects the behaviour - the seed of every menu dispatch:

\`\`\`c
int (*ops[3])(int, int) = {add, sub, mul};
printf("%d\\n", ops[0](10, 4));   /* 14 */
printf("%d\\n", ops[1](10, 4));   /* 6  */
printf("%d\\n", ops[2](10, 4));   /* 40 */
\`\`\`

Read the declaration inside out: \`ops\` is an array of 3, of pointers to functions taking (int, int) and returning int. The table order is a contract: if an enum names the operations (\`OP_ADD, OP_SUB, OP_MUL\` = 0, 1, 2), the table must list them in exactly that order, or dispatch silently runs the wrong function. The assessment's debug step lives inside that contract.
`),
    code("guided-callback", "Call through the callback parameter", {
      prompt: "Complete apply so it returns op(a, b). The program should print: 13 42",
      instructions: [
        "Replace the return in apply with a call through the BinaryOp parameter: return op(a, b);",
        "Do not change add, mul, the typedef, or main.",
        "Both calls in main pass different functions through the same parameter."
      ],
      starterCode: `#include <stdio.h>

typedef int (*BinaryOp)(int, int);

static int add(int a, int b) {
    return a + b;
}

static int mul(int a, int b) {
    return a * b;
}

static int apply(int a, int b, BinaryOp op) {
    (void)a;
    (void)b;
    (void)op;
    /* TODO: return the result of calling op on a and b. */
    return 0;
}

int main(void) {
    printf("%d %d\\n", apply(6, 7, add), apply(6, 7, mul));
    return 0;
}`,
      expectedOutput: "13 42",
      expectedBehaviour: "apply invokes whichever function the caller passed: add gives 13, mul gives 42, through one unchanged apply.",
      hints: [
        "op is a BinaryOp: a function pointer taking (int, int) and returning int - call it like a function: op(a, b).",
        "(*op)(a, b) is the same call with the dereference written out; either spelling works.",
        "The typedef BinaryOp is what lets the parameter stay readable."
      ],
      solution: {
        code: `#include <stdio.h>

typedef int (*BinaryOp)(int, int);

static int add(int a, int b) {
    return a + b;
}

static int mul(int a, int b) {
    return a * b;
}

static int apply(int a, int b, BinaryOp op) {
    return op(a, b);
}

int main(void) {
    printf("%d %d\\n", apply(6, 7, add), apply(6, 7, mul));
    return 0;
}`,
        explanation: "apply calls through its BinaryOp parameter, so the caller's choice of add or mul decides the result without apply changing at all. Output: 13 42."
      },
      support: {
        simpler: "A function pointer parameter is called exactly like a function name.",
        example: `static int apply(int a, int b, BinaryOp op) {
    return (*op)(a, b);   /* explicit dereference: same call */
}`,
        steps: "1. Replace the stub body with return op(a, b);\n2. Remove the (void)op; line if present.\n3. Run: the console shows 13 42."
      },
      check: {
        exactOutput: "13 42",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /return op\(a, b\);/, message: "Return the callback result: return op(a, b);" },
          { pattern: /BinaryOp/, message: "Keep the typedef-ed callback parameter." }
        ],
        sourceForbids: [],
        failure: "apply must call through its BinaryOp parameter; the output is 13 42."
      },
      explanation: "The callback parameter turns apply into a template: the signature is fixed, the behaviour is supplied by the caller as a function pointer."
    }),
    code("independent-table", "Dispatch through a table of operations", {
      prompt: "Replace the three direct calls with a table int (*ops[3])(int, int) holding add, sub, mul in that order, and print ops[0](10, 4), ops[1](10, 4), ops[2](10, 4). The output should be: 14 6 40",
      instructions: [
        "Declare the table in main with the three functions in add, sub, mul order.",
        "Call each entry as ops[i](10, 4) - index first, then the call parentheses.",
        "Keep the three helper functions unchanged."
      ],
      starterCode: `#include <stdio.h>

static int add(int a, int b) {
    return a + b;
}

static int sub(int a, int b) {
    return a - b;
}

static int mul(int a, int b) {
    return a * b;
}

int main(void) {
    /* TODO: build int (*ops[3])(int, int) = {add, sub, mul};
       and call ops[0], ops[1], ops[2] on (10, 4). */
    printf("%d %d %d\\n", add(10, 4), sub(10, 4), mul(10, 4));
    return 0;
}`,
      expectedOutput: "14 6 40",
      expectedBehaviour: "The index picks the operation: ops[0] adds (14), ops[1] subtracts (6), ops[2] multiplies (40), all called through the table.",
      hints: [
        "Read the declaration inside out: ops is an array of 3 pointers to (int, int) -> int functions.",
        "Table order is the contract: slot 0 add, slot 1 sub, slot 2 mul.",
        "ops[1](10, 4) means: take table entry 1 (a function pointer), then call it."
      ],
      solution: {
        code: `#include <stdio.h>

static int add(int a, int b) {
    return a + b;
}

static int sub(int a, int b) {
    return a - b;
}

static int mul(int a, int b) {
    return a * b;
}

int main(void) {
    int (*ops[3])(int, int) = {add, sub, mul};
    printf("%d %d %d\\n", ops[0](10, 4), ops[1](10, 4), ops[2](10, 4));
    return 0;
}`,
        explanation: "The table stores the three function pointers in contract order; each ops[i](...) call dispatches to the function in that slot. Output: 14 6 40."
      },
      support: {
        simpler: "An array whose elements are functions you can call: index selects, parentheses call.",
        example: `int (*ops[2])(int, int) = {add, mul};
printf("%d\\n", ops[which](a, b));   /* which picks add or mul */`,
        steps: "1. Declare the table with add, sub, mul in order.\n2. Replace the direct calls with ops[0](10, 4) and friends.\n3. Run: the console shows 14 6 40."
      },
      check: {
        exactOutput: "14 6 40",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /\(\*ops\[3\]\)\(int, int\)/, message: "Declare a table of three (int, int) -> int function pointers." },
          { pattern: /ops\[0\]\(10, 4\)/, message: "Call table entry 0 on (10, 4)." },
          { pattern: /ops\[2\]\(10, 4\)/, message: "Call table entry 2 on (10, 4)." }
        ],
        sourceForbids: [],
        failure: "The operations must be called through the table in add, sub, mul order; the output is 14 6 40."
      },
      explanation: "A table of function pointers turns an index into behaviour: the declaration fixes the signature each slot must match, the order fixes which slot means what."
    }),
    debug("debug-parens", "Fix the declaration that is not a pointer", {
      prompt: "This program should print 5 but does not compile. The error is in how op is declared on the line int *op(int, int); - that line does not declare a pointer at all. Fix the declaration so op can hold add.",
      instructions: [
        "Read the compiler errors: assignment to function, and a call returning int * used as int.",
        "Parenthesize the pointer part: int (*op)(int, int) declares a pointer to a function.",
        "Initialize it with add and keep the call op(2, 3)."
      ],
      starterCode: `#include <stdio.h>

static int add(int a, int b) {
    return a + b;
}

int main(void) {
    int *op(int, int);
    op = add;
    printf("%d\\n", op(2, 3));
    return 0;
}`,
      expectedOutput: "5",
      expectedBehaviour: "op is a true function pointer initialized to add; op(2, 3) calls add and prints 5.",
      hints: [
        "Without parentheses, () binds tighter than *: int *op(int, int) declares a function returning int *.",
        "Wrap the starred name: (*op) - now * applies to op, and (int, int) describes what op points at.",
        "The return type sits outside: int (*op)(int, int) = add;"
      ],
      solution: {
        code: `#include <stdio.h>

static int add(int a, int b) {
    return a + b;
}

int main(void) {
    int (*op)(int, int) = add;
    printf("%d\\n", op(2, 3));
    return 0;
}`,
        explanation: "int *op(int, int) declared a function returning int *, so assigning add and calling it as an int function both failed. Parenthesizing (*op) makes op a pointer to an (int, int) -> int function. Output: 5."
      },
      support: {
        simpler: "Function returning pointer vs pointer to function: the parentheses decide which one you mean.",
        steps: "1. Replace the declaration with int (*op)(int, int) = add;\n2. Delete the separate assignment line.\n3. Run: the console shows 5."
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
          { pattern: /int \(\*op\)\(int, int\)/, message: "Declare op with the parenthesized pointer form: int (*op)(int, int)." }
        ],
        sourceForbids: [
          { pattern: /int \*op\(/, message: "Remove the function-returning-pointer declaration int *op(int, int)." }
        ],
        failure: "op must be declared as a parenthesized function pointer; the output is 5."
      },
      explanation: "Precedence groups declarations: () binds tighter than *, so only (*op) declares a pointer. The compiler errors - assignment to a function - are the tell."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Writing int *op(int, int) when a pointer was meant: that declares a function returning int *.
- Forgetting the parentheses around *op in a table declaration, changing the meaning entirely.
- Storing a function whose signature differs in parameters or return type - the compiler rightly refuses.
- Letting table order drift from the enum or menu order it dispatches for, so indices run the wrong function.

**Summary**

- int (*op)(int, int) is a pointer to a function; op(...) calls through it.
- A typedef-ed callback parameter lets one function borrow many behaviours.
- An array of function pointers dispatches behaviour by index - order is a contract.
- Parentheses decide between "function returning a pointer" and "pointer to a function".
`),
    choice("review", "Lesson review", {
      prompt: "Which declaration creates a pointer to a function taking two ints and returning int?",
      options: [
        { value: "paren", label: "int (*op)(int, int);", feedback: "Correct - (*op) is the pointer, (int, int) -> int is what it points at." },
        { value: "funcptr", label: "int *op(int, int);", feedback: "That declares a function returning int * - no pointer variable exists." },
        { value: "retptr", label: "int *(*op)(int, int);", feedback: "That is a pointer to a function, but one returning int *, not int." },
        { value: "onearg", label: "int (*op)(int);", feedback: "Right shape, wrong signature: it takes one int, not two." }
      ],
      correct: "paren",
      explanation: "Only the parenthesized form makes op a pointer, and its signature is exactly (int, int) -> int."
    })
  ],
  commonMistakes: [
    { mistake: "int *op(int, int) meant as a pointer", fix: "Write int (*op)(int, int) - parentheses make * apply to op." },
    { mistake: "Storing a function with a mismatched signature", fix: "The pointer type is a contract: parameters and return type must match exactly." },
    { mistake: "Table order not matching the dispatch index order", fix: "List table entries in exactly the enum/menu order they serve." }
  ],
  summary: [
    "Function pointers are declared with a parenthesized starred name.",
    "Callbacks pass behaviour into a function through a typedef-ed pointer type.",
    "Function pointer tables dispatch by index; order is the contract.",
    "Precedence decides function-returning-pointer vs pointer-to-function."
  ]
};