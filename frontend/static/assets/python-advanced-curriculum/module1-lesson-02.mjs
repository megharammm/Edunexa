// Python Advanced - Module 1, Lesson 2: Advanced Signatures
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Runs on the existing Python runner once wired.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Advanced Signatures",
  minutes: 25,
  objectives: [
    "Gather extra positional arguments with *args.",
    "Gather extra keyword arguments with **kwargs.",
    "Define keyword-only parameters after *.",
    "Forward a full signature with *args, **kwargs."
  ],
  prerequisites: [
    "Python Intermediate: default arguments, *args and **kwargs basics.",
    "Python Advanced Module 1 Lesson 1: decorators and wrappers."
  ],
  steps: [
    read("hook", "A signature is a contract you can widen on purpose", `
Decorators last lesson needed wrappers that accept *anything* - that was a preview of today's tools. A function signature decides what callers may write, and Python gives you three dials:

\`\`\`python
def f(required, *args, keyword_only=True, **kwargs): ...
\`\`\`

- \`required\` - an ordinary positional-or-keyword parameter.
- \`*args\` - collects every extra positional argument into a tuple.
- \`keyword_only=True\` - after a \`*\`, parameters must be passed by name.
- \`**kwargs\` - collects every extra keyword argument into a dict.

Same family, opposite direction for unpacking: \`f(*list)\` spreads a sequence into positional arguments and \`f(**dict)\` spreads a dict into keyword arguments. Gather and spread are one feature seen from two sides.
`),
    read("what", "Keyword-only parameters after the star", `
A bare \`*\` in the parameter list draws a line: everything after it is **keyword-only** - callers must name it:

\`\`\`python
def connect(host, *, timeout=5, retries=1):
    return f"{host} timeout={timeout} retries={retries}"

connect("db.local", timeout=2)     # fine
connect("db.local", 2)             # TypeError: takes 1 positional argument
\`\`\`

Keyword-only parameters cost a little typing and buy a lot of clarity: calls say what they mean (\`timeout=2\` instead of a mystery second number), and the parameter list can be reordered or extended without breaking call sites.

Python 3.8 added the mirror image - positional-only parameters after a \`/\`:

\`\`\`python
def trim(text, chars, /):
    ...
\`\`\`

Here \`text\` and \`chars\` cannot be passed by name. The stdlib uses this to free up those names (\`str.split\` has a positional-only separator exactly so \`split(text=...)\` stays impossible).
`),
    read("forward", "Gathering and forwarding", `
The pattern that powers wrappers - collect everything, pass everything on:

\`\`\`python
def logged(func):
    def wrapper(*args, **kwargs):
        print("calling", func.__name__)
        return func(*args, **kwargs)
    return wrapper
\`\`\`

Gathering and spreading are inverse operations: \`*args\` in the def collects, \`*args\` in the call spreads. Miss the \`*\` at the call and you pass the whole tuple as a single argument - today's debugging step.

A discipline for readable signatures, in order of preference: named parameters first (clear at every call site), then keyword-only flags, and \`*args\`/\`**kwargs\` only when the function genuinely accepts anything - a plugin hook, a wrapper, a proxy. A catch-all signature is an admission that the contract is vague.
`),
    code("guided-profile", "A keyword-only option", {
      prompt: "Complete profile so name is a normal parameter and age must be passed by keyword. The program prints Ada: 36.",
      instructions: [
        "Put a bare * between name and age.",
        "Give age the default None.",
        "Return the string f\"{name}: {age}\"."
      ],
      starterCode: `def profile(name, age):
    # Make age keyword-only, then return the formatted string.
    return f"{name}: {age}"

print(profile("Ada", age=36))`,
      expectedOutput: "Ada: 36",
      expectedBehaviour: "profile accepts name positionally and age by keyword only.",
      hints: [
        "The bare * goes in the parameter list: def profile(name, *, age=None):",
        "age keeps its default None.",
        "The f-string already works; only the signature changes."
      ],
      solution: {
        code: `def profile(name, *, age=None):
    return f"{name}: {age}"

print(profile("Ada", age=36))`,
        explanation: "After a bare *, every parameter is keyword-only. The call must say age=36 - which is exactly what makes such calls readable."
      },
      support: {
        simpler: "A bare * in the parameter list means: name your arguments from here on.",
        example: `def set_volume(value, *, mute=False):
    ...`,
        steps: "1. Change the signature to def profile(name, *, age=None).\n2. Run.\n3. The console shows Ada: 36."
      },
      check: {
        exactOutput: "Ada: 36",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /def\s+profile\s*\(\s*\w+\s*,\s*\*/, message: "Put a bare * after name so age becomes keyword-only." },
          { pattern: /age\s*=\s*None/, message: "Keep the default: age=None." }
        ],
        sourceForbids: [],
        failure: "age must be keyword-only with default None; the output is Ada: 36."
      },
      explanation: "The bare * is pure interface design: it constrains callers without changing behaviour."
    }),
    code("independent-tally", "Gather extra arguments", {
      prompt: "Write tally so it accepts any number of positional numbers plus a keyword-only start, and returns the total. The program prints 16.",
      instructions: [
        "Collect extra positional arguments as *numbers.",
        "Make start keyword-only with default 0.",
        "Add every number to start and return the total."
      ],
      starterCode: `def tally(numbers, start):
    # 1) numbers should gather every positional argument.
    # 2) start should be keyword-only with default 0.
    total = start
    for n in numbers:
        total += n
    return total

print(tally(1, 2, 3, start=10))`,
      expectedOutput: "16",
      expectedBehaviour: "tally(1, 2, 3, start=10) gathers 1, 2, 3 and returns 10+1+2+3 = 16.",
      hints: [
        "Change the first parameter to *numbers.",
        "Then start is automatically keyword-only: def tally(*numbers, start=0):",
        "The loop body already works."
      ],
      solution: {
        code: `def tally(*numbers, start=0):
    total = start
    for n in numbers:
        total += n
    return total

print(tally(1, 2, 3, start=10))`,
        explanation: "After *numbers, start can only be passed by name. The tuple gathers 1, 2, 3; the sum is 16."
      },
      support: {
        simpler: "*name in a def collects extra positional arguments into a tuple.",
        example: `def add_all(*values):
    return sum(values)`,
        steps: "1. Change the signature to def tally(*numbers, start=0).\n2. Run.\n3. The console shows 16."
      },
      check: {
        exactOutput: "16",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /def\s+tally\s*\(\s*\*\s*\w+\s*,\s*start\s*=\s*0\s*\)/, message: "Use *numbers and a keyword-only start=0." },
          { pattern: /return\s+total/, message: "Return the accumulated total." }
        ],
        sourceForbids: [],
        failure: "tally must gather positional numbers and accept keyword-only start; the output is 16."
      },
      explanation: "*args plus a keyword-only flag is the standard shape for 'any quantity of data, optional configuration'."
    }),
    debug("debug-forward", "Forward the whole contract", {
      prompt: "wrapped should pass its keyword arguments on to original, but it crashes. Fix the forwarding call - one missing operator.",
      instructions: [
        "Read the TypeError: original() takes 0 positional arguments.",
        "Ask what wrapped actually passed: one dict, or keyword arguments?",
        "Add the missing ** at the call."
      ],
      starterCode: `def original(**options):
    return ", ".join(f"{key}={value}" for key, value in options.items())

def wrapped(**kwargs):
    return original(kwargs)

print(wrapped(mode="fast"))`,
      expectedOutput: "mode=fast",
      expectedBehaviour: "wrapped forwards its keyword arguments so original sees mode=fast.",
      hints: [
        "kwargs inside wrapped is a plain dict.",
        "Passing original(kwargs) hands over ONE positional argument - the dict itself.",
        "original(**kwargs) spreads the dict back into keyword arguments."
      ],
      solution: {
        code: `def original(**options):
    return ", ".join(f"{key}={value}" for key, value in options.items())

def wrapped(**kwargs):
    return original(**kwargs)

print(wrapped(mode="fast"))`,
        explanation: "** at the call site unpacks the dict into keyword arguments, matching what original expects to gather. One character turns a dict into a contract."
      },
      support: {
        simpler: "Gather with **name in a def; spread with **name at a call.",
        example: `def inner(a, b):
    return a + b

opts = {"a": 1, "b": 2}
print(inner(**opts))   # 3`,
        steps: "1. Find original(kwargs).\n2. Change it to original(**kwargs).\n3. Run: the console shows mode=fast."
      },
      check: {
        exactOutput: "mode=fast",
        sourceRequires: [
          { pattern: /original\s*\(\s*\*\*\s*kwargs\s*\)/, message: "Forward with original(**kwargs), not original(kwargs)." }
        ],
        sourceForbids: [],
        failure: "The forwarded keywords must arrive as keywords; the output is mode=fast."
      },
      explanation: "Forgetting ** when forwarding passes the container as one object - the most common wrapper bug after missing returns."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Passing a keyword-only parameter positionally - TypeError: takes N positional arguments.
- Forwarding with \`func(kwargs)\` instead of \`func(**kwargs)\` - the whole dict becomes one positional argument.
- Reaching for \`*args\`/\`**kwargs\` when two named parameters would state the contract better.
- Forgetting that after \`*\` in a def, every following parameter needs a default or must always be passed by keyword.

**Summary**

- \`*args\` gathers extra positionals into a tuple; \`**kwargs\` gathers extra keywords into a dict.
- A bare \`*\` makes following parameters keyword-only; \`/\` makes earlier ones positional-only.
- Spreading at the call site (\`f(*seq)\`, \`f(**d)\`) is the inverse of gathering.
- Wrappers gather and spread the full contract.
`),
    choice("review", "Lesson review", {
      prompt: "Given def report(width, *, scale=1):, which call is valid?",
      options: [
        { value: "kw", label: "report(10, scale=2)", feedback: "Correct - width is positional-or-keyword, scale must be named." },
        { value: "pos", label: "report(10, 2)", feedback: "scale is keyword-only; a second positional argument raises a TypeError." },
        { value: "both", label: "report(scale=2)", feedback: "width has no default, so the call is missing a required argument." },
        { value: "star", label: "report(*, 10, scale=2)", feedback: "A bare * is parameter-list syntax, not something you pass at a call." }
      ],
      correct: "kw",
      explanation: "Everything after a bare * in the def must be passed by keyword at every call site."
    })
  ],
  commonMistakes: [
    { mistake: "Calling a keyword-only parameter positionally", fix: "Name it at the call site; the * in the def is the contract." },
    { mistake: "Forwarding kwargs without **", fix: "Write func(**kwargs) so the dict spreads into keyword arguments." },
    { mistake: "Catch-all signatures by habit", fix: "Prefer named parameters; reserve *args/**kwargs for genuine variety." }
  ],
  summary: [
    "*args gathers positionals; **kwargs gathers keywords.",
    "A bare * makes the following parameters keyword-only.",
    "Spreading at calls is the inverse of gathering at definitions.",
    "Wrappers forward the whole contract with func(*args, **kwargs)."
  ]
};