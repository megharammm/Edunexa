// Java Basic - Module 1, Lesson 7: Module 1 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 7,
  title: "Module 1 Assessment",
  minutes: 30,
  objectives: [
    "Write a complete program with a static method, a loop and a decision.",
    "Predict integer division and remainder results.",
    "Combine accumulator and boundary habits under time pressure.",
    "Diagnose a wrong-output program from its printed data."
  ],
  prerequisites: [
    "Java Basic Module 1 Lessons 1-6: programs, types, operators, decisions, loops and methods."
  ],
  steps: [
    read("brief", "What this assessment covers", `
Module 1 built the Java foundation in six layers: compiling and running, variables and types, operators, decisions, loops, and methods. This assessment combines them the way real programs do - one program, several ideas.

Three habits the graders look for:

- **Compute and print stay separated** - methods return; main displays.
- **Boundaries on purpose** - \`<\` vs \`<=\` is a decision, not an accident.
- **Conditions are boolean** - \`count != 0\`, never a bare number.
`),
    read("warmup", "Warm-up: predict before running", `
Before writing anything, predict each output:

\`\`\`java
System.out.println(9 / 2);        // 4  - integer division truncates
System.out.println(9 % 2);        // 1  - remainder
System.out.println("Total: " + (7 + 5));   // Total: 12 - parentheses first
\`\`\`

If any of those surprised you, that is the exact lesson to revisit after the assessment. The exercises use all three.
`),
    read("setup", "How to work through the exercises", `
Each code step stands alone. For the first one, write the method first, verify it with one call, then build the loop around it - the same outside-in order you have practised since lesson 6.

The debug step shows wrong output, not an error. Read the output as data: count the lines, check the values, and ask which habit produced the difference.
`),
    code("guided-sumeven", "Sum the even numbers", {
      prompt: "Write sumEvens(n) that returns the sum of even numbers from 1 to n inclusive, then print sumEvens(10). The program prints 30.",
      instructions: [
        "static int sumEvens(int n) with a loop from 1 to n inclusive.",
        "Add i to the total only when i % 2 == 0.",
        "Return the total; main prints it."
      ],
      starterCode: `public class Assessment {
    // 1) Define sumEvens: int parameter, int result.

    public static void main(String[] args) {
        // 2) Print sumEvens(10).
    }
}`,
      expectedOutput: "30",
      expectedBehaviour: "2+4+6+8+10 = 30; the method computes it, main prints it.",
      hints: [
        "static int sumEvens(int n) {\n    int total = 0;\n    for (int i = 1; i <= n; i++) { ... }\n    return total;\n}",
        "Inside the loop: if (i % 2 == 0) { total += i; }",
        "System.out.println(sumEvens(10)); in main."
      ],
      solution: {
        code: `public class Assessment {
    static int sumEvens(int n) {
        int total = 0;
        for (int i = 1; i <= n; i++) {
            if (i % 2 == 0) {
                total += i;
            }
        }
        return total;
    }

    public static void main(String[] args) {
        System.out.println(sumEvens(10));
    }
}`,
        explanation: "A loop with an inclusive boundary, an accumulator, and a decision inside - three module-1 ideas in six lines."
      },
      support: {
        simpler: "Accumulate before / inside / after; test with %.",
        example: `int total = 0;
for (int i = 1; i <= 4; i++) {
    if (i % 2 == 0) total += i;
}
// total = 6`,
        steps: "1. Define sumEvens with the loop.\n2. Add the even test.\n3. Print sumEvens(10).\n4. Run: 30."
      },
      check: {
        exactOutput: "30",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /static\s+int\s+sumEvens\s*\(\s*int\s+\w+\s*\)/, message: "Define static int sumEvens(int)." },
          { pattern: /%\s*2\s*==\s*0/, message: "Test even with i % 2 == 0." },
          { pattern: /return\s+total/, message: "Return the accumulated total." }
        ],
        sourceForbids: [],
        failure: "The even numbers 2..10 must sum to 30."
      },
      explanation: "Method + loop + decision + accumulator: the assessment's spine."
    }),
    code("independent-divmod", "Division with a report", {
      prompt: "Write splitItems(total, groups) that returns nothing but prints two lines: the whole items per group (integer division) and the leftover. splitItems(13, 4) prints 3 then 1.",
      instructions: [
        "Signature: static void splitItems(int total, int groups).",
        "Print total / groups, then total % groups.",
        "main calls splitItems(13, 4) - nothing else prints."
      ],
      starterCode: `public class Report {
    // 1) Define splitItems: two ints, void result, two printed lines.

    public static void main(String[] args) {
        splitItems(13, 4);
    }
}`,
      expectedOutput: "3\n1",
      expectedBehaviour: "13 items in 4 groups: 3 whole each, 1 left over.",
      hints: [
        "System.out.println(total / groups);",
        "System.out.println(total % groups);",
        "void return: the method's job IS the printing."
      ],
      solution: {
        code: `public class Report {
    static void splitItems(int total, int groups) {
        System.out.println(total / groups);
        System.out.println(total % groups);
    }

    public static void main(String[] args) {
        splitItems(13, 4);
    }
}`,
        explanation: "A void method is right when printing is the job. Division answers how many whole groups; remainder answers what is left."
      },
      support: {
        simpler: "/ gives the count, % gives the remainder.",
        example: `System.out.println(13 / 4);   // 3
System.out.println(13 % 4);   // 1`,
        steps: "1. Define splitItems as static void.\n2. Print the quotient and the remainder.\n3. Run: 3 then 1."
      },
      check: {
        exactOutput: "3\n1",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /static\s+void\s+splitItems\s*\(\s*int\s+\w+\s*,\s*int\s+\w+\s*\)/, message: "Define static void splitItems(int, int)." },
          { pattern: /total\s*\/\s*groups/, message: "Print the integer quotient." },
          { pattern: /total\s*%\s*groups/, message: "Print the remainder." }
        ],
        sourceForbids: [],
        failure: "Two lines: 3 whole per group, 1 leftover."
      },
      explanation: "void methods are the right shape when the effect is the output."
    }),
    debug("debug-off-by-report", "The sum that came up short", {
      prompt: "This program should print 55 (the sum 1..10), but it prints 45: the loop stops one value early. Fix the boundary.",
      instructions: [
        "Count what the loop visits: 1 through 9, not 10.",
        "The condition i < n excludes n itself.",
        "Make the boundary inclusive."
      ],
      starterCode: `public class Shortfall {
    static int sumTo(int n) {
        int total = 0;
        for (int i = 1; i < n; i++) {
            total += i;
        }
        return total;
    }

    public static void main(String[] args) {
        System.out.println(sumTo(10));
    }
}`,
      expectedOutput: "55",
      expectedBehaviour: "The sum includes 10: 55.",
      hints: [
        "i < 10 runs for 1..9 - ten never joins the sum.",
        "i <= n is the inclusive form.",
        "45 + 10 = 55."
      ],
      solution: {
        code: `public class Shortfall {
    static int sumTo(int n) {
        int total = 0;
        for (int i = 1; i <= n; i++) {
            total += i;
        }
        return total;
    }

    public static void main(String[] args) {
        System.out.println(sumTo(10));
    }
}`,
        explanation: "The missing 10 was exactly the boundary's difference: < excludes, <= includes."
      },
      support: {
        simpler: "Inclusive end -> <=.",
        example: `for (int i = 1; i <= 5; i++) { }   // 1..5`,
        steps: "1. Change i < n to i <= n.\n2. Run: 55."
      },
      check: {
        exactOutput: "55",
        sourceRequires: [
          { pattern: /\w+\s*<=\s*n\s*;/, message: "Include n itself: use i <= n." }
        ],
        sourceForbids: [
          { pattern: /for\s*\(\s*int\s+\w+\s*=\s*1\s*;\s*\w+\s*<\s*n\s*;/, message: "i < n excludes the last value - use <=." }
        ],
        failure: "The full sum 1..10 is 55."
      },
      explanation: "The off-by-one from lesson 5, now inside a method - same fix, same one character."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Loop boundaries under assessment pressure - the off-by-one returns the moment you stop deciding.
- Printing inside compute methods - the split between compute and print is the module's lasting habit.
- Forgetting the inclusive test (\`>=\`, \`<=\`) when the boundary itself qualifies.
- Forgetting static on helpers called from main.

**Summary**

- Combine layers deliberately: method computes, loop accumulates, decision selects, main prints.
- Predict before running: division truncates, remainder complements, parentheses group.
- Read wrong output as data - count lines, check values, find the habit.
`),
    choice("review", "Lesson review", {
      prompt: "sumEvens(10) must return 30. Which loop collects exactly 2, 4, 6, 8, 10?",
      options: [
        { value: "inclusive", label: "for (int i = 1; i <= 10; i++) with an even test inside", feedback: "Correct - inclusive boundary plus the % 2 == 0 decision collects exactly the evens." },
        { value: "exclusive", label: "for (int i = 1; i < 10; i++) with an even test inside", feedback: "That stops before 10 - the sum misses the last even number." },
        { value: "step", label: "for (int i = 2; i < 10; i += 2)", feedback: "Close - but it stops at 8: 2+4+6+8, missing 10." },
        { value: "zero", label: "for (int i = 0; i <= 10; i += 2)", feedback: "That sums 30 but includes a useless 0 iteration; the even-test version is the target shape." }
      ],
      correct: "inclusive",
      explanation: "Inclusive boundary (<= 10) plus the even test - the two decisions this module taught, working together."
    })
  ],
  commonMistakes: [
    { mistake: "Boundary errors under pressure", fix: "Decide inclusive vs exclusive out loud before writing the loop." },
    { mistake: "Printing inside compute methods", fix: "Return the value; main displays it." },
    { mistake: "Accumulator declared inside the loop", fix: "Initialise before the loop starts." }
  ],
  summary: [
    "Module 1: programs, types, operators, decisions, loops, methods.",
    "Compute and print stay separated.",
    "Boundaries are decisions.",
    "Wrong output is data - read it."
  ]
};