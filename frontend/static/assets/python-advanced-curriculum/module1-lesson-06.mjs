// Python Advanced - Module 1, Lesson 6: Module 1 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Runs on the existing Python runner once wired.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 1 Assessment",
  minutes: 30,
  objectives: [
    "Build a decorator that takes its own arguments.",
    "Combine keyword-only parameters with flexible signatures.",
    "Apply functools.partial correctly under pressure.",
    "Diagnose signature-freezing mistakes from their errors."
  ],
  prerequisites: [
    "Python Advanced Module 1 Lessons 1-5: decorators, advanced signatures, closures and late binding, functools, iterators and generators."
  ],
  steps: [
    read("brief", "What this assessment covers", `
Module 1 taught one theme from five angles: **functions are values you can shape**. Decorators wrap them, signatures flex them, closures carry private state, functools tools reshape them, and generators turn them into lazy producers.

This assessment mixes guided and independent work the way real code does. Three things to keep from the lessons:

- A decorator with arguments is three functions deep: the argument-keeper, the decorator, the wrapper - and \`functools.wraps\` still belongs on the wrapper.
- A bare \`*\` in a parameter list makes everything after it keyword-only; callers must name those arguments.
- \`partial(func, value)\` freezes by *position*; \`partial(func, arg=value)\` freezes by *name* - say which one you mean.

Work through the steps without looking back at the lessons first; the hints are there if you need them.
`),
    read("warmup", "Warm-up: read the shapes", `
Before writing anything, say what each of these does in one sentence:

\`\`\`python
@logged
def save(data): ...          # save = logged(save), once, at definition time

def report(width, *, scale=1): ...   # scale must be passed by keyword

double = partial(multiply, 2)        # multiply(2, ...) - first argument frozen
\`\`\`

If any of those three sentences did not come instantly, that is exactly which lesson to revisit after the assessment. The exercises below reuse all three shapes - decorators with configuration, keyword-only parameters, and partial - plus the closure state and generator laziness from lessons 3 and 5.
`),
    read("setup", "How to work through the exercises", `
Each code step stands alone - nothing depends on a previous step's code. The debug step shows a real error message; read it before changing anything, the way you would with production code.

One strategy note for the first exercise: when a decorator takes arguments, write it **inside-out**: the wrapper first (it does the real work), then the decorator function around it, then the outermost function that receives the configuration. Verify with the simplest possible program - two calls, one printed line each - before adding features.
`),
    code("guided-repeat", "A decorator with its own argument", {
      prompt: "Write a decorator factory repeat(times) whose decorated function runs times times, printing its result on every run. With @repeat(3) on cheer, the program prints go! three times.",
      instructions: [
        "Outer function repeat(times) receives the configuration.",
        "Middle function receives func; innermost wrapper(*args, **kwargs) loops times times, calling func and printing each result.",
        "Use functools.wraps on the wrapper and return the wrapper from each layer."
      ],
      starterCode: `import functools

def repeat(times):
    # 1) Decorator inside: takes func.
    #    2) Wrapper inside that: loops ` + "`" + `times` + "`" + ` times, printing func's result each run.
    #       3) Return the wrapper, then the decorator, then repeat's result.
    pass

@repeat(3)
def cheer(name):
    return name + "!"

cheer("go")`,
      expectedOutput: "go!\ngo!\ngo!",
      expectedBehaviour: "cheer runs three times; each run prints go!.",
      hints: [
        "Three levels: repeat(times) -> decorate(func) -> wrapper(*args, **kwargs).",
        "The wrapper loops: for _ in range(times): print(func(*args, **kwargs)).",
        "functools.wraps(func) goes on the wrapper; every layer returns what the next layer out expects."
      ],
      solution: {
        code: `import functools

def repeat(times):
    def decorate(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for _ in range(times):
                print(func(*args, **kwargs))
        return wrapper
    return decorate

@repeat(3)
def cheer(name):
    return name + "!"

cheer("go")`,
        explanation: "@repeat(3) calls repeat(3) first - the call is part of the decorator syntax - which returns decorate; decorate(cheer) returns the wrapper, and the wrapper holds times from the outermost closure."
      },
      support: {
        simpler: "A decorator with arguments is a function that returns a decorator.",
        example: `def twice(func):
    def wrapper():
        func(); func()
    return wrapper`,
        steps: "1. Write the three nested functions.\n2. Loop range(times) printing func's result.\n3. Run: go! three times."
      },
      check: {
        exactOutput: "go!\ngo!\ngo!",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /def\s+repeat\s*\(\s*\w+\s*\)/, message: "The outer function must receive the configuration: repeat(times)." },
          { pattern: /functools\.wraps/, message: "Keep the wrapper honest with functools.wraps(func)." },
          { pattern: /range\s*\(\s*\w+\s*\)/, message: "Loop the configured number of times with range(times)." }
        ],
        sourceForbids: [],
        failure: "cheer must run three times, printing go! on every run."
      },
      explanation: "Decorator factories are closures over configuration - the lesson-3 state machinery doing production work."
    }),
    code("independent-describe", "A flexible, self-describing signature", {
      prompt: "Write describe(*values, sep=\", \") that returns the values joined by sep, and make sep keyword-only. The program prints 1, 2, 3.",
      instructions: [
        "Collect the positional values with *values.",
        "sep after the star: keyword-only, default \", \".",
        "Return sep.join(str(v) for v in values)."
      ],
      starterCode: `def describe(values, sep):
    # 1) values should gather every positional argument.
    # 2) sep should be keyword-only with default ", ".
    # 3) Return the joined text.
    pass

print(describe(1, 2, 3))`,
      expectedOutput: "1, 2, 3",
      expectedBehaviour: "describe(1, 2, 3) gathers the values and joins them with the default separator.",
      hints: [
        "Signature: def describe(*values, sep=\", \"):",
        "Join needs strings: str(v) for v in values.",
        "Return the joined string; do not print inside."
      ],
      solution: {
        code: `def describe(*values, sep=", "):
    return sep.join(str(v) for v in values)

print(describe(1, 2, 3))`,
        explanation: "*values gathers, and after the star sep can only be passed by name. The generator expression feeds join lazily - lesson 5 in three words."
      },
      support: {
        simpler: "Gather positionals with *, then a keyword-only separator.",
        example: `def tag(name, *, closing=False):
    return f"</{name}>" if closing else f"<{name}>"`,
        steps: "1. Fix the signature.\n2. Join the stringified values.\n3. Run: 1, 2, 3."
      },
      check: {
        exactOutput: "1, 2, 3",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /def\s+describe\s*\(\s*\*\s*\w+\s*,\s*sep\s*=\s*"\s*,\s*"\s*\)/, message: "Use def describe(*values, sep=\", \")." },
          { pattern: /\.join\s*\(/, message: "Join the stringified values." }
        ],
        sourceForbids: [],
        failure: "describe must gather positionals and join with \", \": 1, 2, 3."
      },
      explanation: "Gathering plus one keyword-only option is the signature shape behind print, pandas and half of the standard library."
    }),
    debug("debug-partial-position", "The partial that froze the wrong slot", {
      prompt: "parse should print 5, but it crashes: int() can't convert non-string with explicit base. The partial froze 2 into the wrong argument. Fix it by freezing base by keyword.",
      instructions: [
        "Read the error: int received a number and a base - the arguments are swapped.",
        "partial(int, 2) freezes 2 as the value to convert, not the base.",
        "Freeze by keyword: partial(int, base=2)."
      ],
      starterCode: `from functools import partial

parse = partial(int, 2)

print(parse("101"))`,
      expectedOutput: "5",
      expectedBehaviour: "parse converts binary strings: parse(\"101\") is 5.",
      hints: [
        "int(value, base) takes the value first - so the frozen 2 became the value.",
        "Then \"101\" landed in the base slot: a non-string base.",
        "partial(int, base=2) names the argument you meant."
      ],
      solution: {
        code: `from functools import partial

parse = partial(int, base=2)

print(parse("101"))`,
        explanation: "Positional freezing binds the first parameter; keyword freezing binds the one you name. When a call has more than one parameter, name what you freeze."
      },
      support: {
        simpler: "partial(func, x) fills the first empty slot; partial(func, name=x) fills the named slot.",
        example: `def power(base, exponent):
    return base ** exponent
cube = partial(power, exponent=3)
print(cube(2))   # 8`,
        steps: "1. Change partial(int, 2) to partial(int, base=2).\n2. Run: 5."
      },
      check: {
        exactOutput: "5",
        sourceRequires: [
          { pattern: /partial\s*\(\s*int\s*,\s*base\s*=\s*2\s*\)/, message: "Freeze the base by keyword: partial(int, base=2)." }
        ],
        sourceForbids: [
          { pattern: /partial\s*\(\s*int\s*,\s*2\s*\)/, message: "Positional freezing binds the value slot, not base - use base=2." }
        ],
        failure: "parse must convert binary strings: 5."
      },
      explanation: "The error message named the mismatch (a base that is not an int in the right slot); the fix is to freeze arguments by name."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Writing a decorator factory that forgets one of its three return statements - each layer must hand back the next one out.
- Calling a keyword-only parameter positionally, or freezing the wrong positional with partial.
- Loop-capture bugs in generated callbacks (the lesson-3 default-argument fix).
- Building lists where a generator pipeline would hold one item at a time.

**Summary**

- Decorators with arguments = three nested functions, outermost holding the configuration.
- \`*values\` gathers; after the star everything is keyword-only.
- partial freezes; keywords say what.
- Generators keep pipelines lazy; islice bounds infinite sources.

**Module 1 in one line:** functions are values - pass them, wrap them, configure them, remember state in them, and produce data lazily with them.
`),
    choice("review", "Lesson review", {
      prompt: "@repeat(3) sits above def cheer(name). Which call happens first when the module loads?",
      options: [
        { value: "factory", label: "repeat(3) - the parentheses call the factory, which returns the decorator", feedback: "Correct - the call in @repeat(3) runs immediately and its result decorates cheer." },
        { value: "deco", label: "decorate(cheer) - the decorator always runs first", feedback: "It runs second: only after repeat(3) returns the decorator does that decorator receive cheer." },
        { value: "wrapper", label: "wrapper('go') - decorated calls run at import", feedback: "The wrapper runs when cheer is called, not at definition time." },
        { value: "none", label: "Nothing runs until cheer(\"go\")", feedback: "Definition-time decoration is real: repeat(3) and the decorator call both happen at the def line." }
      ],
      correct: "factory",
      explanation: "With arguments, the decorator syntax is a call: @repeat(3) evaluates repeat(3) first, then applies what it returned."
    })
  ],
  commonMistakes: [
    { mistake: "Decorator factory missing a return layer", fix: "Each of the three functions must return the next: factory -> decorator -> wrapper." },
    { mistake: "partial freezing positions by accident", fix: "Freeze by keyword (base=2) whenever the function has more than one parameter." },
    { mistake: "Keyword-only parameters called positionally", fix: "Name them at the call site - the bare * is the contract." }
  ],
  summary: [
    "Decorator factories configure closures around wrappers.",
    "Flexible signatures gather positionals and force named options.",
    "partial freezes arguments; keywords name the slot.",
    "Module 1's theme: functions are values you can shape."
  ]
};