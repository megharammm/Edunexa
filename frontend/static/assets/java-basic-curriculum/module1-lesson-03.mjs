// Java Basic - Module 1, Lesson 3: Operators and Expressions
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Operators and Expressions",
  minutes: 25,
  objectives: [
    "Use arithmetic operators on int and double values.",
    "Predict integer division and remainder results.",
    "Apply precedence rules and parentheses deliberately.",
    "Combine conditions with && and ||, and join text with +."
  ],
  prerequisites: [
    "Java Basic Module 1 Lessons 1-2: programs, variables and types."
  ],
  steps: [
    read("hook", "Expressions compute; statements act", `
An **expression** computes a value (\`7 * 6\`, \`price > 10\`); a **statement** does something (declare, print, return). Java's arithmetic operators work like their mathematical namesakes, with one divide-by-type rule to learn:

\`\`\`java
int a = 7, b = 2;
a + b      // 9
a - b      // 5
a * b      // 14
a / b      // 3   - integer division drops the fraction
a % b      // 1   - remainder after division
\`\`\`

Between two \`int\` values, \`/\` **truncates**: \`7 / 2\` is \`3\`, never \`3.5\`. \`%\` is its partner - together they answer "how many whole times, and what is left over?", which powers divisibility tests (\`n % 2 == 0\` is even) and grouping.
`),
    read("precedence", "Parentheses are documentation", `
Precedence binds tighter operators first: \`*\` and \`/\` before \`+\` and \`-\`, arithmetic before comparisons, comparisons before \`&&\`, \`&&\` before \`||\`:

\`\`\`java
2 + 3 * 4        // 14: multiplication first
(2 + 3) * 4      // 20: parentheses override
\`\`\`

The professional habit is not memorising the table - it is **parenthesising intent** so the next reader sees the grouping without doing the table lookup. Java also gives \`+\` a second job: with a String on either side it **concatenates**, left to right:

\`\`\`java
System.out.println("Total: " + 7 + 5);   // Total: 75 - left to right!
System.out.println("Total: " + (7 + 5)); // Total: 12 - parentheses group the math
\`\`\`
`),
    read("logic", "True, false, and short circuits", `
Java has a real \`boolean\` type: comparisons and logical operators produce \`true\` or \`false\`, and only \`boolean\` may drive \`if\` and \`while\` - a bare number is not a condition the way it is in C:

\`\`\`java
if (5 > 3) { }          // fine
if (1) { }              // compile error: not a boolean
\`\`\`

\`&&\` (and) and \`||\` (or) **short-circuit**: the right side runs only when it can change the answer. That makes them control flow, not just arithmetic - the classic safe-divide guard only divides when the divisor is non-zero:

\`\`\`java
if (count != 0 && total / count > 10) { }   // count == 0 never reaches the division
\`\`\`
`),
    code("guided-division", "Divide and take the remainder", {
      prompt: "Compute 7 divided by 2 and 7 remainder 2 using integer operators, and print both results.",
      instructions: [
        "Declare a = 7 and b = 2 as ints.",
        "Print a / b, then a % b, each on its own line.",
        "Both are integer expressions - no doubles needed."
      ],
      starterCode: `public class Ops {
    public static void main(String[] args) {
        // 1) a = 7, b = 2.
        // 2) Print a / b, then a % b, one per line.
    }
}`,
      expectedOutput: "3\n1",
      expectedBehaviour: "Integer division truncates: 3. The remainder is 1.",
      hints: [
        "int a = 7; int b = 2;",
        "System.out.println(a / b); prints 3.",
        "System.out.println(a % b); prints 1."
      ],
      solution: {
        code: `public class Ops {
    public static void main(String[] args) {
        int a = 7;
        int b = 2;
        System.out.println(a / b);
        System.out.println(a % b);
    }
}`,
        explanation: "Between ints, / yields the whole-number part and % the remainder. 7 = 2*3 + 1."
      },
      support: {
        simpler: "a / b answers how many whole times; a % b answers what is left over.",
        example: `int candies = 13, kids = 4;
System.out.println(candies / kids);  // 3
System.out.println(candies % kids);  // 1`,
        steps: "1. Declare a and b.\n2. Print a / b.\n3. Print a % b.\n4. Run: 3 then 1."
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
          { pattern: /a\s*\/\s*b/, message: "Compute the quotient with a / b." },
          { pattern: /a\s*%\s*b/, message: "Compute the remainder with a % b." }
        ],
        sourceForbids: [],
        failure: "Integer division then remainder: 3 then 1."
      },
      explanation: "The / and % pair is the two-answer machine: how many, and what is left."
    }),
    code("independent-concat", "Parenthesise for math and text", {
      prompt: "Print the average of 3 and 4 as 3.5, then print the text Total: 12 using string concatenation with a parenthesised sum.",
      instructions: [
        "The average needs (3 + 4) / 2.0 - a double division.",
        "The message needs \"Total: \" + (7 + 5) with the sum in parentheses.",
        "Two println calls, two lines."
      ],
      starterCode: `public class Report {
    public static void main(String[] args) {
        // 1) Print (3 + 4) / 2.0.
        // 2) Print "Total: " + (7 + 5).
    }
}`,
      expectedOutput: "3.5\nTotal: 12",
      expectedBehaviour: "The first line keeps the fraction; the second adds the numbers before joining the text.",
      hints: [
        "Without parentheses, \"Total: \" + 7 + 5 joins text left to right: Total: 75.",
        "(3 + 4) / 2.0 makes the division floating point.",
        "The sum inside parentheses is int arithmetic - fine for whole numbers."
      ],
      solution: {
        code: `public class Report {
    public static void main(String[] args) {
        System.out.println((3 + 4) / 2.0);
        System.out.println("Total: " + (7 + 5));
    }
}`,
        explanation: "Parentheses group two different intents: keeping the .5 in the average, and forcing numeric addition before concatenation."
      },
      support: {
        simpler: "+ with a String joins text; + with two numbers adds. Parentheses choose which.",
        example: `System.out.println("Age: " + (20 + 1));  // Age: 21`,
        steps: "1. Print (3 + 4) / 2.0.\n2. Print \"Total: \" + (7 + 5).\n3. Run: 3.5 then Total: 12."
      },
      check: {
        exactOutput: "3.5\nTotal: 12",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /\(\s*3\s*\+\s*4\s*\)\s*\/\s*2\.0/, message: "Print (3 + 4) / 2.0 so the fraction survives." },
          { pattern: /\(\s*7\s*\+\s*5\s*\)/, message: "Parenthesise the sum before concatenation: (7 + 5)." }
        ],
        sourceForbids: [],
        failure: "3.5 on the first line and Total: 12 on the second."
      },
      explanation: "One operator, two meanings: parentheses tell the compiler - and the reader - which + you mean."
    }),
    debug("debug-int-division", "The vanishing .5", {
      prompt: "This program should print 3.5, but it prints 3.0. The division happens entirely in int arithmetic before the assignment. Fix the expression so the fraction survives.",
      instructions: [
        "Find the division: both operands are ints.",
        "The assignment to double happens too late to recover the fraction.",
        "Make one operand a double literal."
      ],
      starterCode: `public class Average {
    public static void main(String[] args) {
        int a = 3, b = 4;
        double average = (a + b) / 2;
        System.out.println(average);
    }
}`,
      expectedOutput: "3.5",
      expectedBehaviour: "The fixed program prints 3.5: the division is floating point, so the half survives.",
      hints: [
        "(a + b) is 7, still an int; 7 / 2 is 3.",
        "Assigning 3 to a double gives 3.0 - the fraction died earlier.",
        "Change 2 to 2.0."
      ],
      solution: {
        code: `public class Average {
    public static void main(String[] args) {
        int a = 3, b = 4;
        double average = (a + b) / 2.0;
        System.out.println(average);
    }
}`,
        explanation: "Conversion happens at the operator, not the assignment: one double operand makes the division floating-point, and the .5 survives. The corrected program prints 3.5."
      },
      support: {
        simpler: "int / int is int - always. The double must join before the division.",
        example: `double half = 1 / 2.0;   // 0.5`,
        steps: "1. Find / 2.\n2. Change it to / 2.0.\n3. Run: 3.5."
      },
      check: {
        exactOutput: "3.5",
        sourceRequires: [
          { pattern: /\/\s*2\.0/, message: "Divide by the double literal 2.0." }
        ],
        sourceForbids: [],
        failure: "The average must be 3.5, so the division must be floating point."
      },
      explanation: "Truncation at the operator is silent and early; widening at the assignment is late and useless."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Expecting \`7 / 2\` to be 3.5 between ints - it is 3; one operand must be a double.
- Losing a fraction and 'fixing' it at the assignment - the truncation already happened.
- Forgetting precedence with String concatenation: \"Total: \" + 7 + 5 prints Total: 75.
- Forgetting that && and || short-circuit - which is exactly what makes the safe-divide pattern safe.

**Summary**

- int arithmetic stays int: / truncates, % gives the remainder.
- Parentheses document intent, override precedence, and disambiguate +.
- Conditions are strictly boolean; numbers cannot drive if.
- && and || evaluate the right side only when it matters.
`),
    choice("review", "Lesson review", {
      prompt: "What does System.out.println(\"Total: \" + 7 + 5); print?",
      options: [
        { value: "concat", label: "Total: 75", feedback: "Correct - + is left-associative, so 7 joins the text first and then 5 joins that." },
        { value: "sum", label: "Total: 12", feedback: "That needs parentheses: \"Total: \" + (7 + 5)." },
        { value: "err", label: "A compile error", feedback: "It compiles and runs - the surprise is silent, not fatal." },
        { value: "num", label: "12", feedback: "The String operand makes the first + a concatenation, not addition." }
      ],
      correct: "concat",
      explanation: "Evaluation runs left to right: once a String joins, every later + concatenates. Parentheses force numeric addition first."
    })
  ],
  commonMistakes: [
    { mistake: "Integer division where a fraction was expected", fix: "Make one operand a double (2.0) before the division." },
    { mistake: "Concatenation swallowing a sum", fix: "Parenthesise the arithmetic: \"Total: \" + (7 + 5)." },
    { mistake: "Using a number as a condition", fix: "Java requires a boolean: write count != 0, not count." }
  ],
  summary: [
    "int / int truncates; % returns the remainder.",
    "One double operand makes the whole expression floating point.",
    "+ concatenates when a String is involved; parentheses group the math.",
    "Conditions are boolean; && and || short-circuit guard-first."
  ]
};