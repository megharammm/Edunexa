// Python Advanced - Module 5, Lesson 2: Algorithms in Practice
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Algorithms in Practice",
  minutes: 30,
  objectives: [
    "Use Big-O to reason about how work grows with input size.",
    "Recognise when a linear scan becomes a bottleneck.",
    "Choose an efficient data structure for repeated lookups.",
    "Compare a quadratic approach with a linear or constant-time approach."
  ],
  prerequisites: [
    "Module 5, Lesson 1: Measuring Before Optimizing.",
    "Comfort with lists, dicts and sets."
  ],
  steps: [
    read("hook", "Performance is about growth", `
Big-O describes how the amount of work grows as input grows. It does not predict exact milliseconds; it predicts the shape.

- \O(1)\: constant work. A dict/set lookup stays roughly the same size job.
- \O(n)\: linear work. Scanning a list once grows with the list.
- \O(n^2)\: quadratic work. A loop inside a loop over the same data grows fast.

If a list has 10 items, the difference between 10 and 100 steps is tiny. If it has 100,000 items, the difference between 100,000 and 10,000,000,000 steps is the difference between "fine" and "stuck".

The question to ask is not "is this fast?" but "what happens when the input is 10x bigger?"
`),
    read("structures", "Data structures encode performance choices", `
The right data structure often removes the need for clever code.

\`\`\`python
# O(n) lookup: scan every name
if name in names_list:
    ...

# O(1) average lookup: hash table
if name in names_set:
    ...
\`\`\`

A list is great when order matters or you need indexed access. A set is great for membership tests. A dict is great for key-to-value lookup.

A common real-world slowdown is repeated membership tests inside a loop:

\`\`\`python
# O(n*m): for each request, scan allowed list
for req in requests:
    if req in allowed_list:
        ...
\`\`\`

Converting \allowed_list\ to a set once makes each check O(1) on average, so the whole job becomes O(n + m) instead of O(n*m).
`),
    read("tradeoffs", "Pick the simplest structure that fits", `
Efficient does not mean "use the fanciest structure". It means "match the structure to the operation".

| Need | Good default | Why |
|---|---|---|
| Ordered sequence | list | preserves order, indexed access |
| Fast membership | set | hash lookup |
| Fast key -> value | dict | hash lookup by key |
| Small fixed record | tuple/dataclass | clear structure |

Also consider memory and clarity. A set uses extra memory to buy faster lookups. That trade is worth it when lookups are frequent or data is large. If you check membership twice in a five-item list, a list is fine.

Measure or reason from the workload: how big is the data, and how many times does the operation run?
`),
    code("guided-lookup", "Replace a repeated scan with a set", {
      prompt: "Complete the function so it returns requested IDs that are allowed, preserving request order and avoiding repeated list scans.",
      instructions: [
        "Convert allowed_ids to a set once before the loop.",
        "Loop through requested_ids in order.",
        "Append an ID only when it is present in the allowed set."
      ],
      starterCode: `def allowed_requests(requested_ids, allowed_ids):
    allowed = set()  # TODO: build from allowed_ids
    result = []
    for req in requested_ids:
        # TODO: check membership using the set
        pass
    return result

print(allowed_requests([3, 9, 2, 9, 1], [1, 2, 3]))`,
      expectedOutput: "[3, 2, 1]",
      expectedBehaviour: "The function keeps request order, removes IDs not in the allowed set, and uses set membership for fast checks.",
      hints: [
        "Build the set once: allowed = set(allowed_ids).",
        "Use 'if req in allowed:' inside the loop.",
        "Append req to result when the check passes."
      ],
      solution: {
        code: `def allowed_requests(requested_ids, allowed_ids):
    allowed = set(allowed_ids)
    result = []
    for req in requested_ids:
        if req in allowed:
            result.append(req)
    return result

print(allowed_requests([3, 9, 2, 9, 1], [1, 2, 3]))`,
        explanation: "The set makes each membership test O(1) on average. Building it once costs O(m), and the full pass is O(n + m) instead of scanning the allowed list for every request."
      },
      support: {
        simpler: "A set answers 'is this item present?' much faster than scanning a list repeatedly.",
        example: `allowed = set([1, 2, 3])
print(2 in allowed)`,
        steps: "1. Turn allowed_ids into a set.\n2. Loop through requested_ids.\n3. Append matches in order."
      },
      check: {
        exactOutput: "[3, 2, 1]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /set\(allowed_ids\)/, message: "Convert allowed_ids to a set once." },
          { pattern: /if\s+req\s+in\s+allowed/, message: "Check membership against the set." },
          { pattern: /append\(/, message: "Collect matching IDs in result." }
        ],
        sourceForbids: [
          { pattern: /if\s+req\s+in\s+allowed_ids/, message: "Use the set for membership checks, not the original list." }
        ],
        failure: "Build a set once, then filter requested_ids by set membership while preserving order."
      },
      explanation: "The data-structure choice changes the growth rate of the whole operation."
    }),
    code("independent-first-duplicate", "Find the first duplicate efficiently", {
      prompt: "Write first_duplicate(values) that returns the first value seen twice, or None if there is no duplicate.",
      instructions: [
        "Track values you have already seen in a set.",
        "Scan the list from left to right.",
        "Return immediately when you find a value already in the seen set.",
        "Return None if the loop finishes without a duplicate."
      ],
      starterCode: `def first_duplicate(values):
    # TODO: return the first repeated value, or None
    pass

print(first_duplicate(["a", "b", "c", "b", "a"]))
print(first_duplicate([1, 2, 3]))`,
      expectedOutput: "b\nNone",
      expectedBehaviour: "The function returns the first value encountered twice. It uses a seen set so each lookup is constant time on average.",
      hints: [
        "Create seen = set() before the loop.",
        "If value is in seen, return it.",
        "Otherwise add value to seen."
      ],
      solution: {
        code: `def first_duplicate(values):
    seen = set()
    for value in values:
        if value in seen:
            return value
        seen.add(value)
    return None

print(first_duplicate(["a", "b", "c", "b", "a"]))
print(first_duplicate([1, 2, 3]))`,
        explanation: "The seen set remembers what has already appeared. This makes the scan linear time, while comparing every pair would be quadratic."
      },
      support: {
        simpler: "A seen-set is the standard pattern for duplicate detection.",
        example: `seen = set()
for item in items:
    if item in seen:
        ...
    seen.add(item)`,
        steps: "1. Make an empty seen set.\n2. For each value, return it if already seen.\n3. Otherwise store it.\n4. Return None at the end."
      },
      check: {
        exactOutput: "b\nNone",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /seen\s*=\s*set\(\)/, message: "Track seen values in a set." },
          { pattern: /if\s+value\s+in\s+seen/, message: "Check whether the current value was seen before." },
          { pattern: /return\s+None/, message: "Return None when no duplicate exists." }
        ],
        sourceForbids: [],
        failure: "Return the first repeated value using a seen set, or None when there is no duplicate."
      },
      explanation: "The algorithm is simple because the data structure does the heavy lifting."
    }),
    debug("debug-quadratic", "Fix the accidental quadratic check", {
      prompt: "This function works but checks duplicates by scanning the list again for every item. Fix it to use a seen set while keeping the same output.",
      instructions: [
        "Replace the inner count-style scan with a seen set.",
        "Keep the function name and printed result the same.",
        "Return the first duplicate or None."
      ],
      starterCode: `def first_duplicate(values):
    for i, value in enumerate(values):
        if value in values[:i]:
            return value
    return None

print(first_duplicate([4, 7, 4, 9]))
print(first_duplicate([1, 2, 3]))`,
      brokenCode: `def first_duplicate(values):
    for i, value in enumerate(values):
        if value in values[:i]:
            return value
    return None

print(first_duplicate([4, 7, 4, 9]))
print(first_duplicate([1, 2, 3]))`,
      brokenOutput: "4\nNone",
      fixedOutput: "4\nNone",
      expectedOutput: "4\nNone",
      diagnosis: "The slice values[:i] creates a new list and scans it on every iteration. The result is correct but the work grows quadratically.",
      fixedCode: `def first_duplicate(values):
    seen = set()
    for value in values:
        if value in seen:
            return value
        seen.add(value)
    return None

print(first_duplicate([4, 7, 4, 9]))
print(first_duplicate([1, 2, 3]))`,
      hints: [
        "A seen set gives O(1) average membership checks.",
        "You no longer need enumerate or slicing."
      ],
      solution: {
        code: `def first_duplicate(values):
    seen = set()
    for value in values:
        if value in seen:
            return value
        seen.add(value)
    return None

print(first_duplicate([4, 7, 4, 9]))
print(first_duplicate([1, 2, 3]))`,
        explanation: "The fixed version keeps the same behaviour but removes repeated scans. For large inputs this changes the growth curve, not just a tiny constant."
      },
      explanation: "Correctness is necessary but not enough when the same answer can be produced with far less work.",
      support: {
        simpler: "If you are scanning the past for every item, consider a set.",
        example: "seen = set(); seen.add(value)"
      },
      rubric: { passed: "Uses a seen set and keeps output the same.", failed: "Replace values[:i] scanning with set membership." },
      check: {
        type: "exact-output",
        exactOutput: "4\nNone",
        expectedOutput: "4\nNone",
        sourceRequires: [
          { pattern: /seen\s*=\s*set\(\)/, message: "Use a seen set for efficient lookups." }
        ],
        sourceForbids: [
          { pattern: /values\[:i\]/, message: "Do not rescan a slice for every element." }
        ],
        hints: ["Track seen values in a set."]
      }
    }),
    summary("m5l2-summary", "Choose the growth curve", `
Algorithmic performance is mostly about growth.

- Big-O describes how work scales with input size.
- Repeated list scans often become O(n*m) or O(n^2) problems.
- Sets and dicts provide fast average-case membership and lookup.
- The best fix is often a better data structure, not more complicated code.
`),
    choice("m5l2-choice", "Best structure", {
      prompt: "You need to check thousands of incoming IDs against an allow-list many times per second. What is the best first change?",
      options: [
        { value: "set", label: "Convert the allow-list to a set and test membership there", feedback: "Correct. Set membership is average O(1), which removes repeated full scans." },
        { value: "sort", label: "Sort the incoming IDs alphabetically and keep the allow-list as a list", feedback: "Sorting incoming IDs does not make list membership checks constant time." },
        { value: "print", label: "Add print statements so you can see each comparison", feedback: "Printing adds overhead and does not improve the algorithm." },
        { value: "nest", label: "Use a nested loop so every ID is compared carefully", feedback: "That is the expensive pattern you want to avoid." }
      ],
      correct: "set",
      explanation: "When the workload is repeated membership testing, a hash set is usually the right default."
    })
  ],
  commonMistakes: [
    { mistake: "Using a list for repeated membership tests", fix: "Use a set when you mainly need to ask 'is this value present?'." },
    { mistake: "Confusing a small benchmark win with a better growth rate", fix: "Think about how the solution behaves as n grows, not only on tiny inputs." },
    { mistake: "Optimising by adding complexity before measuring the workload", fix: "Pick the simplest data structure that fits the operation and data size." }
  ],
  summary: [
    "Big-O is a growth model for work as input size increases.",
    "Sets and dicts remove repeated linear scans for membership and lookup.",
    "A better data structure often gives the biggest performance win."
  ]
};
