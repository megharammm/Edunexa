// Python Intermediate - Module 4, Lesson 1: Import Mechanics
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.
//
// The sandbox executes a single source string, so other files cannot be
// imported for real. Exercises therefore receive ready-made module objects
// with exactly the attribute API a real import would expose, and the reads
// say so plainly. The call patterns practiced here are the real ones.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Import Mechanics",
  minutes: 30,
  objectives: [
    "Explain what import does: runs the module file once and binds its public names.",
    "Distinguish import module, from module import name, and import module as alias.",
    "Explain the if __name__ == \"__main__\" guard and why libraries need it.",
    "Call functions exposed by another module through attribute access."
  ],
  prerequisites: [
    "Module 3: files, JSON and exceptions.",
    "Module 2: classes and methods - module objects here are instances with methods."
  ],
  steps: [
    read("hook", "Borrowing code without copying it", `
Every project starts as one file. Then a helper that three other files need gets copy-pasted into all three - and the first bug fix has to be made in three places, or forgetting one copy leaves the copies disagreeing.

Modules solve this by making the file itself the unit of sharing: write the helper once, and other files **import** it. Python runs the module file once, collects its public names into a module object, and lets importers reach them as attributes: \`text_tools.normalize(value)\`.

This lesson is about that machinery - what import really does, the three syntax forms, and the guard that keeps imported files from running their demo code.
`),
    read("what-import-does", "What import actually does", `
When Python meets \`import text_tools\`, it:

1. Finds \`text_tools.py\` on the import path.
2. Executes the whole file **once** - top-level statements run, functions and classes are defined.
3. Stores the result in \`sys.modules\` and binds the name \`text_tools\` in your file.

Afterwards, \`text_tools.normalize\` reaches the function defined in that file. Two consequences matter:

- **Side effects run at import time.** A module that prints or reads files at top level does so whenever anyone imports it. Well-behaved libraries keep top-level code to definitions and constants.
- **The module executes once.** Importing it from five files runs it one time; all five share the same module object and its mutable state.

The three syntax forms differ only in which names they bind:

\`\`\`python
import text_tools                    # binds text_tools; call text_tools.normalize(...)
from text_tools import normalize     # binds normalize directly
import text_tools as tools           # binds the short alias tools
\`\`\`

\`from ... import *\` exists but is avoided in professional code: it hides where names came from.
`),
    read("main-guard", "The __main__ guard", `
A module file often contains demo or test code at the bottom. Without protection, that demo runs on every import - usually not what you want.

Python sets the module's \`__name__\` variable specially: it is \`"__main__"\` when the file is run directly, and the module's own name (e.g. \`"text_tools"\`) when imported. The standard guard exploits exactly that:

\`\`\`python
def normalize(value):
    return value.strip().lower()

if __name__ == "__main__":
    print(normalize("  HELLO "))   # demo runs only when executed directly
\`\`\`

Run the file: demo prints. Import the file: only definitions load. This one idiom separates libraries from scripts.

**Sandbox note:** exercises execute one source string, so a real second file cannot be imported. The starter code therefore hands you a ready-made \`text_tools\` object exposing the same functions as attributes - every call you write (\`text_tools.normalize(...)\`) is exactly the call a real import would allow.
`),
    code("guided-normalize", "Call functions from another module", {
      prompt: "The starter provides a text_tools module object with normalize and shout functions. Print normalize applied to \"  Ada  \" and shout applied to \"ada\".",
      instructions: [
        "Call text_tools.normalize with the padded string and print the result.",
        "Call text_tools.shout with \"ada\" and print the result.",
        "Notice both calls go through attribute access on the module object."
      ],
      starterCode: `class _TextTools:
    def normalize(self, value):
        return value.strip().lower()

    def shout(self, value):
        return value.upper() + "!"


text_tools = _TextTools()

# Print text_tools.normalize("  Ada  ").
# Print text_tools.shout("ada").
pass
`,
      expectedOutput: "ada\nADA!",
      expectedBehaviour: "normalize strips and lowers to ada; shout upper-cases and adds !.",
      hints: [
        "print(text_tools.normalize(\"  Ada  \"))",
        "The module object is already provided - in a real project the first line would be import text_tools.",
        "Attribute access text_tools.normalize reaches the function inside the module."
      ],
      solution: {
        code: `class _TextTools:
    def normalize(self, value):
        return value.strip().lower()

    def shout(self, value):
        return value.upper() + "!"


text_tools = _TextTools()

print(text_tools.normalize("  Ada  "))
print(text_tools.shout("ada"))
`,
        explanation: "Attribute calls reach module functions exactly as they would after a real import."
      },
      support: {
        simpler: "text_tools is the module. text_tools.normalize is its function. Call it with parentheses.",
        example: "import math\nprint(math.sqrt(16))\n# 4.0 - same pattern: module.function(args)",
        steps: "1. print(text_tools.normalize(\"  Ada  \")).\n2. print(text_tools.shout(\"ada\"))."
      },
      check: {
        exactOutput: "ada\nADA!",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /text_tools\.normalize\s*\(/, message: "Call text_tools.normalize(...)." },
          { pattern: /text_tools\.shout\s*\(/, message: "Call text_tools.shout(...)." }
        ],
        sourceForbids: [],
        failure: "Expected ada, then ADA!."
      },
      explanation: "Module functions are reached by attribute access; the call syntax is identical after a real import."
    }),
    code("independent-calc-chain", "Chain two module functions", {
      prompt: "The starter provides a calc module object with add and double. Print double applied to add(3, 4), then print add applied to double(10) and 5 built into one expression each.",
      instructions: [
        "Import-time note: calc is provided like text_tools was.",
        "Print calc.double(calc.add(3, 4)).",
        "Print calc.add(calc.double(10), 5)."
      ],
      starterCode: `class _Calc:
    def add(self, a, b):
        return a + b

    def double(self, value):
        return value * 2


calc = _Calc()

# Print calc.double(calc.add(3, 4)).
# Print calc.add(calc.double(10), 5).
pass
`,
      expectedOutput: "14\n25",
      expectedBehaviour: "double(add(3,4)) is 14; add(double(10),5) is 25.",
      hints: [
        "Inner call first: calc.add(3, 4) is 7, doubled is 14.",
        "calc.double(10) is 20; add 5 gives 25.",
        "Nested calls compose because each returns a plain number."
      ],
      solution: {
        code: `class _Calc:
    def add(self, a, b):
        return a + b

    def double(self, value):
        return value * 2


calc = _Calc()

print(calc.double(calc.add(3, 4)))
print(calc.add(calc.double(10), 5))
`,
        explanation: "Module functions compose like any functions: inner results feed outer calls."
      },
      support: {
        simpler: "Evaluate the inside call first, then feed its result to the outside call.",
        example: "print(len(str(100)))\n# str first -> '100', len -> 3",
        steps: "1. print(calc.double(calc.add(3, 4))).\n2. print(calc.add(calc.double(10), 5))."
      },
      check: {
        exactOutput: "14\n25",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /calc\.double\s*\(/, message: "Call calc.double(...)." },
          { pattern: /calc\.add\s*\(/, message: "Call calc.add(...)." }
        ],
        sourceForbids: [],
        failure: "Expected 14, then 25."
      },
      explanation: "Composition across module boundaries works because calls return ordinary values."
    }),
    debug("debug-missing-call", "Printing the function instead of calling it", {
      prompt: "This prints a function description instead of the normalized text. Fix the line so the normalized value prints.",
      instructions: [
        "text_tools.normalize without parentheses is the function object itself.",
        "Printing it shows <function normalize>, not its result.",
        "Add the call parentheses with the argument."
      ],
      starterCode: `class _TextTools:
    def normalize(self, value):
        return value.strip().lower()


text_tools = _TextTools()

print(text_tools.normalize)
`,
      expectedOutput: "ada",
      expectedBehaviour: "The normalized text ada prints, not the function object.",
      hints: [
        "No parentheses means no call happens.",
        "print(text_tools.normalize(\"  Ada  \"))",
        "The argument belongs inside the new parentheses."
      ],
      solution: {
        code: `class _TextTools:
    def normalize(self, value):
        return value.strip().lower()


text_tools = _TextTools()

print(text_tools.normalize("  Ada  "))
`,
        explanation: "Attribute access retrieves the function; parentheses are what invoke it."
      },
      support: {
        simpler: "Naming a function is not running it. () runs it.",
        steps: "1. Spot print(text_tools.normalize) with no ().\n2. Add (\"  Ada  \").\n3. Run again."
      },
      check: {
        exactOutput: "ada",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /text_tools\.normalize\s*\(\s*"/, message: "Call normalize with the string argument." }
        ],
        sourceForbids: [],
        failure: "Expected ada."
      },
      explanation: "A function object only produces its result when called with parentheses and arguments."
    }),
    choice("check", "Quick check", {
      prompt: "A file demo.py ends with top-level print statements and no __main__ guard. What happens when another file does import demo?",
      options: [
        { value: "runs", label: "The prints run again at import time.", feedback: "Correct - import executes the whole file once, including top-level prints." },
        { value: "skipped", label: "Top-level code is skipped on import.", feedback: "Only definitions are safe by default; top-level statements always execute." },
        { value: "error", label: "Python refuses to import unguarded demos.", feedback: "No such rule exists - the guard is a convention you add yourself." },
        { value: "cached", label: "Prints run only the first time the process starts.", feedback: "Once per process per module - the first import in this run still executes it." }
      ],
      correct: "runs",
      explanation: "Import executes the module file once; the __main__ guard is what keeps demo code out of imports."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Printing a function object instead of calling it (missing parentheses).
- Top-level demo code without a \`__main__\` guard, running on every import.
- Assuming \`from module import *\` is harmless; it hides name origins.
- Copy-pasting helpers between files instead of importing them once.
- Forgetting that import runs the module: prints and file writes at top level are side effects.
`),
    choice("review", "Lesson review", {
      prompt: "Which form binds only the name normalize in your file?",
      options: [
        { value: "from", label: "from text_tools import normalize", feedback: "Correct - the from-form binds the listed names directly." },
        { value: "import", label: "import text_tools", feedback: "That binds text_tools itself; calls need the text_tools. prefix." },
        { value: "alias", label: "import text_tools as normalize", feedback: "That binds the whole module under the name normalize - calls would be normalize.normalize(...)." },
        { value: "require", label: "require text_tools.normalize", feedback: "require is not Python syntax at all." }
      ],
      correct: "from",
      explanation: "import binds the module; from-import binds the named members."
    })
  ],
  commonMistakes: [
    { mistake: "Forgetting parentheses when calling a module function.", fix: "text_tools.normalize without () is the function object; add (args) to call it." },
    { mistake: "Demo code at module top level without a __main__ guard.", fix: "Wrap demos in if __name__ == \"__main__\": so imports stay quiet." },
    { mistake: "Copy-pasting shared helpers into every file.", fix: "Define once in a module and import it everywhere." },
    { mistake: "from module import * scattering unknown names.", fix: "Import named members explicitly or the module itself." }
  ],
  summary: [
    "import executes the target file once and binds a module object.",
    "Calls go through attributes: module.function(args).",
    "The __main__ guard separates direct execution demos from importable libraries.",
    "In this sandbox, module objects are provided ready-made with the same call API."
  ]
};