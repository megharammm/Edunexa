// C Intermediate - Module 2, Lesson 3: Dynamic Memory
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated C runner
// passes its security review and the owner approves exposing it. Content
// targets C17 and compiles clean with -std=c17 -Wall -Wextra -Werror.
// Every allocation in the solutions is freed exactly once by its owner.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Dynamic Memory",
  minutes: 30,
  objectives: [
    "Allocate heap storage with malloc using the sizeof *pointer idiom, and check for NULL.",
    "Follow the malloc/free discipline: allocate once, use, and free exactly once.",
    "State the ownership rules: one owner frees, copying a pointer does not copy ownership.",
    "Diagnose a leak where the last pointer to an allocation is lost without free."
  ],
  prerequisites: [
    "C Intermediate Module 2 Lessons 1-2: structs and tagged unions.",
    "C Basic: pointers, arrays, and struct pointer access with ->."
  ],
  steps: [
    read("hook", "Heap memory lives until you free it", `
Stack variables die when their function returns. **Heap** memory from \`malloc\` (in <stdlib.h>) lives until you explicitly say otherwise - that is both its power and its burden:

\`\`\`c
int *data = malloc(4 * sizeof *data);   /* room for 4 ints, where data points */
if (data == NULL) {
    return 1;                            /* allocation failed: handle it now */
}
data[0] = 1;                             /* heap storage indexed like an array */
free(data);                              /* exactly once, by the owner */
\`\`\`

Read the size expression carefully: \`sizeof *data\` is the size of one int, derived from the pointer's own type, so it can never disagree with the declaration. \`malloc\` returns \`void *\`, which C converts to any pointer type implicitly - no cast needed. And \`malloc\` can fail: a NULL check is part of the allocation, not decoration after it.
`),
    read("discipline", "The malloc/free discipline", `
Four rules keep heap code correct:

- **Allocate with the count times element size**, and check the result for NULL before touching it.
- **Free exactly once.** \`free(NULL)\` is a harmless no-op, but freeing the same block twice is undefined behaviour - the heap may crash or corrupt silently.
- **Never use a pointer after freeing it.** The bytes may be recycled for another allocation at any moment; reading or writing them is a use-after-free bug.
- **Set the pointer to NULL after freeing it** (\`free(p); p = NULL;\`). A dangling pointer that becomes NULL fails loudly if touched again, instead of quietly reading recycled memory.

A related allocator, \`calloc(count, size)\`, zeroes its block - handy when fresh zeroes matter; \`malloc\` leaves the bytes uninitialized, so fill before you read.
`),
    read("ownership", "Ownership: one owner, one free", `
Memory bugs in C are mostly **ownership** bugs. The rules:

- Whoever obtains an allocation **owns** it and is responsible for freeing it exactly once - usually the function that allocated it, or a documented caller.
- Copying a pointer copies the address, not ownership. Two pointers to one block must never both free it.
- Overwriting the last pointer to a block **loses** it forever: nobody can free memory nobody can name. That is a **leak**.

\`\`\`c
int *make(void) {
    int *p = malloc(sizeof *p);
    if (p == NULL) { return NULL; }
    *p = 42;
    return p;          /* ownership passes to the caller */
}
/* caller: int *q = make(); ... free(q); q = NULL; */
\`\`\`

When ownership moves across a function boundary, say so in the function: either it frees before returning, or it returns the pointer and its caller frees. Lesson 4 grows these blocks with realloc, under exactly the same ownership.
`),
    code("guided-malloc", "Allocate an array and fill it with squares", {
      prompt: "Store the first four squares (1, 4, 9, 16) in the malloc'd array, print their sum, and free the array. The output should be: 30",
      instructions: [
        "In the fill loop, store (i + 1) * (i + 1) into data[i].",
        "Keep the NULL check after malloc and the free(data) before return.",
        "Do not change the allocation size or the printing code."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *data = malloc(4 * sizeof *data);
    if (data == NULL) {
        return 1;
    }
    for (int i = 0; i < 4; i++) {
        data[i] = 0;
        /* TODO: store (i + 1) * (i + 1) in data[i]. */
    }
    int total = 0;
    for (int i = 0; i < 4; i++) {
        total += data[i];
    }
    printf("%d\\n", total);
    free(data);
    return 0;
}`,
      expectedOutput: "30",
      expectedBehaviour: "The array holds 1, 4, 9 and 16; the sum printed is 30, and the block is freed before return.",
      hints: [
        "i runs 0 to 3, so i + 1 runs 1 to 4: (i + 1) * (i + 1) gives the squares.",
        "The allocation already uses the idiom malloc(4 * sizeof *data) - keep it.",
        "main owns data, so main frees it exactly once before returning."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *data = malloc(4 * sizeof *data);
    if (data == NULL) {
        return 1;
    }
    for (int i = 0; i < 4; i++) {
        data[i] = (i + 1) * (i + 1);
    }
    int total = 0;
    for (int i = 0; i < 4; i++) {
        total += data[i];
    }
    printf("%d\\n", total);
    free(data);
    return 0;
}`,
        explanation: "malloc reserves four ints (checked for NULL), the loop stores the squares 1, 4, 9, 16, the second loop sums them to 30, and free(data) returns the block exactly once. Output: 30."
      },
      support: {
        simpler: "malloc(count * sizeof *ptr): count elements, sized from the pointer's own type.",
        example: `double *scores = malloc(3 * sizeof *scores);
if (scores == NULL) { return 1; }
scores[0] = 9.5;
free(scores);`,
        steps: "1. Replace data[i] = 0; with data[i] = (i + 1) * (i + 1);\n2. Keep the NULL check and free(data).\n3. Run: the console shows 30."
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
          { pattern: /malloc\(4 \* sizeof \*data\)/, message: "Allocate 4 ints with malloc(4 * sizeof *data)." },
          { pattern: /\(i \+ 1\) \* \(i \+ 1\)/, message: "Store the square (i + 1) * (i + 1) in each element." },
          { pattern: /free\(data\)/, message: "Free the owned block exactly once with free(data)." }
        ],
        sourceForbids: [],
        failure: "The array must hold the four squares, be NULL-checked, and be freed once; the output is 30."
      },
      explanation: "malloc with the sizeof idiom plus a NULL check, fill before reading, free exactly once by the owner - the whole discipline in one small program."
    }),
    code("independent-struct", "Allocate one struct on the heap", {
      prompt: "Fill the heap-allocated Student with the name Ada and score 92 using ->, print it, then free the struct. The output should be: Ada 92",
      instructions: [
        "After the NULL check, copy Ada into s->name with strcpy and set s->score to 92.",
        "Keep the allocation as malloc(sizeof *s) and the free(s) before return.",
        "Print s->name and s->score with the existing printf."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Student {
    char name[20];
    int score;
};

int main(void) {
    struct Student *s = malloc(sizeof *s);
    if (s == NULL) {
        return 1;
    }
    s->name[0] = '\\0';
    s->score = 0;
    /* TODO: strcpy(s->name, "Ada") and set s->score to 92. */
    printf("%s %d\\n", s->name, s->score);
    free(s);
    return 0;
}`,
      expectedOutput: "Ada 92",
      expectedBehaviour: "The heap struct holds Ada and 92; the printf shows Ada 92, and free(s) releases the single struct before main returns.",
      hints: [
        "s is a pointer to a struct, so fields use -> : s->score, not s.score.",
        "String members need strcpy - arrays cannot be assigned with =.",
        "sizeof *s is the size of the whole struct, counted by the pointer's type."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct Student {
    char name[20];
    int score;
};

int main(void) {
    struct Student *s = malloc(sizeof *s);
    if (s == NULL) {
        return 1;
    }
    strcpy(s->name, "Ada");
    s->score = 92;
    printf("%s %d\\n", s->name, s->score);
    free(s);
    return 0;
}`,
        explanation: "malloc(sizeof *s) reserves one Student on the heap; -> fills its fields (strcpy for the name array); main as owner prints the record and frees it exactly once. Output: Ada 92."
      },
      support: {
        simpler: "One pointer, one struct: sizeof *s sizes the allocation, -> reaches the fields.",
        example: `struct Point { int x; int y; };
struct Point *p = malloc(sizeof *p);
if (p != NULL) {
    p->x = 3;
    p->y = 4;
    free(p);
}`,
        steps: "1. strcpy(s->name, \"Ada\"); replaces the two placeholder lines.\n2. Set s->score = 92;\n3. Run: the console shows Ada 92."
      },
      check: {
        exactOutput: "Ada 92",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /malloc\(sizeof \*s\)/, message: "Allocate one struct with malloc(sizeof *s)." },
          { pattern: /strcpy\(s->name, "Ada"\)/, message: "Copy Ada into s->name with strcpy." },
          { pattern: /s->score = 92;/, message: "Set s->score to 92 through the pointer." },
          { pattern: /free\(s\)/, message: "Free the owned struct with free(s)." }
        ],
        sourceForbids: [],
        failure: "The struct must be heap-allocated, filled through ->, printed, and freed; the output is Ada 92."
      },
      explanation: "Heap structs follow the same rules as heap arrays: size from the pointer type, NULL check, -> for fields, and exactly one free by the owner."
    }),
    debug("debug-leak", "Fix the leak: free before returning", {
      prompt: "sum_pair prints the correct 42, but it leaks its allocation on every call: the block is never freed and becomes unreachable when the function returns. Fix the ownership so the output stays 42 and nothing leaks.",
      instructions: [
        "Find who owns data: sum_pair allocated it, so sum_pair must free it before returning.",
        "Add free(data); just before return total; - do not free anything else.",
        "Keep the printed result at 42."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

static int sum_pair(void) {
    int *data = malloc(2 * sizeof *data);
    if (data == NULL) {
        return -1;
    }
    data[0] = 20;
    data[1] = 22;
    int total = data[0] + data[1];
    return total;
}

int main(void) {
    printf("%d\\n", sum_pair());
    return 0;
}`,
      expectedOutput: "42",
      expectedBehaviour: "sum_pair frees its block before returning, so the program still prints 42 but leaks nothing.",
      hints: [
        "The output is already right - this bug is invisible in the output and visible in the ownership.",
        "data is local to sum_pair; when sum_pair returns, the only pointer to the block dies with it.",
        "The owner frees exactly once: free(data); immediately before return total; is the whole fix."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

static int sum_pair(void) {
    int *data = malloc(2 * sizeof *data);
    if (data == NULL) {
        return -1;
    }
    data[0] = 20;
    data[1] = 22;
    int total = data[0] + data[1];
    free(data);
    return total;
}

int main(void) {
    printf("%d\\n", sum_pair());
    return 0;
}`,
        explanation: "sum_pair owns data, so it must free it before returning. Without free(data), the block leaks on every call - correct output, wasted heap. Output: 42."
      },
      support: {
        simpler: "No free before return means no owner ever returns the block. Leaks hide; ownership does not.",
        steps: "1. Add free(data); between computing total and returning it.\n2. Re-run: the console still shows 42.\n3. The difference is the heap, not the output."
      },
      check: {
        exactOutput: "42",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /free\(data\)/, message: "Free the owned block with free(data) before returning." }
        ],
        sourceForbids: [],
        failure: "sum_pair must free its allocation before returning; the output is 42 with no leak."
      },
      explanation: "Every malloc needs a matching free by its owner. Returning without freeing leaks the block no matter how correct the printed answer looks."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Dereferencing a malloc result without the NULL check - allocation failure becomes a crash.
