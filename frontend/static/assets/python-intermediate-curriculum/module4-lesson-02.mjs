// Python Intermediate - Module 4, Lesson 2: Creating Packages
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.
//
// As in Lesson 1, the sandbox executes one source string, so packages are
// provided as nested module objects with the same attribute paths a real
// package exposes (finance.money.format_amount).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Creating Packages",
  minutes: 30,
  objectives: [
    "Explain a package as a folder of modules with an __init__.py marker.",
    "Import a submodule with import package.submodule and call through the full path.",
    "Organize related helpers into submodules (money, reports) instead of one giant file.",
    "Create submodule objects inside a package class so attribute paths resolve."
  ],
  prerequisites: [
    "Module 4 Lesson 1: import mechanics and module objects.",
    "Module 2: classes, __init__ and instance attributes."
  ],
  steps: [
    read("hook", "One giant file stops scaling", `
Lesson 1 grouped related functions under one module name. Projects outgrow that quickly: a finance app soon has formatting, storage, reports and taxes - all in one file, all changing for different reasons.

A **package** is the organizational answer: a folder containing several module files plus an \`__init__.py\` marker. Imports then name the path through the package:

\`\`\`python
import finance.money
import finance.reports

print(finance.money.format_amount(1250))
print(finance.reports.total([100, 250, 50]))
\`\`\`

The dots are the folder structure made visible. This lesson navigates such a package and then builds one.
`),
    read("structure", "Package structure and imports", `
A minimal package looks like this:

\`\`\`
finance/
    __init__.py      <- marks the folder as a package; may expose a public API
    money.py         <- formatting and currency helpers
    reports.py       <- totals and summaries
\`\`\`

Import forms for packages extend Lesson 1's forms:

- \`import finance.money\` binds the top-level name \`finance\`; reach submodules as \`finance.money.format_amount(...)\`.
- \`from finance import money\` binds the submodule itself: \`money.format_amount(...)\`.
- \`from finance.money import format_amount\` binds the function directly - convenient, but hides its origin.
- \`import finance.money as money\` binds a short alias.

What goes in \`__init__.py\` matters: everything imported there becomes part of the package's public face (\`finance.format_amount\`), while submodules not imported there stay reachable only by their full path. Libraries curate this file deliberately; applications often leave it nearly empty and import full paths.

The sandbox provides the finance package as a nested object with the same attribute paths, so every call in these exercises is written exactly as it would be after a real import.
`),
    read("building", "Building a package by hand", `
Creating a package means creating the objects that represent submodules and wiring them together. In real code that wiring is the filesystem plus imports; in an object model it is an instance attribute:

\`\`\`python
class Money:
    def format_amount(self, cents):
        return "$" + str(cents // 100) + "." + ("0" + str(cents % 100))[-2:]

class FinancePackage:
    def __init__(self):
        self.money = Money()          # the submodule object
\`\`\`

After \`pkg = FinancePackage()\`, the path \`pkg.money.format_amount(999)\` works precisely because \`__init__\` created \`self.money\`. Forget that line and the attribute path fails with \`AttributeError\` - the debug exercise is built on exactly that omission.

The design lesson transfers unchanged to real packages: a new submodule file that is never imported (or never exposed) might as well not exist.
`),
    code("guided-package-nav", "Navigate a provided package", {
      prompt: "The starter provides a finance package with money and reports submodules. Print finance.money.format_amount(1250) and finance.reports.total([100, 250, 50]).",
      instructions: [
        "Call format_amount through finance.money and print it.",
        "Call total through finance.reports with the three amounts and print it.",
        "Both calls use full attribute paths, as after import finance.money / import finance.reports."
      ],
      starterCode: `class _Money:
    def format_amount(self, cents):
        return "$" + str(cents // 100) + "." + ("0" + str(cents % 100))[-2:]


class _Reports:
    def total(self, amounts):
        result = 0
        for amount in amounts:
            result += amount
        return result


class _Finance:
    def __init__(self):
        self.money = _Money()
        self.reports = _Reports()


finance = _Finance()

# Print finance.money.format_amount(1250).
# Print finance.reports.total([100, 250, 50]).
pass
`,
      expectedOutput: "$12.50\n400",
      expectedBehaviour: "format_amount prints $12.50; total of the three amounts prints 400.",
      hints: [
        "print(finance.money.format_amount(1250))",
        "print(finance.reports.total([100, 250, 50]))",
        "Dots walk finance -> money -> format_amount, one attribute at a time."
      ],
      solution: {
        code: `class _Money:
    def format_amount(self, cents):
        return "$" + str(cents // 100) + "." + ("0" + str(cents % 100))[-2:]


class _Reports:
    def total(self, amounts):
        result = 0
        for amount in amounts:
            result += amount
        return result


class _Finance:
    def __init__(self):
        self.money = _Money()
        self.reports = _Reports()


finance = _Finance()

print(finance.money.format_amount(1250))
print(finance.reports.total([100, 250, 50]))
`,
        explanation: "Full attribute paths reach submodule functions exactly as after importing the submodules."
      },
      support: {
        simpler: "finance.money is one submodule, finance.reports another. Dots walk from package to submodule to function.",
        example: "import finance.money\nprint(finance.money.format_amount(500))\n# $5.00 in a real project; same call shape here",
        steps: "1. print(finance.money.format_amount(1250)).\n2. print(finance.reports.total([100, 250, 50]))."
      },
      check: {
        exactOutput: "$12.50\n400",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /finance\.money\.format_amount\s*\(/, message: "Call format_amount through finance.money." },
          { pattern: /finance\.reports\.total\s*\(/, message: "Call total through finance.reports." }
        ],
        sourceForbids: [],
        failure: "Expected $12.50, then 400."
      },
      explanation: "Package imports expose nested attribute paths; each hop is an ordinary attribute access."
    }),
    code("independent-build-package", "Build the money submodule yourself", {
      prompt: "Complete Money.format_amount and FinancePackage.__init__ so pkg.money.format_amount(999) prints $9.99. Money.format_amount must build the string with integer division, a dot, and a two-digit cents part.",
      instructions: [
        "In Money.format_amount, return \"$\" + dollars + \".\" + padded cents using // and %.",
        "In FinancePackage.__init__, create self.money = Money().",
        "Create pkg = FinancePackage() and print pkg.money.format_amount(999)."
      ],
      starterCode: `class Money:
    def format_amount(self, cents):
        # Return "$" + dollars + "." + two-digit cents.
        pass


class FinancePackage:
    def __init__(self):
        # Create the money submodule object on self.
        pass


pkg = FinancePackage()
print(pkg.money.format_amount(999))
`,
      expectedOutput: "$9.99",
      expectedBehaviour: "The built package formats 999 cents as $9.99.",
      hints: [
        "Dollars are cents // 100; cents part is cents % 100.",
        "Pad with (\"0\" + str(cents % 100))[-2:] so 9 becomes 09.",
        "self.money = Money() wires the submodule into the package."
      ],
      solution: {
        code: `class Money:
    def format_amount(self, cents):
        return "$" + str(cents // 100) + "." + ("0" + str(cents % 100))[-2:]


class FinancePackage:
    def __init__(self):
        self.money = Money()


pkg = FinancePackage()
print(pkg.money.format_amount(999))
`,
        explanation: "Creating self.money in __init__ is what makes pkg.money resolve; the formatter builds the string from // and %."
      },
      support: {
        simpler: "The package owns a money object. pkg.money reaches it; .format_amount calls it.",
        example: "class Tools:\n    def __init__(self):\n        self.calc = Calc()\n\nprint(Tools().calc.add(2, 3))   # 5, if Calc.add exists",
        steps: "1. format_amount: // for dollars, % padded for cents.\n2. __init__: self.money = Money().\n3. Print through pkg.money."
      },
      check: {
        exactOutput: "$9.99",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /self\.money\s*=\s*Money\s*\(/, message: "Create the money submodule in __init__." },
          { pattern: /pkg\.money\.format_amount\s*\(/, message: "Call through pkg.money.format_amount(...)." }
        ],
        sourceForbids: [],
        failure: "Expected $9.99."
      },
      explanation: "A submodule that is never constructed cannot be reached; __init__ wiring is the package's public structure."
    }),
    debug("debug-missing-submodule", "The submodule that was never created", {
      prompt: "pkg.money raises AttributeError. The Money class is fine - FinancePackage.__init__ never creates the submodule object. Fix __init__ so the print works.",
      instructions: [
        "Read the error: FinancePackage has no attribute money.",
        "The package class must construct its submodule in __init__.",
        "Add the one creation line; change nothing else."
      ],
      starterCode: `class Money:
    def format_amount(self, cents):
        return "$" + str(cents // 100) + "." + ("0" + str(cents % 100))[-2:]


class FinancePackage:
    def __init__(self):
        pass


pkg = FinancePackage()
print(pkg.money.format_amount(500))
`,
      expectedOutput: "$5.00",
      expectedBehaviour: "The package creates its money submodule and $5.00 prints.",
      hints: [
        "AttributeError: 'FinancePackage' object has no attribute 'money'",
        "self.money = Money() inside __init__.",
        "Defining the Money class is not enough; an instance must exist on the package."
      ],
      solution: {
        code: `class Money:
    def format_amount(self, cents):
        return "$" + str(cents // 100) + "." + ("0" + str(cents % 100))[-2:]


class FinancePackage:
    def __init__(self):
        self.money = Money()


pkg = FinancePackage()
print(pkg.money.format_amount(500))
`,
        explanation: "Submodule objects must be constructed and stored on the package instance for attribute paths to resolve."
      },
      support: {
        simpler: "The class Money exists, but nobody made a Money object. pkg.money looks for one and finds nothing.",
        steps: "1. Add self.money = Money() to __init__.\n2. Run again."
      },
      check: {
        exactOutput: "$5.00",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /self\.money\s*=\s*Money\s*\(/, message: "Create the money submodule in __init__." }
        ],
        sourceForbids: [],
        failure: "Expected $5.00."
      },
      explanation: "Attribute paths resolve through instances you actually create; __init__ is where package structure is built."
    }),
    choice("check", "Quick check", {
      prompt: "In a real project, what does the file finance/__init__.py do?",
      options: [
        { value: "marker", label: "It marks finance/ as a package and can expose a curated public API.", feedback: "Correct - its presence makes the folder importable as a package, and its imports form the public face." },
        { value: "entry", label: "It is the program entry point that always runs first.", feedback: "Entry points are scripts you run directly; __init__ runs at import time, not as main." },
        { value: "config", label: "It is the package configuration file read by pip.", feedback: "Packaging metadata lives in pyproject.toml/setup files, not __init__.py." },
        { value: "test", label: "It contains the package's unit tests by convention.", feedback: "Tests conventionally live in a separate tests folder, not in __init__.py." }
      ],
      correct: "marker",
      explanation: "__init__.py both marks the package and defines what finance.<name> exposes at the top level."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Defining a submodule class but never constructing it on the package instance.
- Importing a bare function everywhere instead of grouping by submodule (money, reports).
- Empty \`__init__.py\` confusion: unimported submodules are still reachable by full path, just not re-exported.
- One giant module file where a package of focused submodules belongs.
- Relative-import guesswork (\`from . import x\`) used before understanding absolute paths.
`),
    choice("review", "Lesson review", {
      prompt: "finance.money.format_amount fails with AttributeError: module has no attribute money. The folder finance/ exists with money.py inside. What is the most likely cause?",
      options: [
        { value: "notimported", label: "Only finance was imported, never finance.money.", feedback: "Correct - import finance binds the package; the submodule must be imported to exist as an attribute." },
        { value: "name", label: "The file is named money.py instead of money/__init__.py.", feedback: "A plain module file inside a package is normal; packages and modules nest freely." },
        { value: "version", label: "The Python version does not support packages.", feedback: "Packages have been core Python for decades." },
        { value: "permissions", label: "Folder permissions hide submodules.", feedback: "Import failures from permissions raise ImportError, not a missing attribute after a successful import." }
      ],
      correct: "notimported",
      explanation: "import finance.currency-style paths need the submodule imported; attribute access alone does not load it."
    })
  ],
  commonMistakes: [
    { mistake: "Forgetting to construct the submodule on the package.", fix: "Create self.money = Money() in the package __init__ (or import the submodule for real)." },
    { mistake: "One file holding every helper.", fix: "Split into submodules by concern: money, reports, storage." },
    { mistake: "Expecting finance.money after only import finance.", fix: "Import the submodule explicitly: import finance.money." },
    { mistake: "Re-exporting everything from __init__ without curation.", fix: "Expose a deliberate public API; keep internals behind full paths." }
  ],
  summary: [
    "Packages are folders with __init__.py; dots in imports mirror the folder paths.",
    "Submodules are reached by attribute paths: package.submodule.function(...).",
    "Building a package means constructing and storing its submodule objects.",
    "import package alone does not load package.submodule attributes."
  ]
};