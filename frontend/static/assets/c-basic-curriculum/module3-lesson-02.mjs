// C Basic - Module 3, Lesson 2: Dynamic Memory
//
// Format mirrors the completed Module 2 lessons: execution of C steps stays
// gated on the approved C runner. Content is C17 and compiles clean under
// gcc -std=c17 -Wall -Wextra -Werror. Demo data is hardcoded; the reads
// teach the fgets validation pattern used by interactive versions.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Dynamic Memory",
  minutes: 32,
  objectives: [
    "Allocate a runtime-sized int array with malloc(count * sizeof *p) and check for NULL.",
    "Fill, read and total the allocated elements through the pointer.",
    "Release the block with free on every path and never use it afterwards.",
    "Choose calloc when zero-initialised elements are required."
  ],
  prerequisites: [
    "Module 3 Lesson 1: structs and arrays of structs.",
    "Module 2 Lessons 3-5: pointers, pointer arithmetic and safe fgets input."
  ],
  steps: [
    read("hook", "Storage sized by a value you only know at run time", `
A fixed array commits its size at compile time. When the count arrives as data - a demo constant here, a validated line in a real program - \`malloc\` asks the heap for that many bytes at run time:

\`\`\`c
#include <stdlib.h>

int count = 4;
int *scores = malloc((size_t)count * sizeof *scores);
if (scores == NULL) {
    printf("Error: out of memory\\n");
    return 1;
}
scores[0] = 10;
printf("%d\\n", scores[0]);
free(scores);
\`\`\`

- \`(size_t)count * sizeof *scores\` is the byte request: count elements times the size of one element. The idiom \`sizeof *scores\` cannot drift out of step with the pointer's type.
- \`malloc\` can fail and return \`NULL\`. Writing through \`NULL\` crashes, so the check comes **before** the first store.
- \`free(scores)\` returns the block. After that the pointer is dangling: reading or freeing it again is undefined behaviour, even though the variable still holds the old address.

\`malloc\` does not initialise the block: \`scores[0]\` holds an indeterminate value until you store to it.
`),
    read("pattern", "calloc, the loop bound, and freeing once", `
\`calloc(count, sizeof *p)\` differs in two ways: it takes the count and element size as separate arguments, and it **zero-initialises** every element:

\`\`\`c
int *values = calloc(3, sizeof *values);
if (values == NULL) {
    return 1;
}
/* values[0], values[1], values[2] are all 0 here */
values[0] = 1;
free(values);
\`\`\`

The loop that visits a heap block obeys the same rule as a fixed array: the count that sized the allocation is the count that bounds the loop, indexes 0 to count - 1. One \`count\` variable feeding both \`malloc\` and the loop prevents the classic sold-by-4, read-by-5 mismatch.

Free exactly once, on every path that leaves the function after a successful allocation. \`free(NULL)\` is safe and does nothing, which is why the early \`return 1\` after a failed allocation needs no cleanup.
`),
    read("apply", "Ownership: validate the count, then own the block", `
Dynamic memory adds an ownership question to every program: who allocated it, and on which path is it freed? The discipline in this course is fixed:

1. **Validate the count before allocating.** In an interactive program the count arrives as a line: \`fgets(buffer, (int)sizeof(buffer), stdin)\`, check not \`NULL\`, strip the newline, then \`strtol\` with an end-pointer check and a range test (\`1\` to a sane cap) before \`malloc\` sees the value. The exercises hardcode an already-validated count.
2. **Check the allocation result.** \`if (p == NULL) return 1;\` before any store.
3. **Use, then free once.** Every successful allocation is freed exactly once, and pointers are never dereferenced after \`free\`.

A leak is not a crash today; it is storage lost for the rest of the run. The habit that prevents it is writing the \`free\` beside the \`malloc\`, not remembering it later.
`),
    code("guided-heap-scores", "Guided practice: allocate, fill, total, free", {
      prompt: "Allocate count (4) ints with malloc, store 10, 20, 30, 40, print each on its own line, then Sum: 100, and free the block.",
      instructions: [
        "Allocate with malloc using count * sizeof *scores and check for NULL.",
        "Store the four values, loop i < count printing and summing.",
        "Print Sum: total, then free(scores) before returning."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    const int count = 4;
    int *scores = NULL;
    int total = 0;

    /* TODO: allocate count ints, check NULL, store 10, 20, 30, 40 and total them. */

    return 0;
}`,
      expectedOutput: "10\n20\n30\n40\nSum: 100",
      expectedBehaviour: "The program prints 10, 20, 30, 40 on separate lines, then Sum: 100.",
      hints: [
        "scores = malloc((size_t)count * sizeof *scores); then if (scores == NULL) return 1;",
        "Assign scores[0] = 10; scores[1] = 20; scores[2] = 30; scores[3] = 40;",
        "Loop i < count prints scores[i] and does total += scores[i]; free after the loop."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    const int count = 4;
    int *scores = NULL;
    int total = 0;

    scores = malloc((size_t)count * sizeof *scores);
    if (scores == NULL) {
        printf("Error: out of memory\\n");
        return 1;
    }

    scores[0] = 10;
    scores[1] = 20;
    scores[2] = 30;
    scores[3] = 40;

    for (int i = 0; i < count; i++) {
        printf("%d\\n", scores[i]);
        total += scores[i];
    }
    printf("Sum: %d\\n", total);

    free(scores);
    return 0;
}`,
        explanation: "The same count (4) sizes the malloc request (4 * sizeof *scores bytes), bounds the loop, and tells the stores how many slots exist. The NULL check runs before any store, and free runs exactly once after the last read."
      },
      support: {
        simpler: "scores[i] on a heap block behaves exactly like an array element. The only new lines are obtaining the block and handing it back.",
        example: "malloc asks for 4 ints. Stores fill indexes 0-3. The loop prints 10, 20, 30, 40 and totals 100. free returns the block.",
        steps: "1. Allocate and NULL-check.\n2. Store 10, 20, 30, 40.\n3. Loop i < count: print and total.\n4. Print Sum, free(scores), return 0.\n5. Run and compare all five lines."
      },
      check: {
        exactOutput: "10\n20\n30\n40\nSum: 100",
        sourceRequires: [
          { pattern: /malloc\s*\(\s*\(size_t\)count\s*\*\s*sizeof\s*\*scores\s*\)/, message: "Allocate count elements: malloc((size_t)count * sizeof *scores)." },
          { pattern: /scores\s*==\s*NULL/, message: "Check the allocation result for NULL before storing." },
          { pattern: /total\s*\+=\s*scores\[i\]/, message: "Accumulate each element into total." },
          { pattern: /for\s*\([^)]*i\s*<\s*count/, message: "Bound the loop by the same count used for the allocation." },
          { pattern: /free\s*\(\s*scores\s*\)/, message: "Free the block exactly once before returning." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." },
          { pattern: /\bscanf\s*\(/, message: "No scanf: the count and values are hardcoded demo data." }
        ],
        failure: "The output should be 10, 20, 30, 40 each on its own line, then Sum: 100."
      },
      explanation: "One count variable drives the allocation size and the loop bound; the NULL check guards the first store and free closes the ownership."
    }),
    code("independent-calloc-squares", "Independent practice: calloc squares and count them", {
      prompt: "Use calloc for 3 ints (they start at zero), store the squares 1, 4, 9, print each on its own line, then Count: 3, and free the block.",
      instructions: [
        "Allocate with calloc(3, sizeof *values) and check for NULL.",
        "Store values[0]=1, values[1]=4, values[2]=9 through the pointer.",
        "Print each element, then Count: 3, then free(values)."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *values = NULL;

    /* TODO: calloc 3 ints, check NULL, store 1, 4, 9, print them and the count. */

    return 0;
}`,
      expectedOutput: "1\n4\n9\nCount: 3",
      expectedBehaviour: "The program prints 1, 4, 9 on separate lines, then Count: 3.",
      hints: [
        "calloc takes count and element size separately: calloc(3, sizeof *values).",
        "calloc zeroes the block, so the stores overwrite 0, 0, 0 with 1, 4, 9.",
        "The loop bound is the same 3 passed to calloc."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *values = NULL;

    values = calloc(3, sizeof *values);
    if (values == NULL) {
        printf("Error: out of memory\\n");
        return 1;
    }

    values[0] = 1;
    values[1] = 4;
    values[2] = 9;

    for (int i = 0; i < 3; i++) {
        printf("%d\\n", values[i]);
    }
    printf("Count: %d\\n", 3);

    free(values);
    return 0;
}`,
        explanation: "calloc(3, sizeof *values) requests three zeroed ints. The three stores place 1, 4, 9, the loop bounded by the same 3 prints them, and free returns the block after the last read."
      },
      support: {
        simpler: "Same shape as the guided exercise, with calloc in place of malloc: allocate, check, store, print, free.",
        steps: "1. values = calloc(3, sizeof *values); NULL-check it.\n2. Store 1, 4, 9 at indexes 0, 1, 2.\n3. Loop i < 3 to print, then print Count: 3.\n4. free(values) before returning."
      },
      check: {
        exactOutput: "1\n4\n9\nCount: 3",
        sourceRequires: [
          { pattern: /calloc\s*\(\s*3\s*,\s*sizeof\s*\*values\s*\)/, message: "Allocate three zeroed elements with calloc(3, sizeof *values)." },
          { pattern: /values\s*==\s*NULL/, message: "Check the calloc result for NULL before storing." },
          { pattern: /values\[2\]\s*=\s*9/, message: "Store the third square, 9, at index 2." },
          { pattern: /free\s*\(\s*values\s*\)/, message: "Free the calloc block exactly once." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." },
          { pattern: /\bscanf\s*\(/, message: "No scanf: values are hardcoded demo data." }
        ],
        failure: "The output should be 1, 4, 9 each on its own line, then Count: 3."
      },
      explanation: "calloc supplies the same count to allocation and loop, and its zero-initialisation is overwritten by the three deliberate stores."
    }),
    debug("debug-heap-bound", "Debug: the heap total misses the last element", {
      prompt: "This program allocates 5 ints holding 8, 12, 20, 5, 15 and should print Sum: 60, but it prints Sum: 45. The allocation and stores are correct - fix the loop, changing as little as possible.",
      instructions: [
        "Work out which elements the printed 45 includes.",
        "Compare the loop bound with the count passed to malloc.",
        "Make the bound use the allocated count, then run."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    const int count = 5;
    int *marks = malloc((size_t)count * sizeof *marks);
    int total = 0;

    if (marks == NULL) {
        return 1;
    }
    marks[0] = 8;
    marks[1] = 12;
    marks[2] = 20;
    marks[3] = 5;
    marks[4] = 15;

    for (int i = 0; i < 4; i++) {
        total += marks[i];
    }
    printf("Sum: %d\\n", total);

    free(marks);
    return 0;
}`,
      expectedOutput: "Sum: 60",
      expectedBehaviour: "The program prints Sum: 60, the sum of all five allocated elements.",
      hints: [
        "45 is 8 + 12 + 20 + 5: marks[4] (15) never reaches the total.",
        "malloc was asked for count = 5 elements, so valid indexes are 0 to 4.",
        "Use the count variable itself as the bound: i < count."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    const int count = 5;
    int *marks = malloc((size_t)count * sizeof *marks);
    int total = 0;

    if (marks == NULL) {
        return 1;
    }
    marks[0] = 8;
    marks[1] = 12;
    marks[2] = 20;
    marks[3] = 5;
    marks[4] = 15;

    for (int i = 0; i < count; i++) {
        total += marks[i];
    }
    printf("Sum: %d\\n", total);

    free(marks);
    return 0;
}`,
        explanation: "The allocation holds 5 elements because count is 5, but the literal bound 4 stopped the loop after 4 elements and skipped marks[4] = 15. Bounding the loop by i < count keeps the read count identical to the allocated count."
      },
      support: {
        simpler: "malloc bought 5 elements; the loop only visited 4 of them. The fix is to loop over what was bought, using the same count.",
        steps: "1. 8 + 12 + 20 + 5 = 45, so 15 is missing.\n2. Replace i < 4 with i < count.\n3. Run: Sum: 60."
      },
      check: {
        exactOutput: "Sum: 60",
        sourceRequires: [
          { pattern: /i\s*<\s*count/, message: "Bound the loop by i < count, the allocated element count." },
          { pattern: /malloc\s*\(\s*\(size_t\)count\s*\*\s*sizeof\s*\*marks\s*\)/, message: "Keep allocating count elements." },
          { pattern: /free\s*\(\s*marks\s*\)/, message: "Keep freeing the block before returning." }
        ],
        sourceForbids: [
          { pattern: /i\s*<\s*4\s*;/, message: "The loop must not stop at 4 on a 5-element block." }
        ],
        failure: "The printed total should be Sum: 60, including the last element 15."
      },
      explanation: "Allocation count and loop bound must be the same number; using the count variable for both prevents silently skipping the final element."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Storing through the result of \`malloc\` without the \`NULL\` check first.
- Requesting \`count\` bytes instead of \`count * sizeof *p\` bytes, or \`sizeof(p)\` (pointer size) instead of \`sizeof *p\` (element size).
- Forgetting \`free\` on an early-return path, leaking the block.
- Reading or freeing after \`free\`, or freeing twice: the pointer is dangling once freed.
- Assuming \`malloc\` memory starts at zero; that guarantee belongs to \`calloc\`.

**Summary**

- \`malloc(count * sizeof *p)\` allocates; check \`NULL\`; use indexes 0 to count - 1; \`free\` once.
- \`calloc\` zeroes. One count variable should size the allocation and bound the loop.
- Ownership discipline: validate the count, check the result, free on every path.
`),
    choice("review", "Lesson review", {
      prompt: "What is the difference between malloc and calloc for int storage?",
      options: [
        { value: "calloczero", label: "calloc zero-initialises the elements; malloc leaves them uninitialised", feedback: "Correct. calloc(count, size) zeroes every element; malloc(count * size) leaves indeterminate values." },
        { value: "callocnever", label: "calloc never fails, unlike malloc", feedback: "Both can return NULL when memory is exhausted; both results must be checked." },
        { value: "malloczero", label: "malloc zeroes the block and calloc leaves garbage", feedback: "The guarantees are the other way round: zeroing is calloc's job." },
        { value: "callocchar", label: "calloc stores char values and malloc stores object bytes", feedback: "Both allocate raw storage for a pointer of your chosen type; only initialisation and argument shape differ." }
      ],
      correct: "calloczero",
      explanation: "calloc(count, sizeof *p) zero-fills count elements. malloc((size_t)count * sizeof *p) leaves the values indeterminate until stored."
    })
  ],
  commonMistakes: [
    { mistake: "Dereferencing malloc/calloc result without a NULL check", fix: "if (p == NULL) return 1; immediately after allocation, before any store." },
    { mistake: "Asking malloc for count bytes, or sizeof the pointer instead of the element", fix: "malloc((size_t)count * sizeof *p): byte count, element size from the pointee." },
    { mistake: "Leaking by returning early without free", fix: "Free on every path after a successful allocation; free(NULL) is a safe no-op." },
    { mistake: "Using or freeing the pointer after free", fix: "free exactly once as the last touch; the pointer is dangling afterwards." },
    { mistake: "Loop bound disagreeing with the allocated count", fix: "One count variable sizes the allocation and bounds the loop (i < count)." }
  ],
  summary: [
    "malloc((size_t)count * sizeof *p) allocates uninitialised storage; check NULL before use.",
    "calloc(count, sizeof *p) allocates zeroed storage with the same ownership rules.",
    "free exactly once on every path; never read, write or free a dangling pointer."
  ]
};