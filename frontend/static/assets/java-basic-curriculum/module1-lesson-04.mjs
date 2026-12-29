// Java Basic - Module 1, Lesson 4: Making Decisions
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Making Decisions",
  minutes: 25,
  objectives: [
    "Write two-way decisions with if and else.",
    "Build a three-way chain with else if.",
    "Explain why switch cases need break in classic form.",
    "Choose between a chain and a switch."
  ],
  prerequisites: [
    "Java Basic Module 1 Lessons 1-3: programs, variables, types and operators."
  ],
  steps: [
    read("hook", "Programs that choose", `
Straight-line programs do the same thing every run. Decisions change that: with \`if\`, a **boolean** condition picks which block executes:

\`\`\`java
int score = 72;

if (score >= 60) {
    System.out.println("pass");
} else {
    System.out.println("fail");
}
\`\`\`

Exactly one of the two blocks runs - never both, never neither. Java is stricter than C here: the condition must be a real boolean (\`score >= 60\`, not a bare number), which catches a whole class of assignment-in-condition bugs at compile time. Braces around each block are optional for one statement, but professionals keep them: adding a second line later is then a habit, not a bug.
`),
    read("chain", "Chains: check in order, stop at the first hit", `
More than two outcomes stack into an \`else if\` chain. Java checks top to bottom and runs the **first** matching branch, skipping the rest:

\`\`\`java
int temp = 8;

if (temp < 10) {
    System.out.println("cold");
} else if (temp < 20) {
    System.out.println("mild");
} else {
    System.out.println("warm");
}
\`\`\`

Order matters: with temp = 8 the first test already matches, so the second - also true on its own - never runs. Write chains from most specific to least, and finish with a plain \`else\` so the chain always has an answer.

The same conditions read in English: "if it is below 10, cold; otherwise, if it is below 20, mild; otherwise, warm."
`),
    read("switch", "switch: one value, many exact cases", `
When one value selects between exact matches, \`switch\` says it more directly than a chain. Java 21 gives you two forms. The classic form uses \`break\`:

\`\`\`java
int day = 3;

switch (day) {
    case 1: System.out.println("Mon"); break;
    case 2: System.out.println("Tue"); break;
    case 3: System.out.println("Wed"); break;
    default: System.out.println("other"); break;
}
\`\`\`

Without \`break\`, execution **falls through** into the next case's statements - occasionally useful on purpose, usually an accident. The modern arrow form cannot fall through at all:

\`\`\`java
switch (day) {
    case 1 -> System.out.println("Mon");
    case 3 -> System.out.println("Wed");
    default -> System.out.println("other");
}
\`\`\`

Java's switch also works on strings and enums - unlike C - but the rule for the classic form is unchanged: every case gets a \`break\`, and \`default\` answers unmatched values.
`),
    code("guided-pass", "Two ways: pass or fail", {
      prompt: "Declare score as 72. Print pass if score is 60 or more, otherwise print fail.",
      instructions: [
        "Declare int score = 72;",
        "The condition is score >= 60.",
        "Print pass or fail - exactly one of them."
      ],
      starterCode: `public class Gate {
    public static void main(String[] args) {
        // 1) score = 72.
        // 2) Print pass when score >= 60, else fail.
    }
}`,
      expectedOutput: "pass",
      expectedBehaviour: "72 >= 60 is true, so the program prints pass.",
      hints: [
        "if (score >= 60) { ... } else { ... }",
        "The println calls go inside the braces.",
        ">= means '60 or more' - > would reject exactly 60."
      ],
      solution: {
        code: `public class Gate {
    public static void main(String[] args) {
        int score = 72;
        if (score >= 60) {
            System.out.println("pass");
        } else {
            System.out.println("fail");
        }
    }
}`,
        explanation: "The condition is true, the if branch runs, and the else branch is skipped entirely."
      },
      support: {
        simpler: "if chooses one path; else is the other path.",
        example: `if (age >= 18) {
    System.out.println("adult");
} else {
    System.out.println("minor");
}`,
        steps: "1. Declare score.\n2. Write the if/else with both printlns.\n3. Run: pass."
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
      starterCode: `public class Layers {
    public static void main(String[] args) {
        // 1) temp = 8.
        // 2) Three-way chain: cold / mild / warm.
    }
}`,
      expectedOutput: "cold",
      expectedBehaviour: "8 < 10 matches first, so cold prints and the rest of the chain is skipped.",
      hints: [
        "Order the tests from coldest to warmest.",
        "else if joins branches into one chain.",
        "The last branch is a plain else - no condition."
      ],
      solution: {
        code: `public class Layers {
    public static void main(String[] args) {
        int temp = 8;
        if (temp < 10) {
            System.out.println("cold");
        } else if (temp < 20) {
            System.out.println("mild");
        } else {
            System.out.println("warm");
        }
    }
}`,
        explanation: "The chain stops at the first true test: 8 < 10 prints cold, and the milder branches never evaluate."
      },
      support: {
        simpler: "A chain is a queue of questions; the first yes wins.",
        example: `if (n < 0) {
    System.out.println("negative");
} else if (n == 0) {
    System.out.println("zero");
} else {
    System.out.println("positive");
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
      starterCode: `public class Days {
    public static void main(String[] args) {
        int day = 3;
        switch (day) {
            case 1: System.out.println("Mon"); break;
            case 2: System.out.println("Tue"); break;
            case 3: System.out.println("Wed");
            default: System.out.println("other"); break;
        }
    }
}`,
      expectedOutput: "Wed",
      expectedBehaviour: "Case 3 prints Wed and the switch ends there.",
      hints: [
        "Without break, case 3 flows straight into default.",
        "Wed printed - and then other did too.",
        "Add break; after println(\"Wed\");"
      ],
      solution: {
        code: `public class Days {
    public static void main(String[] args) {
        int day = 3;
        switch (day) {
            case 1: System.out.println("Mon"); break;
            case 2: System.out.println("Tue"); break;
            case 3: System.out.println("Wed"); break;
            default: System.out.println("other"); break;
        }
    }
}`,
        explanation: "Cases are labels in one shared block: break is the exit door. With it, case 3 prints Wed and leaves the switch. The arrow form removes this failure mode entirely."
      },
      support: {
        simpler: "switch = labelled corridor; break = exit.",
        example: `case 5:
    System.out.println("five");
    break;`,
        steps: "1. Find the case without break.\n2. Add break;\n3. Run: Wed only."
      },
      check: {
        exactOutput: "Wed",
        sourceRequires: [
          { pattern: /case\s+3\s*:\s*System\.out\.println\s*\(\s*"Wed"\s*\)\s*;\s*break\s*;/, message: "End case 3 with break;." }
        ],
        sourceForbids: [],
        failure: "Only Wed may print - no other after it."
      },
      explanation: "Classic switch fall-through is silent; the extra output is the only clue. (The arrow form cannot fall through.)"
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting break in a classic switch case - execution falls through into the next case.
- Using a number where a boolean is required: if (1) does not even compile in Java - a C habit that Java rejects.
- Building a chain whose order does not match its meaning - the first true test wins.
- Comparing doubles with == in conditions instead of tolerances.

**Summary**

- if/else runs exactly one of two blocks; conditions are strictly boolean.
- else-if chains check top to bottom; the first match wins.
- Classic switch needs break per case; the arrow form (case ->) cannot fall through.
- switch works on ints, chars, strings and enums; ranges belong to if chains.
`),
    choice("review", "Lesson review", {
      prompt: "Which structure fits best: classify a String command into \"start\", \"stop\" and an unknown default?",
      options: [
        { value: "switch", label: "switch on the string with cases \"start\", \"stop\" and default", feedback: "Correct - Java switch handles strings, and these are exact matches." },
        { value: "chain", label: "An if / else if chain comparing ranges", feedback: "There are no ranges here - the values are exact, and switch states that directly." },
        { value: "ternary", label: "Nested conditional expressions (?:)", feedback: "Nested ?: reads badly past one level and cannot express a default cleanly." },
        { value: "bool", label: "A boolean variable and a single if", feedback: "Three outcomes cannot collapse into one boolean." }
      ],
      correct: "switch",
      explanation: "One discrete value, several exact outcomes: that is the case switch was designed for - and Java extends it to strings."
    })
  ],
  commonMistakes: [
    { mistake: "Missing break in a classic switch case", fix: "End every case with break; - or switch to the arrow form, which cannot fall through." },
    { mistake: "Non-boolean condition", fix: "Java requires boolean: write count != 0, not count." },
    { mistake: "Wrong chain order", fix: "Most specific test first; the first match wins." }
  ],
  summary: [
    "if/else picks one of two blocks; conditions are strictly boolean.",
    "else-if chains stop at the first true test.",
    "Classic switch needs break per case; arrow switch cannot fall through.",
    "switch matches ints, chars, strings and enums; ranges belong to chains."
  ]
};