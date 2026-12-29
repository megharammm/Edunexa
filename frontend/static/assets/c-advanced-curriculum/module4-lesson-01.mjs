// C Advanced - Module 4, Lesson 1: Undefined Behaviour Awareness
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Undefined Behaviour Awareness",
  minutes: 30,
  objectives: [
    "List the undefined behaviours that matter daily: out-of-bounds, NULL deref, use-after-free and signed overflow.",
    "Write the pattern that prevents each one: bounds checks, NULL guards, free-then-NULL and pre-multiply overflow checks.",
    "Explain why UB is dangerous exactly when it appears to work.",
    "Diagnose a use-after-free by ordering the lifetime correctly."
  ],
  prerequisites: [
    "C Basic Module 3 Lesson 5: Defensive C - the checking habit.",
    "C Advanced Module 2 Lesson 3: dynamic arrays and ownership."
  ],
  steps: [
    read("hook", "The contract you signed by writing C", `
C is fast because it promises not to check. The price is a short list of situations where the standard says: **the program has no defined meaning at all** - not a crash, not an error, *no promises whatsoever*. The four you will meet weekly:

- **Out-of-bounds access** - reading \`values[count]\` on a size-count array.",
- **NULL dereference** - using a pointer a failed allocation or lookup returned.",
- **Use-after-free** - touching memory after \`free\` returned it to the allocator.",
- **Signed overflow** - when a computation passes the type's limit, e.g. factorial past 13 in an int.

The trap is that all four usually *appear to work*: the byte past the array is often harmless, the freed block often still holds its bytes. Then the compiler upgrades, the layout shifts - and the program that shipped starts misbehaving months later. That is why this lesson's rule is absolute: UB is prevented by construction, never by observation."
`),
    read("model", "Each UB has a one-line prevention", `
\`\`\`c
/* bounds: ask before you touch */
if (index >= count) { return fallback; }

/* NULL: guard before dereference */
if (ptr == NULL) { return -1; }

/* use-after-free: end the pointer's life with the memory's */
free(cache);
cache = NULL;          /* now a later use fails loudly, not silently */

/* signed overflow: check BEFORE the multiply, in the domain you have */
if (result > INT_MAX / next) { /* would overflow */ }
\`\`\`

The overflow check deserves its explanation: after multiplying it is too late - the UB has already happened. Checking \`result > INT_MAX / next\` *before* the multiply asks whether the product would exceed the limit, using division, which cannot overflow. It is the same ordering lesson as the capacity check: **the guard must run before the operation it guards**."

A sanitiser-minded habit closes the loop: builds with \`-fsanitize=address,undefined\` turn silent UB into loud, located reports during development. The exercises here prevent the UB by hand because the pattern has to become reflex; the sanitiser catches the ones reflex missed."
`),
    read("apply", "Lifetime as a design decision", `
Use-after-free is not only a bug - it is an **ordering** bug, and the fix is usually to reorder, not to patch:

\`\`\`c
int *scores = malloc(3 * sizeof *scores);  /* ... use it ... */
printf(\"%d\\\\n\", scores[0]);   /* last use FIRST */
free(scores);                   /* release LAST */
scores = NULL;                  /* and close the name */
\`\`\`

The rule reads backwards from the bug: **the last use must precede the free**. A function that frees early and prints late is broken no matter how confidently it prints; a function that uses, then frees, then NULLs the name, cannot be broken later by accident - the NULL turns any accidental later use into an immediate, findable crash instead of a silent read of recycled memory."

The debug step is exactly this ordering bug: a correct computation, an early free, a late print - and the fix is moving one line, because the lifetime was the design error."
`),
    code("guided-safe-holder", "Guided practice: the three guards", {
      prompt: "Implement first_score and average_checked so every access is guarded: a NULL array, an empty array and an out-of-range request each return their fallback. The demo prints 82, then -1, then -1.",
      instructions: [
        "first_score guards NULL and count == 0 before reading element 0.",
        "average_checked guards NULL and count == 0 before dividing by count.",
        "No function may dereference before its guard has run."
      ],
      starterCode: `#include <stdio.h>

int first_score(const int *scores, size_t count, int fallback) {
    /* TODO: NULL guard, empty guard, then the read */
    return fallback;
}

double average_checked(const int *scores, size_t count, double fallback) {
    /* TODO: NULL guard, empty guard, then total / count */
    return fallback;
}

int main(void) {
    int scores[4] = {82, 91, 74, 95};
    printf("%d\\n", first_score(scores, 4, -1));
    printf("%d\\n", first_score(NULL, 4, -1));
    printf("%.2f\\n", average_checked(scores, 0, -1.0));
    return 0;
}`,
      expectedOutput: "82\n-1\n-1.00",
      hints: [
        "Three returns per function: fallback for NULL, fallback for empty, real value last.",
        "average_checked sums count elements before dividing - the guard makes the division safe.",
        "-1.0 as a double prints as -1.00 with %.2f."
      ],
      solution: {
        code: `#include <stdio.h>

int first_score(const int *scores, size_t count, int fallback) {
    if (scores == NULL || count == 0) {
        return fallback;
    }
    return scores[0];
}

double average_checked(const int *scores, size_t count, double fallback) {
    if (scores == NULL || count == 0) {
        return fallback;
    }
    int total = 0;
    for (size_t i = 0; i < count; ++i) {
        total += scores[i];
    }
    return (double) total / (double) count;
}

int main(void) {
    int scores[4] = {82, 91, 74, 95};
    printf("%d\\n", first_score(scores, 4, -1));
    printf("%d\\n", first_score(NULL, 4, -1));
    printf("%.2f\\n", average_checked(scores, 0, -1.0));
    return 0;
}`,
        explanation: "Every dereference sits behind its guard: the real call prints 82, the NULL array and the empty roster each take their fallback - and no invalid access ever happens, in this build or any other."
      },
      support: {
        simpler: "Write both guards as one if with ||, then the happy path.",
        example: "if (scores == NULL || count == 0) { return fallback; }",
        steps: "1. Implement first_score.\n2. Implement average_checked.\n3. Run: 82, -1, -1.00."
      },
      check: {
        exactOutput: "82\n-1\n-1.00",
        sourceRequires: [
          { pattern: /scores == NULL/, message: "Guard against NULL." },
          { pattern: /count == 0/, message: "Guard the empty case." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The demo must print 82, -1 and -1.00 - no unguarded access."
      },
      explanation: "Guards first, access second: the whole family of access UB prevented by two comparisons."
    }),
    code("independent-overflow-check", "Independent practice: check before the multiply", {
      prompt: "Implement checked_factorial so it multiplies only when the product will stay inside int: factorial(5) prints 120 and factorial(25) reports overflow. The check must use division - INT_MAX / next - before the multiply, never after.",
      instructions: [
        "Track the running product; before each multiply, compare it with INT_MAX / next.",
        "If the product would exceed the limit, return the sentinel 0 for overflow.",
        "Include <limits.h> for INT_MAX."
      ],
      starterCode: `#include <limits.h>
#include <stdio.h>

int checked_factorial(int n) {
    /* TODO: multiply only when result will stay inside int */
    return 0;
}

int main(void) {
    printf("%d\\n", checked_factorial(5));
    printf("%d\\n", checked_factorial(25));
    return 0;
}`,
      expectedOutput: "120\noverflow",
      hints: [
        "5! = 5 * 4 * 3 * 2 * 1 = 120 - well inside int.",
        "25! needs 26 digits - no int can hold it; the check must fire before the overflow.",
        "Compare result > INT_MAX / next: division cannot overflow, so the check itself is safe."
      ],
      solution: {
        code: `#include <limits.h>
#include <stdio.h>

int checked_factorial(int n) {
    int result = 1;
    for (int next = 2; next <= n; ++next) {
        if (result > INT_MAX / next) {
            return 0;
        }
        result *= next;
    }
    return result;
}

int main(void) {
    printf("%d\\n", checked_factorial(5));
    int big = checked_factorial(25);
    if (big == 0) {
        printf("overflow\\n");
    } else {
        printf("%d\\n", big);
    }
    return 0;
}`,
        explanation: "The division-based check runs before every multiply, so the overflow that would be UB is instead a detected, reported condition - 120 prints for the safe case, overflow for the impossible one."
      },
      support: {
        simpler: "Ask the question as division: is result already bigger than INT_MAX / next?",
        example: "if (result > INT_MAX / next) { return 0; }",
        steps: "1. Add the pre-multiply check.\n2. Run.\n3. 120, then overflow."
      },
      check: {
        exactOutput: "120\noverflow",
        sourceRequires: [
          { pattern: /INT_MAX \/ next/, message: "Check with division before the multiply." },
          { pattern: /#include <limits.h>/, message: "Include limits.h for INT_MAX." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The program must print 120 then overflow - the overflow detected, never performed."
      },
      explanation: "Overflow checks run before the overflow: division in the guard's domain is the one comparison that cannot itself overflow."
    }),
    debug("debug-use-after-free", "Fix the free that came too early", {
      prompt: "This program computes the right value and then reads freed memory to print it: free runs before the last use, which is use-after-free - undefined behaviour that happens to print correctly today. Reorder the lifetime - use first, free last - so the program prints 91 with no use after the free.",
      instructions: [
        "Read main: highest is computed into heap memory, then freed, then printed from the freed block.",
        "Move the printf before the free - the last use must precede the release.",
        "Keep free(scores); and NULL the pointer afterwards to close the name."
      ],
      starterCode: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *scores = malloc(3 * sizeof *scores);
    if (scores == NULL) {
        return 1;
    }
    scores[0] = 82;
    scores[1] = 91;
    scores[2] = 74;
    int best = scores[0];
    for (int i = 1; i < 3; ++i) {
        if (scores[i] > best) {
            best = scores[i];
        }
    }
    free(scores);                 /* BUG: freed while still needed below */
    printf("%d\\n", scores[1]);   /* use-after-free: undefined behaviour */
    return 0;
}`,
      expectedOutput: "91",
      hints: [
        "The print needs scores[1] - so the print must happen while the memory is still yours.",
        "The correct order: use (print), then free, then NULL the pointer.",
        "The value is 91 whether the UB print 'works' or not - the point is the lifetime."
      ],
      solution: {
        code: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *scores = malloc(3 * sizeof *scores);
    if (scores == NULL) {
        return 1;
    }
    scores[0] = 82;
    scores[1] = 91;
    scores[2] = 74;
    int best = scores[0];
    for (int i = 1; i < 3; ++i) {
        if (scores[i] > best) {
            best = scores[i];
        }
    }
    printf("%d\\n", scores[1]);
    free(scores);
    scores = NULL;
    return 0;
}`,
        explanation: "The print now happens while the block is owned, the free comes after the last use, and the pointer is NULLed so no later accident can touch recycled memory. 91 prints - this time, definedly."
      },
      support: {
        simpler: "Say the rule out loud: last use first, free last, then NULL.",
        example: "printf(...);  free(scores);  scores = NULL;",
        steps: "1. Move the printf above the free.\n2. NULL the pointer after the free.\n3. Run: 91."
      },
      check: {
        exactOutput: "91",
        sourceRequires: [
          { pattern: /scores = NULL/, message: "NULL the pointer after freeing." }
        ],
        sourceForbids: [
          { pattern: /free\(scores\);\s*\n\s*printf/, message: "The free must not precede the last use - reorder the lifetime." }
        ],
        failure: "The program must print 91 with the free after the last use."
      },
      explanation: "Use-after-free is an ordering bug: the lifetime was released before its work was done."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- 'Testing' for UB by observing output - UB has no observable contract.",
- Overflow checks after the overflow has already happened.",
- Freeing early and using late because the bytes are 'still there'."

**Summary**
- The daily four: out-of-bounds, NULL deref, use-after-free, signed overflow.",
- Guards run before the operations they guard - multiplication included.",
- Last use precedes free; the pointer then becomes NULL.",
- Sanitisers in development, prevention by construction always."
  `),
    choice("review", "Lesson review", {
      prompt: "Why is checking result > INT_MAX / next the correct overflow guard?",
      options: [
        { value: "before-overflow", label: "Division cannot overflow, so the comparison runs safely before the dangerous multiply.", feedback: "Correct - the guard must never itself be the UB it guards against." },
        { value: "after-overflow", label: "It detects the overflow right after it happens, in time to report it.", feedback: "After the multiply, the UB has already occurred - there is nothing valid to detect." },
        { value: "math-equivalent", label: "INT_MAX / next equals the correct answer for large n.", feedback: "It is a bound, not the answer - its job is making the comparison safe." }
      ],
      correct: "before-overflow",
      explanation: "A guard that runs after the operation guards nothing: the check must be as safe as the code it protects."
    })
  ],
  commonMistakes: [
    { mistake: "Dereferencing before the guard runs.", fix: "Every access sits behind its NULL and bounds checks." },
    { mistake: "Freeing memory before its last use.", fix: "Use first, free last, then NULL the pointer." }
  ],
  summary: [
    "The daily four: out-of-bounds, NULL deref, use-after-free, signed overflow.",
    "Prevention is by construction; observation proves nothing about UB.",
    "Overflow guards use division - a check that cannot itself overflow.",
    "Lifetime ordering: last use, free, NULL - never shuffled."
  ]
};