// Python Intermediate - Module 1, Lesson 4: Decorators
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Decorators",
  minutes: 30,
  objectives: [
    "Explain a decorator as a function that wraps another function.",
    "Apply the @ syntax and read it as reassignment.",
    "Write a decorator that forwards arguments and returns the original result.",
    "Diagnose the classic mistakes: dropping the result and breaking arguments."
  ],
  prerequisites: [
    "Module 1 Lesson 1: closures and returning functions.",
    "Module 1 Lesson 2: *args and **kwargs."
  ],
  steps: [
    read("hook", "Wrapping a gift", `
A gift wrapper takes a present, adds paper and a ribbon, and hands back something that still contains the present. The present itself is unchanged.

A decorator does that for functions: it takes a function, wraps it with extra behaviour, and returns the wrapped version. The original function stays intact inside.
`),
    read("what", "A decorator is a function that takes a function", `
You already have every ingredient - a function that accepts a function and returns a new one:

\`\`\`python
def announce(function):
    def wrapper():
        print("Before the call")
        result = function()
        print("After the call")
        return result
    return wrapper

def say_hi():
    print("Hi!")

say_hi = announce(say_hi)   # replace say_hi with the wrapped version
say_hi()
\`\`\`

Output:

\`\`\`output
Before the call
Hi!
After the call
\`\`\`

The wrapper adds behaviour around the call without editing \`say_hi\`.
`),
    read("syntax", "The @ syntax is just reassignment", `
Python provides shorthand for the pattern above:

\`\`\`python
@announce
def say_hi():
    print("Hi!")
\`\`\`

The line \`@announce\` means exactly \`say_hi = announce(say_hi)\`: decorate first, then bind the name to the result. That is all the \`@\` does - there is no hidden magic.
`),
    read("wrapper", "A wrapper that respects its function", `
A real wrapper must accept whatever the wrapped function accepts, and return whatever it returns. That needs \`*args\` and \`**kwargs\`:

\`\`\`python
from functools import wraps

def announce(function):
    @wraps(function)
    def wrapper(*args, **kwargs):
        print(f"Calling {function.__name__}")
        result = function(*args, **kwargs)
        print("Done")
        return result
    return wrapper
\`\`\`

\`@wraps(function)\` copies the wrapped function's name and docstring onto the wrapper, so debugging and tooling still see the real name. Without it, \`add.__name__\` would be \`wrapper\`.

Stacked decorators apply bottom-up: the one closest to \`def\` runs first.
`),
    code("guided-uppercase", "A decorator that changes the result", {
      prompt: "Complete uppercase_result so the decorated function's return value is converted to uppercase before it is returned.",
      instructions: [
        "wrapper receives the arguments: *args, **kwargs.",
        "Call function with those arguments and store the result.",
        "Return the uppercased result."
      ],
      starterCode: `def uppercase_result(function):
    def wrapper(*args, **kwargs):
        # Call function, then uppercase what it returned.
        pass
    return wrapper

@uppercase_result
def greet(name):
    return f"hello {name}"

print(greet("ada"))`,
      expectedOutput: "HELLO ADA",
      expectedBehaviour: "greet returns 'hello ada', and the decorator turns it into 'HELLO ADA' before printing.",
      hints: [
        "result = function(*args, **kwargs)",
        "return result.upper()",
        "Do not forget to return wrapper at the end of the decorator."
      ],
      solution: {
        code: `def uppercase_result(function):
    def wrapper(*args, **kwargs):
        result = function(*args, **kwargs)
        return result.upper()
    return wrapper

@uppercase_result
def greet(name):
    return f"hello {name}"

print(greet("ada"))`,
        explanation: "The wrapper calls the original with the same arguments, transforms its return value, and passes it back to the caller."
      },
      support: {
        simpler: "The wrapper is the new greet. It calls the old greet inside, then changes what comes out.",
        example: `def excited(function):
    def wrapper(*args):
        return function(*args) + "!"
    return wrapper

@excited
def name():
    return "Ada"

print(name())   # Ada!`,
        steps: "1. Store the call: result = function(*args, **kwargs).\n2. Return result.upper().\n3. Run and check HELLO ADA."
      },
      check: {
        exactOutput: "HELLO ADA",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /\*args/, message: "Forward positional arguments with *args." },
          { pattern: /\*\*kwargs/, message: "Forward keyword arguments with **kwargs." },
          { pattern: /return\s+result\.upper\(\)/, message: "Return the uppercased result." }
        ],
        sourceForbids: [],
        failure: "Expected HELLO ADA - the decorator must uppercase the returned value."
      },
      explanation: "A decorator that transforms a result stays generic when it forwards the arguments untouched."
    }),
    code("independent-repeat", "A decorator that repeats a call", {
      prompt: "Complete repeat_twice so the decorated function runs twice and the decorator returns the second result.",
      instructions: [
        "Call function twice with the same arguments.",
        "Keep the second result.",
        "Return it so print(cheer(...)) shows the value."
      ],
      starterCode: `def repeat_twice(function):
    def wrapper(*args, **kwargs):
        # Call function twice, keep the second result.
        pass
    return wrapper

@repeat_twice
def cheer(team):
    print(f"Go {team}!")
    return team.upper()

print(cheer("python"))`,
      expectedOutput: "Go python!\nGo python!\nPYTHON",
      expectedBehaviour: "The side effect prints twice and only the second return value is printed by the final print.",
      hints: [
        "first = function(*args, **kwargs)",
        "second = function(*args, **kwargs)",
        "return second"
      ],
      solution: {
        code: `def repeat_twice(function):
    def wrapper(*args, **kwargs):
        function(*args, **kwargs)
        return function(*args, **kwargs)
    return wrapper

@repeat_twice
def cheer(team):
    print(f"Go {team}!")
    return team.upper()

print(cheer("python"))`,
        explanation: "The first call's return value is discarded on purpose; the second one is returned to the caller."
      },
      support: {
        simpler: "A wrapper can call the original any number of times. Return decides which result the caller sees.",
        steps: "1. Call function once (ignore the result).\n2. Return function(*args, **kwargs).\n3. Check the three printed lines."
      },
      check: {
        exactOutput: "Go python!\nGo python!\nPYTHON",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /def\s+repeat_twice/, message: "Keep the decorator definition." },
          { pattern: /return\s+function\s*\(/, message: "Return the second call's result." }
        ],
        sourceForbids: [],
        failure: "Expected two 'Go python!' lines followed by PYTHON."
      },
      explanation: "Returning inside the wrapper decides what the decorated call evaluates to."
    }),
    debug("debug-lost-result", "The decorator that swallowed the result", {
      prompt: "add(2, 3) should print 5, but the program prints None. Fix the decorator without removing the log line.",
      instructions: [
        "Read the output: the log line appears, then None.",
        "The wrapper calls the function but does not hand its result back.",
        "Change one line."
      ],
      starterCode: `def logged(function):
    def wrapper(*args, **kwargs):
        print("calling", function.__name__)
        function(*args, **kwargs)
    return wrapper

@logged
def add(a, b):
    return a + b

print(add(2, 3))`,
      expectedOutput: "calling add\n5",
      expectedBehaviour: "The log line stays and the sum is printed.",
      hints: [
        "The decorated add is the wrapper.",
        "The wrapper's last expression is discarded unless it is returned.",
        "Write return in front of the call."
      ],
      solution: {
        code: `def logged(function):
    def wrapper(*args, **kwargs):
        print("calling", function.__name__)
        return function(*args, **kwargs)
    return wrapper

@logged
def add(a, b):
    return a + b

print(add(2, 3))`,
        explanation: "Without return, the wrapper returns None, so the decorated function's value is lost."
      },
      support: {
        simpler: "A function returns None when it has no return statement - the wrapper did the work but kept the result.",
        steps: "1. Find the call inside wrapper.\n2. Add return before it.\n3. Run again: calling add, then 5."
      },
      check: {
        exactOutput: "calling add\n5",
        sourceRequires: [
          { pattern: /return\s+function\s*\(/, message: "Return the wrapped function's result." }
        ],
        sourceForbids: [],
        failure: "Expected 'calling add' followed by 5."
      },
      explanation: "Decorators must forward the return value, or every decorated function silently becomes None."
    }),
    choice("check", "Quick check", {
      prompt: "What does @logged above a def do?",
      options: [
        { value: "reassign", label: "It replaces the function's name with logged(function).", feedback: "Correct - the @ line is exactly name = logged(name)." },
        { value: "call", label: "It calls logged() immediately and prints its result.", feedback: "It binds the wrapper to the name; the call happens when the name is called." },
        { value: "copy", label: "It copies the function into logged without running it.", feedback: "logged receives the function and returns a wrapper." },
        { value: "comment", label: "It only adds documentation above the function.", feedback: "It changes the binding, not just the docs." }
      ],
      correct: "reassign",
      explanation: "@logged is shorthand for add = logged(add): decorate first, then bind the name."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting \`return\` inside the wrapper - the decorated function then returns None.
- Writing \`wrapper()\` without \`*args, **kwargs\` - decorated functions with parameters break.
- Forgetting \`return wrapper\` at the end of the decorator - the name becomes None.
- Omitting \`@wraps\` - the function's name and docstring are replaced by wrapper's.

**Summary**

- A decorator is a function that takes a function and returns a wrapped one.
- \`@decorator\` is shorthand for \`name = decorator(name)\`.
- Wrappers forward arguments with \`*args, **kwargs\` and return the original result.
- Stacked decorators apply bottom-up.
`),
    choice("review", "Lesson review", {
      prompt: "Which decorator is correct for a function with parameters?",
      options: [
        { value: "forward", label: "def wrapper(*args, **kwargs): return function(*args, **kwargs)", feedback: "Correct - it accepts and forwards anything." },
        { value: "none", label: "def wrapper(): return function()", feedback: "That only works for functions with no parameters." },
        { value: "call", label: "def wrapper(*args): function(*args)", feedback: "It forgets to return the result." },
        { value: "inner", label: "return wrapper(function)", feedback: "The decorator returns wrapper itself; wrapper is called later." }
      ],
      correct: "forward",
      explanation: "Forwarding *args and **kwargs keeps the wrapper usable for any decorated function."
    })
  ],
  commonMistakes: [
    { mistake: "The wrapper does not return the function's result", fix: "return function(*args, **kwargs)" },
    { mistake: "The wrapper takes no arguments", fix: "def wrapper(*args, **kwargs):" },
    { mistake: "The decorator forgets return wrapper", fix: "End the decorator with return wrapper." }
  ],
  summary: [
    "A decorator wraps a function with another function.",
    "@decorator means name = decorator(name).",
    "Wrappers forward arguments and return the original result.",
    "functools.wraps preserves the original name and docstring."
  ]
};
