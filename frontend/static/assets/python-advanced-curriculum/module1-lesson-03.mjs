// Python Advanced - Module 1, Lesson 3: Closures, Scope and Late Binding
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Runs on the existing Python runner once wired.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Closures, Scope and Late Binding",
  minutes: 25,
  objectives: [
    "Resolve names with the LEGB rule.",
    "Update enclosing state with nonlocal.",
    "Explain late binding and the classic loop-closure bug.",
    "Freeze a value at creation time with a default argument."
  ],
  prerequisites: [
    "Python Intermediate: closures keep access to their enclosing variables.",
    "Python Advanced Module 1 Lessons 1-2: decorators and flexible signatures."
  ],
  steps: [
    read("hook", "Names are looked up, not copied", `
When Python meets a name it does not know, it searches four scopes in order: **L**ocal, **E**nclosing, **G**lobal, **B**uilt-in - LEGB. Reading is easy; the subtlety is assignment: a name assigned inside a function **becomes local for the whole function**, even on lines above the assignment:

\`\`\`python
count = 0

def bump():
    print(count)      # UnboundLocalError: count is local here because...
    count = 1          # ...this assignment made it local

bump()
\`\`\`

The fix is \`nonlocal count\` - a declaration that the assignment targets the *enclosing* scope's variable, not a fresh local. Global works the same way with \`global\`, and the same rule (assignment makes it local) is why the error appears before the assignment line.
`),
    read("late", "Closures read variables when called", `
A closure keeps a reference to the enclosing variable - not a snapshot of its value. Read the loop case:

\`\`\`python
funcs = []
for i in range(3):
    funcs.append(lambda: i)      # every lambda closes over the SAME i

print([f() for f in funcs])       # [2, 2, 2] - the loop is over; i is 2
\`\`\`

All three functions share one variable. They run *after* the loop, when \`i\` is 2 - so all report 2. This is **late binding**, and it is the right default: closures that share an environment can observe its updates, which is exactly how counters and stateful decorators work.

When you want a snapshot instead, bind the value at creation time with a **default argument** (evaluated once, at def time):

\`\`\`python
funcs = [lambda i=i: i for i in range(3)]
print([f() for f in funcs])      # [0, 1, 2]
\`\`\`
`),
    read("state", "Private state the closure way", `
Closures plus \`nonlocal\` are a complete tool for private mutable state - the counter pattern behind rate limiters, caches and call counters:

\`\`\`python
def make_counter():
    count = 0
    def next_value():
        nonlocal count
        count += 1
        return count
    return next_value
\`\`\`

\`count\` is invisible from outside and each \`make_counter()\` call mints a fresh, independent environment. Compare with the decorator of lesson 1: that stored state on the wrapper as an attribute - closure cells are the same idea with tighter privacy.

Rule of thumb: **read shared state -> just close over it; update it -> declare nonlocal; snapshot it -> default argument.**
`),
    code("guided-counter", "nonlocal state", {
      prompt: "Complete make_counter so the returned function counts its own calls, starting at 1. The program prints 1 then 2.",
      instructions: [
        "Declare nonlocal count inside next_value.",
        "Add one to count.",
        "Return the new value."
      ],
      starterCode: `def make_counter():
    count = 0
    def next_value():
        # 1) nonlocal count
        # 2) increase it
        # 3) return it
        pass
    return next_value

tick = make_counter()
print(tick())
print(tick())`,
      expectedOutput: "1\n2",
      expectedBehaviour: "Each call to tick returns the next integer; the state is private to the closure.",
      hints: [
        "Without nonlocal, count += 1 creates a NEW local and the outer count is untouched - or errors.",
        "nonlocal count goes on the first line of next_value.",
        "Then count += 1 and return count."
      ],
      solution: {
        code: `def make_counter():
    count = 0
    def next_value():
        nonlocal count
        count += 1
        return count
    return next_value

tick = make_counter()
print(tick())
print(tick())`,
        explanation: "nonlocal says: this assignment targets the enclosing count. The closure cell is private, persistent state."
      },
      support: {
        simpler: "nonlocal = 'the variable I assign belongs to the function above me'.",
        example: `def make_accumulator():
    total = 0
    def add(n):
        nonlocal total
        total += n
        return total
    return add`,
        steps: "1. Add nonlocal count.\n2. Increment and return.\n3. Run: 1 then 2."
      },
      check: {
        exactOutput: "1\n2",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /nonlocal\s+count/, message: "Declare nonlocal count inside next_value." },
          { pattern: /count\s*\+=\s*1/, message: "Increment count." }
        ],
        sourceForbids: [],
        failure: "The counter must persist between calls: 1 then 2."
      },
      explanation: "Update enclosing state with nonlocal - the one line that separates reading from owning."
    }),
    code("independent-snapshot", "Freeze the loop variable", {
      prompt: "Build a list of three functions that each return the value i had when they were created: 0, 1, 2. Use a default argument to freeze it.",
      instructions: [
        "Build funcs in a loop over range(3).",
        "Each lambda takes i with a default value: lambda i=i: i.",
        "Print [f() for f in funcs]."
      ],
      starterCode: `funcs = []
for i in range(3):
    # Freeze i into each function with a default argument.
    funcs.append(lambda: i)

print([f() for f in funcs])`,
      expectedOutput: "[0, 1, 2]",
      expectedBehaviour: "Each function returns its own creation-time value instead of the shared final i.",
      hints: [
        "Default arguments are evaluated once, when the lambda is created.",
        "lambda i=i: i captures the current i as the default.",
        "The call f() uses that default."
      ],
      solution: {
        code: `funcs = []
for i in range(3):
    funcs.append(lambda i=i: i)

print([f() for f in funcs])`,
        explanation: "Each lambda gets its own default, evaluated at creation. The late-binding cell is bypassed by an early-bound default."
      },
      support: {
        simpler: "Defaults are snapshots; closures are live references.",
        example: `def power(base, exp=2):
    return base ** exp   # exp was snapshotted at def time`,
        steps: "1. Change the lambda to lambda i=i: i.\n2. Run: [0, 1, 2]."
      },
      check: {
        exactOutput: "[0, 1, 2]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /lambda\s+i\s*=\s*i\s*:/, message: "Freeze the value with a default: lambda i=i: i." }
        ],
        sourceForbids: [],
        failure: "Three functions, three creation-time values: [0, 1, 2]."
      },
      explanation: "The default-argument trick is the canonical answer to loop capture: snapshot at creation, not at call."
    }),
    debug("debug-late-binding", "Three functions, one answer", {
      prompt: "This program should print [0, 1, 2], but it prints [2, 2, 2]. Every function closes over the same variable. Fix the capture so each function keeps its own value.",
      instructions: [
        "Ask what i equals after the loop finishes.",
        "The lambdas run after the loop - what do they see?",
        "Freeze each value at creation time with a default argument."
      ],
      starterCode: `funcs = [lambda: i for i in range(3)]

print([f() for f in funcs])`,
      expectedOutput: "[0, 1, 2]",
      expectedBehaviour: "Each function returns a different value, matching its creation index.",
      hints: [
        "All three lambdas share the loop variable i.",
        "They are called after the loop ends, when i is 2.",
        "lambda i=i: i snapshots i at creation time."
      ],
      solution: {
        code: `funcs = [lambda i=i: i for i in range(3)]

print([f() for f in funcs])`,
        explanation: "The single i cell now matters only during creation: each lambda's default is evaluated then, so each function carries its own 0, 1 or 2."
      },
      support: {
        simpler: "Late binding: closures look names up when called. Early binding: defaults are fixed when defined.",
        example: `adders = [lambda n, base=base: n + base for base in (10, 20)]
print([a(1) for a in adders])   # [11, 21]`,
        steps: "1. Change lambda: i to lambda i=i: i.\n2. Run: [0, 1, 2]."
      },
      check: {
        exactOutput: "[0, 1, 2]",
        sourceRequires: [
          { pattern: /lambda\s+i\s*=\s*i\s*:/, message: "Freeze i with a default argument: lambda i=i: i." }
        ],
        sourceForbids: [],
        failure: "Each function must keep the value it had when created: [0, 1, 2]."
      },
      explanation: "[2, 2, 2] is not a bug in Python - it is late binding. The fix is to bind early, on purpose."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Assigning to an enclosing variable without nonlocal - UnboundLocalError, because the assignment makes the name local.
- Building callbacks in a loop and expecting each to remember the current value - they all see the final one.
- Using global where nonlocal is meant; global reaches the module scope, not the enclosing function.
- Snapshotting everything with defaults when live shared state was the point.

**Summary**

- Name lookup is LEGB; assignment makes a name local for the entire function.
- nonlocal targets the enclosing scope for updates.
- Closures read at call time: late binding by default.
- Default arguments evaluate at creation time - the snapshot tool.
`),
    choice("review", "Lesson review", {
      prompt: "Why does [lambda: i for i in range(3)] produce three functions that all return 2?",
      options: [
        { value: "late", label: "They share one i cell, and by call time the loop has left i at 2", feedback: "Correct - late binding: the lookup happens when each function is called, long after the loop." },
        { value: "copy", label: "Python copies i into each lambda as 2 by an optimisation", feedback: "No copying happens - that is exactly what default arguments are for." },
        { value: "range", label: "range(3) yields 2 three times", feedback: "range yields 0, 1, 2 - the loop is fine; the capture is the issue." },
        { value: "lazy", label: "List comprehensions are lazy, so the lambdas see the last value", feedback: "The comprehension is eager; it is the closures that defer the lookup." }
      ],
      correct: "late",
      explanation: "One variable, three closures, all looked up after the loop - late binding is the mechanism, and defaults are the fix."
    })
  ],
  commonMistakes: [
    { mistake: "Assignment to an enclosing name without nonlocal", fix: "Declare nonlocal inside the inner function before the assignment." },
    { mistake: "Loop-created closures expecting per-iteration values", fix: "Freeze with a default argument: lambda i=i: i." },
    { mistake: "Using global for enclosing-function state", fix: "global reaches the module; nonlocal reaches the enclosing function." }
  ],
  summary: [
    "LEGB resolves reads; assignment makes a name function-local.",
    "nonlocal updates enclosing state.",
    "Closures bind names late, at call time.",
    "Default arguments bind values early, at creation time."
  ]
};