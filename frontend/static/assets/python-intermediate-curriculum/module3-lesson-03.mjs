// Python Intermediate - Module 3, Lesson 3: Exceptions - try, except, else, finally
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Exceptions: try, except, else, finally",
  minutes: 30,
  objectives: [
    "Wrap risky operations in try and handle specific failures with except clauses.",
    "Use else for code that should run only when the try block succeeds.",
    "Use finally for cleanup that must run on every path, success or failure.",
    "Choose the narrowest exception type that matches the failure."
  ],
  prerequisites: [
    "Module 3 Lesson 1: files raise FileNotFoundError when a path is missing.",
    "Python Basics: conditionals, functions and return values."
  ],
  steps: [
    read("hook", "Crashes are information, not just failure", `
When \`1 / 0\` runs, Python stops the statement and unwinds the call stack looking for someone who knows what to do. If nobody handles it, the program dies with a traceback.

An **exception** is that unwinding signal: a named, catchable event with a type (\`ZeroDivisionError\`, \`ValueError\`, \`KeyError\`...) and a message. Handling exceptions deliberately - instead of crashing - is how robust programs treat bad input, missing files and impossible arithmetic: as expected situations with a planned response.
`),
    read("try-except", "try and except: catch what you understand", `
The \`try\` block holds code that may fail. Each \`except\` clause names an exception type and runs only if a matching failure escapes the try block:

\`\`\`python
try:
    score = int("nine")
except ValueError:
    print("not a number")
\`\`\`

Rules that keep handlers honest:

- **Catch specific types** you can genuinely handle. A bare \`except:\` also catches programming bugs like \`NameError\`, hiding them behind a friendly message.
- Order matters: Python checks clauses top to bottom and uses the first match, so list subclasses before \`Exception\`.
- \`except (IndexError, KeyError) as e:\` catches either type; the \`as e\` name binds the exception object, whose \`str()\` is its message.

\`\`\`python
try:
    print(items[10])
except IndexError as e:
    print("missing:", e)   # missing: list index out of range
\`\`\`
`),
    read("else-finally", "else and finally: success path and guaranteed path", `
Two companion clauses complete the picture:

- \`else\` runs **only if the try block finished without an exception** (and without \`return\`/\`break\`). Code that applies solely to the success path belongs there, keeping it out of the try block's blast radius:

\`\`\`python
try:
    score = int(text)
except ValueError:
    print("bad input")
else:
    print("parsed:", score)   # only on success
\`\`\`

- \`finally\` runs **always**: after success, after a handled exception, even when the block returns. Cleanup - closing files, releasing locks, printing a summary - belongs there.

\`\`\`python
try:
    print(1 / 0)
except ZeroDivisionError:
    print("handled")
finally:
    print("always")   # prints in every case
\`\`\`

A \`return\` inside \`try\` still triggers \`finally\` before the function actually returns - the guided exercise relies on exactly that ordering.
`),
    code("guided-safe-divide", "Division with a safety net", {
      prompt: "Write divide(a, b) that returns a / b inside try, prints handled with the message on ZeroDivisionError, prints ok with the result in else, and always prints done in finally. Call divide(10, 2) and divide(10, 0) and print both return values.",
      instructions: [
        "In try: compute a / b and return it.",
        "In except ZeroDivisionError as e: print handled with e; return None.",
        "In else: print ok with the computed result.",
        "In finally: print done.",
        "Print both call results at module level."
      ],
      starterCode: `def divide(a, b):
    try:
        result = a / b
        return result
    except ZeroDivisionError as e:
        # Print: handled <message>
        return None
    else:
        # Print: ok <result>
        pass
    finally:
        # Print: done
        pass

print(divide(10, 2))
print(divide(10, 0))
`,
      expectedOutput: "ok 5.0\ndone\n5.0\nhandled division by zero\ndone\nNone",
      expectedBehaviour: "The good division prints ok and done, returns 5.0; the bad one prints handled, done, and returns None.",
      hints: [
        "else does not run when try returns or raises, so put the ok print in else BEFORE the return takes effect? No - return in try skips else; compute result, print in else, then return after the whole statement.",
        "Structure: try computes result; except prints and sets result = None; else prints ok; finally prints done; return result after the try statement.",
        "print(\"handled\", e) shows the ZeroDivisionError message."
      ],
      solution: {
        code: `def divide(a, b):
    try:
        result = a / b
    except ZeroDivisionError as e:
        print("handled", e)
        result = None
    else:
        print("ok", result)
    finally:
        print("done")
    return result

print(divide(10, 2))
print(divide(10, 0))
`,
        explanation: "try computes, except handles and assigns None, else confirms success, finally always reports - then the single return after the statement runs."
      },
      support: {
        simpler: "try does the risky work. except handles failure. else runs only on success. finally always runs.",
        example: "try:\n    value = 10 / 2\nexcept ZeroDivisionError:\n    value = 0\nelse:\n    print(\"fine\", value)\nfinally:\n    print(\"end\")\n# fine 5.0\n# end",
        steps: "1. Compute result in try (no return inside).\n2. except: print handled + e, result = None.\n3. else: print ok; finally: print done; return result after."
      },
      check: {
        exactOutput: "ok 5.0\ndone\n5.0\nhandled division by zero\ndone\nNone",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 5,
        sourceRequires: [
          { pattern: /except\s+ZeroDivisionError\b/, message: "Catch ZeroDivisionError specifically." },
          { pattern: /\belse\s*:/, message: "Use an else clause for the success path." },
          { pattern: /\bfinally\s*:/, message: "Use finally for the guaranteed cleanup print." }
        ],
        sourceForbids: [],
        failure: "Expected ok/done/5.0, then handled/done/None."
      },
      explanation: "Keeping return after the try statement lets else and finally both report before the caller sees the value."
    }),
    code("independent-parse-scores", "Parse numbers, skip the bad ones politely", {
      prompt: "For each text in [\"8\", \"oops\", \"5\"], try int(text). On ValueError print rejected with the original text. In else print accepted with the number. Count accepted values and print the count at the end.",
      instructions: [
        "Loop over the three texts with a counter starting at 0.",
        "try: number = int(text). except ValueError: print rejected plus the text.",
        "else: increment the counter and print accepted plus the number.",
        "Print the accepted count after the loop."
      ],
      starterCode: `texts = ["8", "oops", "5"]
accepted_count = 0

# Loop: try int(text); except prints rejected;
# else counts and prints accepted. Print the count at the end.
pass
`,
      expectedOutput: "accepted 8\nrejected oops\naccepted 5\n2",
      expectedBehaviour: "Two texts parse and print accepted; oops prints rejected; the final count is 2.",
      hints: [
        "The else block is where counting belongs - it runs only when int() succeeded.",
        "print(\"rejected\", text) in the except block.",
        "Increment with accepted_count += 1 inside else."
      ],
      solution: {
        code: `texts = ["8", "oops", "5"]
accepted_count = 0

for text in texts:
    try:
        number = int(text)
    except ValueError:
        print("rejected", text)
    else:
        accepted_count += 1
        print("accepted", number)
print(accepted_count)
`,
        explanation: "else runs exactly when int() succeeds, so the counter and the accepted print live on the success path only."
      },
      support: {
        simpler: "int(\"oops\") raises ValueError. except catches it. else runs when there was no error.",
        example: "try:\n    n = int(\"7\")\nexcept ValueError:\n    print(\"bad\")\nelse:\n    print(\"good\", n)\n# good 7",
        steps: "1. try: number = int(text).\n2. except ValueError: print rejected.\n3. else: count += 1 and print accepted."
      },
      check: {
        exactOutput: "accepted 8\nrejected oops\naccepted 5\n2",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /except\s+ValueError\b/, message: "Catch ValueError from int()." },
          { pattern: /\belse\s*:/, message: "Count accepted values in the else block." }
        ],
        sourceForbids: [],
        failure: "Expected accepted 8, rejected oops, accepted 5, then 2."
      },
      explanation: "Bad input becomes a printed rejection, and only successful parses move the counter."
    }),
    debug("debug-wrong-exception", "Catching the wrong exception type", {
      prompt: "int(\"oops\") raises ValueError, but this handler catches TypeError - the program still crashes. Fix the except clause so it prints the rejection and finishes.",
      instructions: [
        "Read the traceback type: ValueError, not TypeError.",
        "An except clause only catches its named type (and subclasses).",
        "Change only the exception type in the except clause."
      ],
      starterCode: `try:
    number = int("oops")
    print(number)
except TypeError:
    print("rejected")

print("finished")
`,
      expectedOutput: "rejected\nfinished",
      expectedBehaviour: "The ValueError is caught, rejected prints, then finished prints.",
      hints: [
        "ValueError: invalid literal for int() with base 10: 'oops'",
        "except ValueError:",
        "TypeError and ValueError are siblings - neither catches the other."
      ],
      solution: {
        code: `try:
    number = int("oops")
    print(number)
except ValueError:
    print("rejected")

print("finished")
`,
        explanation: "The handler must name ValueError (or a superclass like Exception) to catch a failed int() conversion."
      },
      support: {
        simpler: "except only catches the exact family you name. int() failure is ValueError, not TypeError.",
        steps: "1. Read the exception type in the crash.\n2. Change TypeError to ValueError.\n3. Run again."
      },
      check: {
        exactOutput: "rejected\nfinished",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /except\s+ValueError\b/, message: "Catch ValueError, the type int() raises." }
        ],
        sourceForbids: [
          { pattern: /except\s+TypeError\b/, message: "TypeError does not catch a failed int() conversion." }
        ],
        failure: "Expected rejected, then finished."
      },
      explanation: "Handlers match by type family: ValueError problems need a ValueError (or Exception) handler."
    }),
    choice("check", "Quick check", {
      prompt: "A try block returns a value normally (no exception). Which clauses still run?",
      options: [
        { value: "finally", label: "finally only - else is skipped when try returns.", feedback: "Correct - return skips else, but finally always runs before the function returns." },
        { value: "both", label: "Both else and finally run.", feedback: "else runs only when try completes without return/break/continue as well as without exceptions." },
        { value: "neither", label: "Neither - return exits immediately.", feedback: "finally is guaranteed: it runs even on the return path." },
        { value: "except", label: "The first except clause runs.", feedback: "except clauses run only when an exception escapes the try block." }
      ],
      correct: "finally",
      explanation: "finally is the guaranteed path: success, handled failure, or return - it always executes."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Catching the wrong type (TypeError for a ValueError), so the handler never fires.
- Bare \`except:\` hiding real bugs like \`NameError\` behind a generic message.
- Putting success-only code inside \`try\` where a later failure would still run it after the error point.
- Returning from inside \`try\` and expecting \`else\` to print: \`else\` is skipped on return; \`finally\` is not.
- Duplicating cleanup in every except clause instead of one \`finally\`.
`),
    choice("review", "Lesson review", {
      prompt: "You must close a file whether reading succeeds or fails. Where does the close belong?",
      options: [
        { value: "finally", label: "In a finally block (or via with, which is built on the same guarantee).", feedback: "Correct - finally runs on every path, including exceptions and returns." },
        { value: "else", label: "In the else block.", feedback: "else is skipped on failure - exactly when cleanup matters most." },
        { value: "except", label: "Duplicated at the end of every except clause.", feedback: "Duplication misses the success path and the return path." },
        { value: "after", label: "After the whole try statement.", feedback: "An unhandled exception or return jumps past it; only finally is guaranteed." }
      ],
      correct: "finally",
      explanation: "finally (and the with protocol built on it) is the cleanup guarantee."
    })
  ],
  commonMistakes: [
    { mistake: "Naming a sibling exception type in except.", fix: "Match the raised type or a superclass; int() failures are ValueError." },
    { mistake: "Expecting else to run after a return in try.", fix: "else requires normal completion; restructure so return happens after the statement." },
    { mistake: "Cleanup only in except clauses.", fix: "Put guaranteed cleanup in finally, or use a with block." },
    { mistake: "Catching Exception for everything, hiding bugs.", fix: "Catch the specific types you can handle; let unexpected errors surface." }
  ],
  summary: [
    "try runs risky code; except clauses handle named exception types in order.",
    "else runs only when try completes normally - no exception, no return/break.",
    "finally always runs, including on return paths, making it the cleanup home.",
    "Handlers match by type family: subclasses match, siblings do not."
  ]
};