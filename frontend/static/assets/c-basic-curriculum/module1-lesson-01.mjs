// C Basic - Module 1, Lesson 1: From Source to Running Program
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names, so this file can be wired into
// the same pipeline once the C Basic course is approved.
//
// Execution note: the code steps below are authored exactly like the Python
// courses' steps, but they run only after the isolated C runner
// (services/c-runner) passes its security review and the owner approves
// exposing it. Content targets C17 and compiles clean with -Wall -Wextra.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "From Source to Running Program",
  minutes: 25,
  objectives: [
    "Distinguish compiled languages from interpreted ones.",
    "Name the four stages a C program passes through before it runs.",
    "Explain every line of a minimal C program.",
    "Fix a missing-semicolon error from its compiler message."
  ],
  prerequisites: [],
  steps: [
    read("hook", "A program the machine can obey directly", `
An interpreter reads your program and acts on it line by line. A **compiler** instead translates the whole program, once, into instructions the processor executes directly. C is a compiled language: you write \`main.c\`, run a compiler, and get a file the operating system can start on its own.

That extra step is why C programs start fast and why C is used for operating systems, embedded devices and runtimes for other languages. It is also why a C error can stop you *before the program ever runs*: the compiler checks the whole translation while it builds.

The loop you will repeat all course long:

\`\`\`text
edit main.c  ->  compile  ->  run  ->  read output  ->  edit again
\`\`\`
`),
    read("pipeline", "Four stages between source and program", `
Building a C program is a pipeline of four stages. Tools like \`gcc\` run all of them from one command, but each stage has its own job:

\`\`\`text
main.c -> [preprocessor] -> [compiler] -> [assembler] -> [linker] -> main.exe
\`\`\`

1. **Preprocessor** - handles lines starting with \`#\`. \`#include <stdio.h>\` pastes in *declarations* of the standard input/output functions so the compiler knows they exist. It does not paste their code - the code lives in the standard library.
2. **Compiler** - translates your C into assembly for the target CPU, reporting errors and warnings about your program itself.
3. **Assembler** - turns that assembly into object code (machine instructions, not yet runnable).
4. **Linker** - joins your object code with the standard library (where \`printf\` really lives) into one executable.

So "undefined reference to printf" is a *linker* message, while "expected ';' before 'return'" is a *compiler* message - each stage fails in its own vocabulary.
`),
    read("anatomy", "Every line of a minimal C program", `
\`\`\`c
#include <stdio.h>

int main(void) {
    printf("Hello, C!\\n");
    return 0;
}
\`\`\`

- \`#include <stdio.h>\` - ask for the declarations of standard input/output, including \`printf\`.
- \`int main(void)\` - every C program starts at a function named \`main\`. \`int\` says it returns a status code; \`void\` says it takes no parameters.
- \`printf("Hello, C!\\n")\` - print text. \`\\n\` is the newline character; without it the next output continues on the same line.
- \`return 0;\` - report "finished successfully" to the operating system. Non-zero values signal errors.
- The braces \`{ }\` wrap the function body; **every statement ends with a semicolon**.

C does not add a newline for you and does not print anything you did not ask for - the program's output is exactly what you print.
`),
    code("guided-hello", "Print the greeting", {
      prompt: "Complete the program so it prints exactly Hello, C! followed by a newline.",
      instructions: [
        "Replace the comment inside main with a call to printf.",
        "Pass the text \"Hello, C!\\n\" to printf.",
        "Keep the semicolon at the end of the statement."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    /* Print the greeting below. */
    return 0;
}`,
      expectedOutput: "Hello, C!",
      expectedBehaviour: "The program prints Hello, C! and exits with status 0.",
      hints: [
        "printf takes one argument here: the text to print.",
        "The \\n inside the string is the newline character.",
        "The statement needs its semicolon."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    printf("Hello, C!\\n");
    return 0;
}`,
        explanation: "printf writes the string to standard output; \\n ends the line. return 0 reports success."
      },
      support: {
        simpler: "printf is the standard way to write text to the console in C.",
        example: `#include <stdio.h>

int main(void) {
    printf("One line\\n");
    printf("Another line\\n");
    return 0;
}`,
        steps: "1. Write printf(\"Hello, C!\\n\"); inside main.\n2. Keep return 0; as the last statement.\n3. Run and compare the console with Hello, C!"
      },
      check: {
        exactOutput: "Hello, C!",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /printf\s*\(\s*"Hello, C!\\n"\s*\)/, message: "Call printf with the exact string \"Hello, C!\\n\"." },
          { pattern: /#include\s*<stdio\.h>/, message: "Keep #include <stdio.h> so printf is declared." }
        ],
        sourceForbids: [],
        failure: "The output should be exactly Hello, C! on its own line."
      },
      explanation: "One printf call with the right string produces the whole program output; the compiler checks that printf is declared via stdio.h."
    }),
    code("independent-two-lines", "Print two lines", {
      prompt: "Write a program that prints C compiles fast. on the first line and C runs close to the metal. on the second.",
      instructions: [
        "Use two printf calls, one per line.",
        "End each printed line with \\n.",
        "Statements run top to bottom, in order."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    /* Print both sentences, each on its own line. */
    return 0;
}`,
      expectedOutput: "C compiles fast.\nC runs close to the metal.",
      expectedBehaviour: "The program prints the two sentences on two separate lines.",
      hints: [
        "Each printf writes exactly what its string says.",
        "The \\n at the end of the first string moves the second onto a new line.",
        "Both statements end with semicolons."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    printf("C compiles fast.\\n");
    printf("C runs close to the metal.\\n");
    return 0;
}`,
        explanation: "Statements execute in order, so the first printf's output appears above the second's. Each \\n finishes one line."
      },
      support: {
        simpler: "Two calls, two lines: C never rewrites or reorders your output.",
        example: `printf("first\\n");
printf("second\\n");`,
        steps: "1. Add printf(\"C compiles fast.\\n\");\n2. Add printf(\"C runs close to the metal.\\n\");\n3. Run and check both lines appear in order."
      },
      check: {
        exactOutput: "C compiles fast.\nC runs close to the metal.",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /printf\s*\(/, message: "Use printf to print." },
          { pattern: /\\n/, message: "Include \\n so each sentence ends its line." }
        ],
        sourceForbids: [],
        failure: "Two sentences, two lines, in order - nothing more, nothing less."
      },
      explanation: "Output order is program order; the newline character is the only thing that moves output to the next line."
    }),
    debug("debug-semicolon", "Fix the missing semicolon", {
      prompt: "This program should print Semicolons matter, but the compiler refuses to build it. Read the error, then fix it.",
      instructions: [
        "Read the compiler's message before changing anything.",
        "Find which statement is incomplete.",
        "Change as little as possible."
      ],
      starterCode: `#include <stdio.h>

int main(void) {
    printf("Semicolons matter\\n")
    return 0;
}`,
      expectedOutput: "Semicolons matter",
      expectedBehaviour: "The program builds and prints Semicolons matter.",
      hints: [
        "The compiler says something like: expected ';' before 'return'.",
        "The arrow points at the line *after* the problem.",
        "Every statement in C ends with a semicolon."
      ],
      solution: {
        code: `#include <stdio.h>

int main(void) {
    printf("Semicolons matter\\n");
    return 0;
}`,
        explanation: "The printf statement was missing its semicolon, so the compiler saw one broken statement spanning two lines. One character completes it."
      },
      support: {
        simpler: "A statement is a complete instruction. Semicolons are how C knows it is finished.",
        steps: "1. Read the error line and column.\n2. Look at the statement before the arrow.\n3. Add the missing ; and rebuild."
      },
      check: {
        exactOutput: "Semicolons matter",
        sourceRequires: [
          { pattern: /printf\s*\(\s*"Semicolons matter\\n"\s*\)\s*;/, message: "End the printf statement with a semicolon." }
        ],
        sourceForbids: [],
        failure: "The program must build without errors and print Semicolons matter."
      },
      explanation: "Compiler errors point at where the parser *noticed* the problem, which is often the line after the actual mistake."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting the semicolon at the end of a statement; the error often points at the *next* line.
- Omitting \`#include <stdio.h>\` and using \`printf\` anyway; the compiler warns about an undeclared function.
- Expecting \`printf\` to add a newline; in C you must print \`\\n\` yourself.
- Confusing compiler errors (your C is wrong) with linker errors (a name could not be found, like calling a function you never wrote).

**Summary**

- C is compiled: source is translated once into a program the OS runs directly.
- The build pipeline is preprocessor -> compiler -> assembler -> linker.
- \`main\` is the entry point; it returns a status code.
- Output is exactly what you print, in program order, with \`\\n\` for newlines.
`),
    choice("review", "Lesson review", {
      prompt: "What does the preprocessor do with #include <stdio.h>?",
      options: [
        { value: "paste", label: "Pastes in declarations of the standard input/output functions", feedback: "Correct - the preprocessor inserts the header's declarations so the compiler knows functions like printf exist." },
        { value: "link", label: "Copies the compiled code of printf into your program", feedback: "That is the linker's job; the header only declares, the library provides the code." },
        { value: "run", label: "Runs stdio.h when the program starts", feedback: "Headers are not executed; they are consumed at build time." },
        { value: "skip", label: "Nothing; it is only a comment for readers", feedback: "# lines are preprocessor directives and have real effects on the build." }
      ],
      correct: "paste",
      explanation: "The preprocessor handles # directives; #include pastes declarations, not implementations."
    })
  ],
  commonMistakes: [
    { mistake: "Missing semicolon at the end of a statement", fix: "End every statement with ; and read the line the error arrow points at, then look one line up." },
    { mistake: "Using printf without #include <stdio.h>", fix: "Include stdio.h so printf is declared before use." },
    { mistake: "Expecting printf to end the line", fix: "Print \\n yourself; C never adds newlines implicitly." }
  ],
  summary: [
    "C is compiled: preprocessor, compiler, assembler, linker.",
    "Headers declare; libraries implement; the linker joins them.",
    "main is the entry point and returns a status code.",
    "Statements end with semicolons; output needs explicit \\n."
  ]
};