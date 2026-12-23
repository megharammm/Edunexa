// Python Intermediate - Module 1, Lesson 6: Generators and Lazy Pipelines
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Generators and Lazy Pipelines",
  minutes: 30,
  objectives: [
    "Write a generator function with yield.",
    "Explain lazy evaluation and why a generator can be consumed once.",
    "Build a pipeline by chaining generators.",
    "Choose generators when memory or streaming matters."
  ],
  prerequisites: [
    "Module 1 Lesson 3: map and filter return lazy iterators."
  ],
  steps: [
    read("hook", "A hose, not a bucket", `
A list is a bucket: it holds every drop at once. A generator is a hose: it produces one drop when you ask, and then the next, without storing them all.

For three numbers that hardly matters. For a million log lines it is the difference between holding every line in memory at once and processing one line at a time.
`),
    read("yield", "yield pauses, remembers and resumes", `
A function that uses \`yield\` becomes a **generator function**. Calling it does not run the body - it returns a generator object. Each \`next()\` runs until the next \`yield\`, hands the value out, and remembers exactly where it stopped.

\`\`\`python
def countdown(n):
    while n > 0:
        yield n
        n -= 1

for value in countdown(3):
    print(value)        # 3 2 1
\`\`\`

The \`for\` loop drives the generator: ask, receive, ask again, until \`StopIteration\`.
`),
    read("lazy", "Lazy - and consumable only once", `
Values are produced on demand, which is what \`lazy\` means. The flip side: a generator keeps its position, so iterating it twice gives nothing the second time.

\`\`\`python
gen = countdown(3)
print(list(gen))    # [3, 2, 1]
print(list(gen))    # []
\`\`\`

Generator expressions are the lazy cousin of list comprehensions - note the round brackets:

\`\`\`python
print(sum(n * n for n in range(5)))    # 30
\`\`\`

The sum is computed without ever holding the five squares at once.

What generators really save is storing all the generated output simultaneously. Memory use still depends on the underlying source, on the values your pipeline keeps, on buffering, and on any conversion to a list - \`list(generator)\` brings the whole output back into memory and removes much of the advantage.
`),
    read("pipeline", "Pipelines: small generators, chained", `
Because each generator is an iterable, generators can feed each other:

\`\`\`python
def evens(numbers):
    for n in numbers:
        if n % 2 == 0:
            yield n

def squares(numbers):
    for n in numbers:
        yield n * n

print(list(squares(evens(range(10)))))   # [0, 4, 16, 36, 64]
\`\`\`

Nothing is computed until the final \`list()\` pulls values through the chain. Each stage handles one value at a time, so the whole pipeline stays memory-friendly. This is the same composition idea as \`map\` and \`filter\`, with your own logic in each stage.
`),
    code("guided-word-filter", "A generator of matching words", {
      prompt: "Complete matching(words, letter) so it yields each word that starts with letter. Print each yielded word on its own line.",
      instructions: [
        "Loop over words.",
        "Use if word.startswith(letter) to decide.",
        "Use yield, not return - return would stop after the first match."
      ],
      starterCode: `def matching(words, letter):
    for word in words:
        # Yield the word when it starts with letter.
        pass

for word in matching(["apple", "banana", "avocado"], "a"):
    print(word)`,
      expectedOutput: "apple\navocado",
      expectedBehaviour: "Both matching words are printed, in order.",
      hints: [
        "if word.startswith(letter):",
        "yield word inside the if block.",
        "The loop continues after a yield - that is the point."
      ],
      solution: {
        code: `def matching(words, letter):
    for word in words:
        if word.startswith(letter):
            yield word

for word in matching(["apple", "banana", "avocado"], "a"):
    print(word)`,
        explanation: "yield hands out one match and resumes the loop on the next request; return would end the generator."
      },
      support: {
        simpler: "Think of yield as print that the caller receives - and the function is not finished yet.",
        steps: "1. Write if word.startswith(letter):.\n2. Indent yield word.\n3. Run and check apple then avocado."
      },
      check: {
        exactOutput: "apple\navocado",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /yield\s+word/, message: "Yield each matching word." }
        ],
        sourceForbids: [
          { pattern: /return\s+word/, message: "return ends the function after the first match. Use yield." }
        ],
        failure: "Expected apple and avocado, one per line."
      },
      explanation: "A generator is a loop that can pause."
    }),
    code("independent-fibonacci", "A Fibonacci generator", {
      prompt: "Complete fibonacci(limit) so it yields Fibonacci numbers below limit. Print the list of values below 50.",
      instructions: [
        "Start with a, b = 0, 1.",
        "While a < limit: yield a, then move forward with a, b = b, a + b.",
        "Print list(fibonacci(50))."
      ],
      starterCode: `def fibonacci(limit):
    a, b = 0, 1
    # Yield a while it is below limit, then move to the next pair.
    pass

print(list(fibonacci(50)))`,
      expectedOutput: "[0, 1, 1, 2, 3, 5, 8, 13, 21, 34]",
      expectedBehaviour: "The sequence stops at the first value that is not below 50.",
      hints: [
        "while a < limit:",
        "yield a before updating.",
        "The update a, b = b, a + b uses the old values."
      ],
      solution: {
        code: `def fibonacci(limit):
    a, b = 0, 1
    while a < limit:
        yield a
        a, b = b, a + b

print(list(fibonacci(50)))`,
        explanation: "The generator keeps only two numbers in memory no matter how large limit is - the hose, not the bucket."
      },
      support: {
        simpler: "Each pass through the loop yields the current a and prepares the next a.",
        example: `def powers_of_two(limit):
    value = 1
    while value < limit:
        yield value
        value *= 2

print(list(powers_of_two(20)))   # [1, 2, 4, 8, 16]`,
        steps: "1. Write while a < limit:.\n2. yield a.\n3. Update a, b = b, a + b."
      },
      check: {
        exactOutput: "[0, 1, 1, 2, 3, 5, 8, 13, 21, 34]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /yield\s+a/, message: "Yield the current value." },
          { pattern: /a\s*,\s*b\s*=\s*b\s*,\s*a\s*\+\s*b/, message: "Advance the pair with simultaneous assignment." }
        ],
        sourceForbids: [],
        failure: "Expected [0, 1, 1, 2, 3, 5, 8, 13, 21, 34]."
      },
      explanation: "Generators are ideal for sequences defined by a rule instead of a stored list."
    }),
    debug("debug-consumed-twice", "The generator that ran out", {
      prompt: "Both lines should print [0, 2, 4], but the second prints []. Fix the program.",
      instructions: [
        "Explain why the second list is empty.",
        "A generator is consumed, so create one for each use.",
        "Do not change the evens function."
      ],
      starterCode: `def evens(limit):
    for n in range(limit):
        if n % 2 == 0:
            yield n

values = evens(6)
print(list(values))
print(list(values))`,
      expectedOutput: "[0, 2, 4]\n[0, 2, 4]",
      expectedBehaviour: "Each print gets a fresh generator over the same rule.",
      hints: [
        "A generator remembers its position and ends with StopIteration.",
        "list(values) drained it.",
        "Call evens(6) again for the second print."
      ],
      solution: {
        code: `def evens(limit):
    for n in range(limit):
        if n % 2 == 0:
            yield n

print(list(evens(6)))
print(list(evens(6)))`,
        explanation: "Generators are single-use iterators; a new call creates a new generator."
      },
      support: {
        simpler: "The generator is like a hose: after the water is out, the same hose has nothing left. Turn it on again - call the function again.",
        steps: "1. Change the first print to list(evens(6)).\n2. Do the same for the second.\n3. Compare both lines."
      },
      check: {
        exactOutput: "[0, 2, 4]\n[0, 2, 4]",
        sourceRequires: [],
        sourceForbids: [],
        failure: "Expected [0, 2, 4] twice."
      },
      explanation: "Consumable iterators are the most common generator surprise."
    }),
    choice("check", "Quick check", {
      prompt: "What does a generator function return when you call it?",
      options: [
        { value: "gen", label: "A generator object that produces values on demand.", feedback: "Correct - the body does not run until you iterate." },
        { value: "list", label: "A list of all the yielded values.", feedback: "That would be eager - wrap it in list() yourself if you want one." },
        { value: "first", label: "The first yielded value.", feedback: "You get the whole generator, then iterate for values." },
        { value: "none", label: "None, because the body has not run.", feedback: "It returns a generator object, not None." }
      ],
      correct: "gen",
      explanation: "Calling a generator function creates a lazy iterator; each iteration runs to the next yield."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Using \`return\` where you need \`yield\` - the function ends after the first value.
- Iterating the same generator twice - the second pass is empty.
- Converting a huge generator to a list without need - you lose the memory advantage.
- Forgetting that generator expressions use round brackets.

**Summary**

- \`yield\` turns a function into a lazy generator.
- Generators produce values on demand and can be consumed once.
- Generators chain into memory-friendly pipelines.
- Use them for streaming, large data and sequences defined by a rule.
`),
    choice("review", "Lesson review", {
      prompt: "Which line creates a generator expression?",
      options: [
        { value: "round", label: "sum(n * n for n in range(5))", feedback: "Correct - round brackets with no list/set/dict around it." },
        { value: "square", label: "[n * n for n in range(5)]", feedback: "Square brackets build a list eagerly." },
        { value: "braces", label: "{n * n for n in range(5)}", feedback: "Braces build a set (or a dict with a colon)." },
        { value: "func", label: "def gen(): return [n for n in range(5)]", feedback: "That returns a list from a normal function." }
      ],
      correct: "round",
      explanation: "The parenthesized comprehension is the generator expression; it produces values lazily."
    })
  ],
  commonMistakes: [
    { mistake: "return inside a generator", fix: "Use yield to hand out each value and keep going." },
    { mistake: "Reusing a consumed generator", fix: "Call the generator function again for a fresh iterator." },
    { mistake: "list() around a huge pipeline", fix: "Keep it lazy: loop, sum, or take only what you need." }
  ],
  summary: [
    "yield makes a function lazy and resumable.",
    "Generators are single-use and memory-friendly.",
    "Chaining generators builds clean pipelines.",
    "Generator expressions are the lazy form of comprehensions."
  ]
};
