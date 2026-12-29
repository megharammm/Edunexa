// Python Intermediate - Module 5, Lesson 2: Measuring Cost
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Measuring Cost",
  minutes: 30,
  objectives: [
    "Count elementary operations in a loop and relate the count to input size n.",
    "Distinguish constant, linear and quadratic growth with concrete numbers.",
    "Explain why the dominant term decides long-run cost.",
    "Measure before optimizing: instrument loops instead of guessing."
  ],
  prerequisites: [
    "Module 5 Lesson 1: choosing structures by operation cost.",
    "Python Basics: loops, nested loops and counters."
  ],
  steps: [
    read("hook", "Twice the data, how much slower?", `
A search over 10 items feels instant. Over 10,000 items it still feels fine. Over 10 million, the same code crawls - and nothing about the code changed. Only n did.

**Measuring cost** means predicting that curve before it bites: how many elementary operations does the algorithm perform as a function of input size? The answer, written with Big-O notation, is the algorithm's growth family: constant O(1), linear O(n), quadratic O(n^2), logarithmic O(log n).

This lesson counts operations by hand - the honest way to learn what the notation means - then reads the families off the counts.
`),
    read("counting", "Counting operations, then naming the growth", `
Take linear search for a value in a list of n items. In the worst case it compares every item: n comparisons. Double n, double the comparisons. That proportionality is **O(n)**, linear.

Nested loops over all pairs compare roughly n * n / 2 pairs. Double n and the count roughly quadruples: **O(n^2)**, quadratic. The \`/ 2\` and other constants do not change the family - as n grows, the n^2 term dominates everything else.

Halving algorithms (binary search, Lesson 3) compare about log2(n) items: n = 1024 needs 10 comparisons. Doubling n adds exactly one.

| n | linear | quadratic pairs | halving |
|---|---|---|---|
| 10 | 10 | 45 | ~4 |
| 100 | 100 | 4,950 | ~7 |
| 1,000 | 1,000 | 499,500 | ~10 |

Read the table by columns: linear tracks n, quadratic tracks n^2, halving barely moves. Choosing the family matters more than micro-tuning constants inside the wrong family.
`),
    read("measuring", "Instrument first, conclude second", `
Op counts are predictions; measurements keep them honest. The professional habit: add a counter, run representative inputs, and compare growth rates before optimizing anything.

\`\`\`python
comparisons = 0
for item in items:
    comparisons += 1
    if item == target:
        break
print(comparisons)
\`\`\`

Three measurement rules:

- **Vary n.** One timing at one size cannot reveal a growth family. Run 10, 100, 1,000 and watch the ratios.
- **Count the dominant operation** (comparisons, inner-loop iterations), not every bytecode.
- **Suspect the loops you wrote last.** Quadratic behavior usually hides in a membership test (\`in\` on a list) inside another loop - Lesson 1's dedupe trap.

The exercises instrument searches and pair loops with counters, then print the counts so the families are visible as numbers, not slogans.
`),
    code("guided-count-search", "Count comparisons in a linear search", {
      prompt: "Write linear_count(items, target) returning (index, comparisons) by scanning in order, counting every comparison including the successful one, and breaking on a match. Return (-1, comparisons) when absent. Print both components for a hit and a miss.",
      instructions: [
        "Loop with enumerate; increment comparisons before each equality check.",
        "On match, return (index, comparisons) immediately.",
        "After the loop, return (-1, comparisons).",
        "Print search result for target 7 in [4, 9, 7, 1] as index then count on one line; then target 3."
      ],
      starterCode: `def linear_count(items, target):
    comparisons = 0
    # Scan in order counting comparisons; return (index, comparisons).
    # Return (-1, comparisons) when absent.
    pass


index, count = linear_count([4, 9, 7, 1], 7)
print(index, count)
index, count = linear_count([4, 9, 7, 1], 3)
print(index, count)
`,
      expectedOutput: "2 3\n-1 4",
      expectedBehaviour: "Target 7 is found at index 2 after 3 comparisons; missing 3 costs all 4 comparisons and returns -1.",
      hints: [
        "for index, item in enumerate(items): comparisons += 1; if item == target: return index, comparisons",
        "The successful comparison counts too - increment before checking.",
        "A miss never breaks early, so comparisons equals len(items)."
      ],
      solution: {
        code: `def linear_count(items, target):
    comparisons = 0
    for index, item in enumerate(items):
        comparisons += 1
        if item == target:
            return index, comparisons
    return -1, comparisons


index, count = linear_count([4, 9, 7, 1], 7)
print(index, count)
index, count = linear_count([4, 9, 7, 1], 3)
print(index, count)
`,
        explanation: "Counting before the check makes hit = position + 1 comparisons and miss = n comparisons: linear growth made visible."
      },
      support: {
        simpler: "Every item you look at costs one comparison. Count them as you go.",
        example: "def find(xs, t):\n    for i, x in enumerate(xs):\n        if x == t:\n            return i\n    return -1",
        steps: "1. comparisons += 1 before each check.\n2. Return (index, comparisons) on hit.\n3. Return (-1, comparisons) at the end."
      },
      check: {
        exactOutput: "2 3\n-1 4",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /comparisons\s*\+=\s*1/, message: "Count every comparison with comparisons += 1." },
          { pattern: /return\s+-1\s*,\s*comparisons/, message: "Return (-1, comparisons) on a miss." }
        ],
        sourceForbids: [],
        failure: "Expected 2 3, then -1 4."
      },
      explanation: "The counter turns Big-O from notation into an observable number that tracks n."
    }),
    code("independent-count-pairs", "Count all pairs in a nested loop", {
      prompt: "For n = 4, count how many inner iterations a double loop over range(n) with j > i performs, incrementing a counter in the innermost body. Print the count.",
      instructions: [
        "Outer loop i over range(n); inner loop j over range(i + 1, n).",
        "Increment pairs inside the inner body for each (i, j) combination.",
        "Print pairs - for n = 4 there are 6 unordered pairs."
      ],
      starterCode: `n = 4
pairs = 0

# Nested loops counting pairs with j > i.
pass

print(pairs)
`,
      expectedOutput: "6",
      expectedBehaviour: "Six unordered pairs from 4 items print as 6.",
      hints: [
        "for i in range(n): for j in range(i + 1, n): pairs += 1",
        "i=0 gives 3 pairs, i=1 gives 2, i=2 gives 1, i=3 gives 0.",
        "3 + 2 + 1 = 6, which is n*(n-1)/2 for n=4."
      ],
      solution: {
        code: `n = 4
pairs = 0

for i in range(n):
    for j in range(i + 1, n):
        pairs += 1

print(pairs)
`,
        explanation: "The inner loop runs n-1, n-2, ... times: the triangular count 6 is quadratic growth in miniature."
      },
      support: {
        simpler: "Each i pairs with every j after it. Count those handshakes.",
        example: "for i in range(3):\n    for j in range(i + 1, 3):\n        print(i, j)\n# (0,1) (0,2) (1,2) -> 3 pairs",
        steps: "1. Outer i, inner j from i+1.\n2. pairs += 1 in the inner body.\n3. Print pairs."
      },
      check: {
        exactOutput: "6",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /range\s*\(\s*i\s*\+\s*1\s*,\s*n\s*\)/, message: "Inner loop should start at i + 1." },
          { pattern: /pairs\s*\+=\s*1/, message: "Count each pair with pairs += 1." }
        ],
        sourceForbids: [],
        failure: "Expected 6."
      },
      explanation: "Triangular pair counts are the concrete face of O(n^2): double n, roughly quadruple the work."
    }),
    debug("debug-reset-counter", "The counter that resets every iteration", {
      prompt: "linear_count should return (2, 3) for target 7 in [4, 9, 7, 1], but it prints (2, 1) because the counter resets inside the loop. Fix the counter placement.",
      instructions: [
        "The count must accumulate across the whole scan.",
        "comparisons = 0 belongs before the loop, not inside it.",
        "Move the initialization; change nothing else."
      ],
      starterCode: `def linear_count(items, target):
    for index, item in enumerate(items):
        comparisons = 0
        comparisons += 1
        if item == target:
            return index, comparisons
    return -1, comparisons


index, count = linear_count([4, 9, 7, 1], 7)
print(index, count)
`,
      expectedOutput: "2 3",
      expectedBehaviour: "The count accumulates to 3 comparisons for the hit at index 2.",
      hints: [
        "Resetting inside the loop makes every count per-item, not cumulative.",
        "comparisons = 0 before the for line.",
        "Then comparisons += 1 inside is correct as-is."
      ],
      solution: {
        code: `def linear_count(items, target):
    comparisons = 0
    for index, item in enumerate(items):
        comparisons += 1
        if item == target:
            return index, comparisons
    return -1, comparisons


index, count = linear_count([4, 9, 7, 1], 7)
print(index, count)
`,
        explanation: "Accumulators live outside the loop they measure; inside, they restart every iteration."
      },
      support: {
        simpler: "A bucket you empty every step can never fill up. Initialize it once, before the loop.",
        steps: "1. Move comparisons = 0 above the for.\n2. Run again."
      },
      check: {
        exactOutput: "2 3",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /comparisons\s*=\s*0\s*\n\s*for/, message: "Initialize the counter before the loop." }
        ],
        sourceForbids: [],
        failure: "Expected 2 3."
      },
      explanation: "Instrumentation has the same scoping rules as the algorithm: accumulators start before the loop."
    }),
    choice("check", "Quick check", {
      prompt: "An algorithm performs about n * n / 2 operations. What happens to its cost when n doubles?",
      options: [
        { value: "quadruple", label: "Roughly quadruples - quadratic growth.", feedback: "Correct - (2n)^2 / 2 is four times n^2 / 2." },
        { value: "double", label: "It doubles - linear growth.", feedback: "Doubling is linear's signature; n^2 grows with the square." },
        { value: "same", label: "It stays about the same.", feedback: "Constant-time algorithms do that; pair counting does not." },
        { value: "halve", label: "It halves per element.", feedback: "Halving describes binary search comparisons, not pair counts." }
      ],
      correct: "quadruple",
      explanation: "Quadratic counts scale with n squared: double the input, quadruple the work."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Guessing cost from one timing at one size instead of counting across sizes.
- Resetting counters inside the loop being measured.
- Sweating constant factors (the \`/2\` in n^2/2) while the growth family dominates.
- Missing the hidden quadratic: a list \`in\` test inside another loop.
- Optimizing constants before identifying the dominant term.
`),
    choice("review", "Lesson review", {
      prompt: "Linear search over 1,000 items costs 1,000 comparisons worst-case. A halving search costs about how many?",
      options: [
        { value: "ten", label: "About 10 - log2(1000) is roughly 10.", feedback: "Correct - each halving discards half the remaining range." },
        { value: "hundred", label: "About 100.", feedback: "100 would be n/10 thinking; halving reaches ~10 steps." },
        { value: "five-hundred", label: "About 500.", feedback: "That is one halving step, not the whole search." },
        { value: "thousand", label: "Also about 1,000.", feedback: "Halving shrinks the candidate range exponentially faster." }
      ],
      correct: "ten",
      explanation: "Binary search comparisons grow logarithmically: ~10 for a thousand items."
    })
  ],
  commonMistakes: [
    { mistake: "Initializing measured counters inside the loop.", fix: "Accumulators start before the loop they measure." },
    { mistake: "Judging growth from a single input size.", fix: "Vary n and watch ratios between runs." },
    { mistake: "Ignoring hidden quadratics (membership inside loops).", fix: "Swap the inner list scan for a set/dict when the question is membership." },
    { mistake: "Micro-optimizing constants in the wrong growth family.", fix: "Fix the family first (e.g. search halving); constants second." }
  ],
  summary: [
    "Operation counts as a function of n define the growth family.",
    "Linear tracks n; pair loops track n^2; halving tracks log n.",
    "Instrument with counters and vary n before concluding anything.",
    "Constants fade; dominant terms decide long-run cost."
  ]
};