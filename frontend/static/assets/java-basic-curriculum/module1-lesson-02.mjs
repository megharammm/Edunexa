// Java Basic - Module 1, Lesson 2: Variables and Primitive Types
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Variables and Primitive Types",
  minutes: 25,
  objectives: [
    "Declare variables with an explicit type.",
    "Choose among int, double, boolean and char.",
    "Explain why Java refuses to store a double in an int without a cast.",
    "Declare a fixed value with final."
  ],
  prerequisites: [
    "Java Basic Module 1 Lesson 1: compiling and running a first program."
  ],
  steps: [
    read("hook", "Typed names, checked from the start", `
In Java every variable announces its type up front, and the compiler holds it to that promise for its whole life:

\`\`\`java
int minutes = 45;
double price = 9.5;
char initial = 'P';
boolean passed = true;
\`\`\`

Each line reserves memory of the right size, binds a name to it and stores a value. Unlike Python, reassigning a different type later (\`minutes = "forty-five"\`) is a compile-time error, not a runtime surprise - the type is part of the variable, checked from the moment you write it.
`),
    read("what", "The four primitives you will use daily", `
Java has eight primitive types; four cover almost all beginner code:

| Type | Holds | Example literal |
|---|---|---|
| \`int\` | whole numbers (about +/- 2 billion) | \`45\` |
| \`double\` | real numbers | \`9.5\` |
| \`boolean\` | true or false | \`true\` |
| \`char\` | one character in single quotes | \`'P'\` |

Printing needs no format specifiers - \`System.out.println\` renders any of them directly:

\`\`\`java
int minutes = 45;
System.out.println(minutes);   // 45
\`\`\`

\`String\` - double quotes, \`"hello"\` - looks like a primitive but is a **class** (a reference type). The distinction starts to matter next module; today just keep the literal styles straight: single quotes for \`char\`, double quotes for \`String\`.
`),
    read("strict", "Strict typing and final", `
Java's type rules are strict on purpose. This does not compile:

\`\`\`java
int count = 9.5;        // error: possible lossy conversion from double to int
\`\`\`

A \`double\` does not fit into an \`int\` (the fraction would be lost), and Java makes you say so explicitly with a cast - \`int count = (int) 9.5;\` - which truncates to 9. The default is safety: no silent data loss.

For values that must never change, \`final\` locks the variable after initialisation:

\`\`\`java
final int MAX_ROWS = 42;
MAX_ROWS = 50;          // compile-time error
\`\`\`

Both mechanisms move mistakes into the build - the same philosophy as the strict compiler you met in lesson 1.
`),
    code("guided-declare", "Declare and print two types", {
      prompt: "Declare score as an int holding 92 and price as a double holding 19.5, then print each on its own line. Do not change the println calls.",
      instructions: [
        "Write int score = 92; and double price = 19.5; above the println calls.",
        "println renders each value without format specifiers.",
        "Nothing else is needed."
      ],
      starterCode: `public class Demo {
    public static void main(String[] args) {
        // 1) Declare score and price with their values.
        System.out.println(score);
        System.out.println(price);
    }
}`,
      expectedOutput: "92\n19.5",
      expectedBehaviour: "The program prints 92 then 19.5.",
      hints: [
        "Type name = value; declares and initialises in one line.",
        "9.5 has a decimal point, so its type is double.",
        "println handles the printing - you only add the declarations."
      ],
      solution: {
        code: `public class Demo {
    public static void main(String[] args) {
        int score = 92;
        double price = 19.5;
        System.out.println(score);
        System.out.println(price);
    }
}`,
        explanation: "int holds the whole number, double the real one; println prints both without any format specifiers."
      },
      support: {
        simpler: "Java declaration = type + name + value.",
        example: `int legs = 6;
double ratio = 1.5;`,
        steps: "1. Add int score = 92;\n2. Add double price = 19.5;\n3. Run: 92 then 19.5."
      },
      check: {
        exactOutput: "92\n19.5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /int\s+score\s*=\s*92\s*;/, message: "Declare int score = 92;" },
          { pattern: /double\s+price\s*=\s*19\.5\s*;/, message: "Declare double price = 19.5;" }
        ],
        sourceForbids: [],
        failure: "92 on one line and 19.5 on the other, from correctly typed variables."
      },
      explanation: "The declaration fixes the type; the compiler now rejects any later assignment that would break it."
    }),
    code("independent-final", "A character and a constant", {
      prompt: "Declare a char named grade holding 'A' and a final int named MAX with value 42. Print each on its own line.",
      instructions: [
        "char literals use single quotes: 'A'.",
        "final goes before the type: final int MAX = 42;",
        "Two println calls, two lines."
      ],
      starterCode: `public class Marks {
    public static void main(String[] args) {
        // 1) char grade holding 'A'.
        // 2) final int MAX holding 42.
        // 3) Print both, one per line.
    }
}`,
      expectedOutput: "A\n42",
      expectedBehaviour: "The program prints A then 42.",
      hints: [
        "char grade = 'A'; - single quotes for one character.",
        "final int MAX = 42; locks the value.",
        "println prints char values as characters."
      ],
      solution: {
        code: `public class Marks {
    public static void main(String[] args) {
        char grade = 'A';
        final int MAX = 42;
        System.out.println(grade);
        System.out.println(MAX);
    }
}`,
        explanation: "char stores one character; final makes MAX a compile-time-protected constant."
      },
      support: {
        simpler: "Single quotes = char. final = value never changes after initialisation.",
        example: `char dot = '.';
final double PI = 3.14159;`,
        steps: "1. Declare both variables.\n2. Print grade then MAX.\n3. Run: A then 42."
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
          { pattern: /final\s+int\s+MAX\s*=\s*42\s*;/, message: "Declare final int MAX = 42;" }
        ],
        sourceForbids: [],
        failure: "A on one line and 42 on the next, printed from correctly typed variables."
      },
      explanation: "final documents intent and enforces it: any later assignment is a compile-time error."
    }),
    debug("debug-undeclared", "Fix the undeclared variable", {
      prompt: "This program should print 92, but javac stops with: cannot find symbol - variable score. Add what is missing.",
      instructions: [
        "Read the compiler message before changing anything.",
        "The value is a whole number - which type fits?",
        "Declare it with the right type; change nothing else."
      ],
      starterCode: `public class Fix {
    public static void main(String[] args) {
        score = 92;
        System.out.println(score);
    }
}`,
      expectedOutput: "92",
      expectedBehaviour: "The program compiles and prints 92.",
      hints: [
        "Every Java variable needs a declared type before first use.",
        "92 is a whole number: int.",
        "int score = 92; declares and initialises together."
      ],
      solution: {
        code: `public class Fix {
    public static void main(String[] args) {
        int score = 92;
        System.out.println(score);
    }
}`,
        explanation: "Java never infers a new variable from bare assignment: the declaration is the compiler's introduction. Adding int fixes the build and initialises in one line."
      },
      support: {
        simpler: "cannot find symbol: variable means the compiler has never heard of that name.",
        steps: "1. Find the first use of score.\n2. Add the type: int score = 92;\n3. Rebuild: the console shows 92."
      },
      check: {
        exactOutput: "92",
        sourceRequires: [
          { pattern: /int\s+score\s*=\s*92\s*;/, message: "Declare score as an int before using it." }
        ],
        sourceForbids: [],
        failure: "The program must compile with no cannot-find-symbol error and print 92."
      },
      explanation: "Declaration-with-type is the entry ticket; the compiler enforces it before anything runs."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Assigning to an undeclared name - cannot find symbol is the compiler's exact complaint.
- Putting a double value into an int - possible lossy conversion; the compiler demands an explicit cast.
- Using double quotes for a char (\`"A"\` is a String) or single quotes for text.
- Forgetting final on constants, leaving magic numbers free to change.

**Summary**

- int for whole numbers, double for reals, boolean for true/false, char for one character.
- Declaration = type + name + value; the type is checked for the variable's whole life.
- Strict rules prevent silent data loss; casts make conversions explicit.
- final locks a value after initialisation.
`),
    choice("review", "Lesson review", {
      prompt: "Which one is a primitive type in Java?",
      options: [
        { value: "char", label: "char", feedback: "Correct - char is one of the eight primitives (a single character)." },
        { value: "string", label: "String", feedback: "String is a class (reference type), useful but not primitive." },
        { value: "text", label: "text", feedback: "There is no text type in Java; text is a String." },
        { value: "number", label: "number", feedback: "Java has no number type; you choose int, double and friends." }
      ],
      correct: "char",
      explanation: "The eight primitives are fixed; everything else - including String - is a reference type."
    })
  ],
  commonMistakes: [
    { mistake: "Undeclared variable assigned", fix: "Declare with a type first: int score = 92;" },
    { mistake: "double into int without a cast", fix: "Cast explicitly or choose the right type up front." },
    { mistake: "Wrong quote style for char", fix: "Single quotes for char, double quotes for String." }
  ],
  summary: [
    "Every variable has one fixed type, chosen at declaration.",
    "int, double, boolean, char cover most beginner needs.",
    "The compiler blocks silent type mismatches.",
    "final protects values that must not change."
  ]
};