- Freeing twice, or using the pointer after free: both are undefined behaviour on recycled bytes.
- Copying a pointer and letting both copies free the same block - one owner, one free.
- Overwriting the last pointer to a block (or returning without freeing) and leaking it forever.

**Summary**

- malloc(n * sizeof *p) sizes storage from the pointer's type; always NULL-check.
- Free exactly once, by the owner; then set the pointer to NULL.
- Ownership transfers only when a function returns a pointer its caller must free.
- A leak prints perfectly correct output - audit ownership, not just results.
`),
    choice("review", "Lesson review", {
      prompt: "After free(p), which sequence is safe?",
      options: [
        { value: "null-it", label: "Set p = NULL and never dereference or free p again.", feedback: "Correct - NULL makes later misuse fail loudly instead of touching recycled bytes." },
        { value: "use-it", label: "Read p[0] once more, since the bytes are probably still there.", feedback: "The block may already be recycled. Any use after free is undefined behaviour." },
        { value: "free-again", label: "Call free(p) again at cleanup to be extra sure.", feedback: "Double-free is undefined behaviour - exactly once means once." },
        { value: "copy-it", label: "Copy p into another variable that now also owns the block.", feedback: "A copy shares the address, not a second ownership - two frees would follow." }
      ],
      correct: "null-it",
      explanation: "free(p); p = NULL; retires the pointer: no dereference, no second free, and any accidental use crashes visibly instead of corrupting recycled memory."
    })
  ],
  commonMistakes: [
    { mistake: "Skipping the NULL check after malloc", fix: "Test the result before any dereference; return or handle failure immediately." },
    { mistake: "Double-free or use-after-free", fix: "Free exactly once, then set the pointer to NULL and never touch it again." },
    { mistake: "Leaking by losing the last pointer", fix: "Free before overwriting or returning; the owner is responsible until free is called." }
  ],
  summary: [
    "malloc(count * sizeof *ptr) with a NULL check is the allocation idiom.",
    "Free exactly once by the owner, then NULL the pointer.",
    "Copying a pointer does not copy ownership.",
    "Leaks keep correct output - check ownership, not just results."
  ]
};