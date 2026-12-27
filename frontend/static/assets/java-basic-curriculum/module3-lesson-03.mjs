// Java Basic - Module 3, Lesson 3: Exceptions
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  "sortOrder": 3,
  "title": "Exceptions",
  "minutes": 25,
  "objectives": [
    "Wrap risky statements in try and handle failures in a matching catch block.",
    "Name the frequent unchecked exceptions: NumberFormatException, ArithmeticException and ArrayIndexOutOfBoundsException.",
    "Use finally for code that must run whether the try block succeeds or fails.",
    "Explain checked versus unchecked exceptions and why only handle what you can recover from."
  ],
  "prerequisites": [
    "Java Basic Module 3 Lessons 1-2: Arrays and ArrayList (where these exceptions come from).",
    "Java Basic Module 1 Lesson 3: Operators and Expressions (Integer.parseInt-style conversions are introduced here)."
  ],
  "steps": [
    {
      "id": "hook",
      "kind": "read",
      "title": "When a statement blows up",
      "body": "\nSome statements can fail at runtime no matter how carefully you wrote them: dividing by zero, reading index 3 of a length-3 array, or asking `Integer.parseInt(\"abc\")` for a number. Java reports each failure as an **exception** — an object describing what went wrong — and by default the program stops with a stack trace.\n\nAn exception you do not handle kills the program:\n\n```java\nint score = Integer.parseInt(\"abc\");  // NumberFormatException: For input string: \"abc\"\n```\n\nAn exception you **handle** lets the program recover and continue. Handling is opt-in, with `try` / `catch`.\n"
    },
    {
      "id": "pattern",
      "kind": "read",
      "title": "try, catch, finally",
      "body": "\n```java\ntry {\n    int value = Integer.parseInt(text);\n    System.out.println(\"Parsed: \" + value);\n} catch (NumberFormatException e) {\n    System.out.println(\"Not a number: \" + text);\n} finally {\n    System.out.println(\"Attempt finished\");\n}\n```\n\n- The `try` block holds the risky statements. The first one that throws jumps straight to `catch`; the rest of the try block is skipped.\n- `catch (NumberFormatException e)` declares which failure it handles. `e` is the exception object; you may ignore it or read `e.getMessage()`.\n- After a handled catch, execution continues at the statement following the whole try/catch.\n- `finally` runs **always** — after success, after a catch, even on the way out. Use it for \"must happen regardless\" work like printing a closing line or closing a resource.\n\nCatch can list several exception types, and a specific catch must come before a general one: catching `Exception` first would swallow everything, including failures you meant to treat differently.\n"
    },
    {
      "id": "apply",
      "kind": "read",
      "title": "Checked, unchecked, and recovering well",
      "body": "\nJava splits exceptions in two:\n\n- **Unchecked** exceptions extend `RuntimeException`: `NumberFormatException`, `ArithmeticException` (division by zero), `ArrayIndexOutOfBoundsException`, `NullPointerException`. The compiler does not force you to handle them — but handling them is how programs survive bad input.\n- **Checked** exceptions extend `Exception` but not `RuntimeException` — for example `IOException` from file and network code. The compiler *requires* a catch (or a `throws` declaration) for checked exceptions. This course does not read files, so you will meet checked exceptions only as a concept until later courses.\n\nGood recovery is specific: catch the exception you expect, then do something defined — print a fallback message, skip the bad value, or substitute a default. Catching `Exception` just to print a stack trace home-made message hides real bugs; the debug step shows a subtler failure: risky code placed *outside* the try block, where no catch can see it.\n"
    },
    {
      "id": "guided-parse-with-catch",
      "kind": "code",
      "title": "Guided practice: parse, but survive bad text",
      "prompt": "For each text in the array, try Integer.parseInt. Print Parsed: 42 for numbers and Not a number: abc for the failing text, then continue with the next element.",
      "instructions": [
        "The texts array is given. Loop over it with an enhanced for loop.",
        "Put the parseInt call and its success print inside a try block.",
        "Catch NumberFormatException and print the fallback line naming the bad text."
      ],
      "starterCode": "public class ExceptionsDemo {\n    public static void main(String[] args) {\n        String[] texts = {\"42\", \"abc\", \"7\"};\n        for (String text : texts) {\n            // TODO: try to parse text as an int and print Parsed: value;\n            //       on NumberFormatException print Not a number: text.\n        }\n    }\n}",
      "expectedOutput": "Parsed: 42\nNot a number: abc\nParsed: 7",
      "expectedBehaviour": "The bad text is reported and skipped; parsing continues with the remaining elements.",
      "hints": [
        "int value = Integer.parseInt(text); is the risky statement — it belongs in try.",
        "catch (NumberFormatException e) handles exactly this failure; e itself may be unused.",
        "The loop body after the try/catch runs for every element, including the failed one."
      ],
      "solution": {
        "code": "public class ExceptionsDemo {\n    public static void main(String[] args) {\n        String[] texts = {\"42\", \"abc\", \"7\"};\n        for (String text : texts) {\n            try {\n                int value = Integer.parseInt(text);\n                System.out.println(\"Parsed: \" + value);\n            } catch (NumberFormatException e) {\n                System.out.println(\"Not a number: \" + text);\n            }\n        }\n    }\n}",
        "explanation": "parseInt throws NumberFormatException for \"abc\"; control jumps to the catch, prints the fallback, and the loop moves on instead of crashing."
      },
      "support": {
        "simpler": "One try/catch per element: success prints the value, failure prints the text that failed.",
        "example": "try {\n    int value = Integer.parseInt(text);\n    System.out.println(\"Parsed: \" + value);\n} catch (NumberFormatException e) {\n    System.out.println(\"Not a number: \" + text);\n}",
        "steps": "1. Open try inside the loop.\n2. Parse and print the success line there.\n3. Catch NumberFormatException and print the fallback."
      },
      "check": {
        "exactOutput": "Parsed: 42\nNot a number: abc\nParsed: 7",
        "sourceRequires": [
          {
            "pattern": /Integer\.parseInt\(/,
            "message": "Parse with Integer.parseInt."
          },
          {
            "pattern": /catch\s*\(\s*NumberFormatException/,
            "message": "Catch NumberFormatException specifically."
          },
          {
            "pattern": /Not a number: /,
            "message": "Print the fallback line for bad text."
          }
        ],
        "sourceForbids": [],
        "failure": "Three lines are expected: Parsed: 42, Not a number: abc, Parsed: 7."
      },
      "explanation": "A specific catch converts a crash into a defined outcome per element, and the loop continues."
    },
    {
      "id": "independent-safe-division",
      "kind": "code",
      "title": "Independent practice: divide, but survive zero",
      "prompt": "Divide 100 by each divisor in {4, 0, 2}. Print 100 / 4 = 25, then Cannot divide by zero for the zero, then 100 / 2 = 50.",
      "instructions": [
        "The divisors array is given. Loop over it and put the division inside try.",
        "Catch ArithmeticException — that is what integer division by zero throws.",
        "Print the success line inside try so the failed pass prints only the catch line."
      ],
      "starterCode": "public class ExceptionsDemo {\n    public static void main(String[] args) {\n        int[] divisors = {4, 0, 2};\n        for (int divisor : divisors) {\n            // TODO: try int result = 100 / divisor; and print the\n            //       100 / divisor = result line; catch ArithmeticException\n            //       and print Cannot divide by zero.\n        }\n    }\n}",
      "expectedOutput": "100 / 4 = 25\nCannot divide by zero\n100 / 2 = 50",
      "expectedBehaviour": "Successful divisions print their equation; the zero divisor prints the catch message and the loop continues.",
      "hints": [
        "100 / divisor throws ArithmeticException exactly when divisor is 0.",
        "Compute int result = 100 / divisor; inside try, before any printing.",
        "The catch prints Cannot divide by zero and does not rethrow — the loop proceeds."
      ],
      "solution": {
        "code": "public class ExceptionsDemo {\n    public static void main(String[] args) {\n        int[] divisors = {4, 0, 2};\n        for (int divisor : divisors) {\n            try {\n                int result = 100 / divisor;\n                System.out.println(\"100 / \" + divisor + \" = \" + result);\n            } catch (ArithmeticException e) {\n                System.out.println(\"Cannot divide by zero\");\n            }\n        }\n    }\n}",
        "explanation": "Integer division by zero throws ArithmeticException before the success line can print, so only the catch line appears for that pass; the other passes print their results normally."
      },
      "support": {
        "simpler": "Division first, print second, both inside try — a failure skips the print automatically.",
        "example": "try {\n    int result = 100 / divisor;\n    System.out.println(\"100 / \" + divisor + \" = \" + result);\n} catch (ArithmeticException e) {\n    System.out.println(\"Cannot divide by zero\");\n}",
        "steps": "1. Open try around the division and its print.\n2. Catch ArithmeticException with the Cannot divide by zero line.\n3. Run: two equations and one catch line, in divisor order."
      },
      "check": {
        "exactOutput": "100 / 4 = 25\nCannot divide by zero\n100 / 2 = 50",
        "sourceRequires": [
          {
            "pattern": /catch\s*\(\s*ArithmeticException/,
            "message": "Catch ArithmeticException for division by zero."
          },
          {
            "pattern": /100\s*\/\s*divisor/,
            "message": "Divide 100 by the loop's divisor."
          },
          {
            "pattern": /Cannot divide by zero/,
            "message": "Print the catch message exactly."
          }
        ],
        "sourceForbids": [],
        "failure": "Three lines are expected: 100 / 4 = 25, Cannot divide by zero, 100 / 2 = 50."
      },
      "explanation": "Placing the risky expression before its dependent print means a throw cleanly replaces the success line with the catch line."
    },
    {
      "id": "debug-outside-try",
      "kind": "debug",
      "title": "Debug: the catch that never gets a chance",
      "prompt": "This program should print Start then Cannot divide by zero, but it crashes with ArithmeticException / by zero. The catch block looks correct — find why it never runs.",
      "instructions": [
        "Trace execution: when the division throws, which block is the statement physically inside?",
        "A catch only sees exceptions thrown by statements inside its own try block — neighbouring code gets no protection.",
        "Move the division inside the try, then run."
      ],
      "starterCode": "public class ExceptionsDemo {\n    public static void main(String[] args) {\n        int divisor = 0;\n        int result = 0;\n        try {\n            System.out.println(\"Start\");\n        } catch (ArithmeticException e) {\n            System.out.println(\"Cannot divide by zero\");\n        }\n        result = 100 / divisor;\n        System.out.println(\"Result: \" + result);\n    }\n}",
      "expectedOutput": "Start\nCannot divide by zero",
      "expectedBehaviour": "The division fails inside try, the catch reports it, and the program ends normally.",
      "hints": [
        "result = 100 / divisor; sits after the catch block — outside any try.",
        "Exceptions are only caught when thrown from a statement inside the matching try.",
        "Move the division line into the try block, right after the Start print."
      ],
      "solution": {
        "code": "public class ExceptionsDemo {\n    public static void main(String[] args) {\n        int divisor = 0;\n        int result = 0;\n        try {\n            System.out.println(\"Start\");\n            result = 100 / divisor;\n        } catch (ArithmeticException e) {\n            System.out.println(\"Cannot divide by zero\");\n        }\n    }\n}",
        "explanation": "Originally the division ran after the try/catch, so its ArithmeticException had no handler and crashed the program. Inside try, the exception jumps straight to the catch, which prints the friendly message. The Result line is removed: this program promises exactly the two message lines."
      },
      "support": {
        "simpler": "Protection is by enclosure: only statements between try { } are covered by its catch.",
        "steps": "1. Find the division statement's location relative to the try block.\n2. Move it inside try, after the Start print.\n3. Run: Start, then Cannot divide by zero."
      },
      "check": {
        "exactOutput": "Start\nCannot divide by zero",
        "sourceRequires": [
          {
            "pattern": /try\s*\{[\s\S]*?100\s*\/\s*divisor/,
            "message": "The division must be inside the try block."
          },
          {
            "pattern": /catch\s*\(\s*ArithmeticException/,
            "message": "Catch ArithmeticException."
          }
        ],
        "sourceForbids": [],
        "failure": "Two lines are expected: Start then Cannot divide by zero — the division must be inside try."
      },
      "explanation": "A catch guards only its own try block. The bug was placement, not the handler: moving the division inside try gives the catch its chance."
    },
    {
      "id": "recap",
      "kind": "summary",
      "title": "Common mistakes and lesson summary",
      "body": "\n**Common mistakes**\n\n- Leaving the risky statement outside the try block, so its exception is never caught.\n- Catching `Exception` (or `Throwable`) for everything, hiding which failure actually happened.\n- Putting the success print before the risky statement, so a half-success line appears before the crash.\n- Writing code after the throwing statement inside try as if it would still run — a throw skips the rest of the block.\n- Expecting `finally` to fix values: it runs, but it does not change what the try or catch computed.\n\n**Summary**\n\n- `try` guards risky statements; a matching `catch` turns a crash into a defined recovery.\n- Java integer division by zero throws ArithmeticException; bad numeric text throws NumberFormatException; past-the-end indexing throws ArrayIndexOutOfBoundsException.\n- `finally` always runs, success or failure.\n- Unchecked exceptions (RuntimeException family) are your responsibility by choice; checked exceptions (IOException family) are the compiler's requirement.\n"
    },
    {
      "id": "review",
      "kind": "choice",
      "title": "Lesson review",
      "prompt": "Integer.parseInt(\"abc\") fails. Which catch handles it without also swallowing unrelated failures?",
      "options": [
        {
          "value": "nfe",
          "label": "catch (NumberFormatException e)",
          "feedback": "Correct. parseInt throws NumberFormatException for non-numeric text, and this catch is specific to it."
        },
        {
          "value": "ae",
          "label": "catch (ArithmeticException e)",
          "feedback": "ArithmeticException is for arithmetic failures like division by zero, not text conversion."
        },
        {
          "value": "aioobe",
          "label": "catch (ArrayIndexOutOfBoundsException e)",
          "feedback": "That exception is for index-out-of-range array access, a different failure entirely."
        },
        {
          "value": "npe",
          "label": "catch (NullPointerException e)",
          "feedback": "NullPointerException fires when code uses a null reference — parseInt received a real (bad) string."
        }
      ],
      "correct": "nfe",
      "explanation": "Each failure has its own exception type; catching the specific one lets the program recover from exactly that failure."
    }
  ],
  "commonMistakes": [
    {
      "mistake": "Risky statement outside the try block",
      "fix": "Move every statement that can throw inside try, before its catch."
    },
    {
      "mistake": "Catching Exception for everything",
      "fix": "Catch the specific type (NumberFormatException, ArithmeticException, ...) you actually expect."
    },
    {
      "mistake": "Printing success before the risky operation",
      "fix": "Compute first inside try; print only after the risky line has survived."
    },
    {
      "mistake": "Forgetting finally always runs",
      "fix": "Put unconditional cleanup/closing lines in finally, not after the catch."
    }
  ],
  "summary": [
    "try/catch turns runtime exceptions into recoverable, defined outcomes.",
    "NumberFormatException, ArithmeticException and ArrayIndexOutOfBoundsException are the everyday unchecked failures.",
    "finally executes on every path out of a try block.",
    "Checked exceptions must be caught or declared; unchecked ones are handled by good practice."
  ]
};
