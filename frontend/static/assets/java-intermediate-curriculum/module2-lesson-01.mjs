// Java Intermediate - Module 2, Lesson 1: Exceptions Done Right
//
// Format mirrors Python Basics V2 (../python-curriculum/helpers.mjs).
// Java content targets Java 21 (LTS). Execution stays gated on the
// approved Java runner; these snippets are single self-contained files.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Exceptions Done Right",
  minutes: 25,
  objectives: [
    "Catch the specific exception type each failure can throw instead of a blanket Exception.",
    "Explain why an empty catch block hides bugs and throws away the error context.",
    "Handle a bad numeric string with a visible fallback instead of crashing the loop.",
    "Use the exception message and the offending value to report what actually went wrong."
  ],
  prerequisites: [
    "Module 1: methods, classes and control flow (Lessons 1-6).",
    "You can call static methods, use a for loop over an array, and print with System.out.println."
  ],
  steps: [
    read("hook", "A blanket catch is a bug hiding place", `
An exception carries two pieces of evidence: its **type** (what went wrong) and its **message** (the details). Catching them specifically is how you act on the right evidence:

\`\`\`java
try {
    int value = Integer.parseInt(score);
    System.out.println(value);
} catch (NumberFormatException e) {
    System.out.println("not a number: " + score);
}
\`\`\`

\`Integer.parseInt("abc")\` throws \`NumberFormatException\` - a precise, predictable failure. Compare that with the two habits this lesson removes:

\`\`\`java
} catch (Exception e) {
    // does nothing useful: every failure looks the same now
}
\`\`\`

An empty catch is worse than no catch. The loop marches on, the bad value silently vanishes from your results, and the real bug - bad data, a wrong variable, a logic error - surfaces later somewhere unrelated, with no trail back to its cause.
`),
    read("pattern", "Catch the type you expect, then act on it", `
The shape never changes: put only the risky line in the \`try\`, and put the *response* in the \`catch\`:

\`\`\`java
try {
    String grade = grades[5];          // may not exist
} catch (ArrayIndexOutOfBoundsException e) {
    System.out.println("missing: index 5");
}
\`\`\`

Three rules keep that shape honest:

- **Name the exact type.** \`NumberFormatException\` for parsing, \`ArithmeticException\` for division by zero, \`ArrayIndexOutOfBoundsException\` for indexing. Each type is one specific failure.
- **The offending value is still in scope.** In a loop, \`score\` is visible inside the catch, so the message can name the exact input that failed - far better than printing \`e\` alone.
- **Related types need care.** \`NumberFormatException\` extends \`IllegalArgumentException\`, so a catch for the superclass also catches the subclass. Listing both in one multi-catch is a compile error; catch the one type you mean.

You may stack several catch blocks, most specific first, when one try block can fail in genuinely different ways.
`),
    read("apply", "A handler must do something visible", `
A catch block earns its place only if it *acts*. There are exactly three honest actions:

1. **Fallback** - substitute a safe value and continue, as in printing a placeholder for a bad score.
2. **Report and skip** - log or print what failed, skip that one item, and keep processing the rest. The failure stays visible in the output.
3. **Rethrow with context** - if this layer cannot fix it, throw again (Lesson 2 covers when) so the caller who *can* act sees it.

What never works: swallowing the exception and continuing as if nothing happened, or printing a stack trace and then using a half-computed result anyway. If you cannot do one of the three actions here, do not catch here at all - let the exception travel to a place that can act on it.
`),
    code("guided-1", "Report the bad score instead of swallowing it", {
      prompt: "The loop parses each score in {\"42\", \"abc\", \"7\"} and prints it. Complete the catch block so a score that is not a number prints `not a number: abc` instead of crashing the loop. Catch NumberFormatException specifically.",
      instructions: [
        "Replace the TODO comment inside the catch block.",
        "Print the text `not a number: ` followed by the offending score variable.",
        "Do not catch Exception and do not change the try block."
      ],
      starterCode: `public class ExceptionBasics {
    public static void main(String[] args) {
        String[] scores = {"42", "abc", "7"};
        for (String score : scores) {
            try {
                int value = Integer.parseInt(score);
                System.out.println(value);
            } catch (NumberFormatException e) {
                // TODO: print "not a number: " followed by the bad score.
            }
        }
    }
}`,
      expectedOutput: "42\nnot a number: abc\n7",
      expectedBehaviour: "42 and 7 parse and print normally; abc is caught specifically and reported, and the loop continues.",
      hints: [
        "Integer.parseInt(\"abc\") throws NumberFormatException.",
        "The loop variable score is still in scope inside the catch block.",
        "Print the fixed text plus score; you do not need e.getMessage() here."
      ],
      solution: {
        code: `public class ExceptionBasics {
    public static void main(String[] args) {
        String[] scores = {"42", "abc", "7"};
        for (String score : scores) {
            try {
                int value = Integer.parseInt(score);
                System.out.println(value);
            } catch (NumberFormatException e) {
                System.out.println("not a number: " + score);
            }
        }
    }
}`,
        explanation: "The specific catch turns the parse failure into a visible line naming the bad input, and the loop carries on to parse 7."
      },
      support: {
        simpler: "The risky line is inside try; your job is only the response inside catch.",
        example: `} catch (NumberFormatException e) {
    System.out.println("not a number: " + score);
}`,
        steps: "1. Replace the TODO with the print statement.\n2. Run.\n3. The console shows 42, not a number: abc, then 7."
      },
      check: {
        exactOutput: "42\nnot a number: abc\n7",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /catch\s*\(\s*NumberFormatException/, message: "Catch NumberFormatException specifically." },
          { pattern: /Integer\.parseInt/, message: "Keep parsing inside the try block." },
          { pattern: /not a number: /, message: "Report the bad score with the text not a number: plus the value." }
        ],
        sourceForbids: [
          { pattern: /catch\s*\(\s*Exception/, message: "Do not hide behind a blanket catch (Exception)." },
          { pattern: /catch\s*\(\s*Throwable/, message: "Do not catch Throwable." }
        ],
        failure: "The bad score must be reported, not swallowed: output is 42, not a number: abc, 7."
      },
      explanation: "Catching the exact type lets the handler name the bad input and continue; a blanket or empty catch would lose either the value or the reason."
    }),
    code("independent-1", "Report a missing grade by index", {
      prompt: "grades holds {\"A\", \"B\", \"C\"}. Print grades[1] normally. Then, in a try block, print grades[5]; catch ArrayIndexOutOfBoundsException and print `missing: index 5`. Write the catch yourself.",
      instructions: [
        "Leave the first print outside any try block.",
        "Put only grades[5] inside the try block.",
        "Print exactly `missing: index 5` from the catch block."
      ],
      starterCode: `public class ExceptionBasics {
    public static void main(String[] args) {
        String[] grades = {"A", "B", "C"};
        System.out.println(grades[1]);

        // TODO: in a try block, print grades[5].
        // TODO: catch ArrayIndexOutOfBoundsException and print "missing: index 5".
    }
}`,
      expectedOutput: "B\nmissing: index 5",
      expectedBehaviour: "B prints first; the out-of-range index is caught specifically and reported.",
      hints: [
        "Index 5 on a 3-element array throws ArrayIndexOutOfBoundsException at run time, not compile time.",
        "Only the failing access goes inside try.",
        "The catch block is the only new output after B."
      ],
      solution: {
        code: `public class ExceptionBasics {
    public static void main(String[] args) {
        String[] grades = {"A", "B", "C"};
        System.out.println(grades[1]);
        try {
            System.out.println(grades[5]);
        } catch (ArrayIndexOutOfBoundsException e) {
            System.out.println("missing: index 5");
        }
    }
}`,
        explanation: "The handler names the exact failure - an index that does not exist - and prints a message in terms your user understands, instead of a raw stack trace."
      },
      support: {
        simpler: "try holds the one risky access; catch holds the one recovery line.",
        example: `try {
    System.out.println(grades[5]);
} catch (ArrayIndexOutOfBoundsException e) {
    System.out.println("missing: index 5");
}`,
        steps: "1. Wrap grades[5] in try.\n2. Add the ArrayIndexOutOfBoundsException catch.\n3. Run: B, then missing: index 5."
      },
      check: {
        exactOutput: "B\nmissing: index 5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /catch\s*\(\s*ArrayIndexOutOfBoundsException/, message: "Catch ArrayIndexOutOfBoundsException specifically." },
          { pattern: /grades\[5\]/, message: "Attempt grades[5] inside the try block." },
          { pattern: /missing: index 5/, message: "Print the exact recovery message." }
        ],
        sourceForbids: [
          { pattern: /catch\s*\(\s*Exception/, message: "Do not use a blanket catch (Exception)." }
        ],
        failure: "Output must be B followed by missing: index 5."
      },
      explanation: "Specific catching converts a crash into a handled, reported outcome - and the catch type documents exactly which failure you expected."
    }),
    debug("debug-1", "Wrong catch type: the crash it cannot see", {
      prompt: "This program should print `cannot divide by zero`, but instead it crashes with an uncaught ArithmeticException. The catch block is listening for the wrong type. Fix the catch so the division failure is handled.",
      instructions: [
        "Run it once and read the exception type in the stack trace.",
        "Change only the catch type (and its printed message); leave the try block alone.",
        "Verify the program now prints cannot divide by zero and exits normally."
      ],
      starterCode: `public class ExceptionBasics {
    public static void main(String[] args) {
        int total = 100;
        int people = 0;
        try {
            int average = total / people;
            System.out.println(average);
        } catch (NumberFormatException e) {
            System.out.println("bad number");
        }
    }
}`,
      expectedOutput: "cannot divide by zero",
      expectedBehaviour: "The ArithmeticException is caught and the program prints cannot divide by zero instead of crashing.",
      hints: [
        "Integer division by zero throws ArithmeticException, never NumberFormatException.",
        "A catch only handles the type it names (and its subclasses).",
        "people is a plain variable holding 0, so this fails at run time, not compile time."
      ],
      solution: {
        code: `public class ExceptionBasics {
    public static void main(String[] args) {
        int total = 100;
        int people = 0;
        try {
            int average = total / people;
            System.out.println(average);
        } catch (ArithmeticException e) {
            System.out.println("cannot divide by zero");
        }
    }
}`,
        explanation: "The original catch waited for a parsing failure that could never happen in this try block, so the real ArithmeticException sailed past it. Naming the thrown type makes the handler reachable."
      },
      support: {
        simpler: "Match the catch type to the exception the stack trace actually names.",
        example: `} catch (ArithmeticException e) {
    System.out.println("cannot divide by zero");
}`,
        steps: "1. Note ArithmeticException in the crash.\n2. Replace the catch type and message.\n3. Run: cannot divide by zero."
      },
      check: {
        exactOutput: "cannot divide by zero",
        sourceRequires: [
          { pattern: /catch\s*\(\s*ArithmeticException/, message: "Catch ArithmeticException, the type actually thrown." },
          { pattern: /cannot divide by zero/, message: "Print the required message." }
        ],
        sourceForbids: [
          { pattern: /catch\s*\(\s*NumberFormatException/, message: "The NumberFormatException catch can never fire here; remove it." }
        ],
        failure: "The program must catch the division failure and print cannot divide by zero."
      },
      explanation: "A catch block only sees the types it names. Debugging exceptions starts by matching the handler to the type in the trace, not by catching more broadly."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- An empty catch block: the failure vanishes, the loop continues with wrong data, and the bug surfaces far from its cause.
- Catching \`Exception\` or \`Throwable\` for convenience: unrelated failures (bugs and bad input alike) get the same silent treatment.
- Catching the wrong specific type, so the handler never fires and the real exception crashes the program.
- Printing only \`e\` or a stack trace and then using the half-computed result as if the operation had succeeded.

**Summary**

- Catch the exact type each risky line can throw; the type is the contract.
- Every handler must act: fall back, report and skip, or rethrow with context - never swallow.
- Keep the offending value in the message so the failure can be traced.
- If no honest action exists at this layer, do not catch here.
`),
    choice("review", "Lesson review", {
      prompt: "Integer.parseInt(\"abc\") is called in a loop over many scores. Which handler is correct?",
      options: [
        { value: "specific", label: "catch (NumberFormatException e) and print \"not a number: \" + score", feedback: "Correct - the type matches the failure and the message names the bad input." },
        { value: "empty", label: "catch (Exception e) { } and continue the loop", feedback: "An empty blanket catch swallows the failure; the bad score disappears silently." },
        { value: "wrong", label: "catch (ArithmeticException e) and print a fallback", feedback: "Parsing never throws ArithmeticException, so this handler never fires and the program crashes." },
        { value: "stack", label: "catch (Exception e), print the stack trace, and keep the default value", feedback: "That keeps using a half-computed result as if the parse had succeeded." }
      ],
      correct: "specific",
      explanation: "The caught type must be the type that is actually thrown, and the handler must visibly act on the offending value."
    })
  ],
  commonMistakes: [
    { mistake: "Empty catch block", fix: "Act in the handler: fall back, report and skip, or rethrow. Never swallow silently." },
    { mistake: "catch (Exception) for everything", fix: "Catch the precise type (NumberFormatException, ArithmeticException, ...) so each handler matches one failure." },
    { mistake: "Catching a type the try block never throws", fix: "Read the stack trace type and name that type in the catch." },
    { mistake: "Printing a stack trace then using the bad result anyway", fix: "Skip the failed item or substitute a safe fallback; do not pretend the operation succeeded." }
  ],
  summary: [
    "Catch specific exception types; a blanket catch hides which failure occurred.",
    "A handler must act visibly - fall back, report and skip, or rethrow with context.",
    "Never leave a catch block empty."
  ]
};