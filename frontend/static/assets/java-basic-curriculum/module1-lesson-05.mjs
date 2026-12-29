// Java Basic - Module 1, Lesson 5: Loops
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Loops",
  minutes: 25,
  objectives: [
    "Write a for loop with correct init, condition and step.",
    "Repeat work with while and do-while.",
    "Accumulate a result across iterations.",
    "Diagnose an off-by-one loop from its output."
  ],
  prerequisites: [
    "Java Basic Module 1 Lessons 1-4: programs, variables, operators and decisions."
  ],
  steps: [
    read("hook", "The loop that runs your program a thousand times", `
Decisions choose paths; loops repeat them. The \`for\` loop packs repetition's three questions into one header:

\`\`\`java
for (int i = 1; i <= 5; i++) {
    System.out.println(i);
}
\`\`\`

- \`int i = 1\` - **start**: runs once, before anything else.
- \`i <= 5\` - **continue?**: checked before every iteration; must be boolean.
- \`i++\` - **step**: runs after each iteration.

Read it as a sentence: "with i starting at 1, while i is at most 5, print i, then add 1." The program prints 1 through 5 - and the variable \`i\` belongs to the loop, declared right where it is used.
`),
    read("while", "while and do-while: repetition without a counter", `
\`while\` repeats as long as a boolean holds - the natural shape when there is no counter to manage:

\`\`\`java
int n = 1;
while (n <= 3) {
    System.out.println(n);
    n++;
}
\`\`\`

\`do-while\` checks the condition **after** the body, so the body always runs at least once - right for menus and input prompts ("ask, then decide whether to ask again"):

\`\`\`java
int choice;
do {
    // show menu, read choice
} while (choice != 0);
\`\`\`

The one hazard both share: something inside the body must eventually change the condition's outcome. A \`while\` whose condition never turns false runs forever.
`),
    read("accumulate", "Loops that build an answer", `
The most common loop job is **accumulation**: start from nothing, add one piece per iteration:

\`\`\`java
int total = 0;
for (int i = 1; i <= 10; i++) {
    total += i;
}
System.out.println(total);   // 55
\`\`\`

Three moves make it work: initialise **before** the loop, update **inside** it, use the result **after** it. Counting and summing, finding a maximum, building a string - the shape is always the same.

And one boundary habit: check whether your last iteration should run. \`i <= 5\` runs 5 times from 1; \`i < 5\` runs 4. Off-by-one errors live exactly there, which is where today's debugging step sends you.
`),
    code("guided-count", "Print 1 to 5", {
      prompt: "Write a for loop that prints the numbers 1 to 5, one per line.",
      instructions: [
        "Start at int i = 1.",
        "Continue while i <= 5.",
        "Step with i++ and print i each iteration."
      ],
      starterCode: `public class Count {
    public static void main(String[] args) {
        // Print 1 to 5, one per line.
    }
}`,
      expectedOutput: "1\n2\n3\n4\n5",
      expectedBehaviour: "The loop runs five times; each iteration prints its counter.",
      hints: [
        "The header: for (int i = 1; i <= 5; i++)",
        "System.out.println(i); is the whole body.",
        "The condition is checked before each iteration - i <= 5 includes 5 itself."
      ],
      solution: {
        code: `public class Count {
    public static void main(String[] args) {
        for (int i = 1; i <= 5; i++) {
            System.out.println(i);
        }
    }
}`,
        explanation: "i takes 1, 2, 3, 4, 5; the sixth check (i = 6) fails and the loop ends after exactly five prints."
      },
      support: {
        simpler: "for = start; keep going while; step after each lap.",
        example: `for (int i = 0; i < 3; i++) {
    System.out.println("lap");
}`,
        steps: "1. Write the header with 1..=5.\n2. Print i inside.\n3. Run: five lines."
      },
      check: {
        exactOutput: "1\n2\n3\n4\n5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 5,
        minComments: 0,
        minPrintCalls: 5,
        sourceRequires: [
          { pattern: /for\s*\(\s*int\s+\w+\s*=\s*1\s*;\s*\w+\s*<=\s*5\s*;/, message: "Start at 1 and continue while i <= 5." },
          { pattern: /\w+\s*\+\+/, message: "Step the counter with i++." }
        ],
        sourceForbids: [],
        failure: "Exactly five lines: 1 to 5."
      },
      explanation: "The three header slots - start, condition, step - fully describe the repetition."
    }),
    code("independent-sum", "Add up 1 to 10", {
      prompt: "Use a loop to add the numbers 1 through 10 into a variable, then print the total once. The program prints 55.",
      instructions: [
        "Declare int total = 0; before the loop.",
        "Inside the loop: total += i.",
        "Print total after the loop - once."
      ],
      starterCode: `public class Total {
    public static void main(String[] args) {
        // 1) total starts at 0.
        // 2) Loop 1..10 adding each i.
        // 3) Print the total once.
    }
}`,
      expectedOutput: "55",
      expectedBehaviour: "1+2+...+10 = 55 prints once, after the loop finishes.",
      hints: [
        "Initialise total before the loop, update it inside, print it after.",
        "total += i; is the accumulation step.",
        "The println goes outside the loop braces."
      ],
      solution: {
        code: `public class Total {
    public static void main(String[] args) {
        int total = 0;
        for (int i = 1; i <= 10; i++) {
            total += i;
        }
        System.out.println(total);
    }
}`,
        explanation: "total starts at 0 and gains each i; printing after the loop shows the finished sum, once."
      },
      support: {
        simpler: "Accumulate: start at 0, add a little each lap, read at the end.",
        example: `int doubled = 0;
for (int i = 0; i < 4; i++) {
    doubled += 2;
}
// doubled = 8`,
        steps: "1. total = 0 before the loop.\n2. total += i inside.\n3. Print after.\n4. Run: 55."
      },
      check: {
        exactOutput: "55",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /int\s+total\s*=\s*0\s*;/, message: "Initialise the accumulator: int total = 0;." },
          { pattern: /total\s*\+=/, message: "Accumulate with total += i." }
        ],
        sourceForbids: [
          { pattern: /System\.out\.println\s*\(\s*total\s*\)\s*;[\s\S]*for/, message: "Print the total after the loop, not before or inside it." }
        ],
        failure: "The single printed line is 55."
      },
      explanation: "Initialise before, update inside, use after - the three positions of every accumulator."
    }),
    debug("debug-off-by-one", "The count that stopped early", {
      prompt: "This program should print 1 to 5, but it stops at 4. The loop condition excludes the last value. Fix the boundary.",
      instructions: [
        "Count the printed lines: four instead of five.",
        "The condition is i < 5 - what is the largest i that still runs?",
        "Change the condition to include 5."
      ],
      starterCode: `public class Span {
    public static void main(String[] args) {
        for (int i = 1; i < 5; i++) {
            System.out.println(i);
        }
    }
}`,
      expectedOutput: "1\n2\n3\n4\n5",
      expectedBehaviour: "All five numbers print, one per line.",
      hints: [
        "i < 5 stops the loop when i reaches 5 - before printing it.",
        "i <= 5 keeps the loop going through 5 itself.",
        "Off-by-one: the boundary value is exactly what the condition excludes."
      ],
      solution: {
        code: `public class Span {
    public static void main(String[] args) {
        for (int i = 1; i <= 5; i++) {
            System.out.println(i);
        }
    }
}`,
        explanation: "The exclusive < rejected 5; the inclusive <= lets the last iteration run. One character, one missing line."
      },
      support: {
        simpler: "To include the end value, use <=; < stops one short.",
        example: `for (int i = 0; i < 3; i++) { }   // runs 0,1,2
for (int i = 0; i <= 3; i++) { }  // runs 0,1,2,3`,
        steps: "1. Find the condition.\n2. Change < to <=.\n3. Run: five lines."
      },
      check: {
        exactOutput: "1\n2\n3\n4\n5",
        sourceRequires: [
          { pattern: /\w+\s*<=\s*5\s*;/, message: "Include the last value: use i <= 5." }
        ],
        sourceForbids: [
          { pattern: /for\s*\(\s*int\s+\w+\s*=\s*1\s*;\s*\w+\s*<\s*5\s*;/, message: "i < 5 excludes exactly the value you want - use <=." }
        ],
        failure: "All five numbers, 1 through 5, one per line."
      },
      explanation: "Loop boundaries are where off-by-one lives; deciding inclusive or exclusive of the end is the whole decision."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Off-by-one: \`<\` where \`<=\` was meant - the last iteration never runs.
- Resetting the accumulator inside the loop body - it starts from zero every lap.
- A while body that never changes its condition - the loop never ends.
- Printing the accumulator inside the loop instead of after it.

**Summary**

- for packs start, continue-condition and step into one header; the condition is boolean.
- while repeats while a condition holds; do-while runs the body once before checking.
- Accumulation: initialise before, update inside, use after.
- Inclusive (\`<=\`) vs exclusive (\`<\`) of the end value is an explicit decision, never a guess.
`),
    choice("review", "Lesson review", {
      prompt: "How many times does for (int i = 0; i < 4; i++) run its body?",
      options: [
        { value: "four", label: "Four: i is 0, 1, 2, 3", feedback: "Correct - it starts at 0 and stops the moment i reaches 4." },
        { value: "five", label: "Five: 0 through 4", feedback: "That would be i <= 4; the condition excludes 4 itself." },
        { value: "three", label: "Three: 1, 2, 3", feedback: "The start value is 0, not 1." },
        { value: "infinite", label: "Forever, because 0 < 4", feedback: "i++ changes i every iteration, so the condition eventually fails." }
      ],
      correct: "four",
      explanation: "Count the values the counter actually takes: 0, 1, 2, 3 - the condition fails at 4, so the body runs four times."
    })
  ],
  commonMistakes: [
    { mistake: "Exclusive end where inclusive was meant", fix: "Decide whether the end value should run; use <= when it should." },
    { mistake: "Resetting an accumulator inside the loop", fix: "Initialise before the loop; only update inside." },
    { mistake: "While condition nothing in the body can change", fix: "Ensure the body moves the condition toward false." }
  ],
  summary: [
    "for = init; condition; step - all three in the header.",
    "while for open-ended repetition; do-while when the body must run once.",
    "Accumulators: before / inside / after.",
    "Boundaries are decisions: < or <= says exactly which."
  ]
};