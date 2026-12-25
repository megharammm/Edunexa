// Python Intermediate - Module 4, Lesson 5: Module 4 Assessment
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Module 4 Assessment",
  minutes: 40,
  objectives: [
    "Compose calls across provided module objects without copying their logic.",
    "Navigate a nested package object through a full attribute path.",
    "Classify project paths with normalized segment checks.",
    "Repair a package whose submodule was never constructed."
  ],
  prerequisites: [
    "Module 4 Lessons 1-4: imports, packages, layout, reuse."
  ],
  steps: [
    read("brief", "How this assessment works", `
Modules and packages are an organizational discipline: functions live in focused modules, packages group modules behind attribute paths, and callers compose instead of copying.

The sandbox provides module and package objects ready-made (single-source execution cannot import your files), with exactly the attribute APIs a real import exposes. Every call you write here transfers unchanged to multi-file projects.

Four coding tasks and one debug task cover the module: composition, package navigation, layout classification, writing a reusable helper, and repairing an unwired package.
`),
    code("assess-import-chain", "Compose calc across boundaries", {
      prompt: "The starter provides calc with add and double. Print calc.add(calc.double(7), 3) then calc.double(calc.add(7, 3)).",
      instructions: [
        "Inner double(7) is 14; add 3 gives 17.",
        "Inner add(7, 3) is 10; double gives 20.",
        "Print both composed results, one per line."
      ],
      starterCode: `class _Calc:
    def add(self, a, b):
        return a + b

    def double(self, value):
        return value * 2


calc = _Calc()

# Print calc.add(calc.double(7), 3).
# Print calc.double(calc.add(7, 3)).
pass
`,
      expectedOutput: "17\n20",
      expectedBehaviour: "add(double(7),3) prints 17; double(add(7,3)) prints 20.",
      hints: [
        "print(calc.add(calc.double(7), 3))",
        "print(calc.double(calc.add(7, 3)))",
        "Composition order matters: the inner call runs first."
      ],
      solution: {
        code: `class _Calc:
    def add(self, a, b):
        return a + b

    def double(self, value):
        return value * 2


calc = _Calc()

print(calc.add(calc.double(7), 3))
print(calc.double(calc.add(7, 3)))
`,
        explanation: "Nested module calls compose: inner results feed outer calls across the boundary."
      },
      support: {
        simpler: "Do the inside call, then the outside call with its result.",
        example: "print(len(str(1000)))   # str -> '1000', len -> 4",
        steps: "1. print(calc.add(calc.double(7), 3)).\n2. print(calc.double(calc.add(7, 3)))."
      },
      check: {
        exactOutput: "17\n20",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /calc\.add\s*\(/, message: "Call calc.add(...) in the compositions." },
          { pattern: /calc\.double\s*\(/, message: "Call calc.double(...) in the compositions." }
        ],
        sourceForbids: [],
        failure: "Expected 17, then 20."
      },
      explanation: "Module functions compose because each returns an ordinary value the next call consumes."
    }),
    code("assess-package-value", "Read a value through the package path", {
      prompt: "The starter provides finance with money.format_amount and reports.total. Print finance.money.format_amount(2600), then finance.reports.total([100, 250, 50]).",
      instructions: [
        "2600 cents formats as $26.00 (note the padded 00).",
        "Total of [100, 250, 50] is 400.",
        "Walk the full attribute paths for both prints."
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

# Print finance.money.format_amount(2600).
# Print finance.reports.total([100, 250, 50]).
pass
`,
      expectedOutput: "$26.00\n400",
      expectedBehaviour: "The package formats $26.00 and totals 400.",
      hints: [
        "print(finance.money.format_amount(2600))",
        "print(finance.reports.total([100, 250, 50]))",
        "Padding: 2600 % 100 is 0, padded to \"00\" by the formatter."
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

print(finance.money.format_amount(2600))
print(finance.reports.total([100, 250, 50]))
`,
        explanation: "Full paths finance.money / finance.reports reach exactly the submodule functions intended."
      },
      support: {
        simpler: "Dots walk the package: finance, then money, then the function.",
        example: "import finance.reports\nprint(finance.reports.total([1, 2]))",
        steps: "1. Print through finance.money.format_amount.\n2. Print through finance.reports.total."
      },
      check: {
        exactOutput: "$26.00\n400",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /finance\.money\.format_amount\s*\(/, message: "Call through finance.money.format_amount(...)." },
          { pattern: /finance\.reports\.total\s*\(/, message: "Call through finance.reports.total(...)." }
        ],
        sourceForbids: [],
        failure: "Expected $26.00, then 400."
      },
      explanation: "Package attribute paths are the public navigation of a multi-module project."
    }),
    code("assess-layout-classify", "Classify four project paths", {
      prompt: "Complete classify(path) (normalize separators, src/ -> source, tests/ -> test, .md -> docs, else other) and print it for src/app/main.py, tests/test_app.py, notes.md and pyproject.toml.",
      instructions: [
        "Normalize backslashes first, as in Lesson 3.",
        "Prefix checks src/ and tests/, suffix check .md, default other.",
        "Print each classification in the given order."
      ],
      starterCode: `def classify(path):
    # Normalize, classify by prefix/suffix, default "other".
    pass


print(classify("src/app/main.py"))
print(classify("tests/test_app.py"))
print(classify("notes.md"))
print(classify("pyproject.toml"))
`,
      expectedOutput: "source\ntest\ndocs\nother",
      expectedBehaviour: "source, test, docs, other - one per line in input order.",
      hints: [
        "path = path.replace(\"\\\\\", \"/\") first.",
        "pyproject.toml matches no prefix and no .md suffix: other.",
        "Four prints, four classifications."
      ],
      solution: {
        code: `def classify(path):
    path = path.replace("\\\\", "/")
    if path.startswith("src/"):
        return "source"
    if path.startswith("tests/"):
        return "test"
    if path.endswith(".md"):
        return "docs"
    return "other"


print(classify("src/app/main.py"))
print(classify("tests/test_app.py"))
print(classify("notes.md"))
print(classify("pyproject.toml"))
`,
        explanation: "Normalized segment checks classify every path in the tree deterministically."
      },
      support: {
        simpler: "Starts with src/ -> source. Starts with tests/ -> test. Ends .md -> docs. Anything else -> other.",
        example: "print(\"src/x.py\".startswith(\"src/\"))   # True",
        steps: "1. Replace backslashes.\n2. Prefix checks, then suffix.\n3. Print all four."
      },
      check: {
        exactOutput: "source\ntest\ndocs\nother",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 4,
        sourceRequires: [
          { pattern: /\.replace\s*\(/, message: "Normalize separators with replace()." },
          { pattern: /\.startswith\s*\(/, message: "Classify by prefix with startswith()." },
          { pattern: /\.endswith\s*\(/, message: "Detect docs with endswith()." }
        ],
        sourceForbids: [],
        failure: "Expected source, test, docs, other."
      },
      explanation: "Layout classification is segment logic after separator normalization."
    }),
    code("assess-reuse-helper", "One helper, two decisions", {
      prompt: "Define a Router class module with method route(score) returning Pass at 60 or above else Retry. Create one router and print router.route(60) and router.route(12).",
      instructions: [
        "Define route(self, score) with the >= 60 boundary.",
        "Create exactly one Router instance.",
        "Call route twice through that instance and print both."
      ],
      starterCode: `class Router:
    def route(self, score):
        # Return "Pass" when score >= 60, else "Retry".
        pass


# Create one Router; print route(60) and route(12).
pass
`,
      expectedOutput: "Pass\nRetry",
      expectedBehaviour: "Boundary 60 routes Pass; 12 routes Retry - from the single definition.",
      hints: [
        "if score >= 60: return \"Pass\"",
        "router = Router() once, used twice.",
        "The boundary lives only inside route."
      ],
      solution: {
        code: `class Router:
    def route(self, score):
        if score >= 60:
            return "Pass"
        return "Retry"


router = Router()
print(router.route(60))
print(router.route(12))
`,
        explanation: "One helper definition serves every caller; the boundary cannot drift between calls."
      },
      support: {
        simpler: "Write the rule once in route(), then call it twice on one router.",
        example: "class S:\n    def grade(self, s):\n        return \"Pass\" if s >= 60 else \"Retry\"",
        steps: "1. route with >= 60 boundary.\n2. One Router instance.\n3. Print both routes."
      },
      check: {
        exactOutput: "Pass\nRetry",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /def\s+route\s*\(self\s*,\s*score\s*\)/, message: "Define route(self, score) once." },
          { pattern: /router\.route\s*\(/, message: "Call router.route(...) for both decisions." }
        ],
        sourceForbids: [],
        failure: "Expected Pass, then Retry."
      },
      explanation: "Reuse means the decision rule exists once and every call site shares it."
    }),
    debug("assess-debug-unwired-package", "Assessment debug: the unwired package", {
      prompt: "pkg.money raises AttributeError because FinancePackage.__init__ creates nothing. Wire the submodule in __init__ so pkg.money.format_amount(700) prints $7.00.",
      instructions: [
        "Money class is complete; the package just never builds it.",
        "self.money = Money() inside __init__ is the missing line.",
        "Change only __init__."
      ],
      starterCode: `class Money:
    def format_amount(self, cents):
        return "$" + str(cents // 100) + "." + ("0" + str(cents % 100))[-2:]


class FinancePackage:
    def __init__(self):
        pass


pkg = FinancePackage()
print(pkg.money.format_amount(700))
`,
      expectedOutput: "$7.00",
      expectedBehaviour: "The package wires its money submodule and $7.00 prints.",
      hints: [
        "AttributeError: 'FinancePackage' object has no attribute 'money'",
        "self.money = Money()",
        "700 cents -> $7.00 with zero-padding."
      ],
      solution: {
        code: `class Money:
    def format_amount(self, cents):
        return "$" + str(cents // 100) + "." + ("0" + str(cents % 100))[-2:]


class FinancePackage:
    def __init__(self):
        self.money = Money()


pkg = FinancePackage()
print(pkg.money.format_amount(700))
`,
        explanation: "Constructing the submodule in __init__ makes the attribute path resolve."
      },
      support: {
        simpler: "The package needs to actually build its money part in __init__.",
        steps: "1. Add self.money = Money() to __init__.\n2. Run again."
      },
      check: {
        exactOutput: "$7.00",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /self\.money\s*=\s*Money\s*\(/, message: "Wire self.money = Money() in __init__." }
        ],
        sourceForbids: [],
        failure: "Expected $7.00."
      },
      explanation: "Package structure exists only where instances are constructed and stored."
    }),
    summary("recap", "Module 4 summary", `
- Imports bind modules; calls go through attribute paths, composed at thin edges.
- Packages group submodules behind dotted paths; __init__ wires the public structure.
- Layouts separate src/ from tests/; venvs isolate dependencies; requirements.txt pins them.
- Reuse means one definition called from many places - copies drift, calls do not.
`),
    choice("review", "Module review", {
      prompt: "Which statement best describes a package in Python?",
      options: [
        { value: "folder", label: "A folder of modules with __init__.py, imported by dotted paths.", feedback: "Correct - the folder structure is the import namespace." },
        { value: "file", label: "A single .py file with many functions.", feedback: "That is a module, not a package." },
        { value: "install", label: "A downloadable bundle that must be installed before use.", feedback: "Packages in a project folder need no installation step to import." },
        { value: "class", label: "A class that groups related methods.", feedback: "Classes group methods on instances; packages group files on disk." }
      ],
      correct: "folder",
      explanation: "Packages mirror folders: finance.money is finance/money.py reached by import."
    })
  ],
  commonMistakes: [
    { mistake: "Calling a submodule that was never imported or constructed.", fix: "Import it (or build it in __init__) before using the attribute path." },
    { mistake: "Substring path checks for layout classification.", fix: "Normalize separators, then check segments with startswith/endswith." },
    { mistake: "Duplicating a rule at each call site.", fix: "Define once in a helper; call it everywhere." },
    { mistake: "Forgetting parentheses on module function calls.", fix: "Attribute access retrieves; parentheses invoke." }
  ],
  summary: [
    "Module calls compose across boundaries at thin edges.",
    "Package paths navigate folder structure through attribute access.",
    "Layout classification uses normalized segment checks.",
    "Shared helpers exist once; copies are deleted, not maintained."
  ]
};