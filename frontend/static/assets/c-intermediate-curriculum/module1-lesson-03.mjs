// C Intermediate - Module 1, Lesson 3: Pointers as References
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Pointers as References",
  minutes: 25,
  objectives: [
    "Explain what a pointer stores and what * and & do.",
    "Write an out-parameter that changes the caller's variable.",
    "Return status and data together through pointer and return value.",
    "Diagnose a missing-address-of call from its compiler error."
  ],
  prerequisites: [
    "C Intermediate Module 1 Lessons 1-2: functions, prototypes, scope and static."
  ],
  steps: [
    read("hook", "A pointer is an address with a type", `
Lesson 1 established that parameters are copies. The way out is not a loophole - it is a different value entirely: the variable's **address**. A pointer stores an address and names the type of what lives there:

\`\`\`c
int score = 42;
int *p = &score;     /* p holds the address of score */

printf("%d\n", *p);  /* 42 - follow the address, read the value */
*p = 50;             /* write through the pointer: score is now 50 */
\`\`\`

Two operators carry the whole idea:

- \`&x\` - "the address of x" (a pointer value).
- \`*p\` - "the thing p points at" (read or write).

The \`int *\` type matters: a pointer knows how big its target is and how to interpret its bits. An address without a type would just be a number.
`),
    read("out", "Out-parameters: the by-reference pattern", `
Combine addresses with lesson 1's by-value rule and you get the standard C pattern for "give me back a result through my parameter":

\`\`\`c
int divide(int a, int b, int *remainder) {
    if (b == 0) {
        return 0;                 /* status: failed */
    }
    *remainder = a % b;           /* data out through the pointer */
    return 1;                     /* status: ok */
}

int main(void) {
    int rem = 0;
    if (divide(17, 5, &rem)) {
        printf("remainder %d\n", rem);   /* remainder 2 */
    }
    return 0;
}
\`\`\`

The caller passes \`&rem\`; the function writes \`*remainder\`. C functions return one value - so the convention is: **return value = status**, out-parameter = data. You will see this shape across the entire C standard library (\`scanf\`, \`fgets\`, \`strtol\` all work this way).
`),
    read("safety", "Rules that keep pointers honest", `
A pointer is only as good as what it points at. Three rules prevent most beginner bugs:

1. **Initialise or null it.** \`int *p = NULL;\` says "pointing at nothing" explicitly; an uninitialised pointer points somewhere random.
2. **Check before you follow.** Dereferencing NULL crashes the program: \`if (p != NULL) { use *p; }\`.
3. **The target must outlive the pointer.** Taking the address of a local variable is fine *inside* its function; returning that address to the caller hands back a pointer to memory that died when the function returned. Return values and out-parameters to caller-owned variables are always safe - dangling returns are not.

Note the mirror of lesson 2: parameters are copies, but the *address* is a copy of a pointer that still leads to the caller's original storage. Nothing escapes by value - the address is the bridge.
`),
    code("guided-swap", "Swap through pointers", {
      prompt: "Complete swap so it exchanges the two caller variables through their addresses. The program prints 7 then 3.",
      instructions: [
        "Swap *a and *b using a local int temp.",
        "Do not change main - it already passes addresses.",
        "Print inside main stays as it is."
      ],
      starterCode: `#include <stdio.h>

void swap(int *a, int *b) {
    /* Exchange the values that a and b point at. */
}

int main(void) {
    int x = 3;
    int y = 7;
    swap(&x, &y);
    printf("%d\\n", x);
    printf("%d\\n", y);
    return 0;
}`,
      expectedOutput: "7\n3",
      expectedBehaviour: "swap exchanges the caller's x and y through their addresses.",
      hints: [
        "temp = *a; copies the value a points at.",
        "Then *a = *b; and *b = temp;",
        "The function takes addresses - that is why main passes &x, &y."
      ],
      solution: {
        code: `#include <stdio.h>

void swap(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}

int main(void) {
    int x = 3;
    int y = 7;
    swap(&x, &y);
    printf("%d\\n", x);
    printf("%d\\n", y);
    return 0;
}`,
        explanation: "The parameters are copies of addresses, but those addresses still lead to the caller's variables - writing through them changes x and y."
      },
      support: {
        simpler: "*p means 'the thing p points at' - read or write it like a normal variable.",
        example: `void bump(int *n) {
    *n = *n + 1;
}
int v = 5;
bump(&v);   /* v is now 6 */`,
        steps: "1. Save *a into temp.\n2. Copy *b into *a.\n3. Copy temp into *b.\n4. Run: 7 then 3."
      },
      check: {
        exactOutput: "7\n3",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /void\s+swap\s*\(\s*int\s*\*\s*\w+\s*,\s*int\s*\*\s*\w+\s*\)/, message: "swap takes two int pointers." },
          { pattern: /\*\s*\w+\s*=\s*\*\s*\w+\s*;/, message: "Write through the pointers with *a = *b style assignments." }
        ],
        sourceForbids: [],
        failure: "The caller's values must come back swapped: 7 then 3."
      },
      explanation: "swap is the canonical proof that pointers reach back into the caller's storage."
    }),
    code("independent-minmax", "Status plus data", {
      prompt: "Write find_min so it returns 1 and stores the smallest value through *out when the array has elements, and returns 0 when n is 0. Do not change main.",
      instructions: [
        "Return 0 immediately when n <= 0.",
        "Assume *out starts unset: walk the array, keep the smallest in a local, store through *out at the end.",
        "Return 1 on success."
      ],
      starterCode: `#include <stdio.h>

int find_min(const int *values, int n, int *out) {
    /* 1) n <= 0: return 0.
       2) Otherwise find the smallest value.
       3) Store it through out and return 1. */
}

int main(void) {
    int data[] = {8, 3, 9, 1, 6};
    int min = 0;
    if (find_min(data, 5, &min)) {
        printf("%d\\n", min);
    }
    return 0;
}`,
      expectedOutput: "1",
      expectedBehaviour: "The smallest element (1) arrives through the out-parameter; the return value says it worked.",
      hints: [
        "Start with int best = values[0]; then loop from index 1.",
        "values[i] < best means best = values[i];",
        "Finish with *out = best; return 1;"
      ],
      solution: {
        code: `#include <stdio.h>

int find_min(const int *values, int n, int *out) {
    if (n <= 0) {
        return 0;
    }
    int best = values[0];
    for (int i = 1; i < n; i++) {
        if (values[i] < best) {
            best = values[i];
        }
    }
    *out = best;
    return 1;
}

int main(void) {
    int data[] = {8, 3, 9, 1, 6};
    int min = 0;
    if (find_min(data, 5, &min)) {
        printf("%d\\n", min);
    }
    return 0;
}`,
        explanation: "Status rides the return value; data rides the out-parameter. The caller checks the status before trusting *out - the discipline the standard library runs on."
      },
      support: {
        simpler: "Return the yes/no; hand back the answer through the pointer.",
        example: `int parse(const char *text, int *value) {
    if (!text) return 0;
    *value = 42;
    return 1;
}`,
        steps: "1. Guard n <= 0 with return 0.\n2. Track best in a loop.\n3. *out = best; return 1;\n4. Run: 1."
      },
      check: {
        exactOutput: "1",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /return\s+0\s*;/, message: "Return 0 for the empty case." },
          { pattern: /\*\s*out\s*=/, message: "Store the result through the out-parameter." },
          { pattern: /return\s+1\s*;/, message: "Return 1 on success." }
        ],
        sourceForbids: [],
        failure: "find_min must report success and deliver 1 through out."
      },
      explanation: "One function, two channels: the C idiom for everything that can fail."
    }),
    debug("debug-missing-ampersand", "The address that never arrived", {
      prompt: "This program should print 42, but the compiler refuses: passing int to parameter of type int * - a pointer type is required. Fix the call.",
      instructions: [
        "Read the error: bump expects int *, main passed an int.",
        "bump wants the address of n, not its value.",
        "Add the address-of operator at the call."
      ],
      starterCode: `#include <stdio.h>

void bump(int *n) {
    *n = *n + 1;
}

int main(void) {
    int value = 41;
    bump(value);
    printf("%d\\n", value);
    return 0;
}`,
      expectedOutput: "42",
      expectedBehaviour: "bump receives the address of value and increments it to 42.",
      hints: [
        "The parameter is int *n - an address.",
        "bump(value) hands over 41, a plain number with no address.",
        "bump(&value) passes where value lives."
      ],
      solution: {
        code: `#include <stdio.h>

void bump(int *n) {
    *n = *n + 1;
}

int main(void) {
    int value = 41;
    bump(&value);
    printf("%d\\n", value);
    return 0;
}`,
        explanation: "The compiler caught the type mismatch: int vs int *. With &value, bump writes through the address and value becomes 42."
      },
      support: {
        simpler: "A pointer parameter wants an address: call with &variable.",
        example: `int n = 0;
increment(&n);   /* not increment(n); */`,
        steps: "1. Find the call bump(value).\n2. Change it to bump(&value).\n3. Rebuild: 42."
      },
      check: {
        exactOutput: "42",
        sourceRequires: [
          { pattern: /bump\s*\(\s*&\s*\w+\s*\)/, message: "Pass the address: bump(&value)." }
        ],
        sourceForbids: [],
        failure: "The call must pass an address; the program then prints 42."
      },
      explanation: "The pointer type system earns its keep: the mismatch is a compile error, not a crash."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Passing the value where the address is wanted (\`bump(n)\` vs \`bump(&n)\`) - the compiler catches this one; the reverse mistake (\`*n\` inside the function without checking NULL) it cannot.
- Dereferencing without checking - NULL and uninitialised pointers crash on use.
- Returning the address of a local variable - the target dies with the function.
- Confusing \`*p\` (follow the pointer) with \`p\` (the address itself).

**Summary**

- \`&x\` takes an address; \`*p\` follows one; the pointer's type says what lives there.
- Out-parameters + a status return value = the C idiom for results that can fail.
- Check pointers before following them.
- Targets must outlive the pointer.
`),
    choice("review", "Lesson review", {
      prompt: "Given int n = 5; and int *p = &n; which expression reads the value 5?",
      options: [
        { value: "star", label: "*p", feedback: "Correct - * follows the address in p back to n and reads its value." },
        { value: "p", label: "p", feedback: "p is the address of n - a number, not the stored value." },
        { value: "amp", label: "&p", feedback: "That is the address of the pointer variable itself, one level further out." },
        { value: "nstar", label: "n*", feedback: "There is no postfix * in C; dereference is a prefix operator." }
      ],
      correct: "star",
      explanation: "p holds the address; *p is the value at that address. The two are one dereference apart."
    })
  ],
  commonMistakes: [
    { mistake: "Value passed where an address is required", fix: "Use &variable at the call site; the pointer type demands it." },
    { mistake: "Dereferencing an unchecked pointer", fix: "Test for NULL (and validity) before every use." },
    { mistake: "Returning an address of a local", fix: "Return values, or write into caller-owned storage via parameters." }
  ],
  summary: [
    "& takes addresses; * follows them.",
    "Pointers give C its by-reference behaviour.",
    "Status returns + out-parameters is the C convention.",
    "Initialise pointers; check before use; respect lifetimes."
  ]
};