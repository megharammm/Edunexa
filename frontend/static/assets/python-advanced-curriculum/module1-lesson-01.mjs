// Python Advanced - Module 1, Lesson 1: Decorators in Depth
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names, so this file can be wired into
// the same generator once the Advanced course is approved.
//
// Deliberately NOT imported by the Basics or Intermediate index: the Advanced
// course stays separate.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Decorators in Depth",
  minutes: 25,
  objectives: [
    "Explain what @decorator does at definition time.",
    "Write a decorator whose wrapper forwards all arguments.",
    "Keep a wrapped function's name and docstring with functools.wraps.",
    "Give a decorator its own state and diagnose a decorator that returns None."
  ],
  prerequisites: [
    "Python Intermediate: functions as values, closures and higher-order functions."
  ],
  steps: [
    read("hook", "Wrapping a function without touching it", `
A decorator is a function that takes a function and returns a new one, usually a thin wrapper that adds behaviour around the original. Python's \`@\` line is just shorthand:

\`\`\`python
def count_calls(func):
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)
    return wrapper

@count_calls
def shout(word):
    return word.upper()

# @count_calls above def shout means exactly:
# shout = count_calls(shout)
\`\`\`

The decoration happens **once, at definition time** - not on every call. After that line, the name \`shout\` points at the wrapper, and the original function survives only because the wrapper closed over it.
`),
    read("what", "The wrapper is just a closure", `
A decorator builds on closures from Intermediate: \`wrapper\` keeps a reference to \`func\` and can run code before and after calling it:

\`\`\`python
def announce(func):
    def wrapper(*args, **kwargs):
        print(f"calling {func.__name__}")
        result = func(*args, **kwargs)
        print("done")
        return result
    return wrapper
\`\`\`

Two details matter:

- \`*args, **kwargs\` make the wrapper **transparent**: it forwards every argument, so the decorator works on any signature.
- The wrapper must \`return\` the result. A wrapper that calls \`func\` but returns nothing silently turns every decorated function into one that returns \`None\`.
`),
    read("wraps", "Keep the wrapper honest with functools.wraps", `
A real function carries metadata: \`__name__\`, \`__doc__\`, and more. A plain wrapper hides all of it:

\`\`\`python
def plain(func):
    def wrapper():
        return func()
    return wrapper

@plain
def fetch():
    """Get the data."""
    return 1

print(fetch.__name__)   # wrapper - the original name is gone
\`\`\`

\`functools.wraps\` copies the wrapped function's metadata onto the wrapper:

\`\`\`python
import functools

def honest(func):
    @functools.wraps(func)
    def wrapper():
        return func()
    return wrapper
\`\`\`

Debuggers, documentation tools and test names all read \`__name__\`, so decorating with \`functools.wraps\` is the professional default, not an optional extra.
`),
    code("guided-call-counter", "Count calls as they happen", {
      prompt: "Complete count_calls so each call prints its number before running the decorated function. The decorator keeps its own counter on the wrapper.",
      instructions: [
        "Add one to wrapper.calls before calling func.",
        "Print f\"call {wrapper.calls}\" so the numbering is visible.",
        "Return the result of func(*args, **kwargs)."
      ],
      starterCode: `import functools

def count_calls(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        # 1) Add one to wrapper.calls.
        # 2) Print f"call {wrapper.calls}".
        # 3) Return the result of calling func.
        pass
    wrapper.calls = 0
    return wrapper

@count_calls
def announce(name):
    return name.upper() + "!"

print(announce("ready"))
print(announce("go"))`,
      expectedOutput: "call 1\nREADY!\ncall 2\nGO!",
      expectedBehaviour: "announce is wrapped: each call prints its number first, then the result. The counter lives on the wrapper, so the decorated function stays stateless.",
      hints: [
        "Increase the counter first: wrapper.calls += 1.",
        "The print happens inside wrapper, before func runs.",
        "Forward everything: return func(*args, **kwargs)."
      ],
      solution: {
        code: `import functools

def count_calls(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        print(f"call {wrapper.calls}")
        return func(*args, **kwargs)
    wrapper.calls = 0
    return wrapper

@count_calls
def announce(name):
    return name.upper() + "!"

print(announce("ready"))
print(announce("go"))`,
        explanation: "wrapper.calls is set once when the decorator runs, then updated on every call. functools.wraps keeps announce's name visible."
      },
      support: {
        simpler: "A decorator returns a wrapper; the wrapper is where extra behaviour lives.",
        example: `import functools

def trace(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        print("before")
        result = func(*args, **kwargs)
        print("after")
        return result
    return wrapper`,
        steps: "1. Add wrapper.calls += 1.\n2. Print the counter.\n3. Return func(*args, **kwargs).\n4. Run and compare the console with call 1, READY!, call 2, GO!."
      },
      check: {
        exactOutput: "call 1\nREADY!\ncall 2\nGO!",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /def\s+count_calls/, message: "Keep the decorator definition count_calls." },
          { pattern: /functools\.wraps/, message: "Decorate the wrapper with functools.wraps(func)." },
          { pattern: /func\(\*args,\s*\*\*kwargs\)/, message: "Forward every argument with func(*args, **kwargs)." }
        ],
        sourceForbids: [],
        failure: "Each call should print its number (call 1, call 2) before the decorated function's own result."
      },
      explanation: "The wrapper closes over func and owns the counter; the @ line rebinds announce to the wrapper exactly once."
    }),
    code("independent-cache", "Memoize with a decorator", {
      prompt: "Write a cache decorator that stores each result in a dict and returns the stored value on repeat calls. Then the fib example must stay fast and correct.",
      instructions: [
        "Keep an empty dict called memo inside the decorator.",
        "If n is not in memo, compute and store func(n).",
        "Always return memo[n], never compute twice.",
        "Do not use functools.lru_cache here - build the mechanism yourself."
      ],
      starterCode: `def cache(func):
    memo = {}
    def wrapper(n):
        # Store missing results in memo, then return memo[n].
        pass
    return wrapper

@cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print([fib(i) for i in range(7)])`,
      expectedOutput: "[0, 1, 1, 2, 3, 5, 8]",
      expectedBehaviour: "The recursive fib calls go through the decorated name, so repeated subproblems hit memo instead of recomputing.",
      hints: [
        "Membership test first: if n not in memo.",
        "Store with memo[n] = func(n).",
        "Return memo[n] in every case."
      ],
      solution: {
        code: `def cache(func):
    memo = {}
    def wrapper(n):
        if n not in memo:
            memo[n] = func(n)
        return memo[n]
    return wrapper

@cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print([fib(i) for i in range(7)])`,
        explanation: "Inside fib, the name fib resolves to the wrapper, so every recursive call is cached too. memo lives in the closure, one dict per decorated function."
      },
      support: {
        simpler: "memo is a dictionary that remembers answers. Check it before doing work.",
        example: `def cache(func):
    memo = {}
    def wrapper(n):
        if n not in memo:
            memo[n] = func(n)
        return memo[n]
    return wrapper`,
        steps: "1. Add the membership test.\n2. Store func(n) when missing.\n3. Return memo[n].\n4. Run: the list must be [0, 1, 1, 2, 3, 5, 8]."
      },
      check: {
        exactOutput: "[0, 1, 1, 2, 3, 5, 8]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /def\s+cache/, message: "Keep the decorator definition cache." },
          { pattern: /n\s+not\s+in\s+memo/, message: "Check memo before computing: if n not in memo." },
          { pattern: /memo\[n\]/, message: "Store and return through memo[n]." }
        ],
        sourceForbids: [
          { pattern: /lru_cache/, message: "Build the cache yourself in this step; lru_cache comes later in the module." }
        ],
        failure: "Repeat calls must reuse memo instead of recomputing; the final list is [0, 1, 1, 2, 3, 5, 8]."
      },
      explanation: "A closure-held dict is the simplest memoization; functools.lru_cache generalises it with a size bound."
    }),
    debug("debug-no-return", "The decorator that swallowed the function", {
      prompt: "This program should print HI, but it crashes. Fix the decorator without changing shout.",
      instructions: [
        "Read the TypeError in the console first.",
        "Ask what count_calls actually returned.",
        "Change as little as possible."
      ],
      starterCode: `def count_calls(func):
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)
    # The decorator stops here: nothing is handed back.

@count_calls
def shout(word):
    return word.upper()

print(shout("hi"))`,
      expectedOutput: "HI",
      expectedBehaviour: "shout works again and the program prints HI with no error.",
      hints: [
        "TypeError: 'NoneType' object is not callable. The name shout is no longer a function.",
        "@count_calls means shout = count_calls(shout) - and count_calls returned None.",
        "A decorator must return its wrapper."
      ],
      solution: {
        code: `def count_calls(func):
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)
    return wrapper

@count_calls
def shout(word):
    return word.upper()

print(shout("hi"))`,
        explanation: "A function with no return statement returns None, so shout became None. Returning the wrapper puts the callable back under the original name."
      },
      support: {
        simpler: "Decorators follow one shape: take func, build wrapper, return wrapper. Forgetting the last step replaces the function with None.",
        steps: "1. Find the end of count_calls.\n2. Add return wrapper.\n3. Run again: HI."
      },
      check: {
        exactOutput: "HI",
        sourceRequires: [
          { pattern: /return\s+wrapper/, message: "The decorator must return its wrapper." }
        ],
        sourceForbids: [],
        failure: "The output should be exactly HI with no TypeError."
      },
      explanation: "'NoneType' object is not callable after decorating almost always means the decorator forgot to return the wrapper."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting \`return wrapper\`, which rebinds the decorated name to \`None\`.
- Defining the wrapper without \`*args, **kwargs\`, so it only works on one signature.
- Skipping \`functools.wraps\`, which hides the function's name and docstring from tools.
- Expecting the wrapper to run at definition time; it runs when the decorated name is called.

**Summary**

- \`@deco\` above a \`def\` means \`name = deco(name)\`, executed once at definition time.
- The wrapper closes over the original function and forwards \`*args, **kwargs\`.
- \`functools.wraps\` preserves the wrapped function's metadata.
- Decorator state lives on the wrapper (attributes or closure variables).
`),
    choice("review", "Lesson review", {
      prompt: "When Python sees @count_calls above def shout, what does it do?",
      options: [
        { value: "apply", label: "Calls count_calls(shout) and rebinds shout to the result", feedback: "Correct - the decorator runs once, at definition time, and the name now points at the wrapper." },
        { value: "define", label: "Defines shout twice, once wrapped", feedback: "There is only one definition; the decorator call rebinds the same name." },
        { value: "call", label: "Calls the wrapper immediately, before anything uses shout", feedback: "The wrapper only runs when the decorated name is later called with arguments." },
        { value: "wrap", label: "Keeps both versions and decorates on the first call", feedback: "Decoration happens at definition time, not lazily on first use." }
      ],
      correct: "apply",
      explanation: "@decorator is shorthand for func = decorator(func), executed exactly once when the def statement runs."
    })
  ],
  commonMistakes: [
    { mistake: "The decorator never returns the wrapper", fix: "End the decorator with return wrapper; without it the name becomes None." },
    { mistake: "Wrapper has fixed parameters", fix: "Use *args, **kwargs so the decorator works on any signature." },
    { mistake: "Missing functools.wraps", fix: "Decorate the wrapper with @functools.wraps(func) to keep __name__ and __doc__." }
  ],
  summary: [
    "A decorator takes a function and returns a wrapper, wired by the @ line.",
    "Decoration happens once, at definition time.",
    "Wrappers forward *args, **kwargs and return the result.",
    "functools.wraps preserves the wrapped function's metadata."
  ]
};