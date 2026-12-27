// C Basic - Module 3, Lesson 5: Defensive C
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Defensive C",
  minutes: 25,
  objectives: [
    "Treat out-of-range indices and NULL pointers as conditions to check, not assumptions to trust.",
    "Write accessors that validate bounds and pointers before touching memory.",
    "Copy strings into fixed buffers with an explicit capacity and a guaranteed terminator.",
    "Diagnose an off-by-one loop that reads one element past the end."
  ],
  prerequisites: [
    "C Basic Module 2 Lessons 1 and 4: arrays and pointer arithmetic.",
    "C Basic Module 3 Lesson 4: files - the same NULL discipline, applied to pointers."
  ],
  steps: [
    read("hook", "C trusts you completely. That is the problem.", `
Higher-level languages stop your program when something is wrong: an index out of range throws, a null reference is caught. C does none of that. An out-of-range index reads whatever bytes sit there; a dereferenced NULL pointer may crash, may corrupt, may silently misbehave - the language simply makes no promise.

That makes **defensive checking your job**, not the runtime's. The habit has three checks, in order of how often they save you:

- **bounds**: is this index inside 0..count-1?
- **NULL**: did this pointer actually get a value?
- **capacity**: does the destination have room, including the terminator?

None of these are optional politeness. Each one is the difference between a program that behaves the same way every run and one that works until the day it doesn't.
`),
    read("model", "Access with a guard, not with hope", `
Wrap raw access in a small function that makes the safety visible:

\`\`\`c
int safe_get(const int *values, size_t count, size_t index, int fallback) {
    if (values == NULL || index >= count) {
        return fallback;
    }
    return values[index];
}
\`\`\`

The two guards read as one sentence: *no array, or index past the end, is the caller's fallback*. Now every caller states what happens when the request is impossible - no surprise exits, no garbage values.

For text, the third guard (capacity) gets its own shape. \`strncpy\` copies up to the capacity but does **not** terminate if the source is longer - the classic trap. A defensive copy does the terminator's job itself:

\`\`\`c
void copy_bounded(char *dst, size_t cap, const char *src) {
    size_t i = 0;
    while (i + 1 < cap && src[i] != '\\0') {
        dst[i] = src[i];
        i++;
    }
    dst[i] = '\\0';     /* always terminates, always */
}
\`\`\`
`),
    read("apply", "Undefined behaviour is not a crash - that's the trap", `
The nastiest property of out-of-bounds access is that it often *appears to work*: the byte past your array is frequently harmless, so the program runs for months before the layout changes and it doesn't. C's name for this is **undefined behaviour** - not "a crash", but "no promises at all". The program may read a stale value, a neighbouring variable, or anything else.

That is why the loop condition is the most important line of array code:

\`\`\`c
for (size_t i = 0; i < count; ++i) {   /* count-1 is the last index */
    total += values[i];
}
\`\`\`

The debug step is exactly this bug with \`<=\`: one extra read, past the end, sometimes harmless, always wrong. The fix is the comparison - and the discipline is checking bounds at the boundary of your data structures, once, so the rest of the program can trust the guard.
`),
    code("guarded-access", "Guided practice: a bounds-and-NULL-checked accessor", {
      prompt: "Implement safe_get so it returns values[index] only when values is not NULL and index is inside 0..count-1; otherwise it returns the fallback. The demo prints 30, then -1, then -1.",
      instructions: [
        "First guard: values == NULL returns the fallback.",
        "Second guard: index >= count returns the fallback.",
        "Only after both checks may the function read values[index]."
      ],
      starterCode: `#include <stdio.h>

int safe_get(const int *values, size_t count, size_t index, int fallback) {
    /* TODO: NULL check, bounds check, then the real read */
    return fallback;
}

int main(void) {
    int values[4] = {10, 20, 30, 40};
    printf("%d\\n", safe_get(values, 4, 2, -1));
    printf("%d\\n", safe_get(values, 4, 9, -1));
    printf("%d\\n", safe_get(NULL, 4, 0, -1));
    return 0;
}`,
      expectedOutput: "30\n-1\n-1",
      hints: [
        "index >= count is the bounds failure - count-1 is the last valid index.",
        "|| chains the two guards: either one being true means fallback.",
        "The NULL check comes first; a NULL array has no index 0."
      ],
      solution: {
        code: `#include <stdio.h>

int safe_get(const int *values, size_t count, size_t index, int fallback) {
    if (values == NULL || index >= count) {
        return fallback;
    }
    return values[index];
}

int main(void) {
    int values[4] = {10, 20, 30, 40};
    printf("%d\\n", safe_get(values, 4, 2, -1));
    printf("%d\\n", safe_get(values, 4, 9, -1));
    printf("%d\\n", safe_get(NULL, 4, 0, -1));
    return 0;
}`,
        explanation: "Both guards are explicit: index 2 is inside the array so 30 prints, index 9 and a NULL array both fall back to -1 - and no invalid read ever happens."
      },
      support: {
        simpler: "Write the two conditions as one if before the read.",
        example: "if (values == NULL || index >= count) { return fallback; }",
        steps: "1. Add the combined guard.\n2. Run.\n3. 30, -1, -1."
      },
      check: {
        exactOutput: "30\n-1\n-1",
        sourceRequires: [
          { pattern: /values == NULL/, message: "Guard against a NULL array." },
          { pattern: /index >= count/, message: "Guard against an out-of-range index." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The demo must print 30, -1, -1 - the invalid requests never touch memory."
      },
      explanation: "One guarded accessor turns every unsafe read in the program into an explicit, checkable decision."
    }),
    code("independent-bounded-copy", "Independent practice: a copy that always terminates", {
      prompt: "Implement copy_bounded so it copies at most cap-1 characters from src into dst and always writes the terminator. With a 4-byte buffer the demo prints wat, and with an 8-byte buffer it prints hi.",
      instructions: [
        "Stop copying when i + 1 == cap - one byte must remain for '\\\\0'.",
        "Also stop at the source's own terminator.",
        "Write dst[i] = '\\\\0' after the loop, unconditionally."
      ],
      starterCode: `#include <stdio.h>

void copy_bounded(char *dst, size_t cap, const char *src) {
    /* TODO: copy at most cap-1 chars, then terminate */
}

int main(void) {
    char small[4];
    char roomy[8];
    copy_bounded(small, sizeof small, "watermelon");
    copy_bounded(roomy, sizeof roomy, "hi");
    printf("%s\\n", small);
    printf("%s\\n", roomy);
    return 0;
}`,
      expectedOutput: "wat\nhi",
      hints: [
        "sizeof small is 4 - three characters fit, the fourth is the terminator.",
        "The loop condition guards BOTH the capacity and the source end.",
        "Terminating after the loop covers the empty and full cases alike."
      ],
      solution: {
        code: `#include <stdio.h>

void copy_bounded(char *dst, size_t cap, const char *src) {
    size_t i = 0;
    while (i + 1 < cap && src[i] != '\\0') {
        dst[i] = src[i];
        i++;
    }
    dst[i] = '\\0';
}

int main(void) {
    char small[4];
    char roomy[8];
    copy_bounded(small, sizeof small, "watermelon");
    copy_bounded(roomy, sizeof roomy, "hi");
    printf("%s\\n", small);
    printf("%s\\n", roomy);
    return 0;
}`,
        explanation: "The 4-byte buffer holds wat plus its terminator - watermelon is truncated, not overrun - and the short string copies completely because the source terminator stops the loop first."
      },
      support: {
        simpler: "Reserve the last byte: the loop may fill at most cap-1 positions.",
        example: "while (i + 1 < cap && src[i] != '\\\\0') { dst[i] = src[i]; i++; }",
        steps: "1. Write the two-part loop condition.\n2. Terminate after the loop.\n3. Run: wat, then hi."
      },
      check: {
        exactOutput: "wat\nhi",
        sourceRequires: [
          { pattern: /i \+ 1 < cap/, message: "Keep one byte for the terminator." },
          { pattern: /'\\\\0'/, message: "Write the terminator unconditionally." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The demo must print wat then hi, with both buffers safely terminated."
      },
      explanation: "Capacity-aware copying is the string-side twin of the bounds check: the destination's size is part of the operation."
    }),
    debug("debug-off-by-one", "Fix the loop that reads one past the end", {
      prompt: "This sum is wrong or crashes on other machines: the loop condition uses <= count, so it reads values[count] - one element past the array, undefined behaviour. Fix the comparison so the sum of {1, 2, 3} prints 6.",
      instructions: [
        "Read the loop: i goes 0, 1, 2, 3 - but the array only has indices 0, 1, 2.",
        "The last valid index is count - 1, so the condition is i < count.",
        "Change nothing else; the summation logic is correct."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int values[3] = {1, 2, 3};
    size_t count = sizeof values / sizeof values[0];
    int total = 0;
    for (size_t i = 0; i <= count; ++i) {   /* BUG: reads values[3] */
        total += values[i];
    }
    printf("%d\\n", total);
    return 0;
}`,
      expectedOutput: "6",
      hints: [
        "<= count visits count+1 elements; an array only has count.",
        "i < count stops at the last valid index, count - 1.",
        "The wrong read may look harmless today - that is what makes UB dangerous."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int values[3] = {1, 2, 3};
    size_t count = sizeof values / sizeof values[0];
    int total = 0;
    for (size_t i = 0; i < count; ++i) {
        total += values[i];
    }
    printf("%d\\n", total);
    return 0;
}`,
        explanation: "With i < count the loop reads exactly the three real elements; 1 + 2 + 3 is 6, and no read ever steps past the array's end."
      },
      support: {
        simpler: "Count on your fingers: 3 elements means indices 0, 1, 2 - the loop must stop before 3.",
        example: "for (size_t i = 0; i < count; ++i)",
        steps: "1. Change <= to <.\n2. Run.\n3. 6, every time."
      },
      check: {
        exactOutput: "6",
        sourceRequires: [
          { pattern: /i < count/, message: "The condition must stop before count." }
        ],
        sourceForbids: [
          { pattern: /i <= count/, message: "The <= comparison is the bug - remove it." }
        ],
        failure: "The sum must read exactly the three elements and print 6."
      },
      explanation: "Off-by-one is the most common bounds bug in C; the comparison is the entire fix."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Assuming a pointer is never NULL because 'it shouldn't be'.
- Copying a string without reserving a byte for the terminator.
- Looping with <= count and reading one element past the end.

**Summary**
- C makes no promises when you step out of bounds - check instead.
- Guards live at the boundary of your data structures.
- Undefined behaviour often looks like it works; that is the trap.
`),
    choice("review", "Lesson review", {
      prompt: "Why is reading values[count] dangerous even when the program seems to run fine?",
      options: [
        { value: "ub", label: "It is undefined behaviour: the read has no guaranteed result, so it can fail unpredictably later.", feedback: "Correct - 'works today' is not a guarantee." },
        { value: "crash", label: "It always crashes immediately, so you would notice.", feedback: "It often does not crash - that is exactly why it survives." },
        { value: "zero", label: "It reads zero, which is harmless.", feedback: "It reads whatever bytes are there - zero is one possibility, not a promise." }
      ],
      correct: "ub",
      explanation: "Undefined behaviour has no contract; the only fix is to stay in bounds."
    })
  ],
  commonMistakes: [
    { mistake: "Dereferencing pointers without a NULL check.", fix: "Guard at the boundary: if (p == NULL) return fallback;" },
    { mistake: "Off-by-one loops (i <= count).", fix: "Use i < count; the last index is count - 1." }
  ],
  summary: [
    "Check bounds, NULL and capacity before touching memory.",
    "A guarded accessor makes unsafe reads impossible to write by accident.",
    "Bounded copies always reserve a byte for the terminator.",
    "Undefined behaviour often looks harmless - which makes it the worst bug class."
  ]
};