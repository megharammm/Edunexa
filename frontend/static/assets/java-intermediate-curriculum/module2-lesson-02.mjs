// Java Intermediate - Module 2, Lesson 2: Checked vs Unchecked
//
// Format mirrors Python Basics V2 (../python-curriculum/helpers.mjs).
// Java content targets Java 21 (LTS). Execution stays gated on the
// approved Java runner; these snippets are single self-contained files.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Checked vs Unchecked",
  minutes: 25,
  objectives: [
    "Place checked exceptions such as IOException and unchecked exceptions such as NullPointerException in the Throwable hierarchy.",
    "Explain why the compiler forces checked exceptions to be caught or declared.",
    "Decide when to catch at the recovery point and when to let an unchecked exception reach the boundary.",
    "Use a throws declaration to pass a checked exception upward instead of catching it blindly."
  ],
  prerequisites: [
    "Module 2 Lesson 1: catching specific exception types with visible handlers.",
    "Module 1: methods, return values and calling methods from main."
  ],
  steps: [
    read("hook", "Two kinds of failure, two contracts", `
Every exception descends from \`Throwable\`, but Java splits it in two - and the compiler enforces one half:

\`\`\`text
Throwable
  Exception
    IOException                    <- checked
    ... (other Exception subclasses)
    RuntimeException               <- unchecked root
      NumberFormatException
      IllegalArgumentException
      NullPointerException
      ArithmeticException
  Error                            <- never catch these
\`\`\`

A **checked** exception (like \`IOException\`, thrown by \`Reader.read()\`) must be dealt with where it occurs: either catch it, or declare it with \`throws\` on your method. Ignore it and the build stops with "unhandled exception type IOException". That annoyance is the point - the compiler makes you acknowledge failures the caller can plausibly recover from, such as a file that cannot be read.

An **unchecked** exception (everything under \`RuntimeException\`) needs no declaration. These usually signal a *bug* - dividing by zero, dereferencing null, parsing nonsense that should have been validated earlier - so the compiler will not nag you about them.
`),
    read("pattern", "Catch where you can recover; let bugs travel", `
Ask two questions at each failure site:

1. **Can this layer do something sensible about it?** A reader that fails mid-stream can fall back to a default. Catch the checked \`IOException\` *here*, at the recovery point.
2. **Is it a programming error instead?** A \`NullPointerException\` or \`ArithmeticException\` means the code is wrong. Catching it here usually just hides the bug (Lesson 1's empty catch). Let it travel up to a boundary - \`main\`, a UI handler - that reports it cleanly.

\`\`\`java
static int requireAge(int age) {
    if (age < 0) {
        throw new IllegalArgumentException("age must not be negative");
    }
    return age;
}
\`\`\`

Note what is *not* written: no \`try\`, no \`throws\`. \`IllegalArgumentException\` is unchecked, so throwing it is a one-line contract the caller may choose to handle at a sensible boundary.
`),
    read("apply", "throws is a promise, not paperwork", `
When a helper cannot recover from a checked exception itself, it promises the caller: "this can fail with \`IOException\` - you deal with it." That promise is the \`throws\` clause:

\`\`\`java
static int firstCode(String text) throws IOException {
    return new StringReader(text).read();
}
\`\`\`

Three disciplines keep the promise honest:

- **Name the real type.** \`throws IOException\` tells the caller exactly what to expect. \`throws Exception\` says almost nothing and forces the caller to catch everything.
- **Do not declare unchecked types out of habit.** \`throws IllegalArgumentException\` compiles, but it adds noise - unchecked exceptions may be thrown anywhere regardless.
- **Somebody must eventually catch.** \`main\` is the last boundary in these programs, so \`main\` catches \`IOException\` and reports a fallback instead of dying with a stack trace.
`),
    code("guided-2", "Pass the checked exception up, catch it at the boundary", {
      prompt: "Complete firstCode so it returns the int code of the first character of its argument (StringReader.read() already throws the checked IOException, which the method declares). In main, call firstCode(\"Java\") inside try, print the result, and catch IOException by printing -1.",
      instructions: [
        "Implement firstCode with new StringReader(text).read(); keep its throws IOException declaration.",
        "Wrap the call in main in try/catch for IOException specifically.",
        "Print -1 only from the catch block."
      ],
      starterCode: `import java.io.*;

public class CheckedDemo {
    static int firstCode(String text) throws IOException {
        // TODO: return new StringReader(text).read();
        return -1;
    }

    public static void main(String[] args) {
        // TODO: call firstCode("Java") in a try block and print the result.
        // TODO: catch IOException and print -1.
    }
}`,
      expectedOutput: "74",
      expectedBehaviour: "firstCode(\"Java\") returns 74 (the code of 'J'); no IOException occurs, so nothing is caught.",
      hints: [
        "Reader.read() returns an int and declares the checked IOException - that is why firstCode declares throws IOException.",
        "'J' has code 74, so the expected output is 74.",
        "main is the boundary: it catches IOException and prints the fallback -1."
      ],
      solution: {
        code: `import java.io.*;

public class CheckedDemo {
    static int firstCode(String text) throws IOException {
        return new StringReader(text).read();
    }

    public static void main(String[] args) {
        try {
            System.out.println(firstCode("Java"));
        } catch (IOException e) {
            System.out.println(-1);
        }
    }
}`,
        explanation: "The checked IOException is declared by the helper, which cannot sensibly recover, and caught at the main boundary, which can print a fallback. The compiler enforced both steps."
      },
      support: {
        simpler: "The helper passes the checked failure up; main catches it.",
        example: `static int firstCode(String text) throws IOException {
    return new StringReader(text).read();
}`,
        steps: "1. Return new StringReader(text).read() in firstCode.\n2. Wrap the call in try/catch (IOException).\n3. Run: 74."
      },
      check: {
        exactOutput: "74",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 1,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /throws\s+IOException/, message: "Declare the checked IOException on firstCode." },
          { pattern: /catch\s*\(\s*IOException/, message: "Catch IOException at the main boundary." },
          { pattern: /StringReader/, message: "Use StringReader(text).read() to obtain the first character code." }
        ],
        sourceForbids: [
          { pattern: /catch\s*\(\s*Exception/, message: "Catch IOException specifically, not blanket Exception." }
        ],
        failure: "Output must be 74: the code of the first character of Java."
      },
      explanation: "Checked exceptions force an explicit decision. Declaring throws moves the decision to a layer that can act, and catching IOException there satisfies the compiler honestly."
    }),
    code("independent-2", "Throw an unchecked exception on purpose", {
      prompt: "Write requireAge so it throws IllegalArgumentException with the message `age must not be negative` when age is below 0, and otherwise returns age. In main, call requireAge(-3) inside try and print e.getMessage() from the IllegalArgumentException catch.",
      instructions: [
        "The throw goes inside requireAge; do not add a throws clause - this type is unchecked.",
        "main catches IllegalArgumentException specifically and prints its message.",
        "Nothing should be printed before the catch."
      ],
      starterCode: `public class CheckedDemo {
    static int requireAge(int age) {
        if (age < 0) {
            // TODO: throw IllegalArgumentException with message
            // "age must not be negative".
        }
        return age;
    }

    public static void main(String[] args) {
        // TODO: try requireAge(-3) and print the result.
        // TODO: catch IllegalArgumentException and print e.getMessage().
    }
}`,
      expectedOutput: "age must not be negative",
      expectedBehaviour: "requireAge(-3) throws; main catches it at the boundary and prints the message.",
      hints: [
        "throw new IllegalArgumentException(\"age must not be negative\"); is the whole branch.",
        "IllegalArgumentException is unchecked, so requireAge needs no throws clause.",
        "e.getMessage() returns exactly the string passed to the constructor."
      ],
      solution: {
        code: `public class CheckedDemo {
    static int requireAge(int age) {
        if (age < 0) {
            throw new IllegalArgumentException("age must not be negative");
        }
        return age;
    }

    public static void main(String[] args) {
        try {
            System.out.println(requireAge(-3));
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
    }
}`,
        explanation: "Validation failures are often unchecked: the helper throws where the bad value is detected, and the boundary decides how to report it. No throws clause is needed or wanted."
      },
      support: {
        simpler: "Detect the bad value where it enters; report it where the user is.",
        example: `if (age < 0) {
    throw new IllegalArgumentException("age must not be negative");
}`,
        steps: "1. Add the throw inside requireAge.\n2. Wrap the call in main with catch (IllegalArgumentException).\n3. Run: age must not be negative."
      },
      check: {
        exactOutput: "age must not be negative",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 1,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /throw\s+new\s+IllegalArgumentException/, message: "Throw IllegalArgumentException for a negative age." },
          { pattern: /catch\s*\(\s*IllegalArgumentException/, message: "Catch IllegalArgumentException at the boundary in main." },
          { pattern: /age must not be negative/, message: "Use the exact required message." }
        ],
        sourceForbids: [
          { pattern: /catch\s*\(\s*Exception/, message: "Catch IllegalArgumentException specifically." }
        ],
        failure: "Output must be exactly: age must not be negative."
      },
      explanation: "Unchecked exceptions are for failures this layer cannot fix but must not silently accept. Throwing them deliberately, with a clear message, keeps the contract explicit."
    }),
    debug("debug-2", "The silent zero: a swallowed unchecked exception", {
      prompt: "This program prints 10, but that is wrong: parsing \"abc\" failed and the catch quietly returned 0, so bad input is indistinguishable from a real score of 0. Fix it so the unchecked failure travels to main, which prints `invalid score`.",
      instructions: [
        "Remove the try/catch inside parseScore so the unchecked exception propagates.",
        "In main, wrap the computation in try/catch for IllegalArgumentException.",
        "The catch must print invalid score; parseScore must no longer return a made-up 0."
      ],
      starterCode: `public class CheckedDemo {
    static int parseScore(String text) {
        try {
            return Integer.parseInt(text);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    public static void main(String[] args) {
        System.out.println(parseScore("abc") + 10);
    }
}`,
      expectedOutput: "invalid score",
      expectedBehaviour: "parseScore lets NumberFormatException propagate; main catches IllegalArgumentException (its superclass) and prints invalid score.",
      hints: [
        "NumberFormatException extends IllegalArgumentException, so one catch for the superclass handles it.",
        "Unchecked exceptions do not need to be declared or caught inside parseScore.",
        "Returning 0 for bad input is the bug: it invents data."
      ],
      solution: {
        code: `public class CheckedDemo {
    static int parseScore(String text) {
        return Integer.parseInt(text);
    }

    public static void main(String[] args) {
        try {
            System.out.println(parseScore("abc") + 10);
        } catch (IllegalArgumentException e) {
            System.out.println("invalid score");
        }
    }
}`,
        explanation: "Catching the unchecked parse failure inside parseScore and returning 0 fabricated a plausible-looking result. Letting it propagate to main - where the user-facing decision belongs - turns silent corruption into an honest report."
      },
      support: {
        simpler: "Do not catch what you cannot fix; let it reach the boundary.",
        example: `static int parseScore(String text) {
    return Integer.parseInt(text);
}`,
        steps: "1. Delete the try/catch in parseScore.\n2. Wrap the call in main with catch (IllegalArgumentException).\n3. Run: invalid score."
      },
      check: {
        exactOutput: "invalid score",
        sourceRequires: [
          { pattern: /catch\s*\(\s*IllegalArgumentException/, message: "Catch IllegalArgumentException in main, the superclass of NumberFormatException." },
          { pattern: /invalid score/, message: "Print the required message." }
        ],
        sourceForbids: [
          { pattern: /return\s+0\s*;/, message: "Do not fabricate 0 for bad input; let the exception propagate." }
        ],
        failure: "Bad input must be reported as invalid score, not silently turned into 10."
      },
      explanation: "Unchecked exceptions caught too early become invented data. The fix is to let programming/input failures travel to a boundary that reports them instead of papering over them."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Catching an unchecked bug (\`NullPointerException\`, \`ArithmeticException\`) and returning a made-up default, which converts a detectable bug into wrong results.
- Declaring \`throws Exception\` on every method: the caller learns nothing and must catch everything.
- Adding \`throws\` clauses for unchecked types out of habit, suggesting a contract the compiler does not enforce.
- Catching a checked exception far from the failure with no recovery, just to silence the compiler - the same as swallowing it.

**Summary**

- Checked exceptions (\`IOException\` and kin) must be caught or declared; the compiler forces an explicit decision.
- Unchecked exceptions signal bugs or invalid arguments: throw them deliberately, let them travel to a boundary, and report there.
- Catch checked exceptions where recovery is possible; declare them where it is not.
`),
    choice("review", "Lesson review", {
      prompt: "A helper calls Reader.read(), which declares the checked IOException. The helper cannot recover from a read failure. What should it do?",
      options: [
        { value: "declare", label: "Declare throws IOException and let the caller catch it", feedback: "Correct - the checked failure is passed to a layer that can act, and the compiler enforces the handoff." },
        { value: "swallow", label: "Catch IOException inside and silently return a default", feedback: "That hides real I/O failures behind invented data." },
        { value: "ignore", label: "Ignore it; the compiler will not notice", feedback: "Checked exceptions must be caught or declared, or the program does not build." },
        { value: "runtime", label: "Catch it and rethrow as a generic RuntimeException", feedback: "Wrapping loses the specific type the caller could have handled." }
      ],
      correct: "declare",
      explanation: "Checked means the decision must be explicit: recover here, or declare throws and let a layer that can recover decide."
    })
  ],
  commonMistakes: [
    { mistake: "Catching unchecked exceptions and returning defaults", fix: "Let bug-like failures propagate to a boundary; do not invent data." },
    { mistake: "throws Exception on every method", fix: "Declare the specific checked type, e.g. throws IOException." },
    { mistake: "Declaring throws for unchecked types", fix: "Unchecked exceptions need no declaration; throw them and catch them at a boundary if needed." },
    { mistake: "Catching checked exceptions just to silence the compiler", fix: "Either recover meaningfully or declare throws so the caller can recover." }
  ],
  summary: [
    "Checked exceptions must be caught or declared - the compiler makes the decision explicit.",
    "Unchecked exceptions usually mean bugs: let them travel to a boundary instead of swallowing them.",
    "Declare specific checked types (throws IOException), never blanket throws Exception."
  ]
};