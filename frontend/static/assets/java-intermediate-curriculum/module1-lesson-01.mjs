// Java Intermediate - Module 1, Lesson 1: Methods and Overloading
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// (services/java-runner) passes its security review and the owner approves
// exposing it. Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Methods and Overloading",
  minutes: 25,
  objectives: [
    "Read a method signature: name, parameters, return type.",
    "Explain what makes two methods overloads rather than duplicates.",
    "Trace arguments passed by value.",
    "Fix a missing return statement from its compiler message."
  ],
  prerequisites: [
    "Java Basic: methods, variables, control flow and classes."
  ],
  steps: [
    read("hook", "A method is a named, typed contract", `
A method announces three things at once: what you must give it, what it gives back, and what it is called:

\`\`\`java
static double average(double a, double b) {
    return (a + b) / 2;
}
\`\`\`

Read the line right to left: to call it by the name \`average\` you hand in two \`double\` values, and you get one \`double\` back. That whole announcement - name plus parameter types - is the method's **signature**. The return type is *not* part of the signature; it is part of the contract.

Signatures are how Java tells methods apart. Two methods may share a name as long as their parameter lists differ - that is **overloading**:

\`\`\`java
static int    area(int side)          { return side * side; }
static double area(double side)       { return side * side; }
static int    area(int w, int h)      { return w * h;       }
\`\`\`

One verb, several shapes. The compiler looks at your *arguments* and picks the matching shape at compile time - never at run time, never by guessing.
`),
    read("what", "Which overload runs?", `
Overload resolution is mechanical. The compiler takes the argument types you wrote and looks for the most specific matching parameter list:

\`\`\`java
area(3)        // int 3 fits area(int) exactly -> area(int)
area(3.0)      // double -> area(double)
area(2, 5)     // two ints -> area(int, int)
\`\`\`

When nothing matches exactly, widening applies: an \`int\` argument can widen to \`double\`, so \`area(3)\` would match \`area(double)\` if \`area(int)\` did not exist. But ambiguity is an error, not a guess: if two overloads match equally well, the build stops and says so.

Overloads earn their keep when the same verb genuinely has variants - \`print\`, \`valueOf\`, \`area\`. When two methods do different *things*, give them different names; overloading is for one operation with several input shapes, not for hiding unrelated behaviour behind one name.
`),
    read("byvalue", "Arguments are copies", `
Java passes every argument **by value**: the method receives a copy of the argument, never the variable itself:

\`\`\`java
static void tryToChange(int x) {
    x = 99;                       // changes the copy only
}

public static void main(String[] args) {
    int n = 5;
    tryToChange(n);
    System.out.println(n);        // still 5
}
\`\`\`

For objects the copy is of the *reference*: the method can mutate the object it points to, but cannot make your variable point somewhere else:

\`\`\`java
static void fill(int[] nums) {
    nums[0] = 42;                 // visible to the caller
    nums = new int[]{7};          // reassigns the local copy only
}
\`\`\`

And one rule the compiler enforces hard: **a non-void method must return on every path**. A method that computes a result but forgets \`return\` does not compile - *missing return statement* - which is today's debugging step.
`),
    code("guided-add", "One method, one contract", {
      prompt: "Complete add so it returns the sum of its two int parameters. Do not change main.",
      instructions: [
        "Replace the comment with return a + b;",
        "Keep the signature exactly as declared.",
        "main already prints the result for add(2, 3)."
      ],
      starterCode: `public class Calc {
    static int add(int a, int b) {
        // Return the sum.
    }

    public static void main(String[] args) {
        System.out.println(add(2, 3));
    }
}`,
      expectedOutput: "5",
      expectedBehaviour: "add(2, 3) returns 5 and the program prints it.",
      hints: [
        "The return type is int, so return an int expression.",
        "return a + b; is the whole body.",
        "Do not print inside add; main does the printing."
      ],
      solution: {
        code: `public class Calc {
    static int add(int a, int b) {
        return a + b;
    }

    public static void main(String[] args) {
        System.out.println(add(2, 3));
    }
}`,
        explanation: "The method computes and returns; main decides what to do with the value. Separating the two is what makes methods reusable."
      },
      support: {
        simpler: "A non-void method must hand a value back with return.",
        example: `static int square(int n) {
    return n * n;
}`,
        steps: "1. Write return a + b; in add.\n2. Run.\n3. The console shows 5."
      },
      check: {
        exactOutput: "5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /static\s+int\s+add\s*\(\s*int\s+\w+\s*,\s*int\s+\w+\s*\)/, message: "Keep the method signature static int add(int, int)." },
          { pattern: /return\s+\w+\s*\+\s*\w+\s*;/, message: "Return the sum: return a + b;" }
        ],
        sourceForbids: [
          { pattern: /System\.out\.print\s*\(/, message: "add must return the value, not print it; main handles printing." }
        ],
        failure: "add must return the sum; the output printed by main is 5."
      },
      explanation: "Methods that only compute - no printing - can be reused by any caller, which is the whole point of the return type."
    }),
    code("independent-overload", "Add an overload", {
      prompt: "Add an overloaded add that accepts three int parameters and returns their sum. main already calls add(1, 2, 3) and must print 6. Do not change main.",
      instructions: [
        "Same name add, new parameter list: three ints.",
        "Return a + b + c.",
        "Leave the two-parameter version untouched."
      ],
      starterCode: `public class Calc {
    static int add(int a, int b) {
        return a + b;
    }

    // 1) Overload add for three int parameters here.

    public static void main(String[] args) {
        System.out.println(add(1, 2, 3));
        System.out.println(add(1, 2));
    }
}`,
      expectedOutput: "6\n3",
      expectedBehaviour: "add(1, 2, 3) resolves to the three-parameter overload and prints 6; add(1, 2) still prints 3.",
      hints: [
        "Overloads share the name but must differ in the parameter list.",
        "The body is one line: return a + b + c;",
        "Keep parameter names readable; they do not have to match the other overload."
      ],
      solution: {
        code: `public class Calc {
    static int add(int a, int b) {
        return a + b;
    }

    static int add(int a, int b, int c) {
        return a + b + c;
    }

    public static void main(String[] args) {
        System.out.println(add(1, 2, 3));
        System.out.println(add(1, 2));
    }
}`,
        explanation: "The compiler matches three arguments to the three-parameter overload and two arguments to the original. Both calls work; nothing was renamed."
      },
      support: {
        simpler: "Overloading = same verb, different argument list.",
        example: `static double add(double a, double b) {
    return a + b;
}`,
        steps: "1. Add static int add(int a, int b, int c) { return a + b + c; }\n2. Run.\n3. The console shows 6 then 3."
      },
      check: {
        exactOutput: "6\n3",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /static\s+int\s+add\s*\(\s*int\s+\w+\s*,\s*int\s+\w+\s*,\s*int\s+\w+\s*\)/, message: "Declare add with three int parameters." },
          { pattern: /return\s+\w+\s*\+\s*\w+\s*\+\s*\w+\s*;/, message: "Return the sum of all three parameters." }
        ],
        sourceForbids: [],
        failure: "Both overloads must coexist: add(1,2,3) prints 6 and add(1,2) prints 3."
      },
      explanation: "Overload resolution is purely compile-time: argument count and types select the method before the program ever runs."
    }),
    debug("debug-missing-return", "Fix the missing return", {
      prompt: "This program should print 10, but javac refuses to build it: sign reports a missing return statement. Fix the method so every path returns.",
      instructions: [
        "Read the compiler message before changing anything.",
        "Ask what happens if the condition inside sign is false.",
        "Add the missing return; change nothing else."
      ],
      starterCode: `public class Sign {
    static int doubleIt(int n) {
        if (n > 0) {
            return n * 2;
        }
        // Nothing is returned when n <= 0.
    }

    public static void main(String[] args) {
        System.out.println(doubleIt(5));
    }
}`,
      expectedOutput: "10",
      expectedBehaviour: "The program compiles and prints 10.",
      hints: [
        "javac says: missing return statement - and points at doubleIt.",
        "The if branch returns, but the compiler must see a return for the other case too.",
        "A single unconditional return n * 2; after the if also fixes it."
      ],
      solution: {
        code: `public class Sign {
    static int doubleIt(int n) {
        if (n > 0) {
            return n * 2;
        }
        return n * 2;
    }

    public static void main(String[] args) {
        System.out.println(doubleIt(5));
    }
}`,
        explanation: "A non-void method must return on every path. The compiler cannot prove the if covers everything, so it demands a return for the fall-through case as well."
      },
      support: {
        simpler: "Promise an int? Then every way out of the method must hand back an int.",
        example: `static int clamp(int n) {
    if (n < 0) return 0;
    return n;
}`,
        steps: "1. Add return n * 2; after the if block.\n2. Rebuild.\n3. The console shows 10."
      },
      check: {
        exactOutput: "10",
        sourceRequires: [
          { pattern: /return\s+n\s*\*\s*2\s*;/, message: "Make sure every path through doubleIt returns a value." }
        ],
        sourceForbids: [],
        failure: "The program must compile with no missing-return error and print 10."
      },
      explanation: "missing return statement is the compiler refusing to guess: prove that every path returns, or the build stops."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Two methods with the same name *and* the same parameter list - a duplicate-method error, not an overload.
- Overloading with different return types only - the return type is not part of the signature, so that is still a duplicate.
- Printing inside a method that was supposed to return the value, leaving callers with nothing to reuse.
- Forgetting a return path; javac's missing return statement is the compiler enforcing the contract.

**Summary**

- A signature is the method name plus parameter types; it is how Java tells methods apart.
- Overloads share a name and differ in parameters; the compiler picks by argument types at compile time.
- Arguments are passed by value: copies of primitives, copies of references.
- Non-void methods must return on every path.
`),
    choice("review", "Lesson review", {
      prompt: "Which pair can coexist as overloads in one class?",
      options: [
        { value: "params", label: "static int add(int a, int b) and static int add(int a, int b, int c)", feedback: "Correct - the parameter lists differ, so the signatures differ." },
        { value: "returns", label: "static int get() and static double get()", feedback: "The return type is not part of the signature; these collide as duplicates." },
        { value: "names", label: "static int add(int a) and static int sum(int a)", feedback: "Those are simply two different methods, not overloads - overloading means the same name." },
        { value: "vis", label: "static void go(int x) and private static void go(int x)", feedback: "Access modifiers do not affect the signature either; this is a duplicate." }
      ],
      correct: "params",
      explanation: "Overloads = same method name, different parameter lists. Return types, names of parameters and access modifiers are not part of the signature."
    })
  ],
  commonMistakes: [
    { mistake: "Same name, same parameters, different return type", fix: "That is a duplicate-method error; change the parameter list instead." },
    { mistake: "Method prints instead of returning", fix: "Return the value; let the caller decide whether to print." },
    { mistake: "A branch without a return", fix: "Ensure every path of a non-void method returns, or return once after the branches." }
  ],
  summary: [
    "Signatures are name plus parameter types.",
    "Overloading lets one verb accept several argument shapes.",
    "The compiler resolves overloads at compile time.",
    "Arguments are always passed by value."
  ]
};