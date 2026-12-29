// Java Basic - Module 1, Lesson 1: Source to Screen: How Java Runs Your Code
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names, so this file can be wired into
// the same pipeline once the Java Basic course is approved.
//
// Execution note: the code steps below are authored exactly like the Python
// courses' steps, but they run only after the isolated Java runner
// (services/java-runner) passes its security review and the owner approves
// exposing it. Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Source to Screen: How Java Runs Your Code",
  minutes: 25,
  objectives: [
    "Distinguish the JDK, the Java compiler and the JVM.",
    "Explain what javac produces and what the JVM does with it.",
    "Explain every line of a minimal Java program.",
    "Fix a missing-semicolon error from its compiler message."
  ],
  prerequisites: [],
  steps: [
    read("hook", "Write once, run anywhere", `
Some languages translate your program to your CPU's instructions (C). Others read and execute it line by line (Python). Java does both, in two separate steps, and that split is its best-known idea:

\`\`\`text
Hello.java --javac--> Hello.class --JVM--> your program runs
        (compile once)      (run anywhere)
\`\`\`

You compile **once** to a file of *bytecode* - instructions for a make-believe CPU. A program called the **Java Virtual Machine (JVM)** then executes that bytecode on any real machine. The same \`Hello.class\` runs on Windows, Linux and macOS untouched, because each machine's JVM does the final translation to its own instructions.

Two names to keep straight from day one:

- **javac** - the compiler. Reads \`.java\` text, writes \`.class\` bytecode. It catches your mistakes *before* anything runs.
- **java** - the launcher. Starts a JVM, loads your bytecode, runs it.
`),
    read("pipeline", "The JDK, the compiler and the JVM", `
You install one thing, the **JDK (Java Development Kit)**, and get both tools inside it:

| Piece | What it is | What it does |
|---|---|---|
| javac | compiler | \`Hello.java\` text -> \`Hello.class\` bytecode |
| java | JVM launcher | runs bytecode on your machine |
| JDK | the toolbox | javac + java + the standard library |

The loop you will repeat all course long:

\`\`\`text
edit Hello.java  ->  javac Hello.java  ->  java Hello  ->  read output  ->  edit again
\`\`\`

Java is **statically typed**: the compiler checks that every value you use has the type you claim, before the program runs. A missing semicolon or an unknown variable is a *compile-time* error - the program never starts. That strictness feels strict at first, and later becomes the reason large Java programs stay manageable.

Inside the JVM, a component called the **JIT (just-in-time) compiler** translates your bytecode into fast native instructions while the program runs - so Java keeps portability *and* speed.
`),
    read("anatomy", "Every line of a minimal Java program", `
\`\`\`java
public class Hello {
    public static void main(String[] args) {
        System.out.println("Hello, Java!");
    }
}
\`\`\`

- \`class Hello\` - Java programs are made of classes; this defines one named \`Hello\`. In this course each program is one class.
- \`public static void main(String[] args)\` - the entry point. The JVM looks for exactly this method to start your program: \`public\` (the JVM must be allowed to call it), \`static\` (it runs without creating an object), \`void\` (returns nothing), \`main\` (this name), \`String[] args\` (command-line arguments, unused here).
- \`System.out.println("Hello, Java!");\` - print one line to the console. \`println\` adds the newline for you (unlike C).
- Semicolons end statements; braces \`{ }\` wrap the class body and the method body.

One Java rule with no exceptions: **the file must be named after the public class**. \`Hello\` must live in \`Hello.java\`.
`),
    code("guided-hello", "Print the greeting", {
      prompt: "Complete the program so it prints exactly Hello, Java!",
      instructions: [
        "Replace the comment inside main with a call to System.out.println.",
        "Pass the text \"Hello, Java!\" to println.",
        "Keep the semicolon at the end of the statement."
      ],
      starterCode: `public class Hello {
    public static void main(String[] args) {
        // Print the greeting below.
    }
}`,
      expectedOutput: "Hello, Java!",
      expectedBehaviour: "The program prints Hello, Java! and exits.",
      hints: [
        "System.out.println is Java's one-line print command.",
        "The string goes in double quotes.",
        "The statement needs its semicolon."
      ],
      solution: {
        code: `public class Hello {
    public static void main(String[] args) {
        System.out.println("Hello, Java!");
    }
}`,
        explanation: "println writes the string and then a newline, so the console line ends itself."
      },
      support: {
        simpler: "System.out.println(\"text\"); prints one complete line.",
        example: `public class Hello {
    public static void main(String[] args) {
        System.out.println("One line");
        System.out.println("Another line");
    }
}`,
        steps: "1. Write System.out.println(\"Hello, Java!\"); inside main.\n2. Run and compare the console with Hello, Java!"
      },
      check: {
        exactOutput: "Hello, Java!",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /System\.out\.println\s*\(\s*"Hello, Java!"\s*\)/, message: "Call System.out.println with the exact string \"Hello, Java!\"." },
          { pattern: /public\s+static\s+void\s+main\s*\(/, message: "Keep the main method: public static void main(String[] args)." }
        ],
        sourceForbids: [],
        failure: "The output should be exactly Hello, Java! on its own line."
      },
      explanation: "One println with the right string produces the whole program output; javac compiles it and the JVM runs main."
    }),
    code("independent-two-lines", "Print two lines", {
      prompt: "Write a program that prints Bytecode is portable. on the first line and The JVM does the rest. on the second.",
      instructions: [
        "Use two println calls, one per line.",
        "println ends each line for you - no newline characters needed.",
        "Statements run top to bottom, in order."
      ],
      starterCode: `public class Two {
    public static void main(String[] args) {
        // Print both sentences, each on its own line.
    }
}`,
      expectedOutput: "Bytecode is portable.\nThe JVM does the rest.",
      expectedBehaviour: "The program prints the two sentences on two separate lines.",
      hints: [
        "Each println writes its text and moves to a new line.",
        "Two calls, two lines.",
        "Both statements end with semicolons."
      ],
      solution: {
        code: `public class Two {
    public static void main(String[] args) {
        System.out.println("Bytecode is portable.");
        System.out.println("The JVM does the rest.");
    }
}`,
        explanation: "Statements execute in order; println supplies the newline, so each sentence lands on its own line."
      },
      support: {
        simpler: "Two println calls, two output lines - Java never reorders your output.",
        example: `System.out.println("first");
System.out.println("second");`,
        steps: "1. Add System.out.println(\"Bytecode is portable.\");\n2. Add System.out.println(\"The JVM does the rest.\");\n3. Run and check both lines appear in order."
      },
      check: {
        exactOutput: "Bytecode is portable.\nThe JVM does the rest.",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /System\.out\.println\s*\(/, message: "Use System.out.println to print." },
          { pattern: /Bytecode is portable\./, message: "Print the first sentence exactly." },
          { pattern: /The JVM does the rest\./, message: "Print the second sentence exactly." }
        ],
        sourceForbids: [],
        failure: "Two sentences, two lines, in order - nothing more, nothing less."
      },
      explanation: "Output order is program order; println adds each line break automatically."
    }),
    debug("debug-semicolon", "Fix the missing semicolon", {
      prompt: "This program should print Semicolons matter, but javac refuses to compile it. Read the error, then fix it.",
      instructions: [
        "Read the compiler's message before changing anything.",
        "Find which statement is incomplete.",
        "Change as little as possible."
      ],
      starterCode: `public class Greet {
    public static void main(String[] args) {
        System.out.println("Semicolons matter")
    }
}`,
      expectedOutput: "Semicolons matter",
      expectedBehaviour: "The program compiles and prints Semicolons matter.",
      hints: [
        "javac says something like: ';' expected - and names the line.",
        "Look at the end of the println line.",
        "Every Java statement ends with a semicolon."
      ],
      solution: {
        code: `public class Greet {
    public static void main(String[] args) {
        System.out.println("Semicolons matter");
    }
}`,
        explanation: "The println statement was missing its semicolon, so javac saw an unfinished statement. One character completes it."
      },
      support: {
        simpler: "A statement is a complete instruction; the semicolon is how javac knows it ended.",
        steps: "1. Read the error line number.\n2. Go to that line in the program.\n3. Add the missing ; and recompile."
      },
      check: {
        exactOutput: "Semicolons matter",
        sourceRequires: [
          { pattern: /System\.out\.println\s*\(\s*"Semicolons matter"\s*\)\s*;/, message: "End the println statement with a semicolon." }
        ],
        sourceForbids: [],
        failure: "The program must compile without errors and print Semicolons matter."
      },
      explanation: "Java compiler errors name the file and line where the parser gave up - fix the statement ending at that spot."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting the semicolon at the end of a statement - javac prints ';' expected with the exact line number.
- Naming the file differently from the public class - \`class Hello\` must live in \`Hello.java\`.
- Typing the main method header wrong, so the JVM finds no entry point: it must be \`public static void main(String[] args)\`.
- Expecting Java to be interpreted like Python; nothing runs until it compiles.

**Summary**

- The JDK holds the tools: javac compiles, java runs the JVM.
- javac turns \`.java\` text into \`.class\` bytecode; the JVM runs it anywhere.
- A Java program is a class whose main method is the entry point.
- System.out.println prints one full line, newline included.
- Compile-time errors stop the build before anything runs.
`),
    choice("review", "Lesson review", {
      prompt: "What does javac produce?",
      options: [
        { value: "bytecode", label: "A .class file of bytecode for the JVM", feedback: "Correct - javac compiles source to bytecode, and the JVM executes it on any platform." },
        { value: "native", label: "Machine code for your CPU", feedback: "The JVM (and its JIT) does that final translation later, not javac." },
        { value: "exe", label: "A Windows .exe program", feedback: "Java programs start through the java launcher, not a native executable." },
        { value: "js", label: "A script the browser can run", feedback: "Java and JavaScript are different languages; javac has nothing to do with browsers." }
      ],
      correct: "bytecode",
      explanation: "Compile once to bytecode, run anywhere the JVM exists - that is Java's two-step design."
    })
  ],
  commonMistakes: [
    { mistake: "Missing semicolon at the end of a statement", fix: "End every statement with ; and read the line number javac reports." },
    { mistake: "File name differs from the public class", fix: "Save class Hello in Hello.java exactly." },
    { mistake: "Wrong main header", fix: "Use public static void main(String[] args) verbatim so the JVM can find the entry point." }
  ],
  summary: [
    "javac compiles .java source into .class bytecode.",
    "The JVM runs bytecode on any platform.",
    "Programs start at public static void main inside a class.",
    "println prints one line including the newline."
  ]
};