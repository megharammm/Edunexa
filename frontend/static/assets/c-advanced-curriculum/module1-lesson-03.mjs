// C Advanced - Module 1, Lesson 3: Pointers to Pointers
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Pointers to Pointers",
  minutes: 25,
  objectives: [
    "Read a T ** declaration as 'address of a pointer'.",
    "Write an out-parameter that reassigns the caller's pointer.",
    "Iterate an array of strings through char **.",
    "Diagnose a double-dereference mistake from its compiler error."
  ],
  prerequisites: [
    "C Advanced Module 1 Lessons 1-2: bitwise operations and integer representation.",
    "C Intermediate: pointers as references and out-parameters."
  ],
  steps: [
    read("hook", "One more level of indirection", `
A pointer is an address. A **pointer to a pointer** is the address of a variable that itself holds an address:

\`\`\`c
int value = 42;
int *p = &value;        /* p: address of value       */
int **pp = &p;          /* pp: address of p          */

printf("%d\n", **pp);   /* follow twice: value       */
\`\`\`

Each \`*\` follows one link: \`*pp\` is \`p\` (an \`int *\`), \`**pp\` is \`value\` (an \`int\`). Read the declaration backwards - \`int **pp\` is "pp is a pointer to a pointer to int" - and the types stay straight.

Why want this? For exactly the reason lesson-3-of-Intermediate introduced out-parameters - except now the thing being modified is itself a pointer.
`),
    read("out", "Out-parameters that reseat pointers", `
Lesson 3 of Intermediate changed a caller's *int*. Some functions must change the caller's *pointer* - where it points:

\`\`\`c
int link(int **slot, int *target) {
    if (!slot) {
        return 0;
    }
    *slot = target;      /* the caller's pointer now points at target */
    return 1;
}

int main(void) {
    int a = 1;
    int b = 2;
    int *p = &a;
    link(&p, &b);
    printf("%d\n", *p);  /* 2 - p was reseated */
    return 0;
}
\`\`\`

Passing \`&p\` gives the function the address of the pointer variable; writing \`*slot = target\` reassigns what \`p\` points at. This is how list-prepend, buffer-realloc and node-insert functions report a new head or a moved buffer back to the caller: the "new head of the list" is a pointer, and the function must reach the caller's copy of it.
`),
    read("argv", "char **: the array of strings", `
The other everyday \`T **\` is an array whose elements are pointers. \`main\` receives one:

\`\`\`c
int main(int argc, char **argv)
\`\`\`

\`argv\` points at a sequence of \`char *\` values - each a string - so \`argv[0]\` is a \`char *\` (the program name), \`argv[1]\` the first argument:

\`\`\`c
for (int i = 0; i < argc; i++) {
    printf("%s\n", argv[i]);
}
\`\`\`

The two-level shape generalises: any table of strings (menus, error names, config keys) is a \`char **\` - a pointer to an array of pointers to characters. Distinguish \`char **argv\` (mutable array of pointers) from \`const char **\` (the strings are read-only): const correctness at the second level is next lesson's topic.
`),
    code("guided-reseat", "Reseat the caller's pointer", {
      prompt: "Complete pick so the caller's pointer ends up aiming at the larger of two values. The program prints 9.",
      instructions: [
        "Compare *a and *b - the values the two source pointers indicate.",
        "Assign the winner's address through slot: *slot = ...",
        "Do not change main."
      ],
      starterCode: `#include <stdio.h>

void pick(int **slot, int *a, int *b) {
    /* Point *slot at the larger of a and b. */
}

int main(void) {
    int x = 4;
    int y = 9;
    int *chosen = &x;
    pick(&chosen, &x, &y);
    printf("%d\\n", *chosen);
    return 0;
}`,
      expectedOutput: "9",
      expectedBehaviour: "chosen now points at y, so *chosen is 9.",
      hints: [
        "The comparison is between *a and *b - values.",
        "The assignment stores an address: *slot = (the winner);",
        "*slot = (*a >= *b) ? a : b; does it in one line."
      ],
      solution: {
        code: `#include <stdio.h>

void pick(int **slot, int *a, int *b) {
    *slot = (*a >= *b) ? a : b;
}

int main(void) {
    int x = 4;
    int y = 9;
    int *chosen = &x;
    pick(&chosen, &x, &y);
    printf("%d\\n", *chosen);
    return 0;
}`,
        explanation: "pick never touches x or y - it changes which one chosen points at. The double pointer is the bridge to the caller's pointer variable."
      },
      support: {
        simpler: "*slot is the caller's pointer. Assign an address to it and the caller's pointer moves.",
        example: `void reset(int **slot) {
    *slot = 0;   /* caller's pointer becomes NULL */
}`,
        steps: "1. Compare *a with *b.\n2. Store the winning address in *slot.\n3. Run: 9."
      },
      check: {
        exactOutput: "9",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /void\s+pick\s*\(\s*int\s*\*\*\s*\w+\s*,/, message: "pick's first parameter is int **slot." },
          { pattern: /\*\s*slot\s*=/, message: "Assign through the double pointer: *slot = ..." }
        ],
        sourceForbids: [],
        failure: "chosen must end up pointing at the larger value: 9."
      },
      explanation: "Reseating pointers through T ** is how C functions hand back new heads, new buffers and new owners."
    }),
    code("independent-table", "Print a table of strings", {
      prompt: "Complete print_all so it prints each string in the names table, one per line. The program prints three lines: Ada, Linus, Grace.",
      instructions: [
        "Loop i from 0 to count - 1.",
        "names[i] is a char * - print it with %s.",
        "Do not change main or the table."
      ],
      starterCode: `#include <stdio.h>

void print_all(char **names, int count) {
    /* Print each string, one per line. */
}

int main(void) {
    char *names[] = {"Ada", "Linus", "Grace"};
    print_all(names, 3);
    return 0;
}`,
      expectedOutput: "Ada\nLinus\nGrace",
      expectedBehaviour: "Each element of the pointer array is printed as a string.",
      hints: [
        "names[i] is a char * - exactly what %s wants.",
        "The loop runs count times.",
        "printf(\"%s\\\\n\", names[i]); is the body."
      ],
      solution: {
        code: `#include <stdio.h>

void print_all(char **names, int count) {
    for (int i = 0; i < count; i++) {
        printf("%s\\n", names[i]);
    }
}

int main(void) {
    char *names[] = {"Ada", "Linus", "Grace"};
    print_all(names, 3);
    return 0;
}`,
        explanation: "A char ** is a pointer to an array of char * values; index it once for a string, and %s prints the characters it points at."
      },
      support: {
        simpler: "First * gets you a string (char *); the string's characters follow from there.",
        example: `char *cmds[] = {"start", "stop"};
printf("%s\\n", cmds[1]);   /* stop */`,
        steps: "1. Loop from 0 to count - 1.\n2. Print names[i] with %s.\n3. Run: three lines."
      },
      check: {
        exactOutput: "Ada\nLinus\nGrace",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /void\s+print_all\s*\(\s*char\s*\*\*\s*\w+\s*,\s*int\s+\w+\s*\)/, message: "Keep the char ** parameter." },
          { pattern: /%s/, message: "Print each element as a string with %s." }
        ],
        sourceForbids: [],
        failure: "The three names, one per line, in order."
      },
      explanation: "argv-style tables are the everyday char **: index to a pointer, follow to characters."
    }),
    debug("debug-one-star", "The dereference that stopped one link short", {
      prompt: "This program should print 2, but the compiler rejects it: assignment to 'int *' from incompatible pointer type 'int **'. One dereference is missing. Fix the assignment inside reseat.",
      instructions: [
        "Read the error: an int ** is being stored where an int * belongs.",
        "reseat receives &p - the address of the pointer.",
        "Assign through one dereference: *slot = target;"
      ],
      starterCode: `#include <stdio.h>

void reseat(int **slot, int *target) {
    slot = target;
}

int main(void) {
    int a = 1;
    int b = 2;
    int *p = &a;
    reseat(&p, &b);
    printf("%d\\n", *p);
    return 0;
}`,
      expectedOutput: "2",
      expectedBehaviour: "p ends up pointing at b, so the program prints 2.",
      hints: [
        "slot holds the address of p; assigning to slot changes the local copy only.",
        "*slot is the caller's actual pointer variable.",
        "*slot = target; reseats p in main."
      ],
      solution: {
        code: `#include <stdio.h>

void reseat(int **slot, int *target) {
    *slot = target;
}

int main(void) {
    int a = 1;
    int b = 2;
    int *p = &a;
    reseat(&p, &b);
    printf("%d\\n", *p);
    return 0;
}`,
        explanation: "slot = target rebinds the function's parameter - a copy. *slot = target writes through the address into main's p. One character, the entire lesson."
      },
      support: {
        simpler: "Parameter assignment dies with the call; write through the pointer to reach the caller.",
        example: `void fix(int **slot) {
    *slot = 0;    /* reaches the caller */
    /* slot = 0;  changes only the local copy */
}`,
        steps: "1. Find slot = target;\n2. Add the dereference: *slot = target;\n3. Rebuild: 2."
      },
      check: {
        exactOutput: "2",
        sourceRequires: [
          { pattern: /\*\s*slot\s*=\s*target\s*;/, message: "Reseat the caller's pointer: *slot = target;" }
        ],
        sourceForbids: [],
        failure: "The caller's pointer must move: the program prints 2."
      },
      explanation: "The missing dereference is the double-pointer twin of lesson-3-of-Intermediate's missing &: without it you edit the copy, not the caller."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Assigning to the \`T **\` parameter instead of \`*param\` - the caller's pointer never moves.
- Dereferencing \`char **argv\` elements twice (\`**argv[i]\`) when one level (\`argv[i]\`) is the string.
- Confusing \`char **\` with \`char [][]\` - a pointer array and a 2D char array are different layouts.
- Forgetting the level count when reading declarations: read \`int **pp\` backwards.

**Summary**

- \`T **\` = address of a pointer; each \`*\` follows one link.
- Reseating out-parameters (\`*slot = target\`) let functions move the caller's pointers.
- \`char **argv\` is the standard array-of-strings shape.
- One dereference reaches the caller's pointer; two reach its target.
`),
    choice("review", "Lesson review", {
      prompt: "Given int v = 7; int *p = &v; int **pp = &p; which is the int value 7?",
      options: [
        { value: "two", label: "**pp", feedback: "Correct - follow pp to p, then p to v." },
        { value: "one", label: "*pp", feedback: "*pp is p itself - an int *, not the int." },
        { value: "zero", label: "pp", feedback: "pp is the address of p - two links away from the value." },
        { value: "amp", label: "&pp", feedback: "That is the address of pp - a third level." }
      ],
      correct: "two",
      explanation: "Each * follows one link: pp -> p -> v, so **pp is the int."
    })
  ],
  commonMistakes: [
    { mistake: "Assigning to the T ** instead of *param", fix: "One dereference reaches the caller's pointer; assign through it." },
    { mistake: "Over-dereferencing char ** elements", fix: "argv[i] is already the string; do not follow it again." },
    { mistake: "Confusing pointer arrays with 2D arrays", fix: "char ** is an array of pointers; char[][] is one contiguous block." }
  ],
  summary: [
    "T ** is an address of a pointer; ** follows both links.",
    "Out-parameters can reseat caller-owned pointers.",
    "char ** is the array-of-strings shape (argv).",
    "slot = target changes a copy; *slot = target changes the caller."
  ]
};