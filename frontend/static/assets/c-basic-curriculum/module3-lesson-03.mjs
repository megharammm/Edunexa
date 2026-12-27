// C Basic - Module 3, Lesson 3: More Dynamic Memory
//
// Format mirrors the completed Module 2 lessons: execution of C steps stays
// gated on the approved C runner. Content is C17 and compiles clean under
// gcc -std=c17 -Wall -Wextra -Werror. Demo data is hardcoded; the reads
// teach the realloc-and-validate pattern used by interactive versions.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "More Dynamic Memory",
  minutes: 34,
  objectives: [
    "Grow a heap array with realloc through a temporary pointer so failure keeps the original block.",
    "Keep a count variable in step with every successful reallocation.",
    "Avoid leaks by freeing the (possibly moved) block exactly once.",
    "Choose between fixed capacity, doubling growth and exact-size realloc for record storage."
  ],
  prerequisites: [
    "Module 3 Lesson 2: malloc/calloc, NULL checks and free discipline.",
    "Module 3 Lesson 1: structs stored in arrays."
  ],
  steps: [
    read("hook", "When the block must grow after it was allocated", `
\`realloc\` resizes a heap block. It may extend it in place, or allocate a new block, copy the contents, and free the old one - so the address can change:

\`\`\`c
int *tmp = realloc(scores, 8 * sizeof *scores);
if (tmp == NULL) {
    /* the ORIGINAL scores block is still valid here */
    free(scores);
    return 1;
}
scores = tmp;   /* only now adopt the new address */
\`\`\`

The temporary pointer is the whole safety story. Writing \`scores = realloc(scores, ...)\` directly destroys the only copy of the old address when realloc fails: the original block leaks and can never be freed. With \`tmp\`, failure leaves \`scores\` untouched and still owned by you; success lets you swing the pointer to \`tmp\` and forget the old address, which realloc already freed.
`),
    read("pattern", "count grows only on success, capacity is not count", `
Resizing code keeps two numbers apart. **count** is how many elements are in use; **capacity** is how many the current block can hold. A grow operation looks like this:

\`\`\`c
int *tmp = realloc(scores, 8 * sizeof *scores);
if (tmp == NULL) {
    free(scores);
    return 1;
}
scores = tmp;
count = 8;    /* the block now holds 8 elements */
scores[4] = 55;
free(scores);
\`\`\`

Only after the successful assignment does \`count\` rise to match the new block. Update it before success and the loop bound claims elements that were never allocated. Update it never, and the new elements - however correctly stored - are silently skipped by every loop.

Doubling the capacity (\`capacity * 2\`) amortises copying for append-heavy code; exact-size realloc is fine for the small, known growths in this course. Either way the rule is identical: reallocate through \`tmp\`, adopt on success, then update count.
`),
    read("apply", "Resizing whole records and validating new sizes", `
The same pattern resizes an array of structs, because \`sizeof *p\` follows the element type automatically:

\`\`\`c
Student *tmp = realloc(students, 4 * sizeof *students);
if (tmp == NULL) { free(students); return 1; }
students = tmp;
students[3] = (Student){104, "Meena", 88};
\`\`\`

In an interactive program the new capacity arrives as a line too: \`fgets\` it, strip the newline, \`strtol\` with the end-pointer check, and reject sizes outside a sane range **before** realloc sees them - a negative or absurd size is a request for undefined behaviour, not data. Demo code here uses small validated constants instead.

Two leak rules close the lesson. Never assign realloc's result over the only pointer to the old block, and remember that a successful realloc may have freed the old address: any other pointer copied from it earlier is now dangling.
`),
    code("guided-realloc-grow", "Guided practice: grow 2 scores to 4", {
      prompt: "Allocate 2 ints holding 5 and 7, realloc through a temporary pointer to 4, store 9 and 11 in the new slots, print all four values, then Sum: 32, and free.",
      instructions: [
        "Allocate 2 ints with malloc and check NULL.",
        "realloc via tmp to 4 elements; on NULL free the original and return 1.",
        "Adopt tmp, store 9 and 11, loop i < 4 printing and summing, print Sum, free."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *scores = malloc(2 * sizeof *scores);
    int total = 0;

    if (scores == NULL) {
        return 1;
    }
    scores[0] = 5;
    scores[1] = 7;

    /* TODO: realloc via a temporary pointer to 4 elements, add 9 and 11, print and sum. */

    return 0;
}`,
      expectedOutput: "5\n7\n9\n11\nSum: 32",
      expectedBehaviour: "The program prints 5, 7, 9, 11 on separate lines, then Sum: 32.",
      hints: [
        "int *tmp = realloc(scores, 4 * sizeof *scores); then NULL-check tmp.",
        "Adopt the new block only on success: scores = tmp;",
        "The loop bound must become 4 to visit the new elements; free at the end."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *scores = malloc(2 * sizeof *scores);
    int total = 0;

    if (scores == NULL) {
        return 1;
    }
    scores[0] = 5;
    scores[1] = 7;

    int *tmp = realloc(scores, 4 * sizeof *scores);
    if (tmp == NULL) {
        free(scores);
        return 1;
    }
    scores = tmp;

    scores[2] = 9;
    scores[3] = 11;

    for (int i = 0; i < 4; i++) {
        printf("%d\\n", scores[i]);
        total += scores[i];
    }
    printf("Sum: %d\\n", total);

    free(scores);
    return 0;
}`,
        explanation: "realloc through tmp either fails (original block still owned, freed on the error path) or succeeds with a 4-element block possibly at a new address. Adopting tmp, storing 9 and 11, and looping to the new count of 4 prints 5, 7, 9, 11 totalling 32; free releases whichever block scores finally points to."
      },
      support: {
        simpler: "tmp is a spare key: try the new lock with tmp first, and only hand over the original pointer when the new block exists.",
        example: "Block of 2 grows to 4. Old values 5, 7 are copied across; 9 and 11 fill the new slots. Total 32.",
        steps: "1. int *tmp = realloc(scores, 4 * sizeof *scores); NULL-check tmp (free original on failure).\n2. scores = tmp;\n3. Store 9, 11; loop i < 4 printing and totalling.\n4. Print Sum: 32, free(scores).\n5. Run and compare all five lines."
      },
      check: {
        exactOutput: "5\n7\n9\n11\nSum: 32",
        sourceRequires: [
          { pattern: /realloc\s*\(\s*scores\s*,\s*4\s*\*\s*sizeof\s*\*scores\s*\)/, message: "Grow to 4 elements through realloc(scores, 4 * sizeof *scores)." },
          { pattern: /int\s*\*\s*tmp\s*=\s*realloc/, message: "Receive realloc's result in a temporary pointer tmp." },
          { pattern: /tmp\s*==\s*NULL/, message: "Check tmp for NULL before adopting it." },
          { pattern: /scores\s*=\s*tmp\s*;/, message: "Adopt tmp into scores only after the NULL check." },
          { pattern: /scores\[3\]\s*=\s*11/, message: "Store 11 in the last new slot." },
          { pattern: /i\s*<\s*4/, message: "Loop to the new count of 4 elements." },
          { pattern: /free\s*\(\s*scores\s*\)/, message: "Free the (possibly moved) block once at the end." }
        ],
        sourceForbids: [
          { pattern: /scores\s*=\s*realloc\s*\(/, message: "Never assign realloc directly over scores: failure would leak the original block." },
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be 5, 7, 9, 11 each on its own line, then Sum: 32."
      },
      explanation: "realloc-via-tmp keeps the original block reachable on failure, adopts the new address on success, and the updated loop bound visits all four elements."
    }),
    code("independent-grow-records", "Independent practice: grow a student array and average it", {
      prompt: "Allocate 2 Student records {101, 80} and {102, 90}, realloc through a temporary pointer to 3, add {103, 70}, then print Count: 3 and Average: 80 (integer division) and free.",
      instructions: [
        "Allocate 2 records with malloc and NULL-check.",
        "realloc via tmp to 3 records and add {103, 70}.",
        "Sum the scores in a loop bounded by the new count 3, print Count and integer Average, then free."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int id;
    int score;
} Student;

int main(void) {
    Student *students = malloc(2 * sizeof *students);

    if (students == NULL) {
        return 1;
    }
    students[0] = (Student){101, 80};
    students[1] = (Student){102, 90};

    /* TODO: grow to 3 records via tmp, add {103, 70}, print Count and Average. */

    return 0;
}`,
      expectedOutput: "Count: 3\nAverage: 80",
      expectedBehaviour: "The program prints Count: 3 then Average: 80.",
      hints: [
        "sizeof *students follows the struct type, so the realloc expression needs no change of shape.",
        "After adopting tmp, students[2] is a whole record: assign (Student){103, 70}.",
        "Total 80 + 90 + 70 = 240; integer average is 240 / 3 = 80."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

typedef struct {
    int id;
    int score;
} Student;

int main(void) {
    Student *students = malloc(2 * sizeof *students);
    int total = 0;

    if (students == NULL) {
        return 1;
    }
    students[0] = (Student){101, 80};
    students[1] = (Student){102, 90};

    Student *tmp = realloc(students, 3 * sizeof *students);
    if (tmp == NULL) {
        free(students);
        return 1;
    }
    students = tmp;

    students[2] = (Student){103, 70};

    for (int i = 0; i < 3; i++) {
        total += students[i].score;
    }
    printf("Count: %d\\n", 3);
    printf("Average: %d\\n", total / 3);

    free(students);
    return 0;
}`,
        explanation: "The structs ride along with realloc exactly like ints: the two existing records are copied to the grown block, the third record is stored at index 2, and the loop bounded by the new count 3 totals 240. Integer division gives Average: 80, and free releases the grown block once."
      },
      support: {
        simpler: "Records are just bigger ints for realloc purposes: same tmp pattern, same count update, member access for the total.",
        steps: "1. Student *tmp = realloc(students, 3 * sizeof *students); NULL-check.\n2. students = tmp; students[2] = (Student){103, 70};\n3. Loop i < 3: total += students[i].score;\n4. Print Count: 3 and Average: total / 3; free(students)."
      },
      check: {
        exactOutput: "Count: 3\nAverage: 80",
        sourceRequires: [
          { pattern: /realloc\s*\(\s*students\s*,\s*3\s*\*\s*sizeof\s*\*students\s*\)/, message: "Grow to 3 records with realloc(students, 3 * sizeof *students)." },
          { pattern: /Student\s*\*\s*tmp\s*=\s*realloc/, message: "Receive the result in a temporary pointer." },
          { pattern: /students\s*=\s*tmp\s*;/, message: "Adopt tmp only after the NULL check." },
          { pattern: /students\[2\]\s*=\s*\(Student\)\{103,\s*70\}/, message: "Add the third record {103, 70} at index 2." },
          { pattern: /total\s*\+=\s*students\[i\]\.score/, message: "Total the score member over the 3 records." },
          { pattern: /free\s*\(\s*students\s*\)/, message: "Free the grown block once." }
        ],
        sourceForbids: [
          { pattern: /students\s*=\s*realloc\s*\(/, message: "Never assign realloc directly over students." },
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be Count: 3 then Average: 80."
      },
      explanation: "The realloc-through-tmp pattern is element-type agnostic: struct records grow, copy and free exactly like ints."
    }),
    debug("debug-stale-count", "Debug: the grown elements are stored but never counted", {
      prompt: "This program grows a 2-element array to 4, stores 9 and 11 in the new slots, and should print Sum: 32 - but it prints Sum: 12. The allocation, realloc and stores are all correct; fix the stale count usage, changing as little as possible.",
      instructions: [
        "12 is 5 + 7: which elements does the printed total include?",
        "Find the count the loop uses and compare it with the grown block size.",
        "Update the loop to the new count after the successful realloc."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int count = 2;
    int *scores = malloc((size_t)count * sizeof *scores);
    int total = 0;

    if (scores == NULL) {
        return 1;
    }
    scores[0] = 5;
    scores[1] = 7;

    int *tmp = realloc(scores, 4 * sizeof *scores);
    if (tmp == NULL) {
        free(scores);
        return 1;
    }
    scores = tmp;
    scores[2] = 9;
    scores[3] = 11;

    for (int i = 0; i < count; i++) {
        total += scores[i];
    }
    printf("Sum: %d\\n", total);

    free(scores);
    return 0;
}`,
      expectedOutput: "Sum: 32",
      expectedBehaviour: "The program prints Sum: 32 including the two grown elements.",
      hints: [
        "count is still 2, the pre-growth value, so the loop visits only 5 and 7.",
        "realloc succeeded, so the block now holds 4 elements and count may rise.",
        "Set count = 4 right after adopting tmp; the existing loop then sums all four."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int count = 2;
    int *scores = malloc((size_t)count * sizeof *scores);
    int total = 0;

    if (scores == NULL) {
        return 1;
    }
    scores[0] = 5;
    scores[1] = 7;

    int *tmp = realloc(scores, 4 * sizeof *scores);
    if (tmp == NULL) {
        free(scores);
        return 1;
    }
    scores = tmp;
    count = 4;
    scores[2] = 9;
    scores[3] = 11;

    for (int i = 0; i < count; i++) {
        total += scores[i];
    }
    printf("Sum: %d\\n", total);

    free(scores);
    return 0;
}`,
        explanation: "The block grew to 4 elements but count stayed at its pre-growth value 2, so the loop bounded by i < count summed only 5 + 7 = 12 even though 9 and 11 were stored correctly. Setting count = 4 only after the successful realloc makes the same loop total all four elements: Sum: 32."
      },
      support: {
        simpler: "count is a claim about the block. After growth the claim must be updated, or every loop believes the old, smaller size.",
        steps: "1. Notice 12 = 5 + 7: the new elements are skipped by the old bound.\n2. Add count = 4; immediately after scores = tmp;.\n3. Run: Sum: 32 with the loop unchanged."
      },
      check: {
        exactOutput: "Sum: 32",
        sourceRequires: [
          { pattern: /count\s*=\s*4\s*;/, message: "Update count to the grown size after adopting tmp." },
          { pattern: /i\s*<\s*count/, message: "Keep the loop bounded by the (now updated) count." },
          { pattern: /int\s*\*\s*tmp\s*=\s*realloc/, message: "Keep reallocating through the temporary pointer." }
        ],
        sourceForbids: [
          { pattern: /scores\s*=\s*realloc\s*\(/, message: "Never assign realloc directly over scores." }
        ],
        failure: "The printed total should be Sum: 32, including 9 and 11."
      },
      explanation: "count must be updated only on realloc success; a stale count silently excludes correctly stored new elements."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Writing \`p = realloc(p, ...)\`: on failure the original block's address is lost and leaked.
- Updating \`count\` before the NULL check, claiming elements that were never allocated.
- Forgetting to update \`count\` after growth, so new elements are stored but never visited.
- Keeping a second pointer to the pre-realloc address and using it after realloc may have moved the block.
- Freeing the old pointer manually after a successful realloc, which already freed it (double free).

**Summary**

- Reallocate through \`tmp\`, check \`NULL\`, adopt on success, then update count - in that order.
- On failure the original block is still yours: free it and report the error.
- The pattern works unchanged for struct records because \`sizeof *p\` follows the element type.
`),
    choice("review", "Lesson review", {
      prompt: "Why must realloc's result go into a temporary pointer instead of directly back into the original variable?",
      options: [
        { value: "leakfailure", label: "On failure realloc returns NULL; assigning it directly would lose the still-valid original block and leak it", feedback: "Correct. With tmp, failure leaves the original pointer intact so it can still be used or freed." },
        { value: "faster", label: "It makes the copy faster because the compiler optimises the extra variable away", feedback: "The copy behaviour is identical; the temporary exists purely to preserve the original address on failure." },
        { value: "alwaysmove", label: "realloc always moves the block, so the old variable must be overwritten immediately", feedback: "realloc may extend in place or move; either way the safe pattern checks the result before adopting it." },
        { value: "zerofills", label: "A separate variable is required for realloc to zero-fill the new elements", feedback: "realloc does not initialise new elements; the temporary pointer has nothing to do with zero-filling." }
      ],
      correct: "leakfailure",
      explanation: "realloc(p, n) returns NULL on failure while p's block stays valid. p = realloc(p, n) would overwrite p with NULL and leak the block forever."
    })
  ],
  commonMistakes: [
    { mistake: "Assigning realloc result directly over the only pointer", fix: "int *tmp = realloc(p, ...); check tmp; p = tmp; so failure keeps p valid." },
    { mistake: "Updating count before the success check", fix: "count = newSize only after tmp passes its NULL check and is adopted." },
    { mistake: "Stale count after growth skips new elements", fix: "Set count = newSize right after adopting tmp; loops bound by count then visit everything." },
    { mistake: "Using a copied pre-realloc pointer after the block may have moved", fix: "Treat every pointer to the old address as dangling after a successful realloc; keep only the adopted one." },
    { mistake: "Manually freeing the old address after successful realloc", fix: "realloc already freed/moved it; free only the final adopted pointer, once." }
  ],
  summary: [
    "realloc through a temporary, NULL-check, adopt, then update count.",
    "On failure the original block is still owned and must be freed by the error path.",
    "sizeof *p makes the same pattern work for ints and for struct records."
  ]
};