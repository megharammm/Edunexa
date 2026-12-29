// C Basic - Module 4, Lesson 3: Debugging and Compiler Warnings
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Debugging and Compiler Warnings",
  minutes: 25,
  objectives: [
    "Compile with -Wall -Wextra as a habit and read the exact file:line the warning names.",
    "Fix format-specifier mismatches and unused declarations that warnings expose.",
    "Localize logic bugs with printf tracing before changing any code.",
    "Diagnose the assignment-in-a-condition bug that -Wall calls out."
  ],
  prerequisites: [
    "C Basic Module 1 Lesson 1: reading your first compiler error.",
    "C Basic Module 3 Lesson 5: Defensive C - the checks warnings cannot invent for you."
  ],
  steps: [
    read("hook", "The compiler is the first debugger", `
A debugger shows you one run of your program. The compiler reads **every line, every path, before the program exists**. Compiled with \`-Wall -Wextra\`, gcc becomes a reviewer that never tires: unused variables, format mismatches, comparisons that do nothing, suspicious assignments - all reported with a file, a line and a reason.

\`\`\`c
printf("average=%d\\n", average);   /* warning: format '%d' expects int, argument is double */
\`\`\`

That single warning is a real bug: on most machines the printed value is garbage. The habit this lesson builds is simple: **treat every warning as a defect to fix, not a decoration to ignore** - and add \`-Werror\` in real projects so a warning is simply a failed build.
`),
    read("model", "Three questions every warning answers", `
Read a warning like a report:

1. **Where** - file and line, exactly.
2. **What** - which construct (format, variable, condition).
3. **Why** - the mismatch in one sentence: *expects int, argument is double*.

The fixes are usually one-liners: \`%d\` becomes \`%.2f\`; the unused variable is deleted (or used); the missing return is added. But some bugs produce **correct compilation and wrong output** - and that is the second tool:

\`\`\`c
printf("i=%zu total=%d\\n", i, total);   /* trace: one line, one fact */
\`\`\`

A **printf trace** prints the loop variable and the accumulator at each step. You are not guessing where the total went wrong - you watched it go wrong, at iteration three, after the assignment that reset it. Traces are removed once the bug is found; they are scaffolding, not furniture.
`),
    read("apply", "The two-stage hunt", `
Stage one is the compiler: build with \`-Wall -Wextra\` and fix everything it reports. Most beginner bugs - wrong formats, unused values, missing returns - never survive this stage.

Stage two is the trace, for bugs the compiler cannot see: a total that resets, a search that always finds index 0, a count that is off by one. Print the loop state, run once, read the sequence, and the wrong step announces itself.

The exercises grade both stages: fix the warnings in a warning-littered file, use tracing (mentally or with prints) to find an accumulator that resets, and read the warning that catches the sneakiest C typo of all:

\`\`\`c
if (values[i] = target) { }   /* warning: suggest parentheses around assignment */
\`\`\`

One character, and the condition *overwrites the array element* instead of comparing. The program still runs - and now it corrupts while it computes. That is why \`-Wall\` is non-negotiable.
`),
    code("guided-fix-warnings", "Guided practice: make the file warning-clean", {
      prompt: "This file compiles but prints garbage and carries a warning: %d is used for a double, and an unused variable sits in main. Fix both so it prints average=82.33 with no warnings under -Wall -Wextra.",
      instructions: [
        "Read the warning: the format is %d but the argument is a double.",
        "%.2f is the correct specifier for two decimals.",
        "Delete the unused variable - warnings are defects, not decoration."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int scores[3] = {82, 91, 74};
    int unused = 7;                  /* warning: set but never used */
    double total = 0;
    for (int i = 0; i < 3; ++i) {
        total += scores[i];
    }
    double average = total / 3.0;
    printf("average=%d\\n", average); /* warning: %d for a double */
    return 0;
}`,
      expectedOutput: "average=82.33",
      hints: [
        "(82 + 91 + 74) / 3.0 = 82.333... - %.2f rounds to 82.33.",
        "The unused variable is a design leftover; deleting it is the fix.",
        "After your fixes, gcc -Wall -Wextra must say nothing at all."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int scores[3] = {82, 91, 74};
    double total = 0;
    for (int i = 0; i < 3; ++i) {
        total += scores[i];
    }
    double average = total / 3.0;
    printf("average=%.2f\\n", average);
    return 0;
}`,
        explanation: "The format now matches the value (%.2f for a double) and the unused variable is gone - the file compiles silent and prints the truth: 82.33."
      },
      support: {
        simpler: "Fix one warning at a time and rebuild - the list shrinks fast.",
        example: "printf(\"average=%.2f\\\\n\", average);",
        steps: "1. Fix the format specifier.\n2. Delete the unused variable.\n3. Rebuild: silence, then average=82.33."
      },
      check: {
        exactOutput: "average=82.33",
        sourceRequires: [
          { pattern: /%\.2f/, message: "Print doubles with %.2f." }
        ],
        sourceForbids: [
          { pattern: /%d\\\\n", average/, message: "The %d-for-double mismatch is the bug." },
          { pattern: /int unused/, message: "The unused variable must go." }
        ],
        failure: "The file must print average=82.33 with zero warnings."
      },
      explanation: "A warning-clean build is the cheapest debugging that exists: the compiler pays for it every time."
    }),
    code("independent-trace-and-fix", "Independent practice: trace the reset", {
      prompt: "The total prints 74 instead of 247 - the accumulator resets inside the loop. Trace it first (print i and total each iteration), then fix the reset so the program prints total=247 with the trace removed.",
      instructions: [
        "Add one trace line inside the loop: i and total per iteration.",
        "Run once and read where total stops accumulating - it is overwritten, not added to.",
        "Fix the one character, remove the trace, and the program prints total=247."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int scores[3] = {82, 91, 74};
    int total = 0;
    for (int i = 0; i < 3; ++i) {
        total = scores[i];   /* hmm */
    }
    printf("total=%d\\n", total);
    return 0;
}`,
      expectedOutput: "total=247",
      hints: [
        "A trace shows: total=82, total=91, total=74 - each iteration replaces the last.",
        "Accumulating is +=; assigning is =.",
        "82 + 91 + 74 = 247."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int scores[3] = {82, 91, 74};
    int total = 0;
    for (int i = 0; i < 3; ++i) {
        total += scores[i];
    }
    printf("total=%d\\n", total);
    return 0;
}`,
        explanation: "The trace made the reset visible (82, then 91, then 74 - never a growing sum); changing = to += accumulates, and 247 prints with the scaffolding removed."
      },
      support: {
        simpler: "Traces answer 'where does it go wrong' so you never guess 'what is wrong'.",
        example: "printf(\"i=%d total=%d\\\\n\", i, total);",
        steps: "1. Trace one run.\n2. Fix the overwrite.\n3. Remove the trace; total=247."
      },
      check: {
        exactOutput: "total=247",
        sourceRequires: [
          { pattern: /\+=/, message: "Accumulate with +=." }
        ],
        sourceForbids: [
          { pattern: /total = scores\[i\];/, message: "The overwrite is the bug - remove it." }
        ],
        failure: "The program must print total=247 with the trace removed."
      },
      explanation: "Watch the state change per iteration and the wrong step names itself - then the trace goes."
    }),
    debug("debug-assignment-condition", "Fix the search that corrupts what it seeks", {
      prompt: "This search prints 0 and 0: it 'finds' every target at index 0, and the array is silently modified. The condition uses = (assignment) instead of == (comparison) - -Wall reports it. Fix the comparison so the searches print 2 then -1.",
      instructions: [
        "Read the warning: 'suggest parentheses around assignment used as truth value'.",
        "values[i] = target overwrites the element and is always true for nonzero targets.",
        "One character fixes it: == compares, = writes."
      ],
      starterCode: `#include <stdio.h>

int found_at(const int *values, size_t count, int target) {
    for (size_t i = 0; i < count; ++i) {
        if (values[i] = target) {   /* BUG: writes, then tests the written value */
            return (int) i;
        }
    }
    return -1;
}

int main(void) {
    int values[4] = {4, 8, 15, 16};
    printf("%d\\n", found_at(values, 4, 15));
    printf("%d\\n", found_at(values, 4, 99));
    return 0;
}`,
      expectedOutput: "2\n-1",
      hints: [
        "The buggy version writes 15 over values[0] and 'finds' it there - index 0.",
        "== is a question; = is a command.",
        "15 lives at index 2; 99 is not in the array at all."
      ],
      solution: {
        code: `#include <stdio.h>

int found_at(const int *values, size_t count, int target) {
    for (size_t i = 0; i < count; ++i) {
        if (values[i] == target) {
            return (int) i;
        }
    }
    return -1;
}

int main(void) {
    int values[4] = {4, 8, 15, 16};
    printf("%d\\n", found_at(values, 4, 15));
    printf("%d\\n", found_at(values, 4, 99));
    return 0;
}`,
        explanation: "With == the loop compares each element: 15 is found at index 2, and 99 is never found so the sentinel -1 returns - with the array left exactly as it was."
      },
      support: {
        simpler: "Say the two aloud: 'equals?' is ==, 'becomes' is =.",
        example: "if (values[i] == target)",
        steps: "1. Change = to ==.\n2. Run.\n3. 2, then -1."
      },
      check: {
        exactOutput: "2\n-1",
        sourceRequires: [
          { pattern: /== target/, message: "Compare with ==." }
        ],
        sourceForbids: [
          { pattern: /= target\)/, message: "The assignment is the bug - == is the comparison." }
        ],
        failure: "The searches must print 2 then -1, with the array untouched."
      },
      explanation: "The sneakiest C typo: a program that keeps running while doing the wrong thing to your data. -Wall catches it every time."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Shipping with warnings 'to look at later' - later never comes before the bug does.",
- Debugging by guessing instead of tracing state.",
- Typing = where == was meant, and trusting a program that still runs.

**Summary**
- -Wall -Wextra on every build; -Werror in real projects.",
- A warning answers where, what and why - read all three.",
- printf traces watch state change; remove them when the bug is found.",
- = writes, == asks; one character separates corrupt from correct.
`),
    choice("review", "Lesson review", {
      prompt: "A program compiles with two warnings and prints a garbage number. What is the first move?",
      options: [
        { value: "warnings-first", label: "Fix both warnings before touching anything else - one of them is almost certainly the bug.", feedback: "Correct - the compiler has already localized defects for free." },
        { value: "debugger-first", label: "Start the debugger and step through until the number looks wrong.", feedback: "Slower: the warning already printed the file, line and mismatch." },
        { value: "rerun", label: "Run it again - garbage output is sometimes random luck.", feedback: "Undefined output is not luck; it is a defect announcing itself." }
      ],
      correct: "warnings-first",
      explanation: "Warnings are free debugging: every one you fix is a bug that never reaches a user."
    })
  ],
  commonMistakes: [
    { mistake: "Ignoring compiler warnings.", fix: "Build with -Wall -Wextra and fix every warning; add -Werror in real projects." },
    { mistake: "Debugging without tracing state.", fix: "Print the loop variables once, read the sequence, fix the step that lies." }
  ],
  summary: [
    "-Wall -Wextra is the first debugger; warnings name file, line and reason.",
    "Format specifiers must match the value type exactly.",
    "printf traces watch state change per iteration; remove them after the fix.",
    "= assigns, == compares; -Wall catches the swap every time."
  ]
};