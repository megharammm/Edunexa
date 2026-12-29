// Python Advanced - Module 1, Lesson 4: The functools Toolbox
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Runs on the existing Python runner once wired.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "The functools Toolbox",
  minutes: 25,
  objectives: [
    "Fix arguments in place with functools.partial.",
    "Memoize with functools.lru_cache and read its statistics.",
    "Fold a sequence with functools.reduce.",
    "Pick the right functools tool for a problem."
  ],
  prerequisites: [
    "Python Advanced Module 1 Lessons 1-3: decorators, signatures and closures."
  ],
  steps: [
    read("hook", "Functools: tools about functions", `
Module 1 has been building one idea: functions are values you can shape. \`functools\` is the standard library admitting that and shipping the shaping tools - four cover daily use:

- \`partial\` - fix arguments ahead of time, making a new function from an old one.
- \`lru_cache\` - the memoization decorator you built by hand in lesson 1, with a size bound and statistics.
- \`reduce\` - fold a sequence down to one value.
- \`singledispatch\` - pick a function by the type of the first argument.

Each one is a few lines of code you could write yourself - and each is a few lines you no longer have to.
`),
    read("partial", "partial: freeze arguments now", `
\`partial(func, *args, **kwargs)\` returns a new callable with those arguments baked in:

\`\`\`python
from functools import partial

int_bin = partial(int, base=2)
print(int_bin("101"))          # 5

def power(base, exponent):
    return base ** exponent
square = partial(power, exponent=2)
print(square(9))               # 81
\`\`\`

Keyword form (\`base=2\`, \`exponent=2\`) names the argument you are freezing, which is why it is the safer habit: \`partial(power, 2)\` freezes the *first* parameter (\`base\`), and whether that is what you meant is exactly the ambiguity today's debugging step explores.
`),
    read("cache", "lru_cache and reduce", `
\`lru_cache\` memoizes with a bounded memory: "least recently used" entries are evicted when the cache is full.

\`\`\`python
from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(10))                   # 55
print(fib.cache_info())          # hits/misses/current size
\`\`\`

Your lesson-1 \`cache\` decorator did the same job minus the bound; \`lru_cache\` adds eviction, thread safety and statistics for free. The cache key is built from the arguments - which is why arguments must be hashable.

\`reduce\` folds a sequence into one value with a two-argument function:

\`\`\`python
from functools import reduce
print(reduce(lambda a, b: a + b, [1, 2, 3, 4], 0))   # 10
\`\`\`

The initial value is optional - and that optionality is a trap on an empty sequence, as the debugging step shows. For sums and products, \`sum()\` and \`math.prod()\` are clearer; \`reduce\` earns its keep on folds that have no builtin, like merging dicts or walking a tree.
`),
    code("guided-lru", "Memoize with lru_cache", {
      prompt: "Decorate fib with functools.lru_cache so the program prints 55 quickly. Do not change main.",
      instructions: [
        "Import lru_cache from functools.",
        "Decorate fib with @lru_cache(maxsize=None).",
        "Leave the recursion exactly as it is."
      ],
      starterCode: `from functools import lru_cache

# 1) Decorate fib with lru_cache.

def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(10))`,
      expectedOutput: "55",
      expectedBehaviour: "fib(10) returns 55 with each subproblem computed at most once.",
      hints: [
        "The decorator line is @lru_cache(maxsize=None).",
        "It goes directly above def fib.",
        "maxsize=None means the cache can grow without bound - fine for fib, worth thinking about elsewhere."
      ],
      solution: {
        code: `from functools import lru_cache

@lru_cache(maxsize=None)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(10))`,
        explanation: "Every recursive call goes through the cached wrapper, so fib(0)..fib(10) are each computed once: 55."
      },
      support: {
        simpler: "lru_cache remembers results by their arguments; repeat calls are free.",
        example: `@lru_cache(maxsize=128)
def slow_square(n):
    return n * n`,
        steps: "1. Add the decorator line.\n2. Run.\n3. The console shows 55."
      },
      check: {
        exactOutput: "55",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /from\s+functools\s+import\s+lru_cache|import\s+functools/, message: "Import functools (or lru_cache from it)." },
          { pattern: /@lru_cache\s*\(/, message: "Decorate fib with @lru_cache(...)." }
        ],
        sourceForbids: [],
        failure: "fib must be memoized with lru_cache; the output is 55."
      },
      explanation: "One decorator line replaces the hand-built memo of lesson 1 - and adds eviction and statistics."
    }),
    code("independent-partial", "Freeze an argument with partial", {
      prompt: "Use functools.partial to make a function that parses binary strings, then print the value of \"101\". The program prints 5.",
      instructions: [
        "Import partial from functools.",
        "Create int_bin = partial(int, base=2) - freeze the keyword, not a position.",
        "Print int_bin(\"101\")."
      ],
      starterCode: `from functools import partial

# 1) int_bin converts binary strings to int (freeze base=2 by keyword).
# 2) Print the parsed value of "101".
`,
      expectedOutput: "5",
      expectedBehaviour: "int_bin(\"101\") is 5 because the base is frozen at 2.",
      hints: [
        "partial(int, base=2) freezes the keyword argument base.",
        "The frozen function still takes the positional string.",
        "print(int_bin(\"101\")) shows 5."
      ],
      solution: {
        code: `from functools import partial

int_bin = partial(int, base=2)
print(int_bin("101"))`,
        explanation: "partial fixes base=2 once; int_bin then behaves like int with one argument, parsing the string as binary."
      },
      support: {
        simpler: "partial = function with some arguments already filled in.",
        example: `from functools import partial
print_things = partial(print, sep=", ")
print_things("a", "b")   # a, b`,
        steps: "1. Build int_bin with partial.\n2. Print the parsed \"101\".\n3. Run: 5."
      },
      check: {
        exactOutput: "5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /partial\s*\(\s*int\s*,\s*base\s*=\s*2\s*\)/, message: "Freeze the base by keyword: partial(int, base=2)." },
          { pattern: /from\s+functools\s+import\s+partial|import\s+functools/, message: "Import functools (or partial from it)." }
        ],
        sourceForbids: [],
        failure: "int_bin must parse binary strings; the output is 5."
      },
      explanation: "Keyword freezing states which argument you mean - the position-based form is lesson-debug territory."
    }),
    debug("debug-reduce-empty", "The fold that needed a starting point", {
      prompt: "total works on the full list but crashes on the empty one with: reduce() of empty iterable with no initial value. Fix the call by giving reduce a starting value. The program prints 10 then 0.",
      instructions: [
        "Read the TypeError and find the reduce call.",
        "reduce(func, iterable, initial) takes an optional third argument.",
        "Add the initial value 0 to both calls."
      ],
      starterCode: `from functools import reduce

def add(a, b):
    return a + b

full = [1, 2, 3, 4]
empty = []

print(reduce(add, full))
print(reduce(add, empty))`,
      expectedOutput: "10\n0",
      expectedBehaviour: "The empty list folds to the initial value 0 instead of raising.",
      hints: [
        "With no elements and no initial value, reduce has nothing to return.",
        "reduce(add, full, 0) starts from 0 and adds every item.",
        "reduce(add, empty, 0) returns 0 immediately."
      ],
      solution: {
        code: `from functools import reduce

def add(a, b):
    return a + b

full = [1, 2, 3, 4]
empty = []

print(reduce(add, full, 0))
print(reduce(add, empty, 0))`,
        explanation: "The initial value is the identity of the fold (0 for addition), and it is what an empty sequence folds to. Always passing it removes a whole class of crash."
      },
      support: {
        simpler: "reduce needs to know where to start; on an empty list, the start is all there is.",
        example: `print(reduce(lambda a, b: a * b, [2, 3, 4], 1))   # 24`,
        steps: "1. Add 0 as the third argument of both reduce calls.\n2. Run: 10 then 0."
      },
      check: {
        exactOutput: "10\n0",
        sourceRequires: [
          { pattern: /reduce\s*\(\s*\w+\s*,\s*\w+\s*,\s*0\s*\)/, message: "Give reduce the initial value 0." }
        ],
        sourceForbids: [],
        failure: "Both folds must succeed: 10 then 0."
      },
      explanation: "An explicit identity value makes reduce total: every sequence, including the empty one, has an answer."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Freezing positional arguments with \`partial(func, 2)\` when the second parameter was meant - use keywords to say which argument you freeze.
- Calling \`reduce\` without an initial value on a sequence that might be empty.
- Reaching for \`reduce\` where \`sum\`, \`max\` or \`math.prod\` says it in one word.
- Forgetting that \`lru_cache\` keys on arguments - unhashable arguments (lists, dicts) cannot be cached.

**Summary**

- \`partial\` freezes arguments into a new callable; keyword freezing is explicit.
- \`lru_cache\` is bounded memoization with statistics.
- \`reduce\` folds with a two-argument function; pass the identity as the initial value.
- \`singledispatch\` dispatches on the first argument's type when you need it.
`),
    choice("review", "Lesson review", {
      prompt: "A function must be called hundreds of times with the same small set of integer arguments, and it is slow. Which tool fits first?",
      options: [
        { value: "cache", label: "@lru_cache on the function", feedback: "Correct - memoization keyed on those integer arguments makes repeat calls free." },
        { value: "partial", label: "Wrap it in partial", feedback: "partial fixes arguments, it does not remember results." },
        { value: "reduce", label: "Fold the calls with reduce", feedback: "reduce collapses a sequence into one value; it is not a caching tool." },
        { value: "singledispatch", label: "Dispatch on the argument type", feedback: "The types are not the problem - repeated work is." }
      ],
      correct: "cache",
      explanation: "Same inputs, slow function: memoization is the direct answer, and lru_cache is its standard form."
    })
  ],
  commonMistakes: [
    { mistake: "partial freezing the wrong positional argument", fix: "Freeze by keyword: partial(int, base=2)." },
    { mistake: "reduce on a possibly empty sequence with no initial value", fix: "Pass the identity value: reduce(add, items, 0)." },
    { mistake: "Unhashable arguments under lru_cache", fix: "Convert to tuples or accept that they cannot be cached." }
  ],
  summary: [
    "partial freezes arguments into a new callable.",
    "lru_cache memoizes with a bound and statistics.",
    "reduce folds a sequence; always consider the initial value.",
    "Builtin reductions (sum, max, prod) beat reduce for clarity."
  ]
};