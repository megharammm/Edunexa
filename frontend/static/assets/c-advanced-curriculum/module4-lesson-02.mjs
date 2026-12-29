// C Advanced - Module 4, Lesson 2: Measuring Performance
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Measuring Performance",
  minutes: 30,
  objectives: [
    "Follow the measure-first loop: instrument, change one thing, re-measure, keep or revert.",
    "Count operations as a deterministic stand-in for wall-clock time.",
    "Compare sorting strategies by measured swap counts, not intuition.",
    "Diagnose an instrument that counts the loop, not the work."
  ],
  prerequisites: [
    "C Basic Module 4 Lesson 3: reading warnings and tracing state.",
    "C Intermediate Module 2 Lesson 5: function pointers - dispatch is what we measure here."
  ],
  steps: [
    read("hook", "The optimisation loop starts with a number", `
No optimisation is justified without a measurement, and no measurement is trusted without an instrument you have audited. The professional loop never changes:

1. **Instrument** the code path you suspect.",
2. **Change one thing** - one algorithm, one layout, one branch.",
3. **Re-measure**, ideally under the same conditions.",
4. **Keep or revert** based on the second number."

Real measurements use wall-clock timing (\`clock_gettime\`), profilers (\`perf\`, \`gprof\`) for *where* time goes, and sanitiser-clean builds so you never optimise a program whose slowness is actually a bug. But wall-clock numbers wander between runs - caches, clocks, other processes - so this lesson's exercises measure something fully deterministic: **counts** - of reads, of swaps, of comparisons. Same input, same count, every run; the method is identical, the evidence is reproducible."
`),
    read("model", "Counters are instruments you can audit", `
Wrap the algorithm in a counter and the algorithm's behaviour becomes a number you can compare:

\`\`\`c
static long swaps = 0;      /* the instrument */

static void swap(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
    swaps++;                /* one counting point, exactly where the work happens */
}
\`\`\`

For a fixed array \`{4, 1, 3, 2}\`: bubble sort makes **4 swaps** (it moves the 4 all the way right one adjacent pair at a time), selection sort only **2** (it swaps each minimum straight to its slot). Two numbers, one conclusion - and both numbers are the same on every machine, every run, forever."

The discipline from the debugging lesson carries straight over: **one counting point, exactly at the operation**. An instrument that counts loop iterations instead of operations, or counts twice, produces confident fiction - and the debug step is precisely that bug."
`),
    read("apply", "Where C programs actually spend their time", `
For the kind of code this course writes, the realistic hot spots have names:

- **repeated work in loops** - the same scan run once per element instead of once overall.",
- **allocation in the loop** - malloc/free churn that a single reused buffer removes.",
- **pointer chasing** - linked structures where a flat array would touch memory linearly (Lesson 3's whole topic)."

The measurement mindset ranks them: instrument first, and the biggest count loses. What it never does is guess: 'this feels slower' optimises nothing but the programmer's feelings. Count something - reads, swaps, allocations - and the program tells you where its work is."
`),
    code("guided-swap-counts", "Guided practice: count the swaps", {
      prompt: "Implement swap and the two sort passes so the program prints bubble-swaps=4 then selection-swaps=2 on the fixed array {4, 1, 3, 2} - each strategy measured by its own counter.",
      instructions: [
        "swap exchanges the values and increments the shared counter - one counting point per swap.",
        "bubble_pass runs one full bubble pass with the swap counter, printing bubble-swaps.",
        "selection_sort finds each minimum and swaps it into place, printing selection-swaps."
      ],
      starterCode: `#include <stdio.h>

static long swaps = 0;

static void swap(int *a, int *b) {
    /* TODO: exchange the values, count the swap */
}

static void bubble_pass(int *values, size_t count) {
    /* TODO: one bubble pass using swap */
}

static void selection_sort(int *values, size_t count) {
    /* TODO: find each minimum, swap it into place */
}

int main(void) {
    int bubble[4] = {4, 1, 3, 2};
    int selection[4] = {4, 1, 3, 2};

    swaps = 0;
    bubble_pass(bubble, 4);
    for (int pass = 1; pass < 4; ++pass) {
        bubble_pass(bubble, 4);
    }
    printf("bubble-swaps=%ld\\n", swaps);

    swaps = 0;
    selection_sort(selection, 4);
    printf("selection-swaps=%ld\\n", swaps);
    return 0;
}`,
      expectedOutput: "bubble-swaps=4\nselection-swaps=2",
      hints: [
        "Bubble: compare neighbours, swap when out of order - four exchanges on this array.",
        "Selection: find the minimum of the unsorted tail, swap it to the boundary - two exchanges.",
        "Reset the counter between measurements; one counting point, inside swap itself."
      ],
      solution: {
        code: `#include <stdio.h>

static long swaps = 0;

static void swap(int *a, int *b) {
    int tmp = *a;
    *a = *b;
    *b = tmp;
    swaps++;
}

static void bubble_pass(int *values, size_t count) {
    for (size_t i = 0; i + 1 < count; ++i) {
        if (values[i] > values[i + 1]) {
            swap(&values[i], &values[i + 1]);
        }
    }
}

static void selection_sort(int *values, size_t count) {
    for (size_t boundary = 0; boundary + 1 < count; ++boundary) {
        size_t best = boundary;
        for (size_t i = boundary + 1; i < count; ++i) {
            if (values[i] < values[best]) {
                best = i;
            }
        }
        if (best != boundary) {
            swap(&values[boundary], &values[best]);
        }
    }
}

int main(void) {
    int bubble[4] = {4, 1, 3, 2};
    int selection[4] = {4, 1, 3, 2};

    swaps = 0;
    bubble_pass(bubble, 4);
    for (int pass = 1; pass < 4; ++pass) {
        bubble_pass(bubble, 4);
    }
    printf("bubble-swaps=%ld\\n", swaps);

    swaps = 0;
    selection_sort(selection, 4);
    printf("selection-swaps=%ld\\n", swaps);
    return 0;
}`,
        explanation: "Both strategies sort the same array; the counters report the cost difference - bubble's four adjacent exchanges against selection's two minimum placements - identical on every run."
      },
      support: {
        simpler: "Write swap first; both sorts then only decide when to call it.",
        example: "swaps++;  inside swap, nowhere else.",
        steps: "1. Implement swap with its single counter.\n2. Implement the two sorts.\n3. Run: 4, then 2."
      },
      check: {
        exactOutput: "bubble-swaps=4\nselection-swaps=2",
        sourceRequires: [
          { pattern: /swaps\+\+/, message: "Count each swap exactly once, inside swap." },
          { pattern: /swaps = 0/, message: "Reset the counter between measurements." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The measurements must print bubble-swaps=4 and selection-swaps=2."
      },
      explanation: "Counting swaps turns 'which sort is cheaper here' into reproducible arithmetic."
    }),
    code("independent-comparison-counts", "Independent practice: count the comparisons", {
      prompt: "Add a second instrument: comparisons. Count every element comparison both searches make looking for the absent target 7 in the sorted array {2, 4, 6, 8, 10, 12} - the program must print linear-comparisons=6 then binary-comparisons=3.",
      instructions: [
        "A comparison is one == test against an element - count it where it happens.",
        "linear search reads left to right until the array ends: six comparisons for an absent target.",
        "binary search narrows lo/hi: for 7 it examines 6, then 10, then 8 - three comparisons."
      ],
      starterCode: `#include <stdio.h>

static long comparisons = 0;

static int linear_contains(const int *values, size_t count, int target) {
    /* TODO: compare each element, counting comparisons */
    return 0;
}

static int binary_contains(const int *values, size_t count, int target) {
    /* TODO: narrow lo/hi, counting one comparison per examined element */
    return 0;
}

int main(void) {
    int values[6] = {2, 4, 6, 8, 10, 12};
    comparisons = 0;
    linear_contains(values, 6, 7);
    printf("linear-comparisons=%ld\\n", comparisons);
    comparisons = 0;
    binary_contains(values, 6, 7);
    printf("binary-comparisons=%ld\\n", comparisons);
    return 0;
}`,
      expectedOutput: "linear-comparisons=6\nbinary-comparisons=3",
      hints: [
        "Each == against an element is one comparison - including the failing ones.",
        "Binary search for 7: mid values 6, 10, 8, then lo > hi ends the search.",
        "Reset the instrument between the two measurements."
      ],
      solution: {
        code: `#include <stdio.h>

static long comparisons = 0;

static int linear_contains(const int *values, size_t count, int target) {
    for (size_t i = 0; i < count; ++i) {
        comparisons++;
        if (values[i] == target) {
            return 1;
        }
    }
    return 0;
}

static int binary_contains(const int *values, size_t count, int target) {
    size_t low = 0;
    size_t high = count;
    while (low < high) {
        size_t mid = low + (high - low) / 2;
        comparisons++;
        if (values[mid] == target) {
            return 1;
        }
        if (values[mid] < target) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    return 0;
}

int main(void) {
    int values[6] = {2, 4, 6, 8, 10, 12};
    comparisons = 0;
    linear_contains(values, 6, 7);
    printf("linear-comparisons=%ld\\n", comparisons);
    comparisons = 0;
    binary_contains(values, 6, 7);
    printf("binary-comparisons=%ld\\n", comparisons);
    return 0;
}`,
        explanation: "Both searches correctly fail to find 7; the counters report the cost of failing - six full-array comparisons against three bisections - deterministic evidence for the structure choice."
      },
      support: {
        simpler: "One comparisons++ per element you actually look at - before the test, not after.",
        example: "comparisons++;  if (values[i] == target) { ... }",
        steps: "1. Instrument both searches.\n2. Trace binary's three mid values.\n3. Run: 6, then 3."
      },
      check: {
        exactOutput: "linear-comparisons=6\nbinary-comparisons=3",
        sourceRequires: [
          { pattern: /comparisons\+\+/, message: "Count each element comparison once." },
          { pattern: /comparisons = 0/, message: "Reset the instrument between measurements." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The measurements must print linear-comparisons=6 and binary-comparisons=3."
      },
      explanation: "The miss case is where search structures earn or lose their keep - and the counter shows it exactly."
    }),
    debug("debug-wrong-instrument", "Fix the instrument that counts the loop", {
      prompt: "This report claims the linear search makes seven comparisons for an absent target in a six-element array - impossible. The instrument increments once per loop iteration including the final failing bound check, then once more after the loop. Count only real element comparisons so the program prints linear-comparisons=6.",
      instructions: [
        "Read linear_contains: the counter increments at the top of every iteration - including the one where the loop exits - and again after the loop.",
        "A comparison happens exactly when an element is tested: six elements, six comparisons.",
        "One counting point, at the ==, nowhere else."
      ],
      starterCode: `#include <stdio.h>

static long comparisons = 0;

static int linear_contains(const int *values, size_t count, int target) {
    for (size_t i = 0; i < count; ++i) {
        comparisons++;               /* BUG: counted before the element is examined */
        if (values[i] == target) {
            return 1;
        }
        comparisons++;               /* BUG: and counted again after the test */
    }
    comparisons++;                   /* BUG: and once more for the exit */
    return 0;
}

int main(void) {
    int values[6] = {2, 4, 6, 8, 10, 12};
    comparisons = 0;
    linear_contains(values, 6, 7);
    printf("linear-comparisons=%ld\\n", comparisons);
    return 0;
}`,
      expectedOutput: "linear-comparisons=6",
      hints: [
        "Six elements examined means six comparisons - no more, no fewer.",
        "The ++ belongs with the == test, one per iteration.",
        "Delete the other two counting points."
      ],
      solution: {
        code: `#include <stdio.h>

static long comparisons = 0;

static int linear_contains(const int *values, size_t count, int target) {
    for (size_t i = 0; i < count; ++i) {
        comparisons++;
        if (values[i] == target) {
            return 1;
        }
    }
    return 0;
}

int main(void) {
    int values[6] = {2, 4, 6, 8, 10, 12};
    comparisons = 0;
    linear_contains(values, 6, 7);
    printf("linear-comparisons=%ld\\n", comparisons);
    return 0;
}`,
        explanation: "With the counter sitting exactly at the element test, the absent-target search reports six comparisons - the truth, on every run, because the instrument now measures the operation and only the operation."
      },
      support: {
        simpler: "An instrument counts work, not code execution.",
        example: "comparisons++;  if (values[i] == target) { ... }",
        steps: "1. Delete the two stray increments.\n2. Run.\n3. linear-comparisons=6."
      },
      check: {
        exactOutput: "linear-comparisons=6",
        sourceRequires: [
          { pattern: /comparisons\+\+/, message: "Keep exactly one counting point at the element test." }
        ],
        sourceForbids: [],
        failure: "The honest instrument must report linear-comparisons=6."
      },
      explanation: "Before you trust any number, audit what its instrument counts - the wrong count optimizes the wrong thing forever."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Optimizing from intuition instead of a measurement.",
- Instruments with several counting points, or none at the real operation.",
- Comparing numbers measured under different conditions."

**Summary**
- Measure, change one thing, re-measure, keep or revert.",
- Counts are deterministic instruments: same input, same number, every run.",
- One counting point, exactly at the operation being measured.",
- Reset instruments between measurements - the delta is the story."
  `),
    choice("review", "Lesson review", {
      prompt: "Why do these exercises count swaps and comparisons instead of milliseconds?",
      options: [
        { value: "reproducible", label: "Counts are identical on every run, so comparisons between strategies are trustworthy evidence.", feedback: "Correct - the method is the lesson; the deterministic instrument makes it learnable." },
        { value: "cheaper", label: "Counting code is shorter than timing code.", feedback: "Brevity is not the reason; auditability is." },
        { value: "always", label: "Professionals also prefer counts over time.", feedback: "Real work needs wall-clock and profiler data too - counts are the teaching-stable subset." }
      ],
      correct: "reproducible",
      explanation: "A measurement you cannot reproduce cannot justify a change - counts make the whole loop teachable and auditable."
    })
  ],
  commonMistakes: [
    { mistake: "Optimizing without measuring first.", fix: "Instrument the suspect path; count something concrete." },
    { mistake: "Counting points scattered around the operation.", fix: "One counting point, exactly at the work." }
  ],
  summary: [
    "The loop: measure, change one thing, re-measure, keep or revert.",
    "Deterministic counts stand in for noisy wall-clock time when learning the method.",
    "Audit the instrument: it counts the operation, not the loop.",
    "Reset counters between measurements - the delta is the finding."
  ]
};