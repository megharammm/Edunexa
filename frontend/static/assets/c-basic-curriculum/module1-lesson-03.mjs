// C Basic - Module 1, Lesson 3: Operators and Expressions
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Operators and Expressions",
  minutes: 25,
  objectives: [
    "Use arithmetic operators on int and double values.",
    "Predict integer division and remainder results.",
    "Apply precedence rules and parentheses deliberately.",
    "Combine conditions with && and ||."
  ],
  prerequisites: [
    "C Basic Module 1 Lessons 1-2: programs, variables and types."
  ],
  steps: [
    read("hook", "Expressions compute; statements act", `
An **expression** computes a value (\`7 * 6\`, \`price > 10\`); a **statement** does something (declare, print, return). C lets you compose expressions with familiar operators:

\`\`\`c
int a = 7, b = 2;
a + b      /* 9   */
a - b      /* 5   */
a * b      /* 14  */
a / b      /* 3   - integer division drops the fraction */
a % b      /* 1   - remainder after division            */
\`\`\`

\`/\` and \`%\` deserve respect from day one. Between two \`int\` values, \`/\` **truncates**: \`7 / 2\` is \`3\`, never \`3.5\`. \`%\` is its partner - together they answer "how many whole times, and what is left over?", which is how you split items into groups or test divisibility (\`n % 2 == 0\` means even).
`),
    read("precedence", "Parentheses are documentation", `
Precedence decides who binds first: \`*\` and \`/\` before \`+\` and \`-\`, comparisons before \`!\` and \`&&\`:

\`\`\`c
2 + 3 * 4        /* 14: multiplication first        */
(2 + 3) * 4      /* 20: parentheses override        */
\`\`\`

Memorising the full table is not the goal - **parenthesising intent** is. Writing \`(a + b) / 2\` rather than relying on precedence tells the next reader exactly what you meant. The one precedence everyone must know cold:

\`\`\`c
a == b && c == d    /* == binds tighter than &&: (a==b) && (c==d) - as intended */
a & mask == mask    /* WRONG: == binds tighter than &: a & (mask == mask)      */
\`\`\`
`),
    read("logic", "True, false, and short circuits", `
C had booleans before the \`bool\` type: **zero is false, everything else is true**. Comparisons and logical operators produce \`1\` or \`0\`:

\`\`\`c
int ready = 5 > 3;      /* 1 */
printf("%d\n", ready);  /* 1 */
\`\`\`

\`&&\` (and) and \`||\` (or) **short-circuit**: the right side is evaluated only when it can change the answer. That is a control-flow tool, not just arithmetic - the classic safe-divide pattern only divides when the divisor is non-zero:

\`\`\`c
if (count != 0 && total / count > 10) { ... }   /* count == 0 never reaches the division */
\`\`\`
`),
    code("guided-division", "Divide and take the remainder", {
      prompt: "Compute 7 divided by 2 and 7 remainder 2 using integer operators, and print both results.",
      instructions: [
        "Declare a = 7 and b = 2 as ints.",
        "Print a / b with %d, then a % b with %d.",
        "Both are integer expressions - no doubles needed."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    /* 1) a = 7, b = 2.
       2) Print a / b, then a % b, one per line. */
    return 0;
}`,
      expectedOutput: "3\n1",
      expectedBehaviour: "Integer division truncates: 3. The remainder is 1.",
      hints: [
        "int a = 7; int b = 2;",
        "printf(\"%d\\n\", a / b); prints 3.",
        "printf(\"%d\\n\", a % b); prints 1."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int a = 7;
    int b = 2;
    printf("%d\\n", a / b);
    printf("%d\\n", a % b);
    return 0;
}`,
        explanation: "Between ints, / yields the whole-number part and % the remainder. 7 = 2*3 + 1."
      },
      support: {
        simpler: "a / b answers how many whole times; a % b answers what is left over.",
        example: `int candies = 13, kids = 4;
candies / kids   /* 3 each */
candies % kids  /* 1 left over */`,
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
    code("independent-average", "Parenthesise the average", {
      prompt: "Print the average of 3 and 4 as a decimal: 3.5. The division must involve a double so the fraction survives.",
      instructions: [
        "The sum 3 + 4 must be parenthesised.",
        "Divide by 2.0, not 2, so the result is a double.",
        "Print with %.1f."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    /* Print the average of 3 and 4 as 3.5. */
    return 0;
}`,
      expectedOutput: "3.5",
      expectedBehaviour: "(3 + 4) / 2.0 computes 3.5 as a double.",
      hints: [
        "Without parentheses, 3 + 4 / 2.0 is 3 + 2.0 = 5.0.",
        "Dividing by 2.0 makes at least one operand a double.",
        "%.1f prints one decimal place."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    printf("%.1f\\n", (3 + 4) / 2.0);
    return 0;
}`,
        explanation: "Parentheses group the sum first; the 2.0 operand promotes the division to floating point, keeping the .5."
      },
      support: {
        simpler: "int / int loses fractions; make one side a double literal.",
        example: `printf("%.2f\\n", 1 / 2.0);   /* 0.50 */`,
        steps: "1. Compute (3 + 4) / 2.0.\n2. Print with %.1f.\n3. Run: 3.5."
      },
      check: {
        exactOutput: "3.5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /\(\s*3\s*\+\s*4\s*\)/, message: "Parenthesise the sum: (3 + 4)." },
          { pattern: /2\.0/, message: "Divide by the double literal 2.0." }
        ],
        sourceForbids: [],
        failure: "The average must keep its fraction: 3.5."
      },
      explanation: "Grouping and a double operand together keep both the order and the fraction."
    }),
    debug("debug-int-division", "The vanishing .5", {
      prompt: "This program should print 3.5, but it prints 3.0. The division happens entirely in int arithmetic before the assignment. Fix the expression so the fraction survives.",
      instructions: [
        "Find the division: both operands are ints.",
        "The assignment to double happens too late to recover the fraction.",
        "Make one operand a double literal."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    int a = 3, b = 4;
    double average = (a + b) / 2;
    printf("%.1f\\n", average);
    return 0;
}`,
      expectedOutput: "3.5",
      expectedBehaviour: "(3 + 4) / 2.0 keeps the half.",
      hints: [
        "(a + b) is 7, still an int; 7 / 2 is 3.",
        "Assigning 3 to a double gives 3.0 - the fraction died earlier.",
        "Change 2 to 2.0."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int a = 3, b = 4;
    double average = (a + b) / 2.0;
    printf("%.1f\\n", average);
    return 0;
}`,
        explanation: "Conversion happens at the operator, not the assignment: one double operand makes the division floating-point, and the .5 survives."
      },
      support: {
        simpler: "int / int is int - always. The double must join before the division.",
        example: `double half = 1 / 2.0;   /* 0.5 */`,
        steps: "1. Find / 2.\n2. Change it to / 2.0.\n3. Run: 3.5."
      },
      check: {
        exactOutput: "3.5",
        sourceRequires: [
          { pattern: /\/\s*2\.0/, message: "Divide by the double literal 2.0." }
        ],
        sourceForbids: [],
        failure: "The average must be 3.5, so the division must be floating-point."
      },
      explanation: "Truncation at the operator is silent and early; widening at the assignment is late and useless."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Expecting \`7 / 2\` to be 3.5 between ints - it is 3; one operand must be a double.
- Losing a fraction and 'fixing' it at the assignment - the truncation already happened.
- Trusting precedence over parentheses in mixed expressions like \`a & mask == mask\`.
- Forgetting that && and || short-circuit - which is exactly what makes the safe-divide pattern safe.

**Summary**

- int arithmetic stays int: / truncates, % gives the remainder.
- Parentheses document intent and override precedence.
- Comparisons and logical operators yield 1 or 0; zero is false, anything else is true.
- && and || evaluate the right side only when it matters.
`),
    choice("review", "Lesson review", {
      prompt: "What does printf(\"%d\\n\", 7 / 2); print?",
      options: [
        { value: "three", label: "3", feedback: "Correct - integer division truncates toward zero." },
        { value: "four", label: "4", feedback: "That would be rounding; C truncates instead." },
        { value: "threefive", label: "3.5", feedback: "That needs floating point: 7 / 2.0." },
        { value: "error", label: "Nothing - it is a compile error", feedback: "It compiles and runs; the result is silently truncated." }
      ],
      correct: "three",
      explanation: "Both operands are int, so / is integer division: 3, with the .5 dropped before anything else happens."
    })
  ],
  commonMistakes: [
    { mistake: "Integer division where a fraction was expected", fix: "Make one operand a double (2.0) before the division." },
    { mistake: "Relying on precedence in mixed expressions", fix: "Parenthesise the intent, especially around & and ==." },
    { mistake: "Ignoring short-circuit side effects", fix: "Put the guard (like count != 0) first in the && chain." }
  ],
  summary: [
    "int / int truncates; % returns the remainder.",
    "One double operand makes the whole expression floating point.",
    "Parentheses override and document precedence.",
    "&& and || short-circuit: order conditions guard-first."
  ]
};