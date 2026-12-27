// Python Intermediate - Module 4, Lesson 3: Project Layout and Virtual Environments
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.
//
// The sandbox has no real filesystem layout or package installer, so this
// lesson practices the decisions (src layout, tests folder, venv contents,
// requirements) as pure functions over path strings - the same logic a
// project scaffolder runs before touching disk.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Project Layout and Virtual Environments",
  minutes: 25,
  objectives: [
    "Describe the src layout: application code under src/, tests outside it.",
    "Explain what a virtual environment isolates and why each project gets one.",
    "Pin dependencies in requirements.txt so environments reproduce exactly.",
    "Classify project paths by segment instead of fragile substring checks."
  ],
  prerequisites: [
    "Module 4 Lessons 1-2: imports and packages.",
    "Module 3 Lesson 2: paths as folder names plus a file name."
  ],
  steps: [
    read("hook", "Two projects, one machine, no collisions", `
While learning, one global Python installation feels harmless. The first real project breaks that peace: it needs \`requests==2.31\`, your other project needs \`requests==2.28\`, and a third tool needs a version that fights both. One environment cannot satisfy all three.

A **virtual environment** is a private Python installation per project: its own interpreter copy and its own package folder. Project A installs requests 2.31 inside venv A; project B installs 2.28 inside venv B; the system Python stays untouched. This lesson covers the folder layout that pairs with that isolation and the file that records it.
`),
    read("layout", "The src layout and where tests live", `
Professional projects keep code and tests apart:

\`\`\`
myapp/
    pyproject.toml          <- packaging metadata and dependencies
    requirements.txt        <- pinned dependencies for reproduction
    src/
        myapp/
            __init__.py
            money.py
            reports.py
    tests/
        test_money.py
    .venv/                  <- created by python -m venv .venv
\`\`\`

Putting the importable package **under src/** has a subtle benefit: tests import the installed package, not a half-copied folder next door, so layout bugs surface immediately instead of at deployment.

Path handling inside such a tree is segment logic: is the first segment \`src\`? does the path end in \`.md\`? Exercises here classify paths by normalized segments (forward slashes, no leading \`./\`) - the same checks scaffolding tools and linters implement.
`),
    read("venv", "Virtual environments and requirements", `
Creating and using an environment takes three commands:

\`\`\`bash
python -m venv .venv            # create .venv with its own interpreter
.venv\\Scripts\\activate         # Windows (Linux/macOS: source .venv/bin/activate)
pip install -r requirements.txt # install exactly what the project pins
\`\`\`

**requirements.txt** records dependency versions (\`requests==2.31.0\`). Anyone clones the project, creates a fresh venv, installs from the file, and gets bit-for-bit the same package set. Without pins, installs drift over time and bugs become impossible to reproduce.

The exercises model these decisions as pure functions - classifying paths and building a project plan dict - because the sandbox filesystem is in-memory: the logic is the real logic, the disk effects are represented as data.
`),
    code("guided-classify-path", "Classify project paths", {
      prompt: "Complete classify(path) to return source for paths under src/, test for paths under tests/, docs for paths ending in .md, and other otherwise. Print classify for the three given paths.",
      instructions: [
        "Normalize first: replace backslashes with forward slashes.",
        "Check startswith(\"src/\") then startswith(\"tests/\"), then endswith(\".md\").",
        "Print the three classifications in order."
      ],
      starterCode: `def classify(path):
    # Normalize separators, then classify by prefix/suffix.
    pass


print(classify("src/myapp/money.py"))
print(classify("tests/test_money.py"))
print(classify("README.md"))
`,
      expectedOutput: "source\ntest\ndocs",
      expectedBehaviour: "src/ gives source, tests/ gives test, .md gives docs.",
      hints: [
        "normalized = path.replace(\"\\\\\", \"/\")",
        "Order matters: prefix checks first, suffix check as a fallback branch.",
        "endswith(\".md\") catches docs anywhere in the tree."
      ],
      solution: {
        code: `def classify(path):
    normalized = path.replace("\\\\", "/")
    if normalized.startswith("src/"):
        return "source"
    if normalized.startswith("tests/"):
        return "test"
    if normalized.endswith(".md"):
        return "docs"
    return "other"


print(classify("src/myapp/money.py"))
print(classify("tests/test_money.py"))
print(classify("README.md"))
`,
        explanation: "Normalizing separators first makes prefix/suffix checks reliable on every platform."
      },
      support: {
        simpler: "Look at where the path starts and how it ends. src/ means source, tests/ means test, .md means docs.",
        example: "def kind(p):\n    p = p.replace(\"\\\\\", \"/\")\n    if p.startswith(\"src/\"):\n        return \"source\"\n    return \"other\"",
        steps: "1. Normalize backslashes to slashes.\n2. Check src/ then tests/ prefixes.\n3. Check .md suffix; default other."
      },
      check: {
        exactOutput: "source\ntest\ndocs",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /\.replace\s*\(/, message: "Normalize separators with replace()." },
          { pattern: /\.startswith\s*\(/, message: "Classify by path prefix with startswith()." },
          { pattern: /\.endswith\s*\(/, message: "Detect docs files with endswith()." }
        ],
        sourceForbids: [],
        failure: "Expected source, test, docs."
      },
      explanation: "Segment-aware checks survive platform differences that raw substring checks miss."
    }),
    code("independent-project-plan", "Plan a project folder layout", {
      prompt: "Write build_plan(name) returning a dict with keys folder, src, tests, venv and requirements built from name. Print the src, tests and venv values, each built as name + \"/\" + segment.",
      instructions: [
        "folder is name itself; src is name + \"/src\"; tests is name + \"/tests\"; venv is name + \"/.venv\"; requirements is name + \"/requirements.txt\".",
        "Print plan[\"src\"], then plan[\"tests\"], then plan[\"venv\"].",
        "Use string concatenation, not the dict literal with hardcoded full paths."
      ],
      starterCode: `def build_plan(name):
    # Return the layout dict built from name.
    pass


plan = build_plan("myapp")
print(plan["src"])
print(plan["tests"])
print(plan["venv"])
`,
      expectedOutput: "myapp/src\nmyapp/tests\nmyapp/.venv",
      expectedBehaviour: "The three derived paths print in src, tests, venv order.",
      hints: [
        "return {\"folder\": name, \"src\": name + \"/src\", ...}",
        "The venv folder is hidden: its name starts with a dot (.venv).",
        "Building from name keeps every path consistent if the project is renamed."
      ],
      solution: {
        code: `def build_plan(name):
    return {
        "folder": name,
        "src": name + "/src",
        "tests": name + "/tests",
        "venv": name + "/.venv",
        "requirements": name + "/requirements.txt",
    }


plan = build_plan("myapp")
print(plan["src"])
print(plan["tests"])
print(plan["venv"])
`,
        explanation: "Deriving every path from the project name keeps the layout coherent under renaming."
      },
      support: {
        simpler: "One name in, five paths out - each is name plus a fixed suffix.",
        example: "def plan(n):\n    return {\"src\": n + \"/src\", \"tests\": n + \"/tests\"}",
        steps: "1. Return the dict with all five keys.\n2. Print src, tests, venv from the plan."
      },
      check: {
        exactOutput: "myapp/src\nmyapp/tests\nmyapp/.venv",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /name\s*\+\s*"\/src"/, message: "Build the src path from name." },
          { pattern: /name\s*\+\s*"\/\.venv"/, message: "Include the hidden .venv folder in the plan." }
        ],
        sourceForbids: [],
        failure: "Expected myapp/src, myapp/tests, myapp/.venv."
      },
      explanation: "A plan dict derived from one name is the layout contract scaffolding tools create on disk."
    }),
    debug("debug-backslash-path", "Windows separators break startswith", {
      prompt: "On Windows the path arrives as src\\myapp\\money.py (one backslash each). classify checks startswith(\"src/\") and misses it, returning other. Fix classify so Windows paths classify as source too.",
      instructions: [
        "The starter path uses backslash separators; the prefix check expects slashes.",
        "Normalize inside classify before any prefix check.",
        "Keep the three expected classifications unchanged."
      ],
      starterCode: `def classify(path):
    if path.startswith("src/"):
        return "source"
    if path.startswith("tests/"):
        return "test"
    if path.endswith(".md"):
        return "docs"
    return "other"


print(classify("src\\\\myapp\\\\money.py"))
print(classify("tests/test_money.py"))
print(classify("README.md"))
`,
      expectedOutput: "source\ntest\ndocs",
      expectedBehaviour: "The Windows-style src path now classifies as source; the other two are unchanged.",
      hints: [
        "path = path.replace(\"\\\\\", \"/\") as the first line.",
        "In Python source that is replace with a single backslash character.",
        "Normalize once at the top, then run the existing checks."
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


print(classify("src\\\\myapp\\\\money.py"))
print(classify("tests/test_money.py"))
print(classify("README.md"))
`,
        explanation: "Normalizing separators at entry makes every later check platform-proof."
      },
      support: {
        simpler: "Windows writes src\\... with backslashes. Replace them with slashes first, then check prefixes.",
        steps: "1. Add path = path.replace(\"\\\\\", \"/\") first.\n2. Run again."
      },
      check: {
        exactOutput: "source\ntest\ndocs",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /\.replace\s*\(/, message: "Normalize backslashes to slashes first." }
        ],
        sourceForbids: [],
        failure: "Expected source, test, docs."
      },
      explanation: "Separator normalization is the standard first step before any cross-platform path check."
    }),
    choice("check", "Quick check", {
      prompt: "Why does each project get its own virtual environment instead of sharing the system Python?",
      options: [
        { value: "isolation", label: "So incompatible dependency versions per project cannot collide.", feedback: "Correct - each venv has its own package set; systems stay untouched." },
        { value: "speed", label: "Virtual environments make Python run faster.", feedback: "They isolate packages; performance is essentially unchanged." },
        { value: "backup", label: "They back up the project files.", feedback: "A venv contains interpreters and packages, not your project backup." },
        { value: "compile", label: "They compile .py files to .exe.", feedback: "No compiling to executables is involved in venv creation." }
      ],
      correct: "isolation",
      explanation: "Isolation is the point: conflicting pins coexist because each project carries its own packages."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Substring path checks (\`\"src\" in path\`) matching accidental segments like \`mysrc/\`.
- Backslash separators breaking prefix checks on Windows paths.
- Putting application code and tests in one flat folder, hiding layout bugs until deployment.
- Installing packages globally, then discovering a second project needed a different version.
- Floating dependencies with no requirements.txt, so environments drift irreproducibly.
`),
    choice("review", "Lesson review", {
      prompt: "A teammate clones your project on a fresh machine. Which file recreates your exact dependency set?",
      options: [
        { value: "requirements", label: "requirements.txt with pinned versions, installed into a fresh venv.", feedback: "Correct - pins plus a fresh venv reproduce the environment exactly." },
        { value: "readme", label: "README.md describing the setup in prose.", feedback: "Prose drifts; machines need the pinned list, not paragraphs." },
        { value: "venv-copy", label: "A copied .venv folder committed to git.", feedback: "Venvs are platform-specific and huge; they are recreated, never committed." },
        { value: "src", label: "The src/ folder alone.", feedback: "Code without its dependency pins does not reproduce the environment." }
      ],
      correct: "requirements",
      explanation: "Pinned requirements.txt plus a fresh venv is the reproducible-environment recipe."
    })
  ],
  commonMistakes: [
    { mistake: "Checking \"src\" in path instead of a prefix segment.", fix: "Normalize separators, then startswith(\"src/\") on the first segment." },
    { mistake: "Backslash paths failing forward-slash checks.", fix: "Replace \"\\\\\" with \"/\" before classifying." },
    { mistake: "Sharing one global environment across projects.", fix: "One .venv per project; pin versions in requirements.txt." },
    { mistake: "Committing the .venv folder.", fix: "Recreate venvs from requirements.txt; never version-control them." }
  ],
  summary: [
    "src layout keeps importable code under src/ and tests outside it.",
    "A venv isolates one project's interpreter and packages.",
    "requirements.txt pins exact versions for reproducible installs.",
    "Path logic normalizes separators and checks segments, not substrings."
  ]
};