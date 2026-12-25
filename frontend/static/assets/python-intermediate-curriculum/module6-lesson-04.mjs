// Python Intermediate - Module 6, Lesson 4: Joins and Grouping
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Joins and Grouping",
  minutes: 30,
  objectives: [
    "Join two tables by matching a foreign key to a primary key with nested loops.",
    "Build a lookup dict from the primary-key table to make joins linear.",
    "Group rows by a key and aggregate (count, sum) per group with a dict.",
    "Explain inner join semantics: unmatched rows disappear from the result."
  ],
  prerequisites: [
    "Module 6 Lesson 1: foreign keys and orphan detection.",
    "Module 5: dict counting patterns."
  ],
  steps: [
    read("hook", "Data split for a reason, rejoined for answers", `
Lesson 1 split customers and orders into two tables so each fact lives once. But questions span both: "which customer placed order 101, and how much did they spend in total?" Answering means **joining** - temporarily recombining tables along their key relationship.

The second half of this lesson is the join's sibling: **grouping** rows by a category and collapsing each group to one summary row ("total sales per category"). Joins widen rows; grouping narrows them. Reports need both - usually together.
`),
    read("join", "Inner join: match keys, emit combined rows", `
An **inner join** emits one combined row per matching pair. Orders join to customers on \`orders.customer_id = customers.id\`:

\`\`\`sql
SELECT o.id, c.name
FROM orders o
JOIN customers c ON o.customer_id = c.id;
\`\`\`

By hand, the direct translation is nested loops:

\`\`\`python
for order in orders:
    for customer in customers:
        if order["customer_id"] == customer["id"]:
            print(order["id"], customer["name"])
\`\`\`

That is O(n x m) - fine for learning, wasteful at scale. The professional optimization is Module 5's dict: index the primary-key table once (\`{c["id"]: c for c in customers}\`), then each order resolves its customer in one lookup. Lesson 1's orphan check is the same membership test, returning the absence instead of the match.

Inner-join semantics to memorize: **unmatched rows on either side disappear**. Orphan orders (Lesson 1) vanish from joins - which is why integrity checks come first.
`),
    read("grouping", "GROUP BY: one summary row per key", `
Grouping collapses rows sharing a key into a single aggregate row:

\`\`\`sql
SELECT category, COUNT(*) AS n, SUM(amount) AS total
FROM orders
GROUP BY category;
\`\`\`

By hand it is the frequency pattern from Module 5, generalized to sums:

\`\`\`python
totals = {}
for order in orders:
    cat = order["category"]
    totals[cat] = totals.get(cat, 0) + order["amount"]
\`\`\`

\`COUNT(*)\` is the same accumulation with 1 per row. \`AVG\` divides sum by count per group. HAVING (the post-group filter, like \`WHERE\` for groups) keeps only groups meeting a condition - applied after aggregation, a distinction the exercises respect by filtering groups at print time.
`),
    code("guided-join-orders", "Join orders to customer names", {
      prompt: "Build a by_id dict from customers, then for each order print order id, customer name and amount as: <id> <name> <amount>, skipping orphans. Orders 100 and 102 have customers; 101 is an orphan and must not print.",
      instructions: [
        "by_id = {c[\"id\"]: c for c in customers} using a dict comprehension.",
        "Loop orders; if order[\"customer_id\"] in by_id, look up the customer.",
        "Print order id, customer name, amount on one line each."
      ],
      starterCode: `customers = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
]

orders = [
    {"id": 100, "customer_id": 1, "amount": 30},
    {"id": 101, "customer_id": 9, "amount": 99},
    {"id": 102, "customer_id": 2, "amount": 12},
]

by_id = {c["id"]: c for c in customers}

# For each order with a known customer, print id, name, amount.
pass
`,
      expectedOutput: "100 Ada 30\n102 Bo 12",
      expectedBehaviour: "Only resolvable orders print, joined with customer names; orphan 101 is skipped.",
      hints: [
        "customer = by_id.get(order[\"customer_id\"]) - None for orphans.",
        "if customer is not None: print(order[\"id\"], customer[\"name\"], order[\"amount\"])",
        "Inner join semantics: unmatched rows disappear."
      ],
      solution: {
        code: `customers = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
]

orders = [
    {"id": 100, "customer_id": 1, "amount": 30},
    {"id": 101, "customer_id": 9, "amount": 99},
    {"id": 102, "customer_id": 2, "amount": 12},
]

by_id = {c["id"]: c for c in customers}

for order in orders:
    customer = by_id.get(order["customer_id"])
    if customer is not None:
        print(order["id"], customer["name"], order["amount"])
`,
        explanation: "Indexing customers by id turns each join step into one dict lookup; orphans skip silently by design."
      },
      support: {
        simpler: "Make a name lookup by id first. Then each order finds its customer in one step, or is skipped.",
        example: "by_id = {c[\"id\"]: c for c in customers}\nprint(by_id.get(99))   # None -> orphan, skip",
        steps: "1. Build by_id dict.\n2. Loop orders; get customer; skip None.\n3. Print id, name, amount."
      },
      check: {
        exactOutput: "100 Ada 30\n102 Bo 12",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /by_id\s*=\s*\{[^}]*c\["id"\][^}]*\}/, message: "Build the by-id lookup dict." },
          { pattern: /\.get\s*\(\s*order\["customer_id"\]\s*\)/, message: "Look up each order's customer with .get(...)." }
        ],
        sourceForbids: [],
        failure: "Expected 100 Ada 30, then 102 Bo 12."
      },
      explanation: "Dict-indexed joins are linear and make inner-join orphan-dropping explicit."
    }),
    code("independent-group-totals", "Total spend per category", {
      prompt: "Group orders by category summing amount into a totals dict with get(category, 0) + amount. Print each category and total as category:total, sorted by category name.",
      instructions: [
        "Accumulate totals[cat] = totals.get(cat, 0) + order[\"amount\"] per row.",
        "Print for category in sorted(totals): category + \":\" + str(totals[category]).",
        "Categories in data: food (10+5), books (7), games (20) - sorted order books, food, games."
      ],
      starterCode: `orders = [
    {"category": "food", "amount": 10},
    {"category": "books", "amount": 7},
    {"category": "food", "amount": 5},
    {"category": "games", "amount": 20},
]

totals = {}
# Accumulate per-category sums, then print sorted category:total lines.
pass
`,
      expectedOutput: "books:7\nfood:15\ngames:20",
      expectedBehaviour: "Per-category totals print sorted by category name.",
      hints: [
        "totals[cat] = totals.get(cat, 0) + order[\"amount\"]",
        "sorted(totals) iterates keys alphabetically.",
        "Print category and total joined by a colon in one string."
      ],
      solution: {
        code: `orders = [
    {"category": "food", "amount": 10},
    {"category": "books", "amount": 7},
    {"category": "food", "amount": 5},
    {"category": "games", "amount": 20},
]

totals = {}
for order in orders:
    cat = order["category"]
    totals[cat] = totals.get(cat, 0) + order["amount"]

for category in sorted(totals):
    print(category + ":" + str(totals[category]))
`,
        explanation: "Dict accumulation is GROUP BY + SUM by hand; sorted keys give deterministic output."
      },
      support: {
        simpler: "Start each category at 0 (get default). Add every order's amount into its category bucket.",
        example: "t = {}\nfor o in orders:\n    t[o[\"c\"]] = t.get(o[\"c\"], 0) + o[\"a\"]",
        steps: "1. Accumulate totals with get(cat, 0).\n2. Print sorted keys with totals."
      },
      check: {
        exactOutput: "books:7\nfood:15\ngames:20",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /\.get\s*\(\s*cat\s*,\s*0\s*\)/, message: "Accumulate with totals.get(cat, 0)." },
          { pattern: /sorted\s*\(\s*totals\s*\)/, message: "Print categories in sorted(totals) order." }
        ],
        sourceForbids: [],
        failure: "Expected books:7, food:15, games:20."
      },
      explanation: "GROUP BY/SUM is one dict-accumulation loop; sorted keys order the report."
    }),
    debug("debug-wrong-join-key", "Joining on name instead of id", {
      prompt: "The join matches orders to customers by name against a name field orders do not have correctly - it prints the wrong customer for order 102. Join on customer_id to id instead, rebuilding the by_id dict, so 100 prints Ada and 102 prints Bo.",
      instructions: [
        "Orders carry customer_id; customers are keyed by id. Name is not the join key.",
        "Build by_id from customers keyed by c[\"id\"].",
        "Look up order[\"customer_id\"] and print id, name, amount as in the guided exercise."
      ],
      starterCode: `customers = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
    {"id": 3, "name": "Ada"},
]

orders = [
    {"id": 100, "customer_id": 1, "amount": 30},
    {"id": 102, "customer_id": 2, "amount": 12},
]

by_name = {}
for customer in customers:
    by_name[customer["name"]] = customer

for order in orders:
    # Wrong key attempt: match by name.
    print(order["id"], by_name["Ada"]["name"], order["amount"])
`,
      expectedOutput: "100 Ada 30\n102 Bo 12",
      expectedBehaviour: "Joining on ids prints Ada for 100 and Bo for 102, despite two customers named Ada.",
      hints: [
        "by_id = {c[\"id\"]: c for c in customers}",
        "customer = by_id.get(order[\"customer_id\"])",
        "Names collide (two Adas); ids do not - join on ids."
      ],
      solution: {
        code: `customers = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
    {"id": 3, "name": "Ada"},
]

orders = [
    {"id": 100, "customer_id": 1, "amount": 30},
    {"id": 102, "customer_id": 2, "amount": 12},
]

by_id = {c["id"]: c for c in customers}

for order in orders:
    customer = by_id.get(order["customer_id"])
    print(order["id"], customer["name"], order["amount"])
`,
        explanation: "Join keys are the declared foreign/primary pair; matching on names conflates distinct customers."
      },
      support: {
        simpler: "Join on the id foreign key, never on a display name that can repeat.",
        steps: "1. Build by_id keyed by c[\"id\"].\n2. Look up order[\"customer_id\"] per order.\n3. Print id, name, amount."
      },
      check: {
        exactOutput: "100 Ada 30\n102 Bo 12",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /by_id\s*=\s*\{[^}]*c\["id"\]/, message: "Index customers by id for the join." },
          { pattern: /\.get\s*\(\s*order\["customer_id"\]\s*\)/, message: "Look up by customer_id." }
        ],
        sourceForbids: [
          { pattern: /by_name/, message: "Joining by name conflates duplicate names." }
        ],
        failure: "Expected 100 Ada 30, then 102 Bo 12."
      },
      explanation: "Foreign keys reference primary keys; display names are not join keys."
    }),
    choice("check", "Quick check", {
      prompt: "An inner join produces no row for an order whose customer_id matches no customer. This is:",
      options: [
        { value: "semantics", label: "Correct inner-join semantics - unmatched rows are excluded.", feedback: "Correct - inner joins emit only matching pairs; orphans vanish (check integrity separately)." },
        { value: "bug", label: "A bug in the join implementation.", feedback: "The behavior is defined; orphan data is the bug, caught by Lesson 1 checks." },
        { value: "null", label: "A row full of NULLs.", feedback: "That describes a LEFT JOIN with nulls; inner join emits nothing for orphans." },
        { value: "error", label: "An error that should abort the query.", feedback: "Queries do not abort on unmatched rows; they exclude them." }
      ],
      correct: "semantics",
      explanation: "Inner join = matching pairs only; integrity checks happen beforehand."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Joining on names instead of the declared key pair.
- Nested-loop joins left quadratic when a lookup dict makes them linear.
- Expecting inner joins to surface orphan rows (they hide them).
- Grouping without sorted keys, leaving report order to chance.
- Filtering groups before aggregation instead of after (HAVING vs WHERE confusion).
`),
    choice("review", "Lesson review", {
      prompt: "Total spend per category with categories printed alphabetically is, in SQL terms:",
      options: [
        { value: "groupby", label: "SELECT category, SUM(amount) ... GROUP BY category ORDER BY category.", feedback: "Correct - group, aggregate, then order the summary rows." },
        { value: "join", label: "A JOIN of orders to orders on category.", feedback: "Self-joining duplicates the grouping work; GROUP BY is the direct statement." },
        { value: "where", label: "A WHERE filter per category run repeatedly.", feedback: "Repeated filtered scans work but restate aggregation as many queries." },
        { value: "limit", label: "LIMIT applied per category.", feedback: "LIMIT truncates rows; it does not aggregate them." }
      ],
      correct: "groupby",
      explanation: "GROUP BY + SUM + ORDER BY is the exact shape of per-category totals."
    })
  ],
  commonMistakes: [
    { mistake: "Joining on display names.", fix: "Join foreign key to primary key (ids), indexed by dict." },
    { mistake: "Quadratic nested-loop joins at scale.", fix: "Index the primary table by id; one lookup per foreign row." },
    { mistake: "Expecting inner joins to reveal orphans.", fix: "Check integrity before joining; inner semantics hide orphans." },
    { mistake: "Unordered group output.", fix: "Sort group keys for deterministic reports." }
  ],
  summary: [
    "Inner joins emit matching pairs only, on the declared key pair.",
    "Dict indexing makes joins linear and orphan-dropping explicit.",
    "GROUP BY collapses rows per key; SUM/COUNT accumulate in a dict.",
    "Sort group keys for deterministic reports."
  ]
};