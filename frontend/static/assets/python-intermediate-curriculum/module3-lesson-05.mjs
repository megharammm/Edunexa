// Python Intermediate - Module 3, Lesson 5: Writing Your Own Context Managers
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Writing Your Own Context Managers",
  minutes: 30,
  objectives: [
    "Explain the with protocol: __enter__ supplies the bound value, __exit__ cleans up.",
    "Write a class whose __enter__ returns a prepared object and __exit__ releases it.",
    "Predict that __exit__ runs on return, break and exception paths alike.",
    "Decide what __exit__ should return: truthy suppresses the exception, falsy propagates it."
  ],
  prerequisites: [
    "Module 3 Lesson 1: with blocks closing files automatically.",
    "Module 3 Lesson 3: finally guarantees cleanup on every path.",
    "Module 2: classes, dunder methods and instance state."
  ],
  steps: [
    read("hook", "Cleanup that cannot be forgotten", `
Lesson 1's \`with open(...) as f:\` felt like magic: the file closed itself. There is no magic - \`with\` is a **protocol**, a pair of dunder methods any class can implement:

- \`__enter__\` runs first and its return value is bound by \`as\`.
- \`__exit__\` runs when the block ends, however it ends, and decides whether an escaping exception is suppressed.

Files are the famous case, but the protocol fits anything with an acquire/release shape: database connections, locks, temporary settings, test fixtures. This lesson builds two of your own.
`),
    read("protocol", "The with protocol, step by step", `
For \`with Manager() as item: body\`, Python performs four steps:

1. Evaluate \`Manager()\` and call its \`__enter__()\`. Bind the result to \`item\`.
2. Run the body.
3. Call \`__exit__(exc_type, exc, tb)\` with \`(None, None, None)\` on success, or the exception's type, instance and traceback on failure.
4. If \`__exit__\` returns a truthy value, an escaping exception is **suppressed** and execution continues after the with block. Falsy (or \`None\`) re-raises it.

That return-value rule is the sharp edge: an accidental \`return True\` (or any truthy expression) quietly swallows errors. The debug exercise lives exactly there.

\`\`\`python
class Logger:
    def __enter__(self):
        print("open log")
        return self

    def __exit__(self, exc_type, exc, tb):
        print("close log")
        return False
\`\`\`

Note \`return self\` in \`__enter__\`: forgetting it binds \`None\` to the \`as\` name, and the first method call on it fails. That is the guided exercise's trap, made deliberate.
`),
    read("patterns", "Two patterns: announce and wrap", `
Context managers usually do one of two jobs.

**Announce/cleanup:** prepare a resource, run the body, then tidy up and report - like the Logger above, or a timer that prints elapsed steps on exit. \`__enter__\` returns \`self\` (or the resource), \`__exit__\` cleans up and returns \`False\` so real errors still propagate.

**Wrap a resource:** \`__enter__\` opens something and returns it; \`__exit__\` closes it:

\`\`\`python
class SafeWriter:
    def __init__(self, path):
        self.path = path

    def __enter__(self):
        self.file = open(self.path, "w")
        return self.file

    def __exit__(self, exc_type, exc, tb):
        self.file.close()
        print("saved")
        return False
\`\`\`

State discipline matters: store the resource on \`self\` in \`__init__\` or \`__enter__\`, because \`__exit__\` receives no \`as\` value - it must reach the resource through the instance. The independent exercise completes exactly this pattern.
`),
    code("guided-logger", "A Logger context manager", {
      prompt: "Complete Logger so using it with pending prints enter, the body prints working, and exiting prints exit. __enter__ must return self.",
      instructions: [
        "In __enter__, print enter and return self.",
        "In __exit__, print exit and return False.",
        "Use with Logger() as log: and print working inside."
      ],
      starterCode: `class Logger:
    def __enter__(self):
        print("enter")
        # Return self so log is the Logger, not None.
        pass

    def __exit__(self, exc_type, exc, tb):
        print("exit")
        # Return False so exceptions propagate.
        pass


with Logger() as log:
    print("working")
`,
      expectedOutput: "enter\nworking\nexit",
      expectedBehaviour: "enter prints first, working inside the block, exit last - and log is bound to the Logger.",
      hints: [
        "return self ends __enter__ with the value the as-name receives.",
        "Without return self, log is None.",
        "return False in __exit__ means do not suppress anything."
      ],
      solution: {
        code: `class Logger:
    def __enter__(self):
        print("enter")
        return self

    def __exit__(self, exc_type, exc, tb):
        print("exit")
        return False


with Logger() as log:
    print("working")
`,
        explanation: "__enter__ supplies self as log; __exit__ reports cleanup and returns False so nothing is hidden."
      },
      support: {
        simpler: "__enter__ starts and hands you the object. __exit__ tidies up afterwards, always.",
        example: "class Timer:\n    def __enter__(self):\n        print(\"start\")\n        return self\n    def __exit__(self, t, e, tb):\n        print(\"stop\")\n        return False",
        steps: "1. __enter__: print enter; return self.\n2. __exit__: print exit; return False.\n3. Run the with block."
      },
      check: {
        exactOutput: "enter\nworking\nexit",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /def\s+__enter__\s*\(self\)/, message: "Define __enter__(self)." },
          { pattern: /return\s+self\b/, message: "__enter__ must return self for the as-name." },
          { pattern: /def\s+__exit__\s*\(self\s*,\s*exc_type\s*,\s*exc\s*,\s*tb\s*\)/, message: "Define __exit__ with the three exception arguments." }
        ],
        sourceForbids: [],
        failure: "Expected enter, working, exit in that order."
      },
      explanation: "The with statement drives the pair: enter supplies the bound value, exit guarantees cleanup."
    }),
    code("independent-safe-writer", "Wrap a file in your own manager", {
      prompt: "Complete SafeWriter: __enter__ opens self.path in write mode, stores the file, and returns it. __exit__ closes the file, prints saved, and returns False. Use it to write one line, then print the line count by reopening with plain open.",
      instructions: [
        "Store the path in __init__.",
        "In __enter__, open(self.path, \"w\"), keep it on self.file, and return self.file.",
        "In __exit__, close self.file, print saved, return False.",
        "Use with SafeWriter(\"note.txt\") as f: write the line. Then reopen with open and print len(readlines())."
      ],
      starterCode: `class SafeWriter:
    def __init__(self, path):
        self.path = path

    def __enter__(self):
        # Open self.path in write mode, store it, return it.
        pass

    def __exit__(self, exc_type, exc, tb):
        # Close the stored file, print saved, return False.
        pass


with SafeWriter("note.txt") as f:
    f.write("remember the milk\\n")

with open("note.txt") as f:
    print(len(f.readlines()))
`,
      expectedOutput: "saved\n1",
      expectedBehaviour: "saved prints when the with block exits, then reopening shows exactly 1 line.",
      hints: [
        "self.file = open(self.path, \"w\"); return self.file",
        "__exit__ reaches the file through self.file - it is not passed in.",
        "Close before printing saved, then return False."
      ],
      solution: {
        code: `class SafeWriter:
    def __init__(self, path):
        self.path = path

    def __enter__(self):
        self.file = open(self.path, "w")
        return self.file

    def __exit__(self, exc_type, exc, tb):
        self.file.close()
        print("saved")
        return False


with SafeWriter("note.txt") as f:
    f.write("remember the milk\\n")

with open("note.txt") as f:
    print(len(f.readlines()))
`,
        explanation: "__enter__ hands back the opened file; __exit__ closes it and announces the save, every time."
      },
      support: {
        simpler: "Your class wraps open(): enter opens and returns the file, exit closes it.",
        example: "class Quiet:\n    def __enter__(self):\n        self.f = open(\"x.txt\", \"w\")\n        return self.f\n    def __exit__(self, t, e, tb):\n        self.f.close()\n        return False",
        steps: "1. __init__ stores path.\n2. __enter__ opens, stores on self, returns file.\n3. __exit__ closes, prints saved, returns False."
      },
      check: {
        exactOutput: "saved\n1",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /def\s+__enter__\s*\(self\)/, message: "Define __enter__(self) to open the file." },
          { pattern: /open\s*\(\s*self\.path/, message: "__enter__ should open self.path." },
          { pattern: /def\s+__exit__\s*\(self\s*,\s*exc_type\s*,\s*exc\s*,\s*tb\s*\)/, message: "Define __exit__ with the three exception arguments." }
        ],
        sourceForbids: [],
        failure: "Expected saved, then 1."
      },
      explanation: "Storing the resource on self lets __exit__ reach it without the with statement passing anything extra."
    }),
    debug("debug-suppressing-exit", "The __exit__ that swallows errors", {
      prompt: "The ValueError inside the with block should reach the outer except and print caught outside, but this program prints after with instead - the error vanished. Fix __exit__ so the error propagates.",
      instructions: [
        "__exit__ returning True suppresses the escaping exception.",
        "The cleanup here should report and re-raise, not swallow.",
        "Change only the __exit__ return value."
      ],
      starterCode: `class Quiet:
    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        print("cleaning up")
        return True


try:
    with Quiet():
        raise ValueError("boom")
    print("after with")
except ValueError:
    print("caught outside")
`,
      expectedOutput: "cleaning up\ncaught outside",
      expectedBehaviour: "Cleanup prints, the ValueError propagates, and the outer handler prints caught outside.",
      hints: [
        "return True from __exit__ tells Python: handled, suppress it.",
        "return False (or None) lets the exception continue outward.",
        "The cleanup print stays; only the return value changes."
      ],
      solution: {
        code: `class Quiet:
    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        print("cleaning up")
        return False


try:
    with Quiet():
        raise ValueError("boom")
    print("after with")
except ValueError:
    print("caught outside")
`,
        explanation: "Returning False from __exit__ propagates the ValueError to the outer except, as intended."
      },
      support: {
        simpler: "__exit__ gets a vote: True means swallow the error, False means pass it on.",
        steps: "1. Notice after with prints - the error was swallowed.\n2. Change return True to return False.\n3. Run again."
      },
      check: {
        exactOutput: "cleaning up\ncaught outside",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /return\s+False\b/, message: "__exit__ must return False so the exception propagates." }
        ],
        sourceForbids: [
          { pattern: /return\s+True\b/, message: "Returning True from __exit__ suppresses the exception." }
        ],
        failure: "Expected cleaning up, then caught outside."
      },
      explanation: "The __exit__ return value is a suppression switch: truthy swallows, falsy propagates."
    }),
    choice("check", "Quick check", {
      prompt: "In with Logger() as log:, what value does log receive?",
      options: [
        { value: "enter-return", label: "The return value of Logger.__enter__().", feedback: "Correct - the as-name binds whatever __enter__ returns, often self." },
        { value: "instance", label: "The Logger instance itself, always.", feedback: "Only when __enter__ returns self; it may return a wrapped resource instead." },
        { value: "exit-return", label: "The return value of __exit__().", feedback: "__exit__ runs at the end; its return value decides suppression, not binding." },
        { value: "none", label: "None, until __enter__ assigns it later.", feedback: "Binding happens when __enter__ returns, before the body runs." }
      ],
      correct: "enter-return",
      explanation: "The as-name is bound to __enter__'s return value - return self, or return the wrapped resource."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Forgetting \`return self\` (or the resource) in \`__enter__\`, binding \`None\` to the as-name.
- Returning \`True\` from \`__exit__\` accidentally swallowing every exception in the block.
- Trying to receive the resource as an \`__exit__\` argument: it is not passed; reach it via \`self\`.
- Defining only \`__enter__\` and rediscovering \`finally\` semantics the hard way when errors escape.
- Doing cleanup in the body after the last line instead of in \`__exit__\`, where return/break/exception paths still trigger it.
`),
    choice("review", "Lesson review", {
      prompt: "Your __exit__ should run cleanup on success and failure, but NEVER hide failures. What should it return?",
      options: [
        { value: "false", label: "False (or nothing) in all cases.", feedback: "Correct - falsy means propagate; cleanup already happened in the method body." },
        { value: "true-on-error", label: "True when exc_type is not None, to be helpful.", feedback: "That suppresses every error - the caller never learns anything failed." },
        { value: "self", label: "self, to chain managers.", feedback: "self is truthy, so it would suppress; chaining is not __exit__'s job." },
        { value: "message", label: "The exception message string.", feedback: "A non-empty string is truthy and would suppress - and it is not a bool signal anyway." }
      ],
      correct: "false",
      explanation: "Cleanup in the body of __exit__, False as the verdict: errors keep propagating."
    })
  ],
  commonMistakes: [
    { mistake: "No return in __enter__.", fix: "Return self (or the wrapped resource) so the as-name binds something usable." },
    { mistake: "return True from __exit__ by habit.", fix: "Return False unless deliberately suppressing a handled exception type." },
    { mistake: "Expecting __exit__ to receive the resource.", fix: "Store the resource on self; __exit__ reaches it through the instance." },
    { mistake: "Cleanup code at the end of the with body.", fix: "Move cleanup to __exit__ so return/break/exception paths still run it." }
  ],
  summary: [
    "__enter__ prepares and its return value binds the as-name.",
    "__exit__(exc_type, exc, tb) always runs; returning truthy suppresses, falsy propagates.",
    "Store shared resources on self so __exit__ can reach them.",
    "Real files use the same protocol, which is why with closes them reliably."
  ]
};