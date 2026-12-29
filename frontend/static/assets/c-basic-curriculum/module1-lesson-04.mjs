// C Basic - Module 1, Lesson 4: Making Decisions
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Making Decisions",
  minutes: 25,
  objectives: [
    "Write two-way decisions with if and else.",
    "Build a three-way chain with else if.",
    "Explain why switch needs break.",
    "Choose between a chain and a switch."
  ],
  prerequisites: [
    "C Basic Module 1 Lessons 1-3: programs, variables, types and operators."
  ],
  steps: [
    read("hook", "Programs that choose", `
Straight-line programs do the same thing every run. Decisions change that: with \`if\`, a condition picks which statements execute:

\`\`\`c
int score = 72;

if (score >= 60) {
    printf("pass\\n");
} else {
    printf("fail\\n");
}
\`\`\`

The condition is any expression; zero means false, non-zero means true. Exactly one of the two blocks runs - never both, never neither. Braces around each block are optional for one statement, but professionals keep them: adding a second line later is then a habit, not a bug.
`),
    read("chain", "Chains: check in order, stop at the first hit", `
More than two outcomes stack into an \`else if\` chain. C checks top to bottom and runs the **first** matching branch, skipping the rest:

\`\`\`c
int temp = 8;

if (temp < 10) {
    printf("cold\\n");
} else if (temp < 20) {
    printf("mild\\n");
} else {
    printf("warm\\n");
}
\`\`\`

Order matters. With temp = 8 the first test already matches, so the second - also true on its own - never runs. Write chains from most specific to least, and finish with a plain \`else\` so the chain always has an answer.

The same conditions read in English: "if it is below 10, cold; otherwise, if it is below 20, mild; otherwise, warm."
`),
    read("switch", "switch: one value, many exact cases", `
When one integer value selects between exact matches, \`switch\` says it more directly than a chain:

\`\`\`c
int day = 3;

switch (day) {
    case 1: printf("Mon\\n"); break;
    case 2: printf("Tue\\n"); break;
    case 3: printf("Wed\\n"); break;
    default: printf("other\\n"); break;
}
\`\`\`

Each \`case\` is a label, not a compartment: without \`break\`, execution **falls through** into the next case's statements. Occasionally useful on purpose, it is usually an accident - so every case gets a \`break\`, and \`default\` answers the values nobody matched. \`switch\` works on integer-like values (ints, chars); ranges and strings need an \`if\` chain instead.
`),
    code("guided-pass", "Two ways: pass or fail", {
      prompt: "Declare score as 72. Print pass if score is 60 or more, otherwise print fail.",
      instructions: [
        "Declare int score = 72;",
        "The condition is score >= 60.",
        "Print pass or fail - exactly one of them."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    /* 1) score = 72.
       2) Print pass when score >= 60, else fail. */
    return 0;
}`,
      expectedOutput: "pass",
      expectedBehaviour: "72 >= 60 is true, so the program prints pass.",
      hints: [
        "if (score >= 60) { ... } else { ... }",
        "The printf calls go inside the braces.",
        ">= means '60 or more' - > would reject exactly 60."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int score = 72;
    if (score >= 60) {
        printf("pass\\n");
    } else {
        printf("fail\\n");
    }
    return 0;
}`,
        explanation: "The condition is true, the if branch runs, and the else branch is skipped entirely."
      },
      support: {
        simpler: "if chooses one path; else is the other path.",
        example: `if (age >= 18) {
    printf("adult\\n");
} else {
    printf("minor\\n");
}`,
        steps: "1. Declare score.\n2. Write the if/else with both printfs.\n3. Run: pass."
      },
      check: {
        exactOutput: "pass",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /if\s*\(\s*\w+\s*>=\s*60\s*\)/, message: "Test with score >= 60 so exactly 60 still passes." },
          { pattern: /else/, message: "Include the else branch." }
        ],
        sourceForbids: [],
        failure: "72 is a pass: the program prints pass."
      },
      explanation: "Two-way decisions are the complete if/else contract: one condition, two blocks, exactly one runs."
    }),
    code("independent-three-way", "Cold, mild or warm", {
      prompt: "Declare temp as 8. Print cold below 10, mild below 20, warm otherwise. The program prints cold.",
      instructions: [
        "First branch: temp < 10 prints cold.",
        "Second: else if (temp < 20) prints mild.",
        "Final else prints warm."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    /* 1) temp = 8.
       2) Three-way chain: cold / mild / warm. */
    return 0;
}`,
      expectedOutput: "cold",
      expectedBehaviour: "8 < 10 matches first, so cold prints and the rest of the chain is skipped.",
      hints: [
        "Order the tests from coldest to warmest.",
        "else if joins branches into one chain.",
        "The last branch is a plain else - no condition."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int temp = 8;
    if (temp < 10) {
        printf("cold\\n");
    } else if (temp < 20) {
        printf("mild\\n");
    } else {
        printf("warm\\n");
    }
    return 0;
}`,
        explanation: "The chain stops at the first true test: 8 < 10 prints cold, and the milder branches never evaluate."
      },
      support: {
        simpler: "A chain is a queue of questions; the first yes wins.",
        example: `if (n < 0) {
    printf("negative\\n");
} else if (n == 0) {
    printf("zero\\n");
} else {
    printf("positive\\n");
}`,
        steps: "1. Write the three branches in order.\n2. Run: cold."
      },
      check: {
        exactOutput: "cold",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /else\s+if\s*\(/, message: "Chain with else if." },
          { pattern: /else\s*\{/, message: "Finish the chain with a plain else." }
        ],
        sourceForbids: [],
        failure: "8 lands in the first branch: cold."
      },
      explanation: "Chains read top to bottom; the first match wins, so the order is part of the logic."
    }),
    debug("debug-fallthrough", "The case that would not stop", {
      prompt: "This program should print Wed, but it prints Wed then other. One keyword per case is missing. Fix the fall-through.",
      instructions: [
        "Read the output: after Wed, execution continued into default.",
        "Each case needs a break to leave the switch.",
        "Add break; to every case."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int day = 3;
    switch (day) {
        case 1: printf("Mon\\n"); break;
        case 2: printf("Tue\\n"); break;
        case 3: printf("Wed\\n");
        default: printf("other\\n"); break;
    }
    return 0;
}`,
      expectedOutput: "Wed",
      expectedBehaviour: "Case 3 prints Wed and the switch ends there.",
      hints: [
        "Without break, case 3 flows straight into default.",
        "Wed printed - and then other did too.",
        "Add break; after printf(\"Wed\\\\n\");"
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int day = 3;
    switch (day) {
        case 1: printf("Mon\\n"); break;
        case 2: printf("Tue\\n"); break;
        case 3: printf("Wed\\n"); break;
        default: printf("other\\n"); break;
    }
    return 0;
}`,
        explanation: "Cases are labels in one shared block: break is the exit door. With it, case 3 prints Wed and leaves the switch."
      },
      support: {
        simpler: "switch = labelled corridor; break = exit.",
        example: `case 5:
    printf("five\\n");
    break;`,
        steps: "1. Find the case without break.\n2. Add break;\n3. Run: Wed only."
      },
      check: {
        exactOutput: "Wed",
        sourceRequires: [
          { pattern: /case\s+3\s*:\s*printf\s*\(\s*"Wed\\n"\s*\)\s*;\s*break\s*;/, message: "End case 3 with break;." }
        ],
        sourceForbids: [],
        failure: "Only Wed may print - no other after it."
      },
      explanation: "Fall-through is the classic switch bug: the compiler never warns, and the extra output is the only clue."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting break in a switch case - execution falls through into the next case's statements.
- Using \`=\` instead of \`==\` in a condition: the assignment is true whenever the value is non-zero, and the compiler only warns.
- Building a chain whose order does not match its meaning - the first true test wins.
- Testing floating-point equality with == in conditions.

**Summary**

- if/else runs exactly one of two blocks; the condition is non-zero = true.
- else-if chains check top to bottom; the first match wins.
- switch matches integer-like values across case labels; break exits; default catches the rest.
- Ranges belong to if chains; exact values belong to switch.
`),
    choice("review", "Lesson review", {
      prompt: "Which structure fits best: classify a letter grade stored in a char into A, B, C and a default?",
      options: [
        { value: "switch", label: "switch on the char with cases 'A', 'B', 'C' and default", feedback: "Correct - one value, exact matches: switch states it directly, and chars are integer-like." },
        { value: "chain", label: "An if / else if chain comparing ranges", feedback: "A chain works, but the matches here are exact values, not ranges - switch says it better." },
        { value: "both", label: "switch inside an if inside a loop", feedback: "No arrangement is needed - the single value decides everything." },
        { value: "ternary", label: "Nested conditional expressions (?:)", feedback: "Nested ?: handles two-way choices per level and reads badly past one." }
      ],
      correct: "switch",
      explanation: "One discrete value, several exact outcomes: that is the case switch was designed for."
    })
  ],
  commonMistakes: [
    { mistake: "Missing break in a switch case", fix: "End every case with break; the fall-through is silent." },
    { mistake: "Assignment (=) used as a condition", fix: "Compare with ==; treat the compiler's warning as an error." },
    { mistake: "Wrong chain order", fix: "Most specific test first; the first match wins." }
  ],
  summary: [
    "if/else picks one of two blocks; non-zero is true.",
    "else-if chains stop at the first true test.",
    "switch matches exact integer-like values; break exits each case.",
    "default answers unmatched values - always give the chain an out."
  ]
};