// Python Advanced - Module 1, Lesson 5: Iterators, Generators and itertools
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Runs on the existing Python runner once wired.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Iterators, Generators and itertools",
  minutes: 25,
  objectives: [
    "Explain the iterator protocol behind every for loop.",
    "Write generator functions with yield.",
    "Chain lazy pipelines over infinite sources with itertools.",
    "Diagnose a generator that forgot to yield."
  ],
  prerequisites: [
    "Python Intermediate: loops, comprehensions and the basics of iterables.",
    "Python Advanced Module 1 Lessons 1-4."
  ],
  steps: [
    read("hook", "What a for loop actually does", `
Every for loop in Python is a conversation with an **iterator**:

\`\`\`text
it = iter(items)          # ask the iterable for an iterator
while True:
    try:
        item = next(it)   # ask for the next value
    except StopIteration:
        break             # the iterator says: I am done
    ...                   # loop body runs here
\`\`\`

An *iterable* can produce an iterator (\`iter()\`); an *iterator* hands out one value at a time (\`next()\`) and then raises \`StopIteration\`. Lists, strings and dicts are iterables. The distinction matters because iterators are **lazy**: they produce values on demand, which is how Python handles huge files and - today - infinite sequences without running out of memory.
`),
    read("yield", "yield makes a generator", `
Any function containing \`yield\` becomes a **generator function**: calling it creates a generator object that pauses at each \`yield\` and resumes on the next request:

\`\`\`python
def evens(numbers):
    for n in numbers:
        if n % 2 == 0:
            yield n

print(list(evens([1, 2, 3, 4])))   # [2, 4]
\`\`\`

Nothing is computed until something asks - \`list()\` here - and between asks the generator is frozen, holding exactly where it was. That is the same closure machinery from lesson 3 (the generator remembers its locals) plus the iterator protocol.

The payoff is **pipelines**: each stage yields to the next, and the whole pipeline holds only one item at a time. Reading a 10 GB log line by line costs the memory of one line, not 10 GB.
`),
    read("itertools", "itertools: the standard library's pipe fittings", `
\`itertools\` ships the fittings lazy pipelines are built from. Three you will use constantly:

\`\`\`python
from itertools import count, islice, chain

squares = (n * n for n in count(1))     # infinite: 1, 4, 9, ...
first3 = islice(squares, 3)            # lazy take: first three only
print(list(first3))                    # [1, 4, 9]

for x in chain([1, 2], [3]):           # stitch iterables end to end
    print(x)                           # 1, 2, 3
\`\`\`

\`count(1)\` is an infinite iterator - 1, 2, 3, forever. It is safe *because* everything downstream is lazy: \`islice\` takes three and stops asking, so the infinite source never runs ahead. The rule this encodes: **never call \`list()\` on an infinite iterator**; slice first, consume after.

Generators also have one killer debugging property: a generator function that never \`yield\`s produces nothing at all - no error, just an empty result. That silence is today's debugging step.
`),
    code("guided-evens", "A generator of even numbers", {
      prompt: "Complete evens so it yields each even number from the input, one at a time. The program prints [2, 4].",
      instructions: [
        "Loop over numbers.",
        "When n % 2 == 0, yield n.",
        "Do not build and return a list - yield."
      ],
      starterCode: `def evens(numbers):
    for n in numbers:
        # Yield only the even values.
        pass

print(list(evens([1, 2, 3, 4])))`,
      expectedOutput: "[2, 4]",
      expectedBehaviour: "evens produces 2 then 4 lazily; list() collects them.",
      hints: [
        "yield n hands out one value and pauses.",
        "The condition is n % 2 == 0.",
        "list(...) drives the generator to completion."
      ],
      solution: {
        code: `def evens(numbers):
    for n in numbers:
        if n % 2 == 0:
            yield n

print(list(evens([1, 2, 3, 4])))`,
        explanation: "Each yield suspends the generator until list asks for the next value; only even values are ever produced."
      },
      support: {
        simpler: "yield = hand over one value, freeze, continue on request.",
        example: `def countdown(n):
    while n > 0:
        yield n
        n -= 1
print(list(countdown(3)))   # [3, 2, 1]`,
        steps: "1. Add the if with n % 2 == 0.\n2. yield n inside it.\n3. Run: [2, 4]."
      },
      check: {
        exactOutput: "[2, 4]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /yield\s+n/, message: "Hand out values with yield n." },
          { pattern: /%\s*2\s*==\s*0/, message: "Test for even with n % 2 == 0." }
        ],
        sourceForbids: [
          { pattern: /return\s+\[/, message: "Do not build a list; yield values one at a time." }
        ],
        failure: "The generator must yield 2 and 4; list() then shows [2, 4]."
      },
      explanation: "yield turns one loop into a lazy producer - the smallest possible pipeline stage."
    }),
    code("independent-islice", "Take three from infinity", {
      prompt: "Build an infinite generator of squares starting at 1, take the first three with islice, and print them as a list. The program prints [1, 4, 9].",
      instructions: [
        "Import islice and count from itertools.",
        "squares = (n * n for n in count(1)) - a lazy generator expression.",
        "print(list(islice(squares, 3)))."
      ],
      starterCode: `from itertools import count, islice

# 1) squares: n*n for n in count(1) - lazy, infinite.
# 2) Take the first three with islice and print them as a list.
`,
      expectedOutput: "[1, 4, 9]",
      expectedBehaviour: "The infinite source never runs ahead; islice stops asking after three values.",
      hints: [
        "count(1) yields 1, 2, 3, ... forever.",
        "The generator expression is (n * n for n in count(1)).",
        "islice(squares, 3) is the lazy take; wrap it in list()."
      ],
      solution: {
        code: `from itertools import count, islice

squares = (n * n for n in count(1))
print(list(islice(squares, 3)))`,
        explanation: "count never stops, but nothing makes it run ahead: islice asks for three values and the pipeline ends there."
      },
      support: {
        simpler: "Infinite source + lazy take = finite answer.",
        example: `from itertools import count, islice
print(list(islice(count(10), 2)))   # [10, 11]`,
        steps: "1. Build squares.\n2. islice the first three.\n3. Run: [1, 4, 9]."
      },
      check: {
        exactOutput: "[1, 4, 9]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /from\s+itertools\s+import/, message: "Import from itertools." },
          { pattern: /count\s*\(\s*1\s*\)/, message: "Start from count(1)." },
          { pattern: /islice\s*\(/, message: "Take the first values with islice." }
        ],
        sourceForbids: [
          { pattern: /list\s*\(\s*count/, message: "Never call list() on the infinite count itself - slice first." }
        ],
        failure: "Exactly the first three squares: [1, 4, 9]."
      },
      explanation: "Laziness is what makes infinite iterators safe: consumption drives production."
    }),
    debug("debug-no-yield", "The generator that forgot to yield", {
      prompt: "This program should print [3, 2, 1], but it prints []. The function looks like a generator but never hands anything out. Fix it with one keyword.",
      instructions: [
        "Ask why list() returned an empty list instead of raising.",
        "Look for the line that produces each value.",
        "Replace return with yield inside the loop."
      ],
      starterCode: `def countdown(n):
    while n > 0:
        return n
        n -= 1

print(list(countdown(3)))`,
      expectedOutput: "[3, 2, 1]",
      expectedBehaviour: "countdown yields 3, 2, 1 one at a time.",
      hints: [
        "return ends the function on the first pass - and a returned value is not collected by list().",
        "A generator needs yield to hand values out.",
        "yield n pauses instead of exiting, so the loop continues on the next request."
      ],
      solution: {
        code: `def countdown(n):
    while n > 0:
        yield n
        n -= 1

print(list(countdown(3)))`,
        explanation: "With yield, the loop suspends at each value and resumes when asked. The old version exited immediately with a value nobody collected - a silent, error-free bug."
      },
      support: {
        simpler: "return = leave the function. yield = pause, hand one value over, resume later.",
        example: `def once():
    yield 1
print(list(once()))   # [1]`,
        steps: "1. Change return n to yield n.\n2. Run: [3, 2, 1]."
      },
      check: {
        exactOutput: "[3, 2, 1]",
        sourceRequires: [
          { pattern: /yield\s+n/, message: "Hand out values with yield n." }
        ],
        sourceForbids: [
          { pattern: /^\s*return\s+n\s*$/m, message: "return exits immediately; yield pauses. Replace it." }
        ],
        failure: "The generator must produce 3, 2, 1: [3, 2, 1]."
      },
      explanation: "A function that returns inside its loop is not a generator of the loop's values - it is a one-shot function wearing a generator's shape."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Using \`return\` where \`yield\` was meant - the generator silently produces nothing.
- Calling \`list()\` on an infinite iterator - slice with \`islice\` first.
- Confusing iterable with iterator: \`iter()\` turns one into the other; an iterator is consumed once.
- Forgetting that a generator can be iterated exactly once; wrap with \`list()\` or re-create it.

**Summary**

- for loops run the iterator protocol: \`iter()\` then repeated \`next()\` until \`StopIteration\`.
- \`yield\` pauses a generator; it resumes where it left off.
- Lazy pipelines hold one item at a time - that is how infinite sources stay safe.
- \`itertools\` (count, islice, chain) supplies the standard fittings.
`),
    choice("review", "Lesson review", {
      prompt: "Why is list(count(1)) a bug while list(islice(count(1), 3)) is fine?",
      options: [
        { value: "lazy", label: "count is infinite; islice stops pulling after three values, so the source never runs ahead", feedback: "Correct - laziness means production is driven by consumption, and islice stops consuming." },
        { value: "mem", label: "islice compresses the numbers so they fit in memory", feedback: "No compression is involved; it is about how many values are ever requested." },
        { value: "type", label: "count is not an iterable, so list() fails on it directly", feedback: "count is perfectly iterable - infinitely, which is the problem." },
        { value: "copy", label: "islice copies the iterator to a list first", feedback: "islice is as lazy as the source; it just stops after the configured count." }
      ],
      correct: "lazy",
      explanation: "Infinite iterators are safe only in lazy pipelines; islice is the standard way to bound one."
    })
  ],
  commonMistakes: [
    { mistake: "return used instead of yield in a loop", fix: "yield pauses and hands out one value; return exits with nothing collected." },
    { mistake: "Materialising an infinite iterator", fix: "Bound it with islice before list()." },
    { mistake: "Iterating a generator twice", fix: "Generators are single-use; recreate or store the results." }
  ],
  summary: [
    "for = iter() + next() until StopIteration.",
    "yield pauses; the generator resumes on demand.",
    "Lazy pipelines hold one item at a time.",
    "islice bounds infinite sources like count()."
  ]
};