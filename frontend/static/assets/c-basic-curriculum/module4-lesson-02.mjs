// C Basic - Module 4, Lesson 2: Program Design in C
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Program Design in C",
  minutes: 25,
  objectives: [
    "Decompose a report into single-job functions: compute, derive, print - each named honestly.",
    "Pass data in as parameters and get answers back as returns, not through globals.",
    "Keep printing at the edge; computation functions stay pure and reusable.",
    "Diagnose a function that ignores its parameters and trusts hardcoded facts instead."
  ],
  prerequisites: [
    "C Basic Module 1 Lesson 6: Functions, parameters and return values.",
    "C Basic Module 2 Lesson 1: Arrays as data passed between functions."
  ],
  steps: [
    read("hook", "main is a conductor, not a warehouse", `
A program that works is not yet a program that can be changed. The difference is **design**: which function owns which decision. The discipline has three rules, and they are the same ones from the methods lesson, now applied to whole programs:

- **One job per function.** \`total_of\` sums. \`average_of\` derives. \`print_report\` prints. The name is a promise the body keeps.
- **Data in as parameters, answers out as returns.** A function that reaches into another's variables - or into a global - cannot be reused, because its inputs are invisible.
- **Printing at the edge.** Compute functions return values; one reporting layer prints. The same math can then feed a file, a test, or another calculation.

C has no classes to enforce this - only naming, parameters and discipline. That is why C design lives or dies on function signatures.
`),
    read("model", "Design the seams before the code", `
Before writing a line, list the jobs and turn each into a signature:

| Job | Signature |
|---|---|
| Sum the scores | \`int total_of(const int *scores, size_t count)\` |
| Derive the average | \`double average_of(const int *scores, size_t count)\` |
| Build one report line | \`void print_report(const char *name, const int *scores, size_t count)\` |

\`\`\`c
double average_of(const int *scores, size_t count) {
    if (count == 0) {
        return 0.0;            /* the empty case is a design decision */
    }
    return (double) total_of(scores, count) / (double) count;
}
\`\`\`

Notice two design choices inside two lines: \`const int *\` says "I read your array, I do not change it", and the \`count == 0\` guard says what happens for empty input - a decision made once, at the seam, instead of crashing somewhere deep in a division.
`),
    read("apply", "Hidden coupling: the bug design rules out", `
The design rules exist because their violations hurt. The classic one: a function that **ignores its parameters and trusts a hardcoded fact**:

\`\`\`c
double average_wrong(const int *scores, size_t count) {
    int total = scores[0] + scores[1];   /* count unused; "it's always 2" */
    return total / 2.0;
}
\`\`\`

Today, with two-element arrays, it works. The day the array has four elements it silently averages the wrong pair. The signature promised generality (\`count\`!) and the body lied. \`-Wall\` even tells you: *unused parameter*. The debug step is exactly this bug, and the fix is the design rule itself: **the body must honor the signature**.

A well-designed program is a set of honest signatures: read what you say you read, use what you say you take, return what you say you return.
`),
    code("guided-honest-signatures", "Guided practice: compute, derive, report", {
      prompt: "Implement total_of, average_of and print_report as designed: print_report prints 'name: total, average' with two decimals. For Asha's four scores the line is 'Asha: 342 total, 85.50 average'; the empty roster prints 'Empty: 0 total, 0.00 average'.",
      instructions: [
        "total_of sums count elements and returns the sum.",
        "average_of reuses total_of and guards count == 0 by returning 0.0.",
        "print_report does the only printing in the program - %d total, %.2f average."
      ],
      starterCode: `#include <stdio.h>

int total_of(const int *scores, size_t count) {
    /* TODO: sum the first count elements */
    return 0;
}

double average_of(const int *scores, size_t count) {
    /* TODO: reuse total_of; guard the empty case */
    return 0.0;
}

void print_report(const char *name, const int *scores, size_t count) {
    /* TODO: one line - %s: %d total, %.2f average */
}

int main(void) {
    int scores[4] = {82, 91, 74, 95};
    print_report("Asha", scores, 4);
    int unused[1] = {0};
    print_report("Empty", unused, 0);
    return 0;
}`,
      expectedOutput: "Asha: 342 total, 85.50 average\nEmpty: 0 total, 0.00 average",
      hints: [
        "82 + 91 + 74 + 95 = 342; 342 / 4 = 85.5 exactly.",
        "average_of must call total_of - derive, don't duplicate.",
        "The empty case is average_of's guard, not print_report's."
      ],
      solution: {
        code: `#include <stdio.h>

int total_of(const int *scores, size_t count) {
    int total = 0;
    for (size_t i = 0; i < count; ++i) {
        total += scores[i];
    }
    return total;
}

double average_of(const int *scores, size_t count) {
    if (count == 0) {
        return 0.0;
    }
    return (double) total_of(scores, count) / (double) count;
}

void print_report(const char *name, const int *scores, size_t count) {
    printf("%s: %d total, %.2f average\\n", name,
           total_of(scores, count), average_of(scores, count));
}

int main(void) {
    int scores[4] = {82, 91, 74, 95};
    print_report("Asha", scores, 4);
    int unused[1] = {0};
    print_report("Empty", unused, 0);
    return 0;
}`,
        explanation: "total_of computes, average_of derives from it with the empty case handled at the seam, and print_report is the only function that prints - each signature kept exactly."
      },
      support: {
        simpler: "Write total_of first, then build average_of on top of it.",
        example: "return (double) total_of(scores, count) / (double) count;",
        steps: "1. Implement total_of.\n2. Implement average_of with its guard.\n3. Implement print_report and run."
      },
      check: {
        exactOutput: "Asha: 342 total, 85.50 average\nEmpty: 0 total, 0.00 average",
        sourceRequires: [
          { pattern: /total_of\(scores, count\)/, message: "average_of must reuse total_of." },
          { pattern: /count == 0/, message: "Guard the empty case inside average_of." },
          { pattern: /%\.2f/, message: "Print the average with two decimals." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The report must print the Asha line then the Empty line, exactly."
      },
      explanation: "Three honest signatures: a computer, a deriver with a guard, one printer - the whole design in one small program."
    }),
    code("independent-single-jobs", "Independent practice: two more single-job functions", {
      prompt: "Add count_passing and highest to the same design: count_passing returns how many scores are at or above the pass mark, highest returns the largest score. For scores {82, 91, 74, 95} and pass mark 80 the demo prints passing=3 then highest=95.",
      instructions: [
        "count_passing compares each element with the mark - at or above counts.",
        "highest scans for the largest; assume count >= 1 (the brief guarantees it).",
        "main stays as written; the two new functions stay pure - no printing."
      ],
      starterCode: `#include <stdio.h>

int total_of(const int *scores, size_t count) {
    int total = 0;
    for (size_t i = 0; i < count; ++i) {
        total += scores[i];
    }
    return total;
}

int count_passing(const int *scores, size_t count, int pass_mark) {
    /* TODO: how many are at or above the mark */
    return 0;
}

int highest(const int *scores, size_t count) {
    /* TODO: the largest value */
    return 0;
}

int main(void) {
    int scores[4] = {82, 91, 74, 95};
    printf("passing=%d\\n", count_passing(scores, 4, 80));
    printf("highest=%d\\n", highest(scores, 4));
    return 0;
}`,
      expectedOutput: "passing=3\nhighest=95",
      hints: [
        "82, 91 and 95 are at or above 80; 74 is not.",
        "highest starts from scores[0] and keeps the larger one as it scans.",
        "Both functions return; main prints - the design rule holds."
      ],
      solution: {
        code: `#include <stdio.h>

int total_of(const int *scores, size_t count) {
    int total = 0;
    for (size_t i = 0; i < count; ++i) {
        total += scores[i];
    }
    return total;
}

int count_passing(const int *scores, size_t count, int pass_mark) {
    int passing = 0;
    for (size_t i = 0; i < count; ++i) {
        if (scores[i] >= pass_mark) {
            passing++;
        }
    }
    return passing;
}

int highest(const int *scores, size_t count) {
    int best = scores[0];
    for (size_t i = 1; i < count; ++i) {
        if (scores[i] > best) {
            best = scores[i];
        }
    }
    return best;
}

int main(void) {
    int scores[4] = {82, 91, 74, 95};
    printf("passing=%d\\n", count_passing(scores, 4, 80));
    printf("highest=%d\\n", highest(scores, 4));
    return 0;
}`,
        explanation: "Two more single-job functions join the design: each takes the data it needs as parameters and returns its answer - reusable by any caller."
      },
      support: {
        simpler: "count_passing is total_of's sibling with a comparison instead of a sum.",
        example: "if (scores[i] >= pass_mark) { passing++; }",
        steps: "1. Implement count_passing.\n2. Implement highest starting from scores[0].\n3. Run: passing=3, highest=95."
      },
      check: {
        exactOutput: "passing=3\nhighest=95",
        sourceRequires: [
          { pattern: />= pass_mark/, message: "'At or above' means >=." },
          { pattern: /best = scores\[0\]/, message: "Start the scan from the first element." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The demo must print passing=3 then highest=95."
      },
      explanation: "Single-job functions compose: the same array feeds a sum, a count and a maximum without any of them knowing about the others."
    }),
    debug("debug-ignored-parameter", "Fix the function that ignores its parameter", {
      prompt: "This average is wrong for four scores: the function received count but ignored it, hardcoding 'always two elements'. Its signature promised generality and its body lied. Make the body honor the parameters so the program prints 85.50.",
      instructions: [
        "Read average_wrong: count is never used; scores[0] + scores[1] is hardcoded.",
        "Rebuild the body to loop over count elements and divide by count.",
        "Keep the signature - it was always the right design."
      ],
      starterCode: `#include <stdio.h>

double average_wrong(const int *scores, size_t count) {
    int total = scores[0] + scores[1];   /* BUG: count ignored; 'it is always 2' */
    return total / 2.0;
}

int main(void) {
    int scores[4] = {82, 91, 74, 95};
    printf("%.2f\\n", average_wrong(scores, 4));
    return 0;
}`,
      expectedOutput: "85.50",
      hints: [
        "The buggy version prints 86.50 - it averaged the wrong pair.",
        "A loop over count, then division by count, honors the promise.",
        "-Wall would have flagged the unused parameter - listen to it."
      ],
      solution: {
        code: `#include <stdio.h>

double average_wrong(const int *scores, size_t count) {
    int total = 0;
    for (size_t i = 0; i < count; ++i) {
        total += scores[i];
    }
    return (double) total / (double) count;
}

int main(void) {
    int scores[4] = {82, 91, 74, 95};
    printf("%.2f\\n", average_wrong(scores, 4));
    return 0;
}`,
        explanation: "The body now uses exactly what the signature promised: every one of the four scores, divided by four - 85.50, correct for any count."
      },
      support: {
        simpler: "Ask: what does each parameter mean, and does the body use it?",
        example: "for (size_t i = 0; i < count; ++i) { total += scores[i]; }",
        steps: "1. Replace the hardcoded pair with a loop over count.\n2. Divide by count.\n3. Run: 85.50."
      },
      check: {
        exactOutput: "85.50",
        sourceRequires: [
          { pattern: /i < count/, message: "Loop over count elements." },
          { pattern: /count/, message: "Use the count parameter in the body." }
        ],
        sourceForbids: [
          { pattern: /scores\[0\] \+ scores\[1\]/, message: "The hardcoded pair is the bug - remove it." }
        ],
        failure: "The program must print 85.50 for the four scores."
      },
      explanation: "Hidden coupling through hardcoded facts is a design bug wearing an arithmetic costume."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Functions that print and compute, so neither is reusable.
- Hidden coupling: hardcoded facts where parameters belong.
- No decision about the empty case until it crashes in a division.

**Summary**
- One job per function; the name is the promise.
- Parameters in, returns out, printing at the edge.
- Guards for the edge cases live at the seam, once.
- The body must honor the signature - or the design is fiction.
`),
    choice("review", "Lesson review", {
      prompt: "Why should a compute function like average_of never print?",
      options: [
        { value: "reusable", label: "Its answer can then feed a report, a file or another calculation unchanged.", feedback: "Correct - printing is a decision, and decisions belong to the caller." },
        { value: "faster", label: "Printing makes functions slower.", feedback: "Speed is not the reason; reachability of the value is." },
        { value: "warnings", label: "-Wall forbids printing inside functions.", feedback: "No warning does that; it is a design rule, not a compiler one." }
      ],
      correct: "reusable",
      explanation: "Return the value; let each caller decide what to do with it. That is what makes a function a building block."
    })
  ],
  commonMistakes: [
    { mistake: "Hardcoding array sizes inside functions.", fix: "Take count as a parameter and use it." },
    { mistake: "Printing inside compute functions.", fix: "Return values; print at the edge." }
  ],
  summary: [
    "One job per function, honestly named.",
    "const parameters say what you read; returns say what you produced.",
    "Edge cases are decided once, at the seam.",
    "A signature is a promise the body must keep."
  ]
};