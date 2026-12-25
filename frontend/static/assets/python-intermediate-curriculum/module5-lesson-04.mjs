// Python Intermediate - Module 5, Lesson 4: Sorting
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Sorting",
  minutes: 30,
  objectives: [
    "Sort with sorted() (new list) versus list.sort() (in place) deliberately.",
    "Sort records by a key function, including descending order via negated keys.",
    "Explain stability: equal keys keep their original relative order.",
    "Order by multiple criteria with tuple keys."
  ],
  prerequisites: [
    "Module 1: sorted with key lambdas.",
    "Module 5 Lesson 3: searching presumes sorted order."
  ],
  steps: [
    read("hook", "Order is a feature, not a cosmetic", `
Search needs sorted data. Reports need ranked data. Anything that displays "best first" is sorting. The interesting questions are never "how do I sort numbers" - Python answers that in one call - but: **by what key, in which direction, and may I disturb the original list?**

\`sorted(items, key=...)\` answers with a new list; \`items.sort(key=...)\` rearranges in place and returns None. Confusing those two is the debug exercise. Keys decide the ranking: negate a number for descending, pair criteria into tuples for multi-level order.
`),
    read("keys", "Keys: ranking by a computed value", `
The \`key\` argument of \`sorted\` is called once per item; sorting compares the returned keys:

\`\`\`python
products = [("pen", 3), ("book", 12), ("mug", 3)]
by_price = sorted(products, key=lambda p: p[1])
# [('pen', 3), ('mug', 3), ('book', 12)]
\`\`\`

Three key patterns cover most real rankings:

- **Descending numeric:** \`key=lambda p: -p[1]\` (negation beats \`reverse=True\` when only one criterion descends).
- **Multi-criteria:** \`key=lambda p: (p[1], p[0])\` sorts by price, then name.
- **Length/text transforms:** \`key=len\`, \`key=str.lower\` (Module 1), \`key=lambda w: (len(w), w)\`.

Identity trick: dicts are not orderable, so sorting dicts always needs a key extracting comparable fields - \`key=lambda s: s["score"]\`.
`),
    read("stability", "Stability and the in-place question", `
Python's sort is **stable**: items whose keys compare equal keep their original relative order. The pen stayed before the mug above because both cost 3 and pen came first.

Stability is composable power: sort by name first, then by score, and equal scores remain name-ordered - the second sort's stability preserves the first's work within ties. Multi-pass sorting and tuple keys are two ways to express the same ranking.

The in-place question is about ownership:

- \`sorted(items)\` returns a new list; the original is untouched. Safe default when others may hold the list.
- \`items.sort()\` mutates and returns \`None\`. Assigning its result anywhere destroys your reference: \`items = items.sort()\` sets \`items\` to \`None\` - a classic self-inflicted bug.

Rule of thumb: sort copies unless mutating the original is the point.
`),
    code("guided-sort-products", "Rank products by price, then name", {
      prompt: "Sort products = [(\"pen\", 3), (\"book\", 12), (\"mug\", 3), (\"lamp\", 20)] by price ascending, breaking ties by name. Print each product name on its own line using a loop over the sorted result.",
      instructions: [
        "Use sorted with key=lambda p: (p[1], p[0]).",
        "Loop over the sorted list printing only product[0].",
        "Expected order: mug and pen both cost 3 - mug < pen alphabetically, so mug first, then pen, book, lamp."
      ],
      starterCode: `products = [("pen", 3), ("book", 12), ("mug", 3), ("lamp", 20)]

# Sort by (price, name) and print each name.
pass
`,
      expectedOutput: "mug\npen\nbook\nlamp",
      expectedBehaviour: "Price ties break by name: mug before pen, then book, then lamp.",
      hints: [
        "key=lambda p: (p[1], p[0]) sorts by price first, name second.",
        "Tuples compare element by element: (3, \"mug\") < (3, \"pen\").",
        "Print product[0] inside the loop, not the whole tuple."
      ],
      solution: {
        code: `products = [("pen", 3), ("book", 12), ("mug", 3), ("lamp", 20)]

ranked = sorted(products, key=lambda p: (p[1], p[0]))
for product in ranked:
    print(product[0])
`,
        explanation: "Tuple keys rank by price, then name; the loop prints names in that order."
      },
      support: {
        simpler: "Sort by the pair (price, name). Smaller price first; on ties, smaller name first.",
        example: "items = [(\"b\", 1), (\"a\", 1)]\nprint(sorted(items, key=lambda x: (x[1], x[0])))\n# [('a', 1), ('b', 1)]",
        steps: "1. ranked = sorted(products, key=lambda p: (p[1], p[0])).\n2. Print product[0] for each."
      },
      check: {
        exactOutput: "mug\npen\nbook\nlamp",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /sorted\s*\(/, message: "Rank with sorted(...)." },
          { pattern: /key\s*=\s*lambda/, message: "Use a lambda key for the (price, name) pair." }
        ],
        sourceForbids: [],
        failure: "Expected mug, pen, book, lamp."
      },
      explanation: "Tuple keys express multi-criteria ranking in a single sorted call."
    }),
    code("independent-descending-scores", "Highest score first, names break ties", {
      prompt: "Sort students = [(\"Ada\", 88), (\"Bo\", 95), (\"Cy\", 95)] by score descending, ties by name ascending. Print each name on its own line.",
      instructions: [
        "Use key=lambda s: (-s[1], s[0]) so the numeric criterion descends while the name criterion ascends.",
        "Print names in ranked order: Bo and Cy tie at 95 (Bo first alphabetically), then Ada."
      ],
      starterCode: `students = [("Ada", 88), ("Bo", 95), ("Cy", 95)]

# Rank by descending score, ascending name; print names.
pass
`,
      expectedOutput: "Bo\nCy\nAda",
      expectedBehaviour: "Bo and Cy (95) lead with Bo first on the name tiebreak; Ada (88) is last.",
      hints: [
        "Negate only the score: (-score, name).",
        "reverse=True would flip the name order too - avoid it here.",
        "Tuples compare left to right: (-95, \"Bo\") < (-95, \"Cy\") < (-88, \"Ada\")."
      ],
      solution: {
        code: `students = [("Ada", 88), ("Bo", 95), ("Cy", 95)]

ranked = sorted(students, key=lambda s: (-s[1], s[0]))
for student in ranked:
    print(student[0])
`,
        explanation: "Negating just the numeric key descends scores while names stay ascending."
      },
      support: {
        simpler: "Minus flips numbers only. The name part of the tuple keeps normal ascending order.",
        example: "print(sorted([3, 1, 2], reverse=True))   # [3, 2, 1] - flips everything\nprint(sorted([(\"a\", 1), (\"b\", 1)], key=lambda x: (-x[1], x[0])))\n# [('a', 1), ('b', 1)]",
        steps: "1. key=lambda s: (-s[1], s[0]).\n2. Print names in ranked order."
      },
      check: {
        exactOutput: "Bo\nCy\nAda",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /key\s*=\s*lambda[^)]*-\s*s\[1\]/, message: "Negate the score inside the key lambda." }
        ],
        sourceForbids: [],
        failure: "Expected Bo, Cy, Ada."
      },
      explanation: "Per-criterion negation gives mixed-direction ranking that reverse=True cannot express."
    }),
    debug("debug-sort-mutates", "sorted copied, sort() mutated", {
      prompt: "The report needs the original order preserved for a later print, but items.sort() rearranged the original list, so the final print shows sorted order instead of the original. Change to sorted() so items stays untouched, and print the ranked copy then the original.",
      instructions: [
        "items.sort() mutates in place and returns None.",
        "ranked = sorted(items) leaves items alone.",
        "Print ranked first (1, 2, 3), then items in original order (3, 1, 2)."
      ],
      starterCode: `items = [3, 1, 2]

ranked = items.sort()
print(items)
print(items)
`,
      expectedOutput: "[1, 2, 3]\n[3, 1, 2]",
      expectedBehaviour: "The ranked copy prints sorted; the original list keeps its order.",
      hints: [
        "sorted(items) returns a new list and never touches items.",
        "sort() returns None, so ranked is None in the starter - another reason it fails.",
        "Print ranked, then items."
      ],
      solution: {
        code: `items = [3, 1, 2]

ranked = sorted(items)
print(ranked)
print(items)
`,
        explanation: "sorted() copies before ordering, preserving the original list for later use."
      },
      support: {
        simpler: "sorted() makes a new sorted list. sort() shuffles the original and gives back None.",
        steps: "1. Replace items.sort() with ranked = sorted(items).\n2. Print ranked, then items."
      },
      check: {
        exactOutput: "[1, 2, 3]\n[3, 1, 2]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /sorted\s*\(\s*items\s*\)/, message: "Use sorted(items) to leave the original untouched." }
        ],
        sourceForbids: [
          { pattern: /items\.sort\s*\(/, message: "In-place sort() mutates the original list." }
        ],
        failure: "Expected 1 2 3, then 3 1 2."
      },
      explanation: "sorted() is the non-destructive default; sort() is for when mutation is the intent."
    }),
    choice("check", "Quick check", {
      prompt: "After ranked = items.sort(), what is ranked?",
      options: [
        { value: "none", label: "None - sort() returns None and mutates items in place.", feedback: "Correct - the return value is always None; the sorted list is items itself now." },
        { value: "sortedlist", label: "The sorted list.", feedback: "That is sorted(items). sort() rearranges items and hands back None." },
        { value: "copy", label: "A copy of the sorted list.", feedback: "sort() never copies; it mutates the one list." },
        { value: "error", label: "An error, since assignment is illegal.", feedback: "Assignment is legal; ranked simply becomes None, which bites later." }
      ],
      correct: "none",
      explanation: "list.sort() mutates in place and returns None; sorted() returns a new list."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Assigning the result of \`list.sort()\` (\`None\`) and losing the list.
- Using \`reverse=True\` when only one criterion should descend.
- Sorting dicts without a key (dicts have no natural order).
- Mutating a shared list with \`sort()\` when other code still needs the original order.
- Forgetting stability: equal keys keep input order, which multi-pass sorting relies on.
`),
    choice("review", "Lesson review", {
      prompt: "A function receives a list, ranks a copy for display, and must return the original list unchanged for its caller. Which call?",
      options: [
        { value: "sortedfn", label: "ranked = sorted(items, key=...); work with ranked.", feedback: "Correct - sorted() copies, so the caller's list is never disturbed." },
        { value: "sortmethod", label: "items.sort(key=...); return items.", feedback: "That mutates the caller's list in place - the opposite of the requirement." },
        { value: "bothcopy", label: "Either - they are equivalent.", feedback: "They differ precisely in mutation, which is the whole requirement here." },
        { value: "reverse", label: "sorted(items, reverse=True) then reverse again.", feedback: "Double reversal restores order but wastes work and still returns a copy for no reason." }
      ],
      correct: "sortedfn",
      explanation: "sorted() is the ownership-safe default; sort() is deliberate mutation."
    })
  ],
  commonMistakes: [
    { mistake: "x = items.sort() captures None.", fix: "items.sort() mutates in place; use ranked = sorted(items) for a value." },
    { mistake: "reverse=True flipping tiebreak criteria too.", fix: "Negate numeric keys for per-criterion direction." },
    { mistake: "Sorting dicts with no key.", fix: "Always pass key=lambda d: d[field] (or a tuple of fields)." },
    { mistake: "Mutating shared lists unexpectedly.", fix: "Default to sorted() copies; reserve sort() for owned lists." }
  ],
  summary: [
    "sorted() copies; sort() mutates and returns None.",
    "Keys compute the ranking value once per item.",
    "Tuple keys rank by multiple criteria; negation flips one criterion.",
    "Stable sort preserves input order within equal keys."
  ]
};