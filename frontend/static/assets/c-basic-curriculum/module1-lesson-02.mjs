// C Basic - Module 1, Lesson 2: Variables and Types
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Variables and Types",
  minutes: 25,
  objectives: [
    "Declare and initialise int, double and char variables.",
    "Match printf format specifiers to types.",
    "Explain why every variable should be initialised.",
    "Declare a value that must not change with const."
  ],
  prerequisites: [
    "C Basic Module 1 Lesson 1: compilation pipeline and a first program."
  ],
  steps: [
    read("hook", "A box with a label and a shape", `
A variable is a named piece of memory with a **type**. The type is the machine's contract: it says how many bytes the box takes and how the bits inside are read:

\`\`\`c
int age = 20;        /* whole number            */
double price = 9.5;  /* real number             */
char initial = 'P';  /* a single character      */
\`\`\`

Three things happen on each line: memory is reserved (\`int\` -> typically 4 bytes), the name is bound to it, and the value is stored. The type is fixed at compile time - unlike Python, a variable in C never changes its type, and \`age = "twenty"\` is a compile-time error, not a runtime surprise.
`),
    read("what", "Three types and their format specifiers", `
\`printf\` rebuilds text from values, and each type has its own **format specifier**:

\`\`\`c
int age = 20;
double price = 9.5;
char initial = 'P';

printf("%d\n", age);       /* 20        - %d prints an int   */
printf("%.2f\n", price);   /* 9.50      - %f prints a double */
printf("%c\n", initial);   /* P         - %c prints a char  */
\`\`\`

Between \`%\` and \`f\` you can put a precision: \`.2f\` means two digits after the decimal point. Without it, \`%f\` prints six (9.500000) - which is rarely what a user wants to see.

Character literals wear single quotes in C: \`'P'\`. That is one character, not a string - strings come later and are a different thing entirely.
`),
    read("init", "Garbage in, guesswork out", `
A declared variable without a value is **not** zero - it holds whatever bits were already in that memory:

\`\`\`c
int count;        /* holds garbage until you assign it */
printf("%d\n", count);   /* undefined output - could be anything */
\`\`\`

Reading an uninitialised variable is undefined behaviour: it may print 0 today and 3781 tomorrow. The professional habit is simple: **declare and initialise in one step**, and use \`const\` for values that must never change:

\`\`\`c
const double TAX = 0.18;   /* named, typed, protected */
\`\`\`

\`const\` makes any later assignment to \`TAX\` a compile-time error - the same move-Errors-into-the-build idea you saw with prototypes and types.
`),
    code("guided-declare", "Declare and print three types", {
      prompt: "Declare score as an int holding 92 and price as a double holding 19.5, then print them: 92 on one line, 19.50 on the next.",
      instructions: [
        "Declare int score = 92; and double price = 19.5;",
        "Print score with %d and price with %.2f.",
        "Each printf ends with \\n."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    /* 1) Declare score and price with their values.
       2) Print 92 on one line and 19.50 on the next. */
    return 0;
}`,
      expectedOutput: "92\n19.50",
      expectedBehaviour: "The program prints the int with %d and the double with two decimals.",
      hints: [
        "int score = 92; initialises at declaration.",
        "%.2f rounds the printed value to two decimal places.",
        "Two printf calls, two lines."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    int score = 92;
    double price = 19.5;
    printf("%d\\n", score);
    printf("%.2f\\n", price);
    return 0;
}`,
        explanation: "%d matches int, %.2f prints a double with exactly two decimals. Declaring and initialising together leaves no garbage window."
      },
      support: {
        simpler: "One line per variable: type name = value;",
        example: `int legs = 6;
printf("%d\\n", legs);`,
        steps: "1. Declare both variables.\n2. Print score with %d.\n3. Print price with %.2f.\n4. Run: 92 then 19.50."
      },
      check: {
        exactOutput: "92\n19.50",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /int\s+score\s*=\s*92\s*;/, message: "Declare and initialise: int score = 92;" },
          { pattern: /double\s+price\s*=\s*19\.5\s*;/, message: "Declare and initialise: double price = 19.5;" },
          { pattern: /%\.\d?f/, message: "Print the double with a precision like %.2f." }
        ],
        sourceForbids: [],
        failure: "92 on one line, 19.50 on the other - the types and specifiers must match."
      },
      explanation: "The format specifier is the contract between the type you stored and the text printf builds."
    }),
    code("independent-char", "A character and a constant", {
      prompt: "Declare a char named grade holding 'A' and a const int named MAX with value 42. Print the grade on one line and the maximum on the next.",
      instructions: [
        "Character literals use single quotes: 'A'.",
        "const goes before the type: const int MAX = 42;",
        "Print with %c and %d."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    /* 1) char grade holding 'A'.
       2) const int MAX holding 42.
       3) Print both, one per line. */
    return 0;
}`,
      expectedOutput: "A\n42",
      expectedBehaviour: "The program prints A then 42.",
      hints: [
        "char grade = 'A'; uses single quotes.",
        "const int MAX = 42; protects the value.",
        "%c prints a char; %d prints an int."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    char grade = 'A';
    const int MAX = 42;
    printf("%c\\n", grade);
    printf("%d\\n", MAX);
    return 0;
}`,
        explanation: "A char holds one character in single quotes; const protects MAX from any later assignment."
      },
      support: {
        simpler: "Single quotes for one character, const for a fixed value.",
        example: `char dot = '.';
const double PI = 3.14159;`,
        steps: "1. Declare both variables.\n2. Print grade with %c.\n3. Print MAX with %d.\n4. Run: A then 42."
      },
      check: {
        exactOutput: "A\n42",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /char\s+grade\s*=\s*'A'\s*;/, message: "Declare char grade = 'A'; with single quotes." },
          { pattern: /const\s+int\s+MAX\s*=\s*42\s*;/, message: "Declare const int MAX = 42;" },
          { pattern: /%c/, message: "Print the character with %c." }
        ],
        sourceForbids: [],
        failure: "A on one line and 42 on the next, printed from correctly typed variables."
      },
      explanation: "char plus %c is the smallest complete type story: one byte, one symbol, one specifier."
    }),
    debug("debug-undeclared", "Fix the undeclared variable", {
      prompt: "This program should print 9.50, but the compiler stops with: error: 'price' undeclared. Add what is missing.",
      instructions: [
        "Read the compiler message before changing anything.",
        "The value is a real number - which type fits?",
        "Declare it with the right type; change nothing else."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    price = 9.5;
    printf("%.2f\\n", price);
    return 0;
}`,
      expectedOutput: "9.50",
      expectedBehaviour: "The program compiles and prints 9.50.",
      hints: [
        "C requires every variable to be declared with a type before use.",
        "9.5 has a decimal point: double is the right type.",
        "double price = 9.5; declares and initialises in one step."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    double price = 9.5;
    printf("%.2f\\n", price);
    return 0;
}`,
        explanation: "Unlike Python, C never infers the type of a new name: the declaration is the compiler's introduction. Adding double fixes the build and initialises in the same line."
      },
      support: {
        simpler: "'undeclared' means the compiler has never heard of that name.",
        steps: "1. Find the first use of price.\n2. Add the type: double price = 9.5;\n3. Rebuild: the console shows 9.50."
      },
      check: {
        exactOutput: "9.50",
        sourceRequires: [
          { pattern: /double\s+price\s*=\s*9\.5\s*;/, message: "Declare price as a double before using it." }
        ],
        sourceForbids: [],
        failure: "The program must compile with no undeclared-variable error and print 9.50."
      },
      explanation: "Declaration-with-type is C's admission ticket; the compiler enforces it before anything runs."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Using a variable before declaring it - undeclared (first use in this function) is the compiler's exact complaint.
- Printing a double with %d or an int with %f - the specifier and the type must match.
- Reading an uninitialised variable - its value is garbage, not zero.
- Six-decimal surprises: %f prints 9.500000; specify %.2f when you want 9.50.

**Summary**

- int for whole numbers (%d), double for reals (%f, with precision like %.2f), char for single characters (%c).
- Declare and initialise together; use const for values that must not change.
- Types are fixed at compile time and checked by the compiler.
- Uninitialised reads are undefined behaviour: initialise everything.
`),
    choice("review", "Lesson review", {
      prompt: "Which line prints a double named cost as 12.75?",
      options: [
        { value: "prec", label: "printf(\"%.2f\\n\", cost);", feedback: "Correct - %.2f prints the double with exactly two decimals." },
        { value: "d", label: "printf(\"%d\\n\", cost);", feedback: "%d reads the bits as an int - the output is meaningless." },
        { value: "six", label: "printf(\"%f\\n\", cost);", feedback: "That prints 12.750000 - six decimals, not two." },
        { value: "c", label: "printf(\"%c\\n\", cost);", feedback: "%c prints a single character, not a real number." }
      ],
      correct: "prec",
      explanation: "The format specifier must match both the type and the shape you want on screen."
    })
  ],
  commonMistakes: [
    { mistake: "Undeclared variable used", fix: "Declare with a type first; the value alone is not enough in C." },
    { mistake: "Mismatched format specifier", fix: "Match %d to int, %f/%.2f to double, %c to char." },
    { mistake: "Reading uninitialised variables", fix: "Initialise at declaration: int count = 0;" }
  ],
  summary: [
    "Variables have a fixed type chosen at declaration.",
    "int/%d, double/%f, char/%c - type and specifier travel in pairs.",
    "Declare and initialise in one step.",
    "const turns bad reassignment into a compile-time error."
  ]
};