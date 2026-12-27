// Python Intermediate - Module 1, Lesson 2: Flexible Signatures
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Flexible Signatures",
  minutes: 28,
  objectives: [
    "Use default values and keyword arguments correctly.",
    "Collect extra positional arguments with *args.",
    "Collect extra keyword arguments with **kwargs.",
    "Explain the mutable default argument trap and how to avoid it."
  ],
  prerequisites: [
    "Module 1 Lesson 1: functions are values and can be passed around."
  ],
  steps: [
    read("hook", "A form with optional fields", `
Think of a sign-up form. Name is required. A phone number is optional. Some forms ask for extra details that were not planned when the form was designed.

A well-written function behaves like that form: the caller must provide the essentials, may provide optional details by name, and the function can still accept extras it did not anticipate. Python gives you exactly those three tools: default values, \`*args\` and \`**kwargs\`.
`),
    read("what", "Defaults and keyword arguments", `
A default value makes a parameter optional:

\`\`\`python
def greet(name, greeting="Hello"):
    return f"{greeting}, {name}!"

print(greet("Ada"))                  # Hello, Ada!
print(greet("Ada", greeting="Hi"))   # Hi, Ada!
\`\`\`

Arguments can be given by position or by name (**keyword arguments**). A rule follows from readability: once you name one argument, the rest after it must be named too.

\`\`\`python
greet(name="Ada", "Hi")   # SyntaxError: positional argument follows keyword argument
\`\`\`

Defaults are evaluated **once**, when the function is defined - not on every call. That detail matters for the next step.
`),
    read("args", "*args: extra positional arguments", `
\`*args\` collects any extra positional arguments into a tuple:

\`\`\`python
def total(*prices):
    return sum(prices)

print(total(10, 20, 30))     # 60
print(total())              # 0
values = [1, 2, 3]
print(total(*values))       # 6 - unpack a list into arguments
\`\`\`

The star does two jobs: in a definition it **collects**, and in a call it **unpacks**. The name args is only a convention - \`*prices\` works the same - but following the convention keeps code familiar.
`),
    read("kwargs", "**kwargs: extra keyword arguments", `
\`**kwargs\` collects extra named arguments into a dictionary:

\`\`\`python
def describe(**fields):
    return ", ".join(f"{key}={value}" for key, value in fields.items())

print(describe(color="red", size="M"))   # color=red, size=M
options = {"color": "blue"}
print(describe(**options))              # color=blue
\`\`\`

The full parameter order is: required, defaults, \`*args\`, keyword-only, \`**kwargs\`:

\`\`\`python
def report(title, pages=1, *sections, footer="end", **meta):
    ...
\`\`\`

Anything after \`*args\` can only be passed by keyword. Use this power sparingly: a signature that accepts everything is hard to read.
`),
    read("mutable", "The mutable default trap", `
Default values are created once and shared across calls. With a mutable default, every call appends to the same object:

\`\`\`python
def add_item(item, items=[]):
    items.append(item)
    return items

print(add_item("a"))    # ['a']
print(add_item("b"))    # ['a', 'b'] - not ['b']!
\`\`\`

The fix is the standard \`None\` sentinel: create a fresh list inside the function when nothing was passed.

\`\`\`python
def add_item(item, items=None):
    if items is None:
        items = []
    items.append(item)
    return items
\`\`\`
`),
    code("guided-average", "Average any number of values", {
      prompt: "Complete average(*numbers) so it returns the average of the values. With no values it must return 0 instead of dividing by zero.",
      instructions: [
        "Guard the empty case first: if there are no numbers, return 0.",
        "The average is the sum divided by the count.",
        "Do not hard-code the count: use len(numbers)."
      ],
      starterCode: `def average(*numbers):
    # Return the average, or 0 when no numbers were given.
    pass

print(average(10, 20, 30))`,
      expectedOutput: "20.0",
      expectedBehaviour: "average(10, 20, 30) prints 20.0, and average() would print 0.",
      hints: [
        "*numbers is a tuple, so sum(numbers) and len(numbers) both work.",
        "Check the empty case before dividing: if not numbers: return 0.",
        "Return sum(numbers) / len(numbers)."
      ],
      solution: {
        code: `def average(*numbers):
    if not numbers:
        return 0
    return sum(numbers) / len(numbers)

print(average(10, 20, 30))`,
        explanation: "sum and len work on the tuple that *numbers collected. The guard avoids a ZeroDivisionError when the caller passes nothing."
      },
      support: {
        simpler: "Inside the function, numbers is just a tuple like (10, 20, 30).",
        example: `def biggest(*values):
    return max(values)

print(biggest(4, 9, 2))   # 9`,
        steps: "1. Write if not numbers: return 0.\n2. Return sum(numbers) / len(numbers).\n3. Run and compare with 20.0."
      },
      check: {
        exactOutput: "20.0",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /def\s+average\s*\(\s*\*/, message: "Keep the *numbers parameter." },
          { pattern: /len\s*\(\s*numbers\s*\)/, message: "Divide by the actual count: len(numbers)." }
        ],
        sourceForbids: [],
        failure: "average(10, 20, 30) should print 20.0, and the function needs the empty guard."
      },
      explanation: "Variable arguments turn a fixed signature into a reusable one, and the guard keeps it correct for zero values."
    }),
    code("independent-config", "Merge keyword overrides", {
      prompt: "Complete make_config(**overrides): start from defaults and let the keyword arguments replace or extend it. Print the resulting dictionary.",
      instructions: [
        "Make a new dictionary instead of changing defaults.",
        "Dictionary unpacking merges: {**defaults, **overrides}.",
        "Return the merged dictionary."
      ],
      starterCode: `def make_config(**overrides):
    defaults = {"theme": "light", "font_size": 14}
    # Merge overrides on top of a copy of defaults.
    ...

print(make_config(theme="dark"))
print(make_config(font_size=18, language="en"))`,
      expectedOutput: "{'theme': 'dark', 'font_size': 14}\n{'theme': 'light', 'font_size': 18, 'language': 'en'}",
      expectedBehaviour: "Overrides replace matching keys and add new ones, while defaults stay untouched between calls.",
      hints: [
        "overrides is an ordinary dictionary of the named arguments.",
        "{**defaults, **overrides} creates one merged dictionary.",
        "New keys from overrides are appended after the default keys."
      ],
      solution: {
        code: `def make_config(**overrides):
    defaults = {"theme": "light", "font_size": 14}
    config = {**defaults, **overrides}
    return config

print(make_config(theme="dark"))
print(make_config(font_size=18, language="en"))`,
        explanation: "Each call builds a fresh dictionary, so one call can never leak into the next - the opposite of the mutable default trap."
      },
      support: {
        simpler: "**overrides is a dict. Merging two dicts: the later one wins on equal keys.",
        example: `base = {"a": 1, "b": 2}
extra = {"b": 20, "c": 30}
print({**base, **extra})   # {'a': 1, 'b': 20, 'c': 30}`,
        steps: "1. Write config = {**defaults, **overrides}.\n2. Return config.\n3. Check the two printed lines."
      },
      check: {
        exactOutput: "{'theme': 'dark', 'font_size': 14}\n{'theme': 'light', 'font_size': 18, 'language': 'en'}",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /\*\*\s*defaults/, message: "Merge defaults into the result." },
          { pattern: /\*\*\s*overrides/, message: "Merge overrides into the result." }
        ],
        sourceForbids: [
          { pattern: /defaults\s*\[\s*['\"]theme['\"]\s*\]\s*=\s*['\"]dark['\"]/, message: "Do not change defaults in place - merge into a new dictionary." }
        ],
        failure: "Print exactly two lines: the merged dict for each call, with overrides winning."
      },
      explanation: "**kwargs plus dict unpacking is the standard way to build configuration layers."
    }),
    debug("debug-mutable-default", "One list shared by every call", {
      prompt: "Each call should return its own list, but the calls share one list. Fix the function so it prints ['a'], then ['b'], then ['c'].",
      instructions: [
        "Run the program and compare the three printed lines.",
        "Find why earlier items appear again.",
        "Keep the optional parameter - do not remove items."
      ],
      starterCode: `def add_item(item, items=[]):
    items.append(item)
    return items

print(add_item("a"))
print(add_item("b"))
print(add_item("c"))`,
      expectedOutput: "['a']\n['b']\n['c']",
      expectedBehaviour: "Every call starts from an empty list unless the caller passes one.",
      hints: [
        "The default list is created once, at definition time.",
        "Use None as the default and create the list inside the function.",
        "if items is None: items = []"
      ],
      solution: {
        code: `def add_item(item, items=None):
    if items is None:
        items = []
    items.append(item)
    return items

print(add_item("a"))
print(add_item("b"))
print(add_item("c"))`,
        explanation: "None is immutable, so it is safe as a default. A new list is created on each call that does not pass one."
      },
      support: {
        simpler: "A default value is evaluated once. A list default is therefore the same list on every call.",
        steps: "1. Change items=[] to items=None.\n2. Add the guard that creates a new list.\n3. Run again."
      },
      check: {
        exactOutput: "['a']\n['b']\n['c']",
        sourceRequires: [
          { pattern: /items\s+is\s+None/, message: "Create the list only when nothing was passed." }
        ],
        sourceForbids: [
          { pattern: /items\s*=\s*\[\s*\]\s*\)/, message: "Do not keep the mutable default [] in the signature." }
        ],
        failure: "Expected three lines: ['a'], ['b'], ['c']."
      },
      explanation: "The None sentinel is the standard fix for shared mutable defaults."
    }),
    choice("check", "Quick check", {
      prompt: "What does *args collect inside a function?",
      options: [
        { value: "tuple", label: "Extra positional arguments, as a tuple.", feedback: "Correct - and in a call, * unpacks a sequence into arguments." },
        { value: "list", label: "Extra positional arguments, as a list.", feedback: "It is a tuple: fixed, ordered and indexable." },
        { value: "dict", label: "Extra keyword arguments, as a dictionary.", feedback: "That is **kwargs." },
        { value: "all", label: "Every argument, positional and named.", feedback: "*args only collects positional extras; named extras go to **kwargs." }
      ],
      correct: "tuple",
      explanation: "*args collects extra positional arguments into a tuple; **kwargs collects extra keyword arguments into a dictionary."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Using a mutable default: \`def f(items=[])\`. Use \`None\` and create the value inside.
- Putting a positional argument after a named one.
- Believing \`*args\` collects named arguments - it collects positional ones.

**Summary**

- Defaults make parameters optional; keyword arguments name them.
- \`*args\` collects positional extras into a tuple; \`**kwargs\` collects named extras into a dict.
- In a call, \`*\` and \`**\` unpack a sequence or dictionary into arguments.
- Defaults are evaluated once - never use a mutable default.
`),
    choice("review", "Lesson review", {
      prompt: "What is printed?\n\ndef f(value, items=[]):\n    items.append(value)\n    return items\n\nprint(f(1))\nprint(f(2))",
      options: [
        { value: "shared", label: "[1] then [1, 2]", feedback: "Correct - both calls share the same default list." },
        { value: "fresh", label: "[1] then [2]", feedback: "That would need items=None with a fresh list per call." },
        { value: "error", label: "An error, because 2 is not a list.", feedback: "2 is appended to the shared list - no error." },
        { value: "tuple", label: "(1,) then (2,)", feedback: "items is a list, and both calls share it." }
      ],
      correct: "shared",
      explanation: "The default list is created once, so the second call sees the first call's item."
    })
  ],
  commonMistakes: [
    { mistake: "def f(items=[])", fix: "Use items=None and create a new list inside the function." },
    { mistake: "greet(name='Ada', 'Hi')", fix: "Positional arguments must come before keyword arguments." },
    { mistake: "Expecting *args to hold named arguments", fix: "Named extras go to **kwargs; *args is a tuple of positional extras." }
  ],
  summary: [
    "Defaults make parameters optional and keyword arguments name them.",
    "*args collects extra positional arguments; **kwargs collects extra named ones.",
    "In a call, * and ** unpack sequence and dictionary values.",
    "Default values are created once - avoid mutable defaults."
  ]
};
