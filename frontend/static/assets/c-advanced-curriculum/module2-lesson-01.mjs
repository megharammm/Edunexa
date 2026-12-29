import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Function Pointers in Depth",
  minutes: 30,
  objectives: [
    "Declare a function pointer type with typedef and read its declarator correctly.",
    "Pass a callback together with its arguments so the callee calls the chosen operation.",
    "Build and use an array of function pointers as a dispatch table.",
    "Diagnose the classic declarator bug: a function returning int * instead of a pointer to a function(int, int)."
  ],
  prerequisites: [
    "C Advanced Module 1: pointers, const contracts and structs.",
    "C Intermediate: functions, prototypes and passing pointers to functions at a basic level."
  ],
  steps: [
    read("hook", "A function you can pass around", `
A function name decays to a pointer to that function, so code can receive behaviour as a parameter instead of hard-coding one operation. The type that describes that behaviour is written once with \`typedef\`:

\`\`\`c
typedef int (*BinaryOp)(int, int);   /* pointer to function(int,int) -> int */

int add(int a, int b)      { return a + b; }
int multiply(int a, int b) { return a * b; }

BinaryOp op = add;         /* op now names the add function */
op(10, 3);                 /* same call syntax as add(10, 3): 13 */
\`\`\`

Read the declarator from the inside out: \`(*BinaryOp)\` says "BinaryOp is a pointer", and \`(int, int)\` after it says "to a function taking two ints", with the leading \`int\` as its return type. The parentheses around \`*BinaryOp\` are load-bearing - without them you declare a completely different thing, as the debug step shows.

That signature is a **contract**: any function stored in a \`BinaryOp\` must accept exactly two \`int\` values and return an \`int\`. The compiler rejects every mismatch at the assignment, before the program ever runs.
`),
    read("pattern", "The callback contract in one function", `
A callback is useless unless the receiving function knows how to call it. This three-line pattern is the whole mechanism:

\`\`\`c
int apply_op(BinaryOp op, int a, int b) {
    return op(a, b);
}

apply_op(add, 10, 3);        /* 13 */
apply_op(multiply, 10, 3);   /* 30 */
\`\`\`

\`apply_op\` never mentions \`add\` or \`multiply\`. Its parameter type \`BinaryOp\` is the contract: whoever calls it promises a function of that shape, and \`apply_op\` promises to call it exactly once with the two values it was given. Swap the callback and the behaviour changes; swap the arguments and the callback still works.

Two contract details professionals keep explicit:

- **Call through the pointer directly.** \`op(a, b)\` and \`(*op)(a, b)\` are identical; the first form is the idiom. The parentheses in \`(*op)(a, b)\` are only needed in declarations, not calls.
- **Guard a nullable callback.** If a \`BinaryOp\` parameter may be \`NULL\` (an empty slot in a table, a missing hook), test it before calling: calling through \`NULL\` is undefined behaviour. When \`NULL\` is impossible, say so in the contract comment so callers know.
`),
    read("dispatch", "Arrays of function pointers: dispatch tables", `
Store several callbacks of the same type in an array and you get a **dispatch table** - behaviour selected by an index instead of a chain of \`if\` statements:

\`\`\`c
BinaryOp ops[3] = { add, subtract, multiply };

for (size_t i = 0; i < 3; i++) {
    printf("%d\\n", ops[i](20, 5));   /* ops[i] picks the function, then calls it */
}
\`\`\`

Note where the array sits: \`BinaryOp ops[3]\` is an array of pointers to functions. The declaration looks hostile until you substitute the typedef: \`int (*ops[3])(int, int)\` - "ops is an array of 3 pointers to function(int,int) returning int". The typedef earns its keep precisely here.

Dispatch tables appear in menu handlers, parsers (one handler per token), state machines and operation registries. The index is caller-controlled data, so validate it before use: an out-of-range index reads past the table and calls whatever bits happen to be there. Table size and index range belong in the same contract comment.
`),
    code("guided-apply", "Call the callback you were given", {
      prompt: "Complete apply_op so it calls the BinaryOp it receives with a and b and returns that result. main applies add and multiply to 10 and 3 and prints both results.",
      instructions: [
        "Do not call add or multiply inside apply_op - call the parameter op.",
        "Return op(a, b) in one statement.",
        "Leave main and the two operations unchanged."
      ],
      starterCode: `#include <stdio.h>

typedef int (*BinaryOp)(int, int);

int apply_op(BinaryOp op, int a, int b) {
    /* Call op(a, b) and return its result.
       The typedef above is the contract: op takes two ints, returns int. */
}

int add(int a, int b) {
    return a + b;
}

int multiply(int a, int b) {
    return a * b;
}

int main(void) {
    printf("%d\\n", apply_op(add, 10, 3));
    printf("%d\\n", apply_op(multiply, 10, 3));
    return 0;
}`,
      expectedOutput: "13\n30",
      expectedBehaviour: "apply_op(add, 10, 3) is 13 and apply_op(multiply, 10, 3) is 30, because apply_op calls whichever function it was passed.",
      hints: [
        "op is a BinaryOp: a pointer to a function(int, int) returning int.",
        "A function pointer is called with the same syntax as a function name: op(a, b).",
        "One return statement finishes it - no if, no switch on which function arrived."
      ],
      solution: {
        code: `#include <stdio.h>

typedef int (*BinaryOp)(int, int);

int apply_op(BinaryOp op, int a, int b) {
    return op(a, b);
}

int add(int a, int b) {
    return a + b;
}

int multiply(int a, int b) {
    return a * b;
}

int main(void) {
    printf("%d\\n", apply_op(add, 10, 3));
    printf("%d\\n", apply_op(multiply, 10, 3));
    return 0;
}`,
        explanation: "apply_op(add, 10, 3) stores add in op and computes op(10, 3) = 13; apply_op(multiply, 10, 3) computes 30. The callee is data (a pointer), so one body serves every callback that honours the typedef contract."
      },
      support: {
        simpler: "apply_op does not choose the operation - the caller chose it by passing the function pointer.",
        example: `int run(int (*f)(int), int x) {
    return f(x);
}`,
        steps: "1. Write return op(a, b); inside apply_op.\n2. Run it.\n3. The console shows 13 then 30."
      },
      check: {
        exactOutput: "13\n30",
        sourceRequires: [
          { pattern: /return\s+op\s*\(\s*a\s*,\s*b\s*\)/, message: "Call the callback parameter: return op(a, b);" }
        ],
        sourceForbids: [
          { pattern: /return\s+a\s*\+/, message: "apply_op must call op, not hard-code addition." }
        ],
        failure: "apply_op must return op(a, b) for whichever function is passed; the output is 13 then 30."
      },
      explanation: "The typedef is the callback contract, and calling through the parameter is what makes one function serve every operation."
    }),
    code("independent-dispatch", "Drive a dispatch table with a loop", {
      prompt: "ops already holds add, subtract and multiply. Write the loop in main that calls each entry with 20 and 5 and prints one result per line: 25, 15, 100.",
      instructions: [
        "Loop i from 0 to 2 (below the table size 3).",
        "Call ops[i](20, 5) and print the result with %d.",
        "Do not add if statements to choose the operation - the table chooses."
      ],
      starterCode: `#include <stdio.h>

typedef int (*BinaryOp)(int, int);

int add(int a, int b) {
    return a + b;
}

int subtract(int a, int b) {
    return a - b;
}

int multiply(int a, int b) {
    return a * b;
}

int main(void) {
    BinaryOp ops[3] = { add, subtract, multiply };

    /* Loop over the table: call ops[i](20, 5) and print each result. */

    return 0;
}`,
      expectedOutput: "25\n15\n100",
      expectedBehaviour: "ops[0](20, 5) is 25, ops[1](20, 5) is 15 and ops[2](20, 5) is 100, printed in table order.",
      hints: [
        "The table has 3 entries, so the loop condition is i < 3.",
        "ops[i] is the BinaryOp stored at position i; call it like any function pointer.",
        "20 + 5 = 25, 20 - 5 = 15, 20 * 5 = 100 - check each line as it prints."
      ],
      solution: {
        code: `#include <stdio.h>

typedef int (*BinaryOp)(int, int);

int add(int a, int b) {
    return a + b;
}

int subtract(int a, int b) {
    return a - b;
}

int multiply(int a, int b) {
    return a * b;
}

int main(void) {
    BinaryOp ops[3] = { add, subtract, multiply };

    for (int i = 0; i < 3; i++) {
        printf("%d\\n", ops[i](20, 5));
    }

    return 0;
}`,
        explanation: "BinaryOp ops[3] stores three pointers to function(int, int). Each iteration indexes the table and calls the stored function with (20, 5), so the printed order follows the table: add, subtract, multiply."
      },
      support: {
        simpler: "The array element is the function: ops[i] already is a callable BinaryOp.",
        example: `for (int i = 0; i < 3; i++) {
    printf("%d\\n", ops[i](20, 5));
}`,
        steps: "1. Write the for loop over i = 0, 1, 2.\n2. Print ops[i](20, 5) each time.\n3. Run: 25, 15, 100."
      },
      check: {
        exactOutput: "25\n15\n100",
        sourceRequires: [
          { pattern: /ops\[i\]\s*\(\s*20\s*,\s*5\s*\)/, message: "Call the table entry: ops[i](20, 5)." },
          { pattern: /for\s*\(\s*int\s+i\s*=\s*0\s*;\s*i\s*<\s*3/, message: "Loop over all three table entries." }
        ],
        sourceForbids: [],
        failure: "The loop must call ops[0], ops[1] and ops[2] with 20 and 5; the output is 25, 15, 100."
      },
      explanation: "A function pointer array turns selection-by-index into selection of behaviour, with the typedef keeping every entry the same shape."
    }),
    debug("debug-declarator", "The typedef that declared the wrong thing", {
      prompt: "This program will not compile: assigning add to a BinaryOp fails because the typedef does not describe a pointer to a function. Find the declarator mistake and fix the typedef line only.",
      instructions: [
        "Compare int *BinaryOp(int, int) with int (*BinaryOp)(int, int) - where does the * sit?",
        "Without the parentheses, BinaryOp is a function returning int *, not a pointer to a function.",
        "Parenthesise *BinaryOp so the pointer binds to the name before the parameter list."
      ],
      starterCode: `#include <stdio.h>

typedef int *BinaryOp(int, int);

int add(int a, int b) {
    return a + b;
}

int main(void) {
    BinaryOp op = add;
    printf("%d\\n", op(10, 3));
    return 0;
}`,
      expectedOutput: "13",
      expectedBehaviour: "With the corrected typedef, op holds add and op(10, 3) prints 13.",
      hints: [
        "int *BinaryOp(int, int) declares a function BinaryOp returning int * - add returns int, so the assignment is incompatible.",
        "The * must bind to the name BinaryOp first: int (*BinaryOp)(int, int).",
        "Do not change add, main or the call - only the typedef line is wrong."
      ],
      solution: {
        code: `#include <stdio.h>

typedef int (*BinaryOp)(int, int);

int add(int a, int b) {
    return a + b;
}

int main(void) {
    BinaryOp op = add;
    printf("%d\\n", op(10, 3));
    return 0;
}`,
        explanation: "typedef int *BinaryOp(int, int); declares a function type (returning int *), so BinaryOp op = add tries to store a function in a variable of function type. typedef int (*BinaryOp)(int, int); wraps the name in parentheses so BinaryOp is a pointer to function(int, int) returning int - exactly add's type."
      },
      support: {
        simpler: "Parentheses decide what the * applies to: (*BinaryOp) is a pointer named BinaryOp.",
        example: `typedef int (*Op)(int, int);   /* pointer to function */
typedef int *Op(int, int);     /* function returning int * - different! */`,
        steps: "1. Change the typedef to int (*BinaryOp)(int, int).\n2. Rebuild: no incompatible-assignment error.\n3. Run: 13."
      },
      check: {
        exactOutput: "13",
        sourceRequires: [
          { pattern: /typedef\s+int\s+\(\s*\*\s*BinaryOp\s*\)\s*\(\s*int\s*,\s*int\s*\)/, message: "BinaryOp must be a pointer to function: typedef int (*BinaryOp)(int, int);" }
        ],
        sourceForbids: [
          { pattern: /typedef\s+int\s+\*\s*BinaryOp/, message: "int *BinaryOp(int, int) is a function returning int *, not a function pointer." }
        ],
        failure: "The typedef must declare a pointer to function(int, int); the fixed program prints 13."
      },
      explanation: "Declarator precedence is the whole bug: * binds to the name only inside parentheses, and that one pair of parentheses changes a function type into a function pointer type."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Writing \`int *BinaryOp(int, int)\` - a function returning \`int *\` - when a pointer to function is meant. The parentheses in \`int (*BinaryOp)(int, int)\` are not decoration.
- Hard-coding an operation inside the receiver (always adding) instead of calling the callback parameter. The caller chose the behaviour; the receiver must invoke it.
- Calling through a possibly- \`NULL\` callback without a guard. Empty table slots are \`NULL\`; calling one is undefined behaviour.
- Indexing a dispatch table with an unvalidated index. The table and its valid index range are one contract.

**Summary**

- \`typedef int (*BinaryOp)(int, int);\` names the callback contract: two ints in, one int out.
- \`return op(a, b);\` calls whichever function was passed - behaviour as a parameter.
- \`BinaryOp ops[3] = { add, subtract, multiply };\` is a dispatch table; \`ops[i](20, 5)\` selects and calls in one expression.
`),
    choice("review", "Lesson review", {
      prompt: "Which typedef makes BinaryOp a pointer to a function taking two ints and returning int?",
      options: [
        { value: "pointer", label: "typedef int (*BinaryOp)(int, int);", feedback: "Correct - (*BinaryOp) binds the * to the name: a pointer to function(int, int) returning int." },
        { value: "funcptr2", label: "typedef int *BinaryOp(int, int);", feedback: "That declares a function returning int *. add cannot be stored in it - the debug step's bug." },
        { value: "plainfunc", label: "typedef int BinaryOp(int, int);", feedback: "That is a plain function type, not a pointer; variables of it cannot hold a chosen function like a value." },
        { value: "intptr", label: "typedef int (*BinaryOp)(int *, int *);", feedback: "The parameter types are part of the contract: this wants int-pointer parameters, so add(int, int) no longer matches." }
      ],
      correct: "pointer",
      explanation: "int (*BinaryOp)(int, int) reads as: BinaryOp is a pointer to a function taking (int, int) and returning int - the only shape add and multiply both fit."
    })
  ],
  commonMistakes: [
    { mistake: "Missing parentheses: typedef int *BinaryOp(int, int);", fix: "typedef int (*BinaryOp)(int, int); so the * binds to the name." },
    { mistake: "Receiver ignores its callback and hard-codes one operation.", fix: "Call the parameter: return op(a, b);" },
    { mistake: "Calling a NULL table entry.", fix: "Guard nullable callbacks with if (op != NULL) before calling." },
    { mistake: "Unvalidated dispatch-table index.", fix: "Check 0 <= index < table size before ops[index](...)." }
  ],
  summary: [
    "A callback contract is a typedef: int (*BinaryOp)(int, int) fixes the shape every callback must have.",
    "Calling through the parameter - op(a, b) - lets the caller supply the behaviour.",
    "An array of function pointers is a dispatch table selected by a validated index."
  ]
};