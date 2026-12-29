// Python Intermediate - Module 6, Lesson 1: The Relational Model
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.
//
// The sandbox has no database server, so tables are lists of dicts and
// every relational idea (keys, duplicates, foreign keys) is practiced and
// executed on that representation. The concepts transfer unchanged to SQL.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "The Relational Model",
  minutes: 30,
  objectives: [
    "Describe a table as rows with named columns and one value per cell.",
    "Explain a primary key as the column (or set of columns) that uniquely identifies a row.",
    "Detect duplicate primary keys by counting keys in a dict.",
    "Check foreign keys: every reference must match an existing primary key."
  ],
  prerequisites: [
    "Module 5: dicts, sets and counting patterns.",
    "Module 3: reading structured text data."
  ],
  steps: [
    read("hook", "Tables are disciplined lists", `
A spreadsheet feels informal until two rows share the same ID and nobody can say which one an order refers to. Databases exist to make that confusion impossible - not by magic, but by **rules stated up front**: this table has these columns, this column is unique, that column must refer to an existing row elsewhere.

The relational model is those rules with a century of math behind them (Codd, 1970). You already know its shape from Python: a table is a list of records, a record is a dict, a column is a key. This lesson makes the rules explicit - keys, uniqueness, references - and checks them with the counting patterns from Module 5.
`),
    read("keys", "Rows, columns and primary keys", `
A **table** is a set of rows; a **row** is one record; a **column** is one named field present in every row:

\`\`\`python
students = [
    {"id": 1, "name": "Ada", "score": 9},
    {"id": 2, "name": "Bo", "score": 7},
]
\`\`\`

A **primary key** is the column whose value identifies the row uniquely - no two rows share it, and it is never empty. \`id\` is the classic primary key precisely because names repeat and scores repeat, but ids must not.

Checking uniqueness is Module 5's counting pattern pointed at keys:

\`\`\`python
seen = set()
for row in students:
    if row["id"] in seen:
        print("duplicate", row["id"])
    seen.add(row["id"])
\`\`\`

Real databases enforce this automatically and reject the offending insert. Here you enforce it yourself - the exercise stays valid because the rule, not the enforcement mechanism, is the lesson.
`),
    read("foreign-keys", "Foreign keys: references must resolve", `
Tables relate through keys. An **orders** table rarely repeats the customer's whole record; instead each order stores \`customer_id\` - a **foreign key** referencing the customers table's primary key.

The rule: every foreign key value must match an existing primary key. An order pointing at customer 99 when only customers 1 and 2 exist is an **orphan** - inconsistent data that joins will silently drop (Lesson 4) and reports will undercount.

\`\`\`python
customer_ids = {c["id"] for c in customers}
for order in orders:
    if order["customer_id"] not in customer_ids:
        print("orphan order", order["id"])
\`\`\`

That set-membership check is the whole enforcement idea. Databases add enforcement automatically (rejecting bad inserts), cascades for deletes, and indexes for speed - but the integrity rule being enforced is exactly this membership test.
`),
    code("guided-duplicate-ids", "Find duplicate primary keys", {
      prompt: "Scan students (ids 1, 2, 2, 3 printed below) with a seen set and print each duplicate id as duplicate: <id> the second time it appears. Print nothing else.",
      instructions: [
        "seen = set(); loop rows in order.",
        "If row id in seen, print duplicate: and the id; otherwise add it.",
        "The data has id 2 twice: exactly one duplicate line prints."
      ],
      starterCode: `students = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
    {"id": 2, "name": "Cy"},
    {"id": 3, "name": "Di"},
]

seen = set()
# Scan rows; print "duplicate: <id>" for repeats.
pass
`,
      expectedOutput: "duplicate: 2",
      expectedBehaviour: "Only the repeated id 2 is reported, once.",
      hints: [
        "if row[\"id\"] in seen: print(\"duplicate:\", row[\"id\"])",
        "seen.add(row[\"id\"]) after the check (or in the else).",
        "Set membership keeps the scan linear."
      ],
      solution: {
        code: `students = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
    {"id": 2, "name": "Cy"},
    {"id": 3, "name": "Di"},
]

seen = set()
for row in students:
    if row["id"] in seen:
        print("duplicate:", row["id"])
    seen.add(row["id"])
`,
        explanation: "Set membership detects the second occurrence of key 2 - the primary-key rule, checked by hand."
      },
      support: {
        simpler: "Carry a guest list (the set). Anyone already on it is a duplicate.",
        example: "seen = set()\nfor x in [1, 2, 2]:\n    if x in seen:\n        print(\"dup\", x)\n    seen.add(x)\n# dup 2",
        steps: "1. seen = set().\n2. If id in seen: print duplicate.\n3. Always add the id."
      },
      check: {
        exactOutput: "duplicate: 2",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /seen\s*=\s*set\s*\(/, message: "Track seen keys with a set." },
          { pattern: /\.add\s*\(/, message: "Record each id with seen.add(...)." }
        ],
        sourceForbids: [],
        failure: "Expected duplicate: 2."
      },
      explanation: "Primary-key uniqueness is a membership invariant; the set makes checking it linear."
    }),
    code("independent-orphan-orders", "Find orders with no customer", {
      prompt: "Given customers with ids 1 and 2, and orders referencing customer_ids 1, 9, 2, 9: print orphan: <order id> for each order whose customer does not exist, in order order.",
      instructions: [
        "Build customer_ids as a set comprehension over customers.",
        "Loop orders; when order[\"customer_id\"] not in customer_ids, print orphan: and order[\"id\"].",
        "Both bad orders (101 and 103 in the starter data) print."
      ],
      starterCode: `customers = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
]

orders = [
    {"id": 100, "customer_id": 1},
    {"id": 101, "customer_id": 9},
    {"id": 102, "customer_id": 2},
    {"id": 103, "customer_id": 9},
]

customer_ids = {c["id"] for c in customers}

# Print orphan: <order id> for unresolved customer references.
pass
`,
      expectedOutput: "orphan: 101\norphan: 103",
      expectedBehaviour: "Orders 101 and 103 reference missing customer 9 and print as orphans.",
      hints: [
        "if order[\"customer_id\"] not in customer_ids: print(\"orphan:\", order[\"id\"])",
        "The set comprehension {c[\"id\"] for c in customers} gives {1, 2}.",
        "Membership in a set is the foreign-key check."
      ],
      solution: {
        code: `customers = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
]

orders = [
    {"id": 100, "customer_id": 1},
    {"id": 101, "customer_id": 9},
    {"id": 102, "customer_id": 2},
    {"id": 103, "customer_id": 9},
]

customer_ids = {c["id"] for c in customers}

for order in orders:
    if order["customer_id"] not in customer_ids:
        print("orphan:", order["id"])
`,
        explanation: "A foreign key is valid exactly when its value is a member of the referenced primary-key set."
      },
      support: {
        simpler: "Collect every real customer_id into a set. Any order pointing outside the set is an orphan.",
        example: "ids = {1, 2}\nprint(9 in ids)   # False -> orphan\nprint(2 in ids)   # True",
        steps: "1. customer_ids from the comprehension.\n2. Loop orders; print orphans."
      },
      check: {
        exactOutput: "orphan: 101\norphan: 103",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /not\s+in\s+customer_ids/, message: "Test membership in customer_ids." }
        ],
        sourceForbids: [],
        failure: "Expected orphan: 101, then orphan: 103."
      },
      explanation: "Foreign-key integrity is set membership of the referenced key."
    }),
    debug("debug-name-key", "Names make terrible primary keys", {
      prompt: "Keying employees by name loses the second Sam: the dict ends with one Sam whose salary overwrote the other. Rebuild the lookup keyed by id, then print both salaries by id (1 then 2) using a loop over the id-keyed dict values in insertion order, or direct lookups employees[1] and employees[2] from an id-keyed dict.",
      instructions: [
        "Names repeat; ids do not. Key the dict by id.",
        "Build employees = {1: 100, 2: 200} style mapping id -> salary from the rows.",
        "Print employees[1] then employees[2]."
      ],
      starterCode: `rows = [
    {"id": 1, "name": "Sam", "salary": 100},
    {"id": 2, "name": "Sam", "salary": 200},
]

by_name = {}
for row in rows:
    by_name[row["name"]] = row["salary"]

print(by_name["Sam"])
`,
      expectedOutput: "100\n200",
      expectedBehaviour: "Both Sams survive under distinct id keys: 100 then 200 print.",
      hints: [
        "by_name[\"Sam\"] was overwritten by the second row.",
        "by_id[row[\"id\"]] = row[\"salary\"] keeps both.",
        "Print by_id[1] and by_id[2]."
      ],
      solution: {
        code: `rows = [
    {"id": 1, "name": "Sam", "salary": 100},
    {"id": 2, "name": "Sam", "salary": 200},
]

by_id = {}
for row in rows:
    by_id[row["id"]] = row["salary"]

print(by_id[1])
print(by_id[2])
`,
        explanation: "Primary keys must be unique-valued; id survives where name collides and overwrites."
      },
      support: {
        simpler: "Two Sams, one dict slot named Sam: the second overwrites the first. Ids give each Sam his own slot.",
        steps: "1. Key by row[\"id\"] instead of row[\"name\"].\n2. Print by_id[1], by_id[2]."
      },
      check: {
        exactOutput: "100\n200",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /by_id\[row\["id"\]\]/, message: "Key the mapping by id." }
        ],
        sourceForbids: [
          { pattern: /by_name\[row\["name"\]\]/, message: "Keying by name overwrites duplicate names." }
        ],
        failure: "Expected 100, then 200."
      },
      explanation: "A primary key must be unique per row; human names almost never qualify."
    }),
    choice("check", "Quick check", {
      prompt: "Orders.customer_id = 9, but customers contains only ids 1 and 2. In relational terms that order is called:",
      options: [
        { value: "orphan", label: "An orphan - a foreign key with no matching primary key.", feedback: "Correct - the reference dangles; integrity says it must not exist." },
        { value: "duplicate", label: "A duplicate key.", feedback: "Duplicates repeat a key; orphans reference a missing one." },
        { value: "nulljoin", label: "A null join result.", feedback: "Joins drop orphans silently, but the data problem itself is the orphan reference." },
        { value: "index", label: "An index entry.", feedback: "Indexes accelerate lookups; they do not describe dangling references." }
      ],
      correct: "orphan",
      explanation: "Orphan = foreign key value absent from the referenced primary-key set."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Choosing a non-unique column (name) as primary key and overwriting rows.
- Skipping uniqueness checks because \"the data looks clean\".
- Foreign keys pointing at deleted parents, producing orphan rows.
- Assuming list order is a key: positions change; ids persist.
- Storing whole related records inline instead of referencing by key.
`),
    choice("review", "Lesson review", {
      prompt: "Why do databases prefer surrogate integer ids as primary keys over natural keys like email?",
      options: [
        { value: "stable", label: "Ids never change and never collide; emails can change and repeat across systems.", feedback: "Correct - stability and uniqueness are the key's whole job." },
        { value: "short", label: "Integer ids are always shorter to type.", feedback: "Convenience is minor; stability and uniqueness are the deciding properties." },
        { value: "required", label: "Databases reject text primary keys.", feedback: "Text keys are legal; they are simply riskier when values change or repeat." },
        { value: "sorting", label: "Ids sort rows by creation order automatically.", feedback: "Ordering is a separate concern; keys identify, they do not sequence views." }
      ],
      correct: "stable",
      explanation: "A primary key's job is stable uniqueness; surrogate ids guarantee both."
    })
  ],
  commonMistakes: [
    { mistake: "Name (or score) as primary key.", fix: "Use a unique, stable id; names and scores repeat." },
    { mistake: "Unchecked foreign keys creating orphans.", fix: "Verify membership in the referenced key set before trusting joins." },
    { mistake: "Inverted mappings overwriting duplicates.", fix: "Key by the unique field; scan for first matches when needed." },
    { mistake: "Duplicating related records instead of referencing.", fix: "Store the foreign key; join when both sides are needed." }
  ],
  summary: [
    "Tables are rows of named columns; primary keys identify rows uniquely.",
    "Duplicate keys are detected with set/dict counting.",
    "Foreign keys must resolve to existing primary keys - else orphans.",
    "Surrogate ids make stable, collision-free keys."
  ]
};