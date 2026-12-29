// Python Intermediate - Module 5, Lesson 3: Searching
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Searching",
  minutes: 30,
  objectives: [
    "Implement linear search returning index or -1, and state its worst case.",
    "Implement binary search on sorted data with low/high bounds and midpoint.",
    "Explain why binary search requires sorted input and fails silently otherwise.",
    "Find the first occurrence when duplicates exist, by narrowing correctly."
  ],
  prerequisites: [
    "Module 5 Lesson 2: measuring cost and counting comparisons.",
    "Module 5 Lesson 1: dict lookup as the non-ordered alternative."
  ],
  steps: [
    read("hook", "Two searches, two philosophies", `
Lesson 2 counted linear search honestly: a miss costs every comparison. Sorted data offers a better bargain. Compare the middle element once, and half the data is eliminated - then half of what remains, then half again. Ten comparisons settle a thousand items.

That bargain has a precondition: the data must be **sorted** by the same key you search. Binary search on unsorted data does not crash; it confidently returns wrong answers. This lesson builds both searches, counts them, and breaks binary search deliberately to see why the precondition matters.
`),
    read("linear", "Linear search: simple, general, O(n)", `
Linear search scans from the start until the target appears:

\`\`\`python
def find(items, target):
    for index, item in enumerate(items):
        if item == target:
            return index
    return -1
\`\`\`

Properties worth stating precisely:

- Worst case (miss, or target last): n comparisons. Best case: 1.
- Works on any iterable, any order, any equality notion (use a key function variant for records).
- Returns the **first** occurrence naturally, because the scan stops at the first hit.

For small or unsorted data, linear search is the right tool - its constant factors are tiny and it cannot be fooled by disorder.
`),
    read("binary", "Binary search: halving with bounds", `
Binary search maintains a candidate range \`[low, high]\` (inclusive indices) guaranteed to contain the target if it exists:

\`\`\`python
def binary_search(items, target):
    low = 0
    high = len(items) - 1
    while low <= high:
        mid = (low + high) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            low = mid + 1       # target is in the right half
        else:
            high = mid - 1      # target is in the left half
    return -1
\`\`\`

Each iteration discards half the range: comparisons grow as log2(n). The three classic bugs live in the details:

- **Updating \`low = mid\`** (instead of \`mid + 1\`) loops forever when the range narrows to one element.
- **Updating \`high = mid\`** (instead of \`mid - 1\`) has the same one-element-range failure.
- **Searching unsorted data** returns -1 for present values, silently.

Duplicates: the algorithm above returns whichever copy the midpoint lands on. Returning the **first** copy means: on a hit, record the index and keep searching the left half (\`high = mid - 1\`) until the range empties.
`),
    code("guided-binary-search", "Binary search on sorted scores", {
      prompt: "Complete binary_search for the sorted list [10, 20, 30, 40, 50, 60, 70] using low/high bounds. Print binary_search for 50 and for 35.",
      instructions: [
        "low starts 0, high starts len(items) - 1; loop while low <= high.",
        "mid = (low + high) // 2; compare items[mid] with target.",
        "Hit returns mid; below moves low to mid + 1; above moves high to mid - 1.",
        "Return -1 after the loop."
      ],
      starterCode: `def binary_search(items, target):
    low = 0
    high = len(items) - 1
    # Loop while low <= high, halving the range each step.
    # Return the index on a hit, -1 when the range empties.
    pass


scores = [10, 20, 30, 40, 50, 60, 70]
print(binary_search(scores, 50))
print(binary_search(scores, 35))
`,
      expectedOutput: "4\n-1",
      expectedBehaviour: "50 is found at index 4; 35 is absent and returns -1.",
      hints: [
        "mid = (low + high) // 2 inside while low <= high:",
        "items[mid] < target means low = mid + 1 (discard left half).",
        "The loop ending without return means absent: return -1."
      ],
      solution: {
        code: `def binary_search(items, target):
    low = 0
    high = len(items) - 1
    while low <= high:
        mid = (low + high) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1


scores = [10, 20, 30, 40, 50, 60, 70]
print(binary_search(scores, 50))
print(binary_search(scores, 35))
`,
        explanation: "Bounds halve each iteration; a miss empties the range and falls through to -1."
      },
      support: {
        simpler: "Look at the middle. Too small? Go right. Too big? Go left. Repeat until found or no range remains.",
        example: "def find(xs, t):\n    lo, hi = 0, len(xs) - 1\n    while lo <= hi:\n        m = (lo + hi) // 2\n        if xs[m] == t:\n            return m\n        if xs[m] < t:\n            lo = m + 1\n        else:\n            hi = m - 1\n    return -1",
        steps: "1. low=0, high=len-1.\n2. While low<=high: mid, compare, shrink half.\n3. Return mid or -1."
      },
      check: {
        exactOutput: "4\n-1",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /low\s*=\s*mid\s*\+\s*1/, message: "Move low past mid when the target is larger." },
          { pattern: /high\s*=\s*mid\s*-\s*1/, message: "Move high before mid when the target is smaller." },
          { pattern: /while\s+low\s*<=\s*high/, message: "Loop while the candidate range is non-empty." }
        ],
        sourceForbids: [],
        failure: "Expected 4, then -1."
      },
      explanation: "Correct bound updates (mid + 1 / mid - 1) guarantee the range shrinks every iteration."
    }),
    code("independent-first-occurrence", "First occurrence among duplicates", {
      prompt: "In [5, 7, 7, 7, 9], return the first index of 7 using a linear scan that stops at the first hit. Print the index, then print the result for a missing target 6 as -1 from the same function.",
      instructions: [
        "Write find_first(items, target) scanning with enumerate.",
        "Return index immediately on the first equality.",
        "Return -1 after the loop completes.",
        "Print find_first for 7 and for 6."
      ],
      starterCode: `def find_first(items, target):
    # Scan in order; return the first matching index or -1.
    pass


values = [5, 7, 7, 7, 9]
print(find_first(values, 7))
print(find_first(values, 6))
`,
      expectedOutput: "1\n-1",
      expectedBehaviour: "The first 7 sits at index 1 (not 2 or 3); 6 is absent and returns -1.",
      hints: [
        "for index, item in enumerate(items): if item == target: return index",
        "Returning inside the loop guarantees the FIRST match, unlike binary search midpoints.",
        "Falling off the end of the loop means absent: return -1."
      ],
      solution: {
        code: `def find_first(items, target):
    for index, item in enumerate(items):
        if item == target:
            return index
    return -1


values = [5, 7, 7, 7, 9]
print(find_first(values, 7))
print(find_first(values, 6))
`,
        explanation: "In-order scanning with immediate return yields the first occurrence by construction."
      },
      support: {
        simpler: "Walk left to right and stop at the first match you meet. That match is the first occurrence.",
        example: "def first(xs, t):\n    for i, x in enumerate(xs):\n        if x == t:\n            return i\n    return -1",
        steps: "1. Enumerate in order.\n2. Return on first equality.\n3. -1 after the loop."
      },
      check: {
        exactOutput: "1\n-1",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /for\s+index\s*,\s*item\s+in\s+enumerate\s*\(/, message: "Scan with enumerate to track the index." }
        ],
        sourceForbids: [],
        failure: "Expected 1, then -1."
      },
      explanation: "Early return on an in-order scan is the first-occurrence guarantee."
    }),
    debug("debug-binary-bound", "The bound that never moves", {
      prompt: "binary_search for 70 never arrives at index 6 because low = mid (without + 1) stalls when the range narrows to one element. Fix the bound update so the search reaches the right half.",
      instructions: [
        "When items[mid] < target, the midpoint itself must be excluded: low = mid + 1.",
        "With low = mid, a one-element range [x, x] with items[x] < target never shrinks on the left... trace it: low stays, mid stays, wrong return path.",
        "Change only the low update."
      ],
      starterCode: `def binary_search(items, target):
    low = 0
    high = len(items) - 1
    while low <= high:
        mid = (low + high) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            low = mid
        else:
            high = mid - 1
    return -1


scores = [10, 20, 30, 40, 50, 60, 70]
print(binary_search(scores, 70))
`,
      expectedOutput: "6",
      expectedBehaviour: "70 is found at index 6 once low excludes the midpoint.",
      hints: [
        "low = mid + 1 discards the midpoint and everything left of it.",
        "low = mid can repeat the same mid forever on a shrinking range.",
        "Mirror rule: high = mid - 1 already excludes on the other side."
      ],
      solution: {
        code: `def binary_search(items, target):
    low = 0
    high = len(items) - 1
    while low <= high:
        mid = (low + high) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1


scores = [10, 20, 30, 40, 50, 60, 70]
print(binary_search(scores, 70))
`,
        explanation: "Excluding the midpoint on both updates guarantees the range shrinks every iteration."
      },
      support: {
        simpler: "If mid is too small, the answer is strictly right of mid. Start the new range at mid + 1.",
        steps: "1. Change low = mid to low = mid + 1.\n2. Run again."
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
          { pattern: /low\s*=\s*mid\s*\+\s*1/, message: "Exclude the midpoint with low = mid + 1." }
        ],
        sourceForbids: [
          { pattern: /low\s*=\s*mid\s*\n/, message: "low = mid alone can stall the search." }
        ],
        failure: "Expected 6."
      },
      explanation: "Both bound updates must exclude the midpoint, or a one-element range repeats forever."
    }),
    choice("check", "Quick check", {
      prompt: "Binary search is run on [30, 10, 50, 20] (unsorted) for target 20. What is the reliable expectation?",
      options: [
        { value: "wrong", label: "It may return -1 or a wrong index - results are meaningless on unsorted data.", feedback: "Correct - halving discards ranges that were never ordered, so present values get eliminated." },
        { value: "found", label: "It still finds 20 because every element gets compared.", feedback: "Midpoints do not visit every element; eliminated halves are never examined." },
        { value: "error", label: "It raises an exception immediately.", feedback: "No error exists; the failure is silent wrong answers, which is worse." },
        { value: "sorted", label: "Python sorts it automatically before searching.", feedback: "Nothing sorts implicitly; the precondition is the caller's job." }
      ],
      correct: "wrong",
      explanation: "Binary search's precondition is sorted input; violating it yields confident wrong answers."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- \`low = mid\` / \`high = mid\` bound updates that stall on one-element ranges.
- Binary searching unsorted data and trusting the -1.
- Returning any duplicate instead of recording and narrowing for the first.
- Off-by-one in \`high = len(items) - 1\` initialization.
- Using binary search on tiny or unsorted data where linear scanning is simpler and safer.
`),
    choice("review", "Lesson review", {
      prompt: "You need the index of a name in a list that changes constantly, and users need the FIRST match. Best search?",
      options: [
        { value: "linear", label: "Linear scan with early return - first match by construction, no ordering to maintain.", feedback: "Correct - changing unsorted data must be scanned in order." },
        { value: "binary", label: "Binary search, re-sorting after every change.", feedback: "Re-sorting on every change costs more than scanning, and duplicates return arbitrary copies." },
        { value: "dict", label: "A dict from name to first index, rebuilt per query.", feedback: "Rebuilding is a scan anyway; if the data is stable between queries, caching the dict is a fine later optimization." },
        { value: "set", label: "A set of names.", feedback: "Sets answer membership, not positions." }
      ],
      correct: "linear",
      explanation: "Unsorted, changing data with first-match needs: in-order scan with early return."
    })
  ],
  commonMistakes: [
    { mistake: "low = mid without + 1 (stalls).", fix: "low = mid + 1 excludes the examined midpoint." },
    { mistake: "Binary search on unsorted data.", fix: "Sort first (or scan linearly); unsorted halving discards present values." },
    { mistake: "Returning an arbitrary duplicate midpoint hit.", fix: "Record the hit and keep narrowing left for the first." },
    { mistake: "high initialized to len(items).", fix: "Inclusive bounds: high = len(items) - 1." }
  ],
  summary: [
    "Linear search: O(n), any order, first match by early return.",
    "Binary search: O(log n), sorted only, bounds must exclude the midpoint.",
    "Unsorted binary search fails silently with wrong answers.",
    "First-occurrence needs in-order scan or record-and-narrow-left."
  ]
};