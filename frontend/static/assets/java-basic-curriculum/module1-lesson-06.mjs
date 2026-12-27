// Java Basic - Module 1, Lesson 6: Methods
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Methods",
  minutes: 25,
  objectives: [
    "Define a method with parameters and a return type.",
    "Call methods and use their returned values.",
    "Explain what static means for main's helpers.",
    "Fix a wrong-return-type method from its compiler error."
  ],
  prerequisites: [
    "Java Basic Module 1 Lessons 1-5: programs, variables, operators, decisions and loops."
  ],
  steps: [
    read("hook", "Name a job once, call it forever", `
A method packages a job behind a name: give it inputs (parameters), it hands back a result (return value):

\`\`\`java
static int square(int n) {
    return n * n;
}

public static void main(String[] args) {
    System.out.println(square(5));   // 25
}
\`\`\`

Read the header like a contract: takes one \`int\`, returns one \`int\`. The body may use its parameter like any variable. \`return\` hands the value back and ends the call.

The \`static\` word: \`main\` is static (the JVM starts it without an object), so helper methods it calls directly must also be static for now. Objects - and when to drop static - arrive next module.
`),
    read("args", "Arguments, returns and void", `
Arguments are copied into parameters; the returned value can be used anywhere an expression fits:

\`\`\`java
static int add(int a, int b) {
    return a + b;
}

int total = add(2, 3) + add(10, 20);   // 35
\`\`\`

A method with no result declares \`void\` and is called for its effect - like a method that only prints. The two slots are independent: return type (\`int\` vs \`void\`) and parameter list (\`int n\` vs \`()\`).

One habit worth the whole lesson: a method that **computes** should not print, and a method that **prints** should not compute-and-hide. \`square\` returns; \`main\` decides to print. That split is what makes methods reusable.
`),
    read("names", "Naming and single jobs", `
Method names complete the contract: \`square\`, \`add\`, \`total\` say what happens. Two smells to refuse early:

- A method named \`process\` that sometimes returns a length and sometimes prints - two methods wearing one name.
- A method longer than a screen - it is usually several jobs; split by the paragraphs of your own comments.

Small methods are also the easiest to test: one input shape, one output shape, one job. Everything from here on - objects, exceptions, streams - builds on methods that keep their promises small.
`),
    code("guided-cube", "Write and call cube", {
      prompt: "Write a static method cube that returns n cubed, and print cube(3). The program prints 27.",
      instructions: [
        "Define static int cube(int n) { return n * n * n; } inside the class.",
        "Print cube(3) from main.",
        "Keep computing and printing separated."
      ],
      starterCode: `public class Cubes {
    // 1) Define cube here.

    public static void main(String[] args) {
        // 2) Print cube(3).
    }
}`,
      expectedOutput: "27",
      expectedBehaviour: "cube(3) returns 27 and main prints it.",
      hints: [
        "static int cube(int n) {\n    return n * n * n;\n}",
        "static lets main call it directly.",
        "System.out.println(cube(3));"
      ],
      solution: {
        code: `public class Cubes {
    static int cube(int n) {
        return n * n * n;
    }

    public static void main(String[] args) {
        System.out.println(cube(3));
    }
}`,
        explanation: "One contract, one call: cube computes, main prints. static lets main reach it without an object."
      },
      support: {
        simpler: "static type name(params) { return ...; }",
        example: `static int twice(int n) {
    return n * 2;
}`,
        steps: "1. Define cube as static.\n2. Print cube(3).\n3. Run: 27."
      },
      check: {
        exactOutput: "27",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /static\s+int\s+cube\s*\(\s*int\s+\w+\s*\)/, message: "Define static int cube(int n)." },
          { pattern: /return\s+\w+\s*\*\s*\w+\s*\*\s*\w+\s*;/, message: "Return n * n * n." }
        ],
        sourceForbids: [],
        failure: "cube(3) must print 27."
      },
      explanation: "The static keyword places the method on the class itself - exactly what main needs."
    }),
    code("independent-average", "Two parameters, one result", {
      prompt: "Write average that takes two ints and returns their midpoint as a double: average(3, 4) prints as 3.5.",
      instructions: [
        "Signature: static double average(int a, int b).",
        "Compute (a + b) / 2.0 so the fraction survives.",
        "Print with println in main - 3.5 needs no formatting codes."
      ],
      starterCode: `public class Stats {
    // Define average here: two int parameters, double result.

    public static void main(String[] args) {
        System.out.println(average(3, 4));
    }
}`,
      expectedOutput: "3.5",
      expectedBehaviour: "average(3, 4) returns 3.5; the division must be floating point.",
      hints: [
        "static double average(int a, int b) { return (a + b) / 2.0; }",
        "The 2.0 operand keeps the .5 - lesson 3's rule, now inside a method.",
        "Return the value; main does the printing."
      ],
      solution: {
        code: `public class Stats {
    static double average(int a, int b) {
        return (a + b) / 2.0;
    }

    public static void main(String[] args) {
        System.out.println(average(3, 4));
    }
}`,
        explanation: "Parameter types (int, int) and return type (double) are all part of the contract callers rely on."
      },
      support: {
        simpler: "Parameters are inputs; the return type is the output's type.",
        example: `static double half(int n) {
    return n / 2.0;
}`,
        steps: "1. Define average with the right signature.\n2. Return (a + b) / 2.0.\n3. Run: 3.5."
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
          { pattern: /static\s+double\s+average\s*\(\s*int\s+\w+\s*,\s*int\s+\w+\s*\)/, message: "Define static double average(int, int)." },
          { pattern: /2\.0/, message: "Divide by 2.0 so the fraction survives." }
        ],
        sourceForbids: [],
        failure: "average(3, 4) must yield 3.5."
      },
      explanation: "The method signature documents the types at its boundaries - the caller sees them at every call site."
    }),
    debug("debug-wrong-return", "The return type that lied", {
      prompt: "This program should print 3.5, but javac reports an error: incompatible types - possible lossy conversion from double to int - and the run prints 3.0. Fix average's return type.",
      instructions: [
        "Read the error: the body returns a double, the header promises int.",
        "The contract must match the body.",
        "Change static int average to static double average."
      ],
      starterCode: `public class Broken {
    static int average(int a, int b) {
        return (a + b) / 2.0;
    }

    public static void main(String[] args) {
        System.out.println(average(3, 4));
    }
}`,
      expectedOutput: "3.5",
      expectedBehaviour: "average returns the real 3.5, and the program prints 3.5.",
      hints: [
        "The header says int; the body computes 3.5.",
        "Java refuses silent truncation - hence the error.",
        "Change the return type to double."
      ],
      solution: {
        code: `public class Broken {
    static double average(int a, int b) {
        return (a + b) / 2.0;
    }

    public static void main(String[] args) {
        System.out.println(average(3, 4));
    }
}`,
        explanation: "The return type is the contract's output half: with it corrected, the computed 3.5 reaches println intact."
      },
      support: {
        simpler: "Header and body must agree on the type of what comes back.",
        example: `static double half(int n) { return n / 2.0; }   // double -> double`,
        steps: "1. Change static int average to static double average.\n2. Rebuild: no error.\n3. Run: 3.5."
      },
      check: {
        exactOutput: "3.5",
        sourceRequires: [
          { pattern: /static\s+double\s+average\s*\(/, message: "The return type must be double." }
        ],
        sourceForbids: [
          { pattern: /static\s+int\s+average\s*\(/, message: "int average truncates the result - return double instead." }
        ],
        failure: "average must deliver the untruncated 3.5."
      },
      explanation: "Java turned the silent C-style truncation into a compile error - strictness doing you a favour."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- A return type that does not match the body - Java makes it a compile error, not a silent truncation.
- Forgetting \`return\` in a non-void method - missing return statement.
- Computing and printing in the same method - split compute from display.
- Non-static helpers called from static main - add static until objects arrive.

**Summary**

- \`static type name(params) { return ...; }\` packages a job behind a contract.
- main is static, so its direct helpers are static (for now).
- Arguments in, one value out (or void).
- Compute and print stay separated: methods return, callers display.
`),
    choice("review", "Lesson review", {
      prompt: "Why must square be static to be called from main as square(5)?",
      options: [
        { value: "static", label: "main is static, and static code calls static methods directly", feedback: "Correct - static methods belong to the class itself, no object required." },
        { value: "scope", label: "Because square is defined below main", feedback: "Order does not matter in a class; the static keyword is what matters." },
        { value: "private", label: "Because methods are private by default", feedback: "Methods default to package-visible, and visibility is not the issue here." },
        { value: "void", label: "static replaces void in all method headers", feedback: "static and void are different slots: one is the kind of method, the other its return type." }
      ],
      correct: "static",
      explanation: "static members belong to the class; main runs without an object, so its helpers need the same treatment."
    })
  ],
  commonMistakes: [
    { mistake: "Return type mismatches the body", fix: "Make the header's type match what the body actually returns." },
    { mistake: "Missing return in a value-returning method", fix: "Every path must return the promised type." },
    { mistake: "Printing inside compute methods", fix: "Return the value; let the caller display it." }
  ],
  summary: [
    "Methods package jobs behind typed contracts.",
    "static helpers pair with static main.",
    "Arguments in, one value out (or void).",
    "Compute and print stay separated."
  ]
};