// Python Intermediate - Module 4, Lesson 4: Reusing Code Across Files
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.
//
// As in Lessons 1-2, cross-file calls are practiced against provided
// module objects with the same attribute API a real import exposes; the
// reuse discipline being taught is identical.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Reusing Code Across Files",
  minutes: 30,
  objectives: [
    "Compose functions from two different modules into one pipeline.",
    "Write a helper once and call it from multiple places with different data.",
    "Recognize duplicated logic as a defect and replace it with a shared call.",
    "Keep modules focused: one concern per module, composed at the edges."
  ],
  prerequisites: [
    "Module 4 Lessons 1-2: imports and packages.",
    "Module 1: higher-order functions and function composition."
  ],
  steps: [
    read("hook", "The copy that drifts", `
Duplicated code rarely fails immediately. It fails months later, when the rule changes in one copy and not the other: the boundary moves from 60 to 65 in the grading helper, but the report module still uses 60, and now two screens disagree about who passed.

Reuse is the structural fix: define the rule **once**, in a module built for it, and let every caller share that single definition. This lesson practices the two moves that make reuse real - composing helpers from different modules, and replacing inline copies with calls.
`),
    read("composition", "Composition across module boundaries", `
Modules compose the same way functions do (Module 1): inner results feed outer calls, regardless of which files defined them.

\`\`\`python
import text_tools
import calc

label = text_tools.shout(text_tools.normalize("  ada "))
count = calc.double(calc.add(len(label), 2))
\`\`\`

Two disciplines keep composition sane:

- **Each module owns one concern.** \`text_tools\` knows strings; \`calc\` knows numbers. A pipeline that mixes concerns inside one helper becomes untestable in pieces.
- **Edges stay thin.** Main code orchestrates - normalize, then shout, then count - while modules do the knowing. When the orchestration is the only place modules meet, each stays replaceable.

The sandbox provides both module objects ready-made; every pipeline you write here is written exactly as it would be between real files.
`),
    read("dedup", "Duplication is a defect with a delay fuse", `
The tell-tale sign is the same few lines appearing twice with slightly different details:

\`\`\`python
# copy 1 (screen code)
grade = "Pass" if score > 60 else "Retry"

# copy 2 (report code), drifted boundary
grade = "Pass" if score >= 61 else "Retry"
\`\`\`

At score 60 the screen says Pass and the report says Retry. Neither copy is \"the bug\" - the duplication is.

The repair pattern is mechanical:

1. Extract the rule into a helper in an appropriate module.
2. Replace every copy with a call.
3. Delete the copies.

One definition cannot drift against itself. The debug exercise puts you inside a drifted duplicate whose boundary disagrees with the helper beside it.
`),
    code("guided-pipeline", "Compose two modules into one pipeline", {
      prompt: "Using the provided text_tools (normalize, shout) and calc (add, double) module objects, print shout(normalize(\"  Ada \")) and then double(add(len(normalized), 2)) where normalized is the shouted text. Compute the length from the shouted result.",
      instructions: [
        "label = text_tools.shout(text_tools.normalize(\"  Ada \")) and print it.",
        "Print calc.double(calc.add(len(label), 2)).",
        "len(label) counts characters of \"ADA!\" (4), so the second line is double(4 + 2) = 12."
      ],
      starterCode: `class _TextTools:
    def normalize(self, value):
        return value.strip().lower()

    def shout(self, value):
        return value.upper() + "!"


class _Calc:
    def add(self, a, b):
        return a + b

    def double(self, value):
        return value * 2


text_tools = _TextTools()
calc = _Calc()

# label = shout(normalize("  Ada ")); print(label).
# Print calc.double(calc.add(len(label), 2)).
pass
`,
      expectedOutput: "ADA!\n12",
      expectedBehaviour: "The shouted label prints ADA!, then the composed length calculation prints 12.",
      hints: [
        "label = text_tools.shout(text_tools.normalize(\"  Ada \"))",
        "len(\"ADA!\") is 4; add 2 gives 6; double gives 12.",
        "Each module answers only its own concern: text shape, then arithmetic."
      ],
      solution: {
        code: `class _TextTools:
    def normalize(self, value):
        return value.strip().lower()

    def shout(self, value):
        return value.upper() + "!"


class _Calc:
    def add(self, a, b):
        return a + b

    def double(self, value):
        return value * 2


text_tools = _TextTools()
calc = _Calc()

label = text_tools.shout(text_tools.normalize("  Ada "))
print(label)
print(calc.double(calc.add(len(label), 2)))
`,
        explanation: "The pipeline composes text_tools output into calc input; each module stays single-purpose."
      },
      support: {
        simpler: "First make the label with text_tools. Then measure it and compute with calc. Two modules, two jobs.",
        example: "label = tools.shout(tools.normalize(\"  bo \"))\nprint(label)                 # BO!\nprint(len(label))            # 3",
        steps: "1. label = shout(normalize(\"  Ada \")); print(label).\n2. print(double(add(len(label), 2)))."
      },
      check: {
        exactOutput: "ADA!\n12",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /text_tools\.shout\s*\(/, message: "Compose through text_tools.shout(...)." },
          { pattern: /calc\.double\s*\(/, message: "Finish the pipeline with calc.double(...)." },
          { pattern: /calc\.add\s*\(/, message: "Add with calc.add(...) inside the pipeline." }
        ],
        sourceForbids: [],
        failure: "Expected ADA!, then 12."
      },
      explanation: "Cross-module pipelines are ordinary composition: outputs become inputs at the edges."
    }),
    code("independent-own-module", "Write the helper module once, use it twice", {
      prompt: "Define a Scorer class acting as a reusable grading module with method grade(score) returning Pass at 60 or above, else Retry. Create one scorer and print scorer.grade(60) and scorer.grade(45).",
      instructions: [
        "Define grade(score) inside Scorer with if score >= 60 return Pass else Retry.",
        "Create a single scorer = Scorer() instance.",
        "Print scorer.grade(60) and scorer.grade(45) - two calls, one definition."
      ],
      starterCode: `class Scorer:
    def grade(self, score):
        # Return "Pass" when score >= 60, else "Retry".
        pass


# Create one Scorer and print grade(60) and grade(45).
pass
`,
      expectedOutput: "Pass\nRetry",
      expectedBehaviour: "Boundary 60 passes, 45 retries - both from the single grade definition.",
      hints: [
        "if score >= 60: return \"Pass\"; return \"Retry\"",
        "One scorer instance serves both calls - that is the reuse.",
        "Changing the boundary later means editing grade exactly once."
      ],
      solution: {
        code: `class Scorer:
    def grade(self, score):
        if score >= 60:
            return "Pass"
        return "Retry"


scorer = Scorer()
print(scorer.grade(60))
print(scorer.grade(45))
`,
        explanation: "One definition serves both calls; the boundary lives in exactly one place."
      },
      support: {
        simpler: "Write the rule once inside grade(). Call it as many times as you need.",
        example: "class Greeter:\n    def greet(self, name):\n        return \"Hi \" + name\n\ng = Greeter()\nprint(g.greet(\"Ada\"))\nprint(g.greet(\"Bo\"))",
        steps: "1. grade: Pass at >= 60 else Retry.\n2. scorer = Scorer().\n3. Print both calls."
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
          { pattern: /def\s+grade\s*\(self\s*,\s*score\s*\)/, message: "Define grade(self, score) once." },
          { pattern: /scorer\.grade\s*\(/, message: "Reuse the scorer with grade(...) calls." }
        ],
        sourceForbids: [],
        failure: "Expected Pass, then Retry."
      },
      explanation: "A single helper definition reused by both calls cannot drift against itself."
    }),
    debug("debug-drifted-copy", "The inline copy disagrees with the helper", {
      prompt: "grade() is the shared rule (Pass at 60 or above), but the inline copy below uses > 60, so score 60 prints Retry while the helper would print Pass. Replace the inline logic with a call to grade and make both prints agree.",
      instructions: [
        "The helper grade(score) already encodes the correct boundary.",
        "Delete the inline conditional; print grade(60) instead.",
        "The second print (grade(59) via helper) must stay Retry."
      ],
      starterCode: `def grade(score):
    if score >= 60:
        return "Pass"
    return "Retry"


inline = "Pass" if 60 > 60 else "Retry"
print(inline)
print(grade(59))
`,
      expectedOutput: "Pass\nRetry",
      expectedBehaviour: "Both lines come from the one helper: 60 passes, 59 retries.",
      hints: [
        "The inline copy drifted: > 60 excludes the boundary the helper includes.",
        "print(grade(60)) replaces the inline expression entirely.",
        "One definition, two calls, no drift possible."
      ],
      solution: {
        code: `def grade(score):
    if score >= 60:
        return "Pass"
    return "Retry"


print(grade(60))
print(grade(59))
`,
        explanation: "Calling the shared helper replaces the drifted copy, so the boundary exists in exactly one place."
      },
      support: {
        simpler: "Do not rewrite the rule inline. Call grade() and let it decide.",
        steps: "1. Delete the inline conditional line.\n2. Print grade(60) instead.\n3. Run again."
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
          { pattern: /grade\s*\(\s*60\s*\)/, message: "Call grade(60) instead of inlining the rule." }
        ],
        sourceForbids: [
          { pattern: /60\s*>\s*60/, message: "The drifted inline boundary must go." }
        ],
        failure: "Expected Pass, then Retry."
      },
      explanation: "Duplicated logic drifts; a shared call keeps one boundary everywhere."
    }),
    choice("check", "Quick check", {
      prompt: "Two screens compute grades with copies of the same rule and disagree at score 60. What is the structural fix?",
      options: [
        { value: "shared", label: "Define the rule once in a helper module and call it from both screens.", feedback: "Correct - one definition cannot drift against itself." },
        { value: "sync", label: "Agree to always edit both copies together.", feedback: "Process promises are how copies drift; structure beats discipline." },
        { value: "average", label: "Average the two screens' outputs.", feedback: "Averaging two wrong/right answers produces a third wrong answer." },
        { value: "comment", label: "Add a comment warning that copies must match.", feedback: "Comments do not execute; the drift survives every comment." }
      ],
      correct: "shared",
      explanation: "Reuse is structural: one definition, many callers, zero drift."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Copy-pasting a rule into a second file and fixing only one copy later.
- Modules that know everything (text + math + storage) instead of one concern each.
- Orchestration logic scattered inside helpers instead of thin composition at the edges.
- Rewriting a helper inline at the call site instead of calling it.
- Testing one copy and assuming the others behave identically.
`),
    choice("review", "Lesson review", {
      prompt: "Where should a grade boundary rule live in a multi-file project?",
      options: [
        { value: "helper", label: "In one helper module, called by every screen and report.", feedback: "Correct - single definition, many callers." },
        { value: "each-ui", label: "In each UI file that displays a grade.", feedback: "That is duplication by design - the drift scenario itself." },
        { value: "db", label: "Only in the database, duplicated in code for speed.", feedback: "A database copy plus code copies doubles the drift surface." },
        { value: "tests", label: "Only in tests, copied into production files.", feedback: "Tests verify the rule; production must call the real definition." }
      ],
      correct: "helper",
      explanation: "Rules live once in a helper module; everything else calls it."
    })
  ],
  commonMistakes: [
    { mistake: "Duplicated boundaries drifting apart (60 vs 61).", fix: "One helper definition; replace copies with calls." },
    { mistake: "God modules mixing text, math and storage concerns.", fix: "One concern per module; compose at thin edges." },
    { mistake: "Inline re-implementation instead of calling the helper.", fix: "Call the shared function even when the logic looks short." },
    { mistake: "Fixing one copy and shipping the others stale.", fix: "Search for copies and delete every one after extracting the helper." }
  ],
  summary: [
    "Compose modules at thin edges: outputs become inputs.",
    "One concern per module keeps each piece testable and replaceable.",
    "Duplicated logic is a defect - extract, call, delete copies.",
    "A single definition cannot drift against itself."
  ]
};