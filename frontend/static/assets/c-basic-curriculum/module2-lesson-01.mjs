// C Basic - Module 2, Lesson 1: Arrays
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// execution of C steps stays gated on the approved C runner. Content is C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Arrays",
  minutes: 28,
  objectives: [
    "Declare a fixed-size int array and initialise its elements in braces.",
    "Identify the first index (0) and the last valid index (size - 1).",
    "Iterate over every element with a for loop bounded by i < size.",
    "Accumulate a total from array elements without reading out of bounds."
  ],
  prerequisites: [
    "Module 1 Lessons 1-6: variables, for loops, decisions and accumulation."
  ],
  steps: [
    read("hook", "One name for many values of the same type", `
An array stores several values of the **same type** side by side under one name, like a row of numbered lockers. Declare how many lockers there are:

\`\`\`c
int scores[5];
\`\`\`

- \`[5]\` is the **size**: five \`int\` elements, nothing else. It is not "put 5 in the first locker".
- \`scores[0]\` is the first element and \`scores[4]\` is the last: valid indexes run from **0 to size - 1**.
- \`scores[5]\` does not exist. C does not check array indexes for you at run time, so reading it is undefined behaviour - the program may print garbage or crash.

\`\`\`c
int scores[5] = {0, 0, 0, 0, 0};
printf("%d\\n", scores[0]);   /* first element */
printf("%d\\n", scores[4]);   /* last element  */
\`\`\`

Every element has the same type, which is why one loop can visit them all in order.
`),
    read("pattern", "Initialisers and the counting loop", `
Supply the values at declaration with braces. When you leave the size empty, the compiler counts the initialisers:

\`\`\`c
int scores[] = {90, 80, 70, 85};   /* size is counted as 4 */
int marks[5] = {90, 80};           /* remaining 3 elements become 0 */
\`\`\`

That second line is a useful rule, not a detail: a **partially initialised array zero-fills the rest**. \`marks[2]\`, \`marks[3]\` and \`marks[4]\` are all \`0\`, never random leftovers.

To process every element, count with a loop whose condition stops **before** the size:

\`\`\`c
int total = 0;
for (int i = 0; i < 4; i++) {
    total += scores[i];
}
\`\`\`

\`i\` takes the values 0, 1, 2, 3 - exactly the four valid indexes. The accumulator starts at 0 and \`total += scores[i]\` adds one element per trip.
`),
    read("apply", "Choosing the size and guarding the bound", `
Three habits keep array code safe:

1. **One source of truth for the count.** Write the size once - a literal agreed with the initialiser list, or \`#define COUNT 4\` - and use that same count in the loop. If the array grows to five elements and the loop still stops at 4, the last element is silently skipped.
2. **The bound is \`< size\`, never \`<=\`.** With size 4, \`i <= 4\` visits index 4, one past the last element. Off-by-one errors here read memory you do not own.
3. **Ask the index question at every access.** Whenever you write \`scores[i]\`, check: is \`i\` guaranteed to stay between 0 and size - 1 on every trip through the loop?

An array also fixes its size at compile time in this course: every element must fit, and there is no "append" operation. That fixed size is a feature - the count is known, so the loop can be written exactly.
`),
    code("guided-sum", "Guided practice: print the scores and their sum", {
      prompt: "Complete the program so it prints each score in scores on its own line, then a final line Sum: 48. The scores are 12, 9, 20 and 7.",
      instructions: [
        "Loop i from 0 while i < 4, printing scores[i] each trip.",
        "Add scores[i] to total on every trip.",
        "After the loop, print Sum: followed by total using %d."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int scores[] = {12, 9, 20, 7};
    int total = 0;

    /* TODO: loop over the 4 scores, print each one and add it to total. */

    return 0;
}`,
      expectedOutput: "12\n9\n20\n7\nSum: 48",
      expectedBehaviour: "The program prints 12, 9, 20, 7 on separate lines, then Sum: 48.",
      hints: [
        "The loop condition is i < 4: indexes 0, 1, 2, 3 are the four valid ones.",
        "Print inside the loop with printf(\"%d\\n\", scores[i]);",
        "total += scores[i]; accumulates the sum; print it once after the loop."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int scores[] = {12, 9, 20, 7};
    int total = 0;

    for (int i = 0; i < 4; i++) {
        printf("%d\\n", scores[i]);
        total += scores[i];
    }
    printf("Sum: %d\\n", total);

    return 0;
}`,
        explanation: "The loop visits indexes 0 to 3, prints each element, and adds it to total. After the loop total is 12 + 9 + 20 + 7 = 48."
      },
      support: {
        simpler: "An array index counts lockers from 0. The loop variable i becomes the index, so the loop visits each locker in turn.",
        example: `int values[] = {3, 4};
for (int i = 0; i < 2; i++) {
    printf("%d\\n", values[i]);
}
/* prints 3 then 4 */`,
        steps: "1. Write for (int i = 0; i < 4; i++).\n2. Inside, print scores[i] and do total += scores[i];\n3. After the loop, print the Sum line.\n4. Run and compare all five lines."
      },
      check: {
        exactOutput: "12\n9\n20\n7\nSum: 48",
        sourceRequires: [
          { pattern: /int\s+scores\[\]\s*=\s*\{12,\s*9,\s*20,\s*7\}/, message: "Keep the given scores array and its four initialisers." },
          { pattern: /for\s*\(/, message: "Use a for loop to visit every index." },
          { pattern: /total\s*\+=/, message: "Add each element to total with total += scores[i];" }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be 12, 9, 20, 7 each on its own line, then Sum: 48."
      },
      explanation: "Indexing from 0 with a loop bound of i < size visits every element exactly once, and the accumulator gathers their sum."
    }),
    code("independent-highest", "Independent practice: find the highest mark", {
      prompt: "Write the loop that finds the largest value in scores {42, 87, 63, 91, 75} and prints Highest: 91. Start highest from the first element, not from 0.",
      instructions: [
        "Loop i from 1 to 4 (index 0 is already in highest).",
        "Replace highest whenever scores[i] is larger than it.",
        "Print Highest: followed by the final highest value."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int scores[] = {42, 87, 63, 91, 75};
    int highest = scores[0];

    /* TODO: visit the remaining elements and keep the largest. */

    return 0;
}`,
      expectedOutput: "Highest: 91",
      expectedBehaviour: "The program prints the single line Highest: 91.",
      hints: [
        "highest already holds scores[0], so the loop can start at i = 1.",
        "The test is if (scores[i] > highest).",
        "Assign inside the if: highest = scores[i];"
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int scores[] = {42, 87, 63, 91, 75};
    int highest = scores[0];

    for (int i = 1; i < 5; i++) {
        if (scores[i] > highest) {
            highest = scores[i];
        }
    }
    printf("Highest: %d\\n", highest);

    return 0;
}`,
        explanation: "Starting from scores[0] and replacing highest only when a larger element appears leaves the maximum, 91, after the last index."
      },
      support: {
        simpler: "Keep a champion variable. Each challenger replaces the champion only if it is strictly larger.",
        example: "Start with 42. 87 beats it, 63 does not, 91 beats 87, 75 does not. Champion: 91.",
        steps: "1. Loop i from 1 while i < 5.\n2. If scores[i] > highest, assign highest = scores[i];\n3. Print Highest: and highest after the loop.\n4. Run: Highest: 91."
      },
      check: {
        exactOutput: "Highest: 91",
        sourceRequires: [
          { pattern: /highest\s*=\s*scores\[0\]/, message: "Start highest from scores[0] so all-negative data would still work." },
          { pattern: /if\s*\(\s*scores\[i\]\s*>\s*highest\s*\)/, message: "Compare each element against the current highest." },
          { pattern: /for\s*\(/, message: "Use a loop with i < 5 to visit indexes 1 to 4." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO comment." }
        ],
        failure: "The output should be exactly Highest: 91."
      },
      explanation: "Tournament-style comparison over indexes 1 to 4 finds the maximum without ever reading past scores[4]."
    }),
    debug("debug-sum-bound", "Debug: the loop misses the last mark", {
      prompt: "This program should print Sum: 60 for the five marks 8, 12, 20, 5, 15, but it prints Sum: 45. The array is complete - fix the loop, change as little as possible.",
      instructions: [
        "Add up which elements the printed total includes.",
        "Check the largest index the loop ever reaches.",
        "Fix only the loop condition, then run again."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int marks[] = {8, 12, 20, 5, 15};
    int total = 0;

    for (int i = 0; i < 4; i++) {
        total += marks[i];
    }
    printf("Sum: %d\\n", total);

    return 0;
}`,
      expectedOutput: "Sum: 60",
      expectedBehaviour: "The program prints Sum: 60, the sum of all five marks.",
      hints: [
        "45 is 8 + 12 + 20 + 5: one element is missing.",
        "The loop reaches indexes 0 to 3, but the array has indexes 0 to 4.",
        "The bound must match the number of elements, 5."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int marks[] = {8, 12, 20, 5, 15};
    int total = 0;

    for (int i = 0; i < 5; i++) {
        total += marks[i];
    }
    printf("Sum: %d\\n", total);

    return 0;
}`,
        explanation: "With five elements the valid indexes are 0 to 4, so the condition i < 5 visits all of them. The old i < 4 stopped one element early and missed the final 15."
      },
      support: {
        simpler: "A loop bound of i < 4 makes four trips: i = 0, 1, 2, 3. Four trips means four elements summed, but the array holds five.",
        steps: "1. Compute 8 + 12 + 20 + 5 = 45 and notice 15 is missing.\n2. Count the array elements: 5.\n3. Change the condition to i < 5.\n4. Run: Sum: 60."
      },
      check: {
        exactOutput: "Sum: 60",
        sourceRequires: [
          { pattern: /i\s*<\s*5/, message: "Loop while i < 5 so indexes 0 to 4 are all visited." },
          { pattern: /total\s*\+=/, message: "Keep adding each element to total." }
        ],
        sourceForbids: [],
        failure: "The printed total should be Sum: 60, including the last element 15."
      },
      explanation: "Off-by-one in the safe direction: the loop stopped one trip early. Matching the bound to the element count fixes the total."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Using \`i <= size\` and reading one element past the end; valid indexes stop at size - 1.
- Counting indexes from 1; \`scores[0]\` is the first element and \`scores[1]\` the second.
- Forgetting that a short initialiser list zero-fills the remaining elements.
- Letting the loop bound disagree with the number of initialisers, silently skipping the last element.

**Summary**

- \`int scores[5];\` reserves five elements; \`int scores[] = {90, 80};\` counts them for you.
- Indexes run 0 to size - 1; partial initialisers become 0.
- Iterate with \`i < size\`, accumulate deliberately, and never read past the last index.
`),
    choice("review", "Lesson review", {
      prompt: "For the declaration int scores[5]; which statement is correct?",
      options: [
        { value: "last4", label: "scores[4] is the last element, and scores[5] is outside the array", feedback: "Correct. Five elements are indexed 0, 1, 2, 3, 4; index 5 does not exist." },
        { value: "fifth", label: "scores[5] is the fifth element because C counts from 1", feedback: "C arrays count from 0, so the fifth element is scores[4]." },
        { value: "size-val", label: "scores[5] safely holds the size value 5", feedback: "The size is compile-time reservation, not a stored element. Index 5 reads out of bounds." },
        { value: "compiler", label: "The compiler stops the program if scores[5] is read", feedback: "C does not bounds-check array accesses at run time; reading scores[5] is undefined behaviour." }
      ],
      correct: "last4",
      explanation: "An array of size 5 has indexes 0 through 4. Index 5 is one past the last element and must never be read or written."
    })
  ],
  commonMistakes: [
    { mistake: "Looping with i <= size and reading one past the last element", fix: "Loop with i < size so the largest index reached is size - 1." },
    { mistake: "Assuming the first element is scores[1]", fix: "Indexes start at 0: the first element is scores[0] and the last is scores[size - 1]." },
    { mistake: "Loop bound smaller than the initialiser count", fix: "Keep one count for the array and the loop; a bound of 4 on a 5-element array skips the last element." },
    { mistake: "Expecting uninitialised elements to be 0 in int scores[5];", fix: "Only a partial initialiser zero-fills the rest. A bare declaration leaves elements uninitialised." }
  ],
  summary: [
    "int scores[5] reserves five elements indexed 0 to 4.",
    "int scores[] = {90, 80} lets the compiler count, and short lists zero-fill.",
    "Iterate with i < size and accumulate element by element."
  ]
};