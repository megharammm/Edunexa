// Python Intermediate - Module 1, Lesson 3: Lambdas and Functional Tools
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Lambdas and Functional Tools",
  minutes: 30,
  objectives: [
    "Write a small anonymous function with lambda and know its limits.",
    "Transform and filter sequences with map and filter.",
    "Sort and pick values using a key function.",
    "Combine functional tools into a readable pipeline."
  ],
  prerequisites: [
    "Module 1 Lesson 1: passing functions to other functions.",
    "Module 1 Lesson 2: flexible signatures with *args and **kwargs."
  ],
  steps: [
    read("hook", "Tiny functions, written on the spot", `
Sometimes you need a function for exactly one line - a sort key, a filter rule - and giving it a name and a def block feels like more ceremony than the job deserves.

Python answers with \`lambda\`: a tiny function written in a single expression, right where it is used. It is the same idea as passing \`len\` to \`sorted\`, but for rules that do not exist yet.
`),
    read("what", "lambda: a function without a name", `
A lambda is a function expression:

\`\`\`python
square = lambda n: n * n
print(square(7))        # 49
\`\`\`

The shape is \`lambda parameters: expression\`. The result of the expression is returned automatically - there is no \`return\` keyword.

Lambdas are limited on purpose: they hold **one expression**, not statements. No assignments, no loops, no \`if/elif\` blocks inside. If a rule needs any of those, write a \`def\` instead. Readability wins over cleverness.

\`\`\`python
# fine: one expression
is_adult = lambda age: age >= 18

# not possible: a statement
# bad = lambda n: total = n + 1
\`\`\`
`),
    read("map-filter", "map and filter: transform and select", `
\`map(function, iterable)\` applies the function to every item. \`filter(function, iterable)\` keeps the items for which the function returns True. Both return **lazy iterators** in Python 3 - wrap them in \`list()\` to see the values, and remember they can be consumed only once.

\`\`\`python
names = ["ada", "linus"]
print(list(map(str.capitalize, names)))     # ['Ada', 'Linus']

numbers = [1, 2, 3, 4, 5, 6]
print(list(filter(lambda n: n % 2 == 0, numbers)))   # [2, 4, 6]
\`\`\`

A list comprehension does the same job and is often clearer: \`[n * n for n in numbers if n % 2 == 0]\`. Learn both - you will meet both in real code.
`),
    read("key", "Keys and folds: sorted, max, min, reduce", `
The \`key\` argument is the most common place to meet a lambda:

\`\`\`python
people = [{"name": "Ada", "age": 36}, {"name": "Linus", "age": 24}]
print(sorted(people, key=lambda p: p["age"]))
print(max(people, key=lambda p: p["age"])["name"])   # Ada
\`\`\`

A last functional tool: \`functools.reduce\` folds a sequence into one value.

\`\`\`python
from functools import reduce
print(reduce(lambda a, b: a + b, [1, 2, 3, 4]))   # 10
\`\`\`

Reduce has one edge worth knowing: on an empty iterable without an initial value it raises \`TypeError\`, because there is no first element to start from.

\`\`\`python
from functools import reduce
print(reduce(lambda a, b: a + b, []))   # TypeError: reduce() of empty iterable with no initial value
\`\`\`

Passing an initial value gives the reduction a starting accumulator and handles the empty iterable too:

\`\`\`python
from functools import reduce
numbers = []
total = reduce(lambda a, b: a + b, numbers, 0)
print(total)   # 0
\`\`\`

Reduce is powerful but rarely the clearest tool: \`sum\`, \`max\` or an explicit loop usually read better. Reach for it when the fold is genuinely the simplest expression of the idea.
`),
    code("guided-even-squares", "Square the even numbers", {
      prompt: "Using filter and map, keep the even numbers and square each one. Print the resulting list.",
      instructions: [
        "filter keeps a value when its function returns True.",
        "map applies a function to each remaining value.",
        "Wrap the pipeline in list() to print it."
      ],
      starterCode: `numbers = [1, 2, 3, 4, 5, 6]
# Keep the even numbers, then square each one.
result = list(map(..., filter(..., numbers)))
print(result)`,
      expectedOutput: "[4, 16, 36]",
      expectedBehaviour: "2, 4 and 6 survive the filter and become 4, 16 and 36 after squaring.",
      hints: [
        "The filter rule is lambda n: n % 2 == 0.",
        "The map rule is lambda n: n * n.",
        "map(f, filter(g, values)) applies g first, then f."
      ],
      solution: {
        code: `numbers = [1, 2, 3, 4, 5, 6]
result = list(map(lambda n: n * n, filter(lambda n: n % 2 == 0, numbers)))
print(result)`,
        explanation: "filter runs first and passes 2, 4, 6 to map, which squares each one. The same result as [n * n for n in numbers if n % 2 == 0]."
      },
      support: {
        simpler: "Read the pipeline inside out: filter decides who stays, map decides what happens next.",
        example: `words = ["hi", "there", "ok"]
print(list(map(str.upper, filter(lambda w: len(w) > 2, words))))   # ['THERE']`,
        steps: "1. Fill the filter lambda: n % 2 == 0.\n2. Fill the map lambda: n * n.\n3. Run and compare with [4, 16, 36]."
      },
      check: {
        exactOutput: "[4, 16, 36]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /filter\s*\(/, message: "Use filter to keep the even numbers." },
          { pattern: /map\s*\(/, message: "Use map to square each remaining number." }
        ],
        sourceForbids: [],
        failure: "Expected [4, 16, 36]: evens 2, 4, 6 squared."
      },
      explanation: "Functional pipelines compose small, single-purpose functions."
    }),
    code("independent-rank-students", "Rank by score, then name", {
      prompt: "Sort the students by score (highest first). When scores are equal, sort by name alphabetically. Print only each name, one per line.",
      instructions: [
        "Use sorted with a key function.",
        "Negating the score turns descending order into ascending comparison.",
        "A tuple key compares the name only when scores are equal."
      ],
      starterCode: `students = [
    {"name": "Ada", "score": 88},
    {"name": "Linus", "score": 95},
    {"name": "Grace", "score": 88},
]
ordered = sorted(students, key=...)
for student in ordered:
    print(student["name"])`,
      expectedOutput: "Linus\nAda\nGrace",
      expectedBehaviour: "Linus (95) first; Ada and Grace both have 88, so Ada comes before Grace.",
      hints: [
        "The key receives one student dictionary.",
        "Return (-score, name) so bigger scores sort first.",
        "lambda s: (-s['score'], s['name'])"
      ],
      solution: {
        code: `students = [
    {"name": "Ada", "score": 88},
    {"name": "Linus", "score": 95},
    {"name": "Grace", "score": 88},
]
ordered = sorted(students, key=lambda s: (-s["score"], s["name"]))
for student in ordered:
    print(student["name"])`,
        explanation: "Tuples compare left to right: the negated score decides first, and the name breaks ties."
      },
      support: {
        simpler: "sorted is ascending. To sort descending, sort by the negative value.",
        example: `rows = ["b", "a", "c"]
print(sorted(rows))                    # ['a', 'b', 'c']
print(sorted(rows, reverse=True))       # ['c', 'b', 'a']
print(sorted(rows, key=lambda r: (-ord(r), r)))`,
        steps: "1. Write key=lambda s: (-s['score'], s['name']).\n2. Keep the print loop.\n3. Check Linus is first."
      },
      check: {
        exactOutput: "Linus\nAda\nGrace",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /sorted\s*\(/, message: "Use sorted with a key." },
          { pattern: /lambda/, message: "Write the key as a lambda." }
        ],
        sourceForbids: [],
        failure: "Expected exactly Linus, Ada, Grace - one name per line."
      },
      explanation: "A tuple key encodes two ordering rules in one expression."
    }),
    debug("debug-lambda-method", "Fix the key function", {
      prompt: "The program should print ['Fig', 'Kiwi', 'apple'] (shortest word first) but it crashes. Fix the key function.",
      instructions: [
        "Read the AttributeError carefully.",
        "len is a built-in function, not a method of a string.",
        "Change only the lambda body."
      ],
      starterCode: `words = ["Kiwi", "apple", "Fig"]
ordered = sorted(words, key=lambda word: word.len())
print(ordered)`,
      expectedOutput: "['Fig', 'Kiwi', 'apple']",
      expectedBehaviour: "Words are ordered by length: Fig (3), Kiwi (4), apple (5).",
      hints: [
        "AttributeError: 'str' object has no attribute 'len'.",
        "The built-in is len(word), not word.len().",
        "Keep the lambda, change its body."
      ],
      solution: {
        code: `words = ["Kiwi", "apple", "Fig"]
ordered = sorted(words, key=lambda word: len(word))
print(ordered)`,
        explanation: "len is a built-in function that takes the string as an argument; strings have no .len() method."
      },
      support: {
        simpler: "word.len() asks the string for a method called len. Strings do not have one.",
        steps: "1. Find word.len().\n2. Replace it with len(word).\n3. Run again."
      },
      check: {
        exactOutput: "['Fig', 'Kiwi', 'apple']",
        sourceRequires: [
          { pattern: /len\s*\(\s*word\s*\)/, message: "Call the built-in len(word)." }
        ],
        sourceForbids: [
          { pattern: /\.len\s*\(/, message: "Strings have no .len() method." }
        ],
        failure: "Expected ['Fig', 'Kiwi', 'apple'] sorted by length."
      },
      explanation: "Methods belong to objects; len is a function that accepts objects."
    }),
    choice("check", "Quick check", {
      prompt: "Which of these can a lambda NOT contain?",
      options: [
        { value: "statement", label: "A for loop statement.", feedback: "Correct - a lambda holds one expression, not statements." },
        { value: "call", label: "A function call.", feedback: "Calls are expressions - fully allowed." },
        { value: "default", label: "A default parameter value.", feedback: "lambda x=1: x is valid." },
        { value: "tuple", label: "A tuple expression.", feedback: "lambda p: (p['a'], p['b']) is valid." }
      ],
      correct: "statement",
      explanation: "A lambda is limited to a single expression; loops, assignments and blocks need def."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Using \`word.len()\` instead of \`len(word)\` - methods belong to objects, len is a function.
- Forgetting \`list()\` around \`map\` or \`filter\` when printing - you would see a lazy iterator object.
- Consuming the same iterator twice - the second use is empty.
- Writing a lambda so long that a named \`def\` would be clearer.

**Summary**

- \`lambda parameters: expression\` creates a small anonymous function.
- \`map\` transforms, \`filter\` selects; both are lazy in Python 3.
- A \`key\` function controls how \`sorted\`, \`max\` and \`min\` compare items.
- \`reduce\` folds a sequence, but simpler tools usually read better.
`),
    choice("review", "Lesson review", {
      prompt: "What does list(map(str.upper, ['a', 'b'])) produce?",
      options: [
        { value: "upper", label: "['A', 'B']", feedback: "Correct - map applies str.upper to each item." },
        { value: "error", label: "An error, because str.upper needs an argument.", feedback: "map supplies each item as the argument." },
        { value: "same", label: "['a', 'b']", feedback: "map transforms; it does not keep the originals." },
        { value: "joined", label: "'AB'", feedback: "map returns one result per item, and list() collects them." }
      ],
      correct: "upper",
      explanation: "map calls the given function once per item and yields each result; list() materializes the results."
    })
  ],
  commonMistakes: [
    { mistake: "word.len()", fix: "Use len(word) - len is a built-in function." },
    { mistake: "Printing a map object instead of its values", fix: "Wrap the result in list()." },
    { mistake: "Reusing a consumed iterator", fix: "Create a fresh map/filter call for each use." }
  ],
  summary: [
    "lambda writes a one-expression anonymous function.",
    "map transforms and filter selects; both are lazy.",
    "key functions control sorted, max and min.",
    "Comprehensions often express the same pipeline more clearly."
  ]
};
