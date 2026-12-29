// Python Intermediate - Module 5, Lesson 6: Module 5 Assessment
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 5 Assessment",
  minutes: 40,
  objectives: [
    "Count frequencies and report a winner with a dict in one pass.",
    "Binary-search sorted data and return -1 for absent values.",
    "Rank records by a numeric key descending with a name tiebreak.",
    "Use a list as a stack to match brackets, and repair a deque's wrong end."
  ],
  prerequisites: [
    "Module 5 Lessons 1-5: structures, cost, searching, sorting, stacks/queues."
  ],
  steps: [
    read("brief", "How this assessment works", `
Structure choice, cost counting, searching, sorting and disciplined containers - assessed together, the way real code combines them.

Each task is small and prints a verifiable report. The debug task gives you a deque that removes from the wrong end; name the discipline it violates, fix the end, and move on.
`),
    code("assess-frequency-winner", "Most frequent word, counted once", {
      prompt: "Count frequencies in [\"red\", \"blue\", \"red\", \"green\", \"blue\", \"red\"] with a dict. Print the counts dict, then the most frequent word (first seen wins ties).",
      instructions: [
        "One loop with counts[word] = counts.get(word, 0) + 1.",
        "Print counts (insertion order red, blue, green).",
        "Scan the word list with strict > to keep the first maximum; print it."
      ],
      starterCode: `words = ["red", "blue", "red", "green", "blue", "red"]

counts = {}
# Count with get(word, 0) + 1, print counts.
# Scan for the winner with strict >; print it.
pass
`,
      expectedOutput: "{'red': 3, 'blue': 2, 'green': 1}\nred",
      expectedBehaviour: "Counts print in first-seen order; red (3) wins.",
      hints: [
        "counts[word] = counts.get(word, 0) + 1 in one loop.",
        "Winner scan: update only when counts[word] > best_count.",
        "Strict > keeps the earliest word on ties."
      ],
      solution: {
        code: `words = ["red", "blue", "red", "green", "blue", "red"]

counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1

print(counts)

best_word = words[0]
best_count = counts[words[0]]
for word in words:
    if counts[word] > best_count:
        best_count = counts[word]
        best_word = word
print(best_word)
`,
        explanation: "One-pass dict counting plus a strict-scan winner gives deterministic, first-seen results."
      },
      support: {
        simpler: "Count in a dict, then walk the words keeping the biggest count seen so far.",
        example: "c = {}\nfor w in [\"a\", \"a\", \"b\"]:\n    c[w] = c.get(w, 0) + 1\nprint(c)\n# {'a': 2, 'b': 1}",
        steps: "1. Count with get(word, 0) + 1.\n2. Print counts.\n3. Strict-> scan for the winner."
      },
      check: {
        exactOutput: "{'red': 3, 'blue': 2, 'green': 1}\nred",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /\.get\s*\(\s*word\s*,\s*0\s*\)/, message: "Count with get(word, 0) + 1." }
        ],
        sourceForbids: [],
        failure: "Expected the counts dict, then red."
      },
      explanation: "Dict counting is linear; the winner scan is deterministic with strict comparison."
    }),
    code("assess-binary-miss", "Binary search that admits a miss", {
      prompt: "Binary-search [3, 9, 14, 22, 31, 45] for 31 and for 30. Print both results (index, then -1).",
      instructions: [
        "Use low/high bounds with midpoint exclusion on both updates.",
        "Return mid on hit; return -1 when the range empties.",
        "Print binary_search for 31, then for 30."
      ],
      starterCode: `def binary_search(items, target):
    low = 0
    high = len(items) - 1
    # Halve the range until found or empty.
    pass


values = [3, 9, 14, 22, 31, 45]
print(binary_search(values, 31))
print(binary_search(values, 30))
`,
      expectedOutput: "4\n-1",
      expectedBehaviour: "31 sits at index 4; 30 is absent and returns -1.",
      hints: [
        "while low <= high with mid = (low + high) // 2.",
        "low = mid + 1 / high = mid - 1 exclude the midpoint.",
        "Falling out of the loop means absent."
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


values = [3, 9, 14, 22, 31, 45]
print(binary_search(values, 31))
print(binary_search(values, 30))
`,
        explanation: "Halving with excluding updates reaches index 4 for 31 and empties the range for 30."
      },
      support: {
        simpler: "Middle too small -> go right past it. Too big -> go left past it. Empty range -> -1.",
        example: "search [10,20,30] for 30: mid=20<30 low=2; mid=30 hit -> 2",
        steps: "1. Bounds + while loop.\n2. Exclude midpoint both ways.\n3. -1 fallback."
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
          { pattern: /low\s*=\s*mid\s*\+\s*1/, message: "Exclude midpoint with low = mid + 1." },
          { pattern: /high\s*=\s*mid\s*-\s*1/, message: "Exclude midpoint with high = mid - 1." }
        ],
        sourceForbids: [],
        failure: "Expected 4, then -1."
      },
      explanation: "Correct bound exclusion guarantees both termination and correct miss reporting."
    }),
    code("assess-sort-products-desc", "Rank products, dearest first", {
      prompt: "Sort products = [(\"pen\", 3), (\"book\", 12), (\"mug\", 3), (\"lamp\", 20)] by price descending, ties by name ascending. Print each name.",
      instructions: [
        "Use key=lambda p: (-p[1], p[0]) on tuples.",
        "Print product[0] per line in ranked order: lamp, book, mug, pen."
      ],
      starterCode: `products = [("pen", 3), ("book", 12), ("mug", 3), ("lamp", 20)]

# Rank by descending price, ascending name; print names.
pass
`,
      expectedOutput: "lamp\nbook\nmug\npen",
      expectedBehaviour: "Dearest first (lamp, book); the 3-priced tie orders mug before pen by name.",
      hints: [
        "Negate price only: (-p[1], p[0]).",
        "reverse=True would also flip mug/pen to pen/mug - wrong here.",
        "Print p[0] for each ranked product."
      ],
      solution: {
        code: `products = [("pen", 3), ("book", 12), ("mug", 3), ("lamp", 20)]

ranked = sorted(products, key=lambda p: (-p[1], p[0]))
for product in ranked:
    print(product[0])
`,
        explanation: "Negated price descends while the name tiebreak stays ascending."
      },
      support: {
        simpler: "Minus on price only: expensive first, alphabetical within equal prices.",
        example: "sorted([(\"b\", 2), (\"a\", 2)], key=lambda x: (-x[1], x[0]))\n# [('a', 2), ('b', 2)]",
        steps: "1. key=lambda p: (-p[1], p[0]).\n2. Print names."
      },
      check: {
        exactOutput: "lamp\nbook\nmug\npen",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /key\s*=\s*lambda[^)]*-\s*p\[1\]/, message: "Negate the price inside the key." }
        ],
        sourceForbids: [],
        failure: "Expected lamp, book, mug, pen."
      },
      explanation: "Mixed-direction tuple keys express the ranking in one sorted call."
    }),
    code("assess-bracket-stack", "Match brackets with a stack", {
      prompt: "Write balanced(text) using a list as a stack: push ( for openers, and for ) check the stack is non-empty and pop a matching opener. Return True only if the stack ends empty and no mismatch occurs. Print balanced(\"()()\") and balanced(\"(()\").",
      instructions: [
        "push = append, pop = pop() from the end.",
        "On \")\": if stack empty return False; popped = stack.pop(); if popped != \"(\" return False.",
        "After the loop return len(stack) == 0.",
        "Print both results."
      ],
      starterCode: `def balanced(text):
    stack = []
    for ch in text:
        if ch == "(":
            # Push the opener.
            pass
        elif ch == ")":
            # Guard empty, pop, and compare.
            pass
    # Return True only when the stack is empty.
    pass


print(balanced("()()"))
print(balanced("(()"))
`,
      expectedOutput: "True\nFalse",
      expectedBehaviour: "Balanced text returns True; the unclosed opener returns False.",
      hints: [
        "stack.append(ch) for openers; stack.pop() for closers.",
        "Guard: if not stack: return False before popping.",
        "Leftover openers at the end mean unbalanced."
      ],
      solution: {
        code: `def balanced(text):
    stack = []
    for ch in text:
        if ch == "(":
            stack.append(ch)
        elif ch == ")":
            if not stack:
                return False
            popped = stack.pop()
            if popped != "(":
                return False
    return len(stack) == 0


print(balanced("()()"))
print(balanced("(()"))
`,
        explanation: "Closers must match the most recent opener - exactly stack discipline."
      },
      support: {
        simpler: "Push openers. A closer must match the most recent opener still waiting. Empty at the end means success.",
        example: "stack = []\nstack.append(\"(\")\nprint(stack.pop() == \"(\")   # True",
        steps: "1. Append on (. 2. On ): guard, pop, compare. 3. Return stack empty."
      },
      check: {
        exactOutput: "True\nFalse",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /\.append\s*\(ch\)/, message: "Push openers with append(ch)." },
          { pattern: /\.pop\s*\(\s*\)/, message: "Match closers with pop()." }
        ],
        sourceForbids: [],
        failure: "Expected True, then False."
      },
      explanation: "Bracket matching is the canonical stack application: LIFO pairs nested opens with closes."
    }),
    debug("assess-debug-deque-end", "Assessment debug: popleft removes from the wrong end", {
      prompt: "Deque.popleft should remove the oldest item (front), but it calls pop() from the back, so the printout comes out reversed. Fix popleft to remove from index 0; append/appendleft already work.",
      instructions: [
        "Front of a list-backed deque is index 0.",
        "pop(0) removes and returns the front item.",
        "Change only popleft's return line."
      ],
      starterCode: `class Deque:
    def __init__(self):
        self.items = []

    def append(self, item):
        self.items.append(item)

    def appendleft(self, item):
        self.items.insert(0, item)

    def popleft(self):
        return self.items.pop()


d = Deque()
d.append("a")
d.append("b")
d.appendleft("z")
print(d.popleft())
print(d.popleft())
`,
      expectedOutput: "z\na",
      expectedBehaviour: "Front order is z (appendleft) then a (oldest append): popleft returns z, then a.",
      hints: [
        "Front means index 0 for this list-backed deque.",
        "return self.items.pop(0)",
        "pop() with no argument takes the back - that is the bug."
      ],
      solution: {
        code: `class Deque:
    def __init__(self):
        self.items = []

    def append(self, item):
        self.items.append(item)

    def appendleft(self, item):
        self.items.insert(0, item)

    def popleft(self):
        return self.items.pop(0)


d = Deque()
d.append("a")
d.append("b")
d.appendleft("z")
print(d.popleft())
print(d.popleft())
`,
        explanation: "Left operations act at index 0; pop(0) is the front removal the name promises."
      },
      support: {
        simpler: "Left end of the list is index 0. popleft must take from there.",
        steps: "1. Change pop() to pop(0) in popleft.\n2. Run again."
      },
      check: {
        exactOutput: "z\na",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /\.pop\s*\(\s*0\s*\)/, message: "Remove from the front with pop(0)." }
        ],
        sourceForbids: [],
        failure: "Expected z, then a."
      },
      explanation: "Deque ends are contracts: left means index 0, right means the tail."
    }),
    summary("recap", "Module 5 summary", `
- Structures answer specific questions cheaply: dicts look up, sets test membership, lists index and order.
- Cost grows by family: constant, log, linear, quadratic - measure by counting and varying n.
- Searching: linear anywhere, binary only on sorted data with excluding bound updates.
- Sorting: keys rank, tuples break ties, negation flips one criterion, sorted() copies.
- Stacks LIFO, queues FIFO, deques both ends - the removal end is the contract.
`),
    choice("review", "Module review", {
      prompt: "Which pairing of structure and operation is mismatched?",
      options: [
        { value: "setcursor", label: "Set for remembering a cursor position in a sequence.", feedback: "Sets store values without order or duplicates - positions need a list/counter." },
        { value: "dictlookup", label: "Dict for name -> score lookup.", feedback: "That pairing is correct: dicts excel at key lookup." },
        { value: "stackundo", label: "Stack for undo history.", feedback: "Correct pairing: LIFO matches undo order." },
        { value: "queueserve", label: "Queue for fair print-job service.", feedback: "Correct pairing: FIFO preserves arrival fairness." }
      ],
      correct: "setcursor",
      explanation: "Match the structure to the question: order/position questions need sequences, membership needs sets."
    })
  ],
  commonMistakes: [
    { mistake: "Binary search bound stalls (low = mid).", fix: "Exclude the midpoint: low = mid + 1, high = mid - 1." },
    { mistake: "reverse=True flipping tiebreaks too.", fix: "Negate numeric keys for mixed-direction ranking." },
    { mistake: "Deque ends confused (pop vs pop(0)).", fix: "Left is index 0; right is the tail." },
    { mistake: "Inverted dicts losing duplicate keys.", fix: "Key by the unique field; scan for first matches." }
  ],
  summary: [
    "Count operations to see growth families as numbers.",
    "Sorted data unlocks logarithmic search - with excluding bounds.",
    "Keys and tuple keys express ranking precisely.",
    "Stack/queue/deque disciplines are removal-end contracts."
  ]
};