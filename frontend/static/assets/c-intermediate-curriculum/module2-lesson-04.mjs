// C Intermediate - Module 2, Lesson 4: Resizing Data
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
  sortOrder: 4,
  title: "Resizing Data",
  minutes: 35,
  objectives: [
    "Grow a heap block with realloc through a temporary pointer, never assigning the result directly over the only pointer.",
    "Distinguish length (elements used) from capacity (elements allocated) and keep length <= capacity.",
    "Apply a doubling growth strategy so appends stay cheap on average.",
    "Diagnose a growth routine that reallocates but forgets to update the capacity."
  ],
  prerequisites: [
    "C Intermediate Module 2 Lesson 3: malloc/free discipline and ownership.",
    "C Basic: loops, arrays, and passing pointers to functions."
  ],
  steps: [
    read("hook", "realloc: a new pointer, possibly a new home", `
\`realloc(ptr, new_size)\` resizes a heap block. It may extend the block in place, or it may allocate a fresh block, copy the old contents, and free the old block - so the returned pointer can be **different** from the one you passed in:

\`\`\`c
int *tmp = realloc(data, new_cap * sizeof *data);
if (tmp == NULL) {
    return 0;              /* failed: data is still valid and still yours */
}
data = tmp;                /* only now adopt the new pointer */
\`\`\`

The temporary is not ceremony. Writing \`data = realloc(data, ...)\` destroys your only pointer to the original block if reallocation fails - and when it succeeds with a move, every other pointer to the old block is now dangling. Contents are preserved up to the smaller of the old and new sizes, and \`realloc(NULL, n)\` behaves exactly like \`malloc(n)\`, which makes growing from empty natural.
`),
    read("capacity", "Length is used space; capacity is reserved space", `
A growable array keeps two counters beside the pointer:

- **length** - how many elements are in use right now.
- **capacity** - how many elements the allocation can hold.

The invariant is **0 <= length <= capacity**, and growth happens at exactly one moment: when an append arrives while \`length == capacity\`. Appending then means "reserve more room first, then store":

\`\`\`c
if (len == cap) {
    /* grow capacity, then fall through to the store */
}
data[len] = value;
len++;
\`\`\`

Printing both counters makes the distinction visible: after five appends from empty with doubling growth, length is 5 but capacity is 8 - three slots are paid for and waiting. Confusing the two is either a buffer overflow (storing past capacity) or silently dropped data (stopping at length).
`),
    read("strategy", "Growth strategy: double, do not creep", `
How much bigger should the block get? Growing by one element each time is correct but ruinous: every append copies the whole array, so filling n slots costs O(n^2) copying. **Doubling** - new capacity is twice the old - copies rarely enough that appends cost a constant amount on average (amortized O(1)):

- start at capacity 0 and let the first grow choose a small start, commonly 2;
- appends 1-2 fit in 2, the third triggers growth to 4, the fifth to 8;
- total copying while growing to n elements is under 2n element copies, not n^2/2.

You rarely need to shrink during a build-up phase; when the work is done, the owner frees the whole block once, whatever its capacity. The push pattern in the exercises - grow through a temporary, update data and capacity together, then store - is the one to reuse for every dynamic array you build.
`),
    code("guided-push", "Grow from empty with realloc", {
      prompt: "Complete push so it doubles capacity through a temporary realloc pointer when full. Appending 10, 20, 30, 40, 50 should leave length 5, capacity 8 and sum 150. The output should be: 5 8 150",
      instructions: [
        "When *len == *cap, set new_cap to 2 if *cap is 0, otherwise *cap * 2.",
        "Call realloc into a temporary pointer; if it returns NULL, return 0 and keep the old block untouched.",
        "On success, store the temporary into *data, set *cap = new_cap, then append below as written."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

static int push(int **data, int *len, int *cap, int value) {
    if (*len < *cap) {
        (*data)[(*len)++] = value;
        return 1;
    }
    /* TODO: the array is full (or empty). Grow *cap with realloc
       through a temporary pointer, then store value. */
    return 1;
}

int main(void) {
    int *data = NULL;
    int len = 0;
    int cap = 0;
    int values[5] = {10, 20, 30, 40, 50};
    for (int i = 0; i < 5; i++) {
        push(&data, &len, &cap, values[i]);
    }
    int total = 0;
    for (int i = 0; i < len; i++) {
        total += data[i];
    }
    printf("%d %d %d\\n", len, cap, total);
    free(data);
    return 0;
}`,
      expectedOutput: "5 8 150",
      expectedBehaviour: "Capacity grows 0 -> 2 -> 4 -> 8 while length reaches 5; the sum of 10+20+30+40+50 is 150. data is freed once by main.",
      hints: [
        "realloc(NULL, size) acts like malloc, so starting from data = NULL needs no special case beyond the first capacity.",
        "Always reallocate into a temporary: tmp = realloc(*data, ...); if (tmp == NULL) return 0; *data = tmp;",
        "Update *cap together with *data - a bigger block with the old capacity is a bug (see the debug step)."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

static int push(int **data, int *len, int *cap, int value) {
    if (*len == *cap) {
        int new_cap = (*cap == 0) ? 2 : *cap * 2;
        int *tmp = realloc(*data, (size_t)new_cap * sizeof **data);
        if (tmp == NULL) {
            return 0;
        }
        *data = tmp;
        *cap = new_cap;
    }
    (*data)[(*len)++] = value;
    return 1;
}

int main(void) {
    int *data = NULL;
    int len = 0;
    int cap = 0;
    int values[5] = {10, 20, 30, 40, 50};
    for (int i = 0; i < 5; i++) {
        push(&data, &len, &cap, values[i]);
    }
    int total = 0;
    for (int i = 0; i < len; i++) {
        total += data[i];
    }
    printf("%d %d %d\\n", len, cap, total);
    free(data);
    return 0;
}`,
        explanation: "push grows through a temporary: capacity doubles 2, 4, 8 as appends arrive, realloc preserves the stored values, and failure leaves the old block owned and valid. Length 5, capacity 8, sum 150. Output: 5 8 150."
      },
      support: {
        simpler: "Full? Double the capacity through a temporary pointer. Then store.",
        example: `int *tmp = realloc(items, (size_t)new_cap * sizeof *items);
if (tmp == NULL) {
    return 0;            /* items still valid, still owned */
}
items = tmp;
cap = new_cap;`,
        steps: "1. In the full branch, compute new_cap (2 from empty, else double).\n2. realloc into tmp and adopt it only on success.\n3. Set *cap = new_cap, append, and run: the console shows 5 8 150."
      },
      check: {
        exactOutput: "5 8 150",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /realloc\(/, message: "Grow the block with realloc." },
          { pattern: /\*cap \* 2/, message: "Double the capacity when full." },
          { pattern: /\*cap = new_cap;/, message: "Record the new capacity in *cap." },
          { pattern: /free\(data\)/, message: "Free the final block once in main." }
        ],
        sourceForbids: [],
        failure: "push must double capacity via a temporary realloc pointer and update *cap; the output is 5 8 150."
      },
      explanation: "realloc through a temporary preserves contents and ownership on failure; doubling keeps appends amortized-cheap; capacity and pointer are updated together."
    }),
    code("independent-grades", "Grow a caller-owned block that starts small", {
      prompt: "main already owns a block of capacity 3. Complete push so six grades (80, 90, 70, 60, 100, 85) all fit by doubling when full. The output should be: 6 6 485",
      instructions: [
        "Reuse the grow-through-a-temporary pattern: when *len == *cap, double *cap via realloc into a temporary.",
        "On realloc failure return 0 and leave *data and *cap unchanged.",
        "Do not change main: it malloc'd capacity 3, sums the grades, and frees the block."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

static int push(int **data, int *len, int *cap, int value) {
    if (*len < *cap) {
        (*data)[(*len)++] = value;
        return 1;
    }
    /* TODO: the block is full. Grow it with realloc through a
       temporary pointer, update *cap, then store value. */
    return 1;
}

int main(void) {
    int *data = malloc(3 * sizeof *data);
    if (data == NULL) {
        return 1;
    }
    int len = 0;
    int cap = 3;
    int grades[6] = {80, 90, 70, 60, 100, 85};
    for (int i = 0; i < 6; i++) {
        push(&data, &len, &cap, grades[i]);
    }
    int total = 0;
    for (int i = 0; i < len; i++) {
        total += data[i];
    }
    printf("%d %d %d\\n", len, cap, total);
    free(data);
    return 0;
}`,
      expectedOutput: "6 6 485",
      expectedBehaviour: "The fourth grade triggers one doubling from capacity 3 to 6; length ends at 6, capacity at 6, and the grades sum to 485.",
      hints: [
        "Growth does not care who allocated the block: realloc works on any heap pointer you own.",
        "The first three appends fit in capacity 3; the fourth finds len == cap and must double to 6.",
        "Adopt the realloc temporary only after the NULL check, and update *cap in the same breath."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

static int push(int **data, int *len, int *cap, int value) {
    if (*len == *cap) {
        int new_cap = (*cap == 0) ? 2 : *cap * 2;
        int *tmp = realloc(*data, (size_t)new_cap * sizeof **data);
        if (tmp == NULL) {
            return 0;
        }
        *data = tmp;
        *cap = new_cap;
    }
    (*data)[(*len)++] = value;
    return 1;
}

int main(void) {
    int *data = malloc(3 * sizeof *data);
    if (data == NULL) {
        return 1;
    }
    int len = 0;
    int cap = 3;
    int grades[6] = {80, 90, 70, 60, 100, 85};
    for (int i = 0; i < 6; i++) {
        push(&data, &len, &cap, grades[i]);
    }
    int total = 0;
    for (int i = 0; i < len; i++) {
        total += data[i];
    }
    printf("%d %d %d\\n", len, cap, total);
    free(data);
    return 0;
}`,
        explanation: "push doubles capacity 3 to 6 when the fourth grade arrives, reallocating through a temporary so failure would leave the caller's block intact. Length 6, capacity 6, sum 485. Output: 6 6 485."
      },
      support: {
        simpler: "Own the pointer, own the growth: realloc does not care whether malloc or a previous realloc made the block.",
        example: `/* capacity 3, length 3: the next append must grow first */
new_cap = cap * 2;                 /* 6 */
tmp = realloc(data, new_cap * sizeof *data);
if (tmp != NULL) { data = tmp; cap = new_cap; }`,
        steps: "1. Add the len == cap growth branch with a temporary realloc.\n2. Double the capacity (3 becomes 6) and record it.\n3. Run: the console shows 6 6 485."
      },
      check: {
        exactOutput: "6 6 485",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /realloc\(/, message: "Grow the caller-owned block with realloc." },
          { pattern: /\*cap \* 2/, message: "Double the capacity when full." },
          { pattern: /\*cap = new_cap;/, message: "Record the new capacity in *cap." },
          { pattern: /free\(data\)/, message: "main frees the grown block once." }
        ],
        sourceForbids: [],
        failure: "push must double the capacity via a temporary realloc pointer; the output is 6 6 485."
      },
      explanation: "Ownership of the block stays with main throughout; push only resizes it safely. Doubling from 3 lands exactly on 6 for six grades."
    }),
    debug("debug-capacity", "Fix the growth that forgets the new capacity", {
      prompt: "Appending 5, 15, 25, 35, 45 should print length 5, capacity 8 and sum 125, but this program prints 0 0 0 and stores nothing. The allocation really does grow - something else is never updated.",
      instructions: [
        "Trace the first push: realloc succeeds and *data is replaced, but compare lengths: *cap still says 0.",
        "Find the missing bookkeeping line after a successful realloc and add it.",
        "Verify the append path then stores all five values."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

static int push(int **data, int *len, int *cap, int value) {
    if (*len == *cap) {
        int new_cap = (*cap == 0) ? 2 : *cap * 2;
        int *tmp = realloc(*data, (size_t)new_cap * sizeof **data);
        if (tmp == NULL) {
            return 0;
        }
        *data = tmp;
        /* BUG: the allocation grew, but *cap was never updated. */
    }
    if (*len < *cap) {
        (*data)[(*len)++] = value;
        return 1;
    }
    return 0;
}

int main(void) {
    int *data = NULL;
    int len = 0;
    int cap = 0;
    int values[5] = {5, 15, 25, 35, 45};
    for (int i = 0; i < 5; i++) {
        push(&data, &len, &cap, values[i]);
    }
    int total = 0;
    for (int i = 0; i < len; i++) {
        total += data[i];
    }
    printf("%d %d %d\\n", len, cap, total);
    free(data);
    return 0;
}`,
      expectedOutput: "5 8 125",
      expectedBehaviour: "After each successful realloc, *cap records the new capacity, so appends store all five values: length 5, capacity 8, sum 125.",
      hints: [
        "The block grows to 2, then the code believes capacity is still 0 forever.",
        "With *cap stuck at 0, the check *len < *cap is never true, so every value is dropped.",
        "Pointer and capacity are one update: *data = tmp; must be followed by *cap = new_cap;"
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

static int push(int **data, int *len, int *cap, int value) {
    if (*len == *cap) {
        int new_cap = (*cap == 0) ? 2 : *cap * 2;
        int *tmp = realloc(*data, (size_t)new_cap * sizeof **data);
        if (tmp == NULL) {
            return 0;
        }
        *data = tmp;
        *cap = new_cap;
    }
    if (*len < *cap) {
        (*data)[(*len)++] = value;
        return 1;
    }
    return 0;
}

int main(void) {
    int *data = NULL;
    int len = 0;
    int cap = 0;
    int values[5] = {5, 15, 25, 35, 45};
    for (int i = 0; i < 5; i++) {
        push(&data, &len, &cap, values[i]);
    }
    int total = 0;
    for (int i = 0; i < len; i++) {
        total += data[i];
    }
    printf("%d %d %d\\n", len, cap, total);
    free(data);
    return 0;
}`,
        explanation: "realloc grew the block but *cap stayed 0, so the store check *len < *cap always failed and every value was dropped. Recording *cap = new_cap alongside *data = tmp restores the invariant. Output: 5 8 125."
      },
      support: {
        simpler: "Two facts must move together: where the block is, and how big it is.",
        steps: "1. Add *cap = new_cap; right after *data = tmp;\n2. Re-run the five appends.\n3. The console shows 5 8 125."
      },
      check: {
        exactOutput: "5 8 125",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /\*cap = new_cap;/, message: "Update *cap to new_cap after a successful realloc." },
          { pattern: /realloc\(/, message: "Keep growing the block with realloc." }
        ],
        sourceForbids: [],
        failure: "The capacity must be updated with the pointer after realloc; the output is 5 8 125."
      },
      explanation: "Length, capacity and pointer are one invariant. Growing the allocation without updating capacity makes the append logic drop every value."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Writing data = realloc(data, ...) directly: on failure the original block is lost and leaked.
- Updating the pointer but not the capacity (or the reverse), breaking the length <= capacity invariant.
- Growing by one element at a time, which copies the whole array on every append.
- Reading summing loops up to capacity instead of length, pulling uninitialized slots into results.

**Summary**

- realloc may move the block: grow through a temporary, adopt only on success.
- Length counts used elements; capacity counts reserved slots; grow when length == capacity.
- Doubling capacity keeps appends amortized O(1) and total copying linear.
- The element size in the realloc byte count comes from sizeof the element type.
`),
    choice("review", "Lesson review", {
      prompt: "In a growable array, what do length and capacity count?",
      options: [
        { value: "used-reserved", label: "length is the elements in use; capacity is the elements the allocation can hold.", feedback: "Correct - length <= capacity, and growth happens when an append finds them equal." },
        { value: "bytes", label: "length is bytes used and capacity is bytes allocated.", feedback: "Both counters here count elements (slots), not bytes - the byte size multiplies by sizeof." },
        { value: "same", label: "They are two names for the same number.", feedback: "Reserved-but-empty slots are exactly why capacity can exceed length (5 used, 8 reserved)." },
        { value: "reversed", label: "length is the allocation size and capacity is the elements in use.", feedback: "Reversed: capacity is the reserved size, length is how much of it is in use." }
      ],
      correct: "used-reserved",
      explanation: "Length tracks elements stored; capacity tracks elements the block can hold. Appending to a full array (length == capacity) is the trigger to grow."
    })
  ],
  commonMistakes: [
    { mistake: "Assigning realloc directly over the only pointer", fix: "Reallocate into a temporary and adopt it only when it is not NULL." },
    { mistake: "Forgetting to update capacity after growing", fix: "Set *data = tmp and *cap = new_cap together, every time." },
    { mistake: "Growing by one element per append", fix: "Double the capacity so total copying stays linear." }
  ],
  summary: [
    "realloc through a temporary: failure leaves the old block valid and owned.",
    "Length is used elements; capacity is reserved elements; grow at length == capacity.",
    "Doubling growth keeps appends amortized O(1).",
    "Update pointer and capacity together to keep the invariant."
  ]
};