// Python Intermediate - Module 6, Lesson 6: Module 6 Assessment
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 6 Assessment",
  minutes: 40,
  objectives: [
    "Guard inserts against duplicate primary keys and report refusals.",
    "Run a filter-rank-limit pipeline over a table by hand.",
    "Join orders to customers by id and group totals by category.",
    "Repair a concatenated-SQL lookup into a parameterized one."
  ],
  prerequisites: [
    "Module 6 Lessons 1-5: relational model, querying, changing data, joins, SQLite."
  ],
  steps: [
    read("brief", "How this assessment works", `
One module, five proofs: guarded writes, a hand-built query pipeline, a join, a grouping, and the injection repair.

Tables are in-memory lists of dicts; the database stand-in in the debug task mirrors sqlite3's parameterized API. Every task prints a small, exact report - the kind an acceptance test can check byte for byte.
`),
    code("assess-guarded-insert", "Insert only fresh keys", {
      prompt: "Write add_row(table, row) raising ValueError(f\"duplicate id: {row['id']}\") on key collision, else appending and returning the row. Insert id 4 (prints the new size), then attempt id 2 and print refused: plus the message.",
      instructions: [
        "Scan existing ids before appending to a copy; raise on any match.",
        "Print len(table) after inserting id 4 into the 3-row starter table.",
        "Catch the duplicate attempt and print refused: and e."
      ],
      starterCode: `def add_row(table, row):
    # Raise ValueError(f"duplicate id: {row['id']}") on collision.
    # Otherwise return a new table: list(table) copy with row appended.
    pass


products = [
    {"id": 1, "name": "pen"},
    {"id": 2, "name": "book"},
    {"id": 3, "name": "mug"},
]

products = add_row(products, {"id": 4, "name": "lamp"})
print(len(products))

try:
    products = add_row(products, {"id": 2, "name": "ruler"})
except ValueError as e:
    print("refused:", e)
`,
      expectedOutput: "4\nrefused: duplicate id: 2",
      expectedBehaviour: "Fresh id 4 inserts (size 4); duplicate id 2 is refused by name.",
      hints: [
        "for existing in table: if existing[\"id\"] == row[\"id\"]: raise ...",
        "Append only after the scan completes without a match.",
        "Catch ValueError at the second call site."
      ],
      solution: {
        code: `def add_row(table, row):
    for existing in table:
        if existing["id"] == row["id"]:
            raise ValueError(f"duplicate id: {row['id']}")
    updated = list(table)
    updated.append(row)
    return updated


products = [
    {"id": 1, "name": "pen"},
    {"id": 2, "name": "book"},
    {"id": 3, "name": "mug"},
]

products = add_row(products, {"id": 4, "name": "lamp"})
print(len(products))

try:
    products = add_row(products, {"id": 2, "name": "ruler"})
except ValueError as e:
    print("refused:", e)
`,
        explanation: "Validate-then-copy-and-append keeps the key invariant; the caller assigns the returned table."
      },
      support: {
        simpler: "Scan first, append second. A colliding id never enters the table.",
        example: "def add(t, r):\n    for x in t:\n        if x[\"id\"] == r[\"id\"]:\n            raise ValueError(\"dup\")\n    t.append(r)",
        steps: "1. Scan for the id; raise on match.\n2. Append otherwise.\n3. Catch and print refused."
      },
      check: {
        exactOutput: "4\nrefused: duplicate id: 2",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /raise\s+ValueError\s*\(/, message: "Raise ValueError on duplicate ids." },
          { pattern: /except\s+ValueError\b/, message: "Catch the refusal by type." }
        ],
        sourceForbids: [],
        failure: "Expected 4, then refused: duplicate id: 2."
      },
      explanation: "INSERT integrity is a pre-check the database would enforce; here you enforce it by hand."
    }),
    code("assess-query-pipeline", "Filter, rank, limit - in order", {
      prompt: "From orders with customer and amount, keep amounts >= 20, rank by amount descending then customer ascending, limit to 2, and print each as customer:amount.",
      instructions: [
        "Filter with a loop keeping amount >= 20.",
        "Sort with key=lambda o: (-o[\"amount\"], o[\"customer\"]).",
        "Slice [:2]; print customer + \":\" + str(amount) per row."
      ],
      starterCode: `orders = [
    {"customer": "Ada", "amount": 30},
    {"customer": "Bo", "amount": 12},
    {"customer": "Cy", "amount": 45},
    {"customer": "Di", "amount": 45},
]

# Filter >= 20, rank amount desc / customer asc, limit 2, print customer:amount.
pass
`,
      expectedOutput: "Cy:45\nDi:45",
      expectedBehaviour: "The two 45 orders lead (Cy before Di by name); Ada's 30 is cut by the limit.",
      hints: [
        "Filter first: amounts 30, 45, 45 survive.",
        "Key: (-amount, customer) - Cy < Di breaks the 45 tie.",
        "Slice after sorting, then print customer:amount."
      ],
      solution: {
        code: `orders = [
    {"customer": "Ada", "amount": 30},
    {"customer": "Bo", "amount": 12},
    {"customer": "Cy", "amount": 45},
    {"customer": "Di", "amount": 45},
]

big = []
for order in orders:
    if order["amount"] >= 20:
        big.append(order)

ranked = sorted(big, key=lambda o: (-o["amount"], o["customer"]))
for order in ranked[:2]:
    print(order["customer"] + ":" + str(order["amount"]))
`,
        explanation: "WHERE, ORDER BY, LIMIT in execution order: the slice cuts the ranked survivors."
      },
      support: {
        simpler: "Keep big orders, best first with names breaking ties, take two.",
        example: "rows = sorted(big, key=lambda o: (-o[\"amount\"], o[\"customer\"]))\nprint(rows[0][\"customer\"])",
        steps: "1. Filter >= 20.\n2. Sort (-amount, customer).\n3. Slice [:2], print customer:amount."
      },
      check: {
        exactOutput: "Cy:45\nDi:45",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /sorted\s*\(/, message: "Rank with sorted(...)." },
          { pattern: /-\s*o\["amount"\]/, message: "Descend amounts by negating the key." },
          { pattern: /\[:\s*2\s*\]/, message: "Limit with a [:2] slice after sorting." }
        ],
        sourceForbids: [],
        failure: "Expected Cy:45, then Di:45."
      },
      explanation: "Clause order is the correctness property: limit cuts the ranked result, never the raw table."
    }),
    code("assess-join-and-group", "Join names, then total per customer", {
      prompt: "Join orders to customers by id (skip orphans), accumulate amount per customer name into totals, and print name:total lines sorted by name.",
      instructions: [
        "Index customers by id in a dict comprehension.",
        "Loop orders; skip missing customers; totals[name] = totals.get(name, 0) + amount.",
        "Print sorted(totals) keys as name:total."
      ],
      starterCode: `customers = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
]

orders = [
    {"id": 100, "customer_id": 1, "amount": 30},
    {"id": 101, "customer_id": 2, "amount": 12},
    {"id": 102, "customer_id": 1, "amount": 20},
    {"id": 103, "customer_id": 9, "amount": 99},
]

by_id = {c["id"]: c for c in customers}
totals = {}

# Join via by_id.get, accumulate totals by name, print sorted name:total.
pass
`,
      expectedOutput: "Ada:50\nBo:12",
      expectedBehaviour: "Ada totals 50 across two orders; Bo totals 12; orphan 103 is excluded by the join.",
      hints: [
        "customer = by_id.get(order[\"customer_id\"]); skip None.",
        "totals[name] = totals.get(name, 0) + order[\"amount\"]",
        "Orphan 103 (customer 9) never reaches the totals."
      ],
      solution: {
        code: `customers = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
]

orders = [
    {"id": 100, "customer_id": 1, "amount": 30},
    {"id": 101, "customer_id": 2, "amount": 12},
    {"id": 102, "customer_id": 1, "amount": 20},
    {"id": 103, "customer_id": 9, "amount": 99},
]

by_id = {c["id"]: c for c in customers}
totals = {}

for order in orders:
    customer = by_id.get(order["customer_id"])
    if customer is not None:
        name = customer["name"]
        totals[name] = totals.get(name, 0) + order["amount"]

for name in sorted(totals):
    print(name + ":" + str(totals[name]))
`,
        explanation: "Join by id lookup, then group-sum by resolved name: inner-join semantics throughout."
      },
      support: {
        simpler: "Find each order's customer by id, then add the amount into that customer's bucket.",
        example: "by_id = {c[\"id\"]: c for c in customers}\ntotals = {}\nfor o in orders:\n    c = by_id.get(o[\"customer_id\"])\n    if c is not None:\n        totals[c[\"name\"]] = totals.get(c[\"name\"], 0) + o[\"amount\"]",
        steps: "1. Index by id.\n2. Join + accumulate with get(name, 0).\n3. Print sorted name:total."
      },
      check: {
        exactOutput: "Ada:50\nBo:12",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /\.get\s*\(\s*order\["customer_id"\]\s*\)/, message: "Resolve customers by id lookup." },
          { pattern: /totals\.get\s*\(/, message: "Accumulate totals with get(name, 0)." },
          { pattern: /sorted\s*\(\s*totals\s*\)/, message: "Print groups in sorted(totals) order." }
        ],
        sourceForbids: [],
        failure: "Expected Ada:50, then Bo:12."
      },
      explanation: "Join then group: resolved names become the accumulation keys, orphans excluded."
    }),
    code("assess-parameterized-search", "Search safely with parameters", {
      prompt: "Using the provided FakeDB, print execute_params results for name \"Bo\" and for \"Bo' OR '1'='1\". The first finds Bo; the second must find nothing.",
      instructions: [
        "Call db.execute_params with SELECT ... WHERE name = ? and (\"Bo\",); print it.",
        "Repeat with \"Bo' OR '1'='1\" as the parameter; print it.",
        "Both calls keep the SQL text identical - only the parameter changes."
      ],
      starterCode: `# FakeDB mirrors sqlite3's parameterized execute over an in-memory table.
class FakeDB:
    def __init__(self, rows):
        self.rows = rows

    def execute_params(self, sql, params):
        if "name = ?" not in sql or len(params) != 1:
            raise ValueError("bad parameterized query")
        return [(r["id"], r["name"]) for r in self.rows if r["name"] == params[0]]


db = FakeDB([
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
    {"id": 3, "name": "Cy"},
])

# Print parameterized lookups for "Bo" and for "Bo' OR '1'='1".
pass
`,
      expectedOutput: "[(2, 'Bo')]\n[]",
      expectedBehaviour: "Bo matches literally; the injection-flavored string matches no name.",
      hints: [
        "db.execute_params(\"SELECT id, name FROM students WHERE name = ?\", (\"Bo\",))",
        "Second call: same SQL, parameter \"Bo' OR '1'='1\".",
        "Bound values are data: equality against real names only."
      ],
      solution: {
        code: `# FakeDB mirrors sqlite3's parameterized execute over an in-memory table.
class FakeDB:
    def __init__(self, rows):
        self.rows = rows

    def execute_params(self, sql, params):
        if "name = ?" not in sql or len(params) != 1:
            raise ValueError("bad parameterized query")
        return [(r["id"], r["name"]) for r in self.rows if r["name"] == params[0]]


db = FakeDB([
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
    {"id": 3, "name": "Cy"},
])

print(db.execute_params("SELECT id, name FROM students WHERE name = ?", ("Bo",)))
print(db.execute_params("SELECT id, name FROM students WHERE name = ?", ("Bo' OR '1'='1",)))
`,
        explanation: "Identical SQL with different bound values: honest input matches, hostile input is inert data."
      },
      support: {
        simpler: "Same SQL sentence, different fill-in value. The fill-in can never change the sentence.",
        example: "cursor.execute(\"SELECT * FROM t WHERE name = ?\", (name,))",
        steps: "1. execute_params with (\"Bo\",).\n2. Same with the hostile string.\n3. Print both results."
      },
      check: {
        exactOutput: "[(2, 'Bo')]\n[]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /execute_params\s*\(/, message: "Use execute_params for both lookups." },
          { pattern: /name\s*=\s*\?/, message: "Keep the ? placeholder in the SQL text." }
        ],
        sourceForbids: [],
        failure: "Expected [(2, 'Bo')], then []."
      },
      explanation: "Parameterization makes the SQL text constant and user input purely comparative data."
    }),
    debug("assess-debug-concat-sql", "Assessment debug: concatenated lookup leaks", {
      prompt: "The starter concatenates user input into SQL and the naive executor returns every row for the injection string. Replace it with execute_params (placeholder + tuple) so the same input returns [].",
      instructions: [
        "execute_raw splices values into SQL text - the vulnerability.",
        "execute_params binds the value separately; the string matches no name.",
        "Print the parameterized result only."
      ],
      starterCode: `# FakeDB mirrors sqlite3's parameterized execute over an in-memory table.
# execute_raw is a deliberately naive simulator: it splices values into SQL
# text the way string concatenation would, then executes the result.
class FakeDB:
    def __init__(self, rows):
        self.rows = rows

    def execute_raw(self, sql):
        if "OR '1'='1'" in sql:
            return [(r["id"], r["name"]) for r in self.rows]
        start = sql.find("name = '")
        value = sql[start + 8:sql.find("'", start + 8)] if start >= 0 else ""
        return [(r["id"], r["name"]) for r in self.rows if r["name"] == value]

    def execute_params(self, sql, params):
        if "name = ?" not in sql or len(params) != 1:
            raise ValueError("bad parameterized query")
        return [(r["id"], r["name"]) for r in self.rows if r["name"] == params[0]]


db = FakeDB([
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
    {"id": 3, "name": "Cy"},
])

user_input = "' OR '1'='1"
sql = "SELECT id, name FROM students WHERE name = '" + user_input + "'"
print(db.execute_raw(sql))
`,
      expectedOutput: "[]",
      expectedBehaviour: "Parameterized, the hostile string is inert data and the result is an empty list.",
      hints: [
        "print(db.execute_params(\"SELECT id, name FROM students WHERE name = ?\", (user_input,)))",
        "Delete the concatenation; the value travels in the params tuple.",
        "execute_raw must not appear in the fixed code."
      ],
      solution: {
        code: `# FakeDB mirrors sqlite3's parameterized execute over an in-memory table.
# execute_raw is a deliberately naive simulator: it splices values into SQL
# text the way string concatenation would, then executes the result.
class FakeDB:
    def __init__(self, rows):
        self.rows = rows

    def execute_raw(self, sql):
        if "OR '1'='1'" in sql:
            return [(r["id"], r["name"]) for r in self.rows]
        start = sql.find("name = '")
        value = sql[start + 8:sql.find("'", start + 8)] if start >= 0 else ""
        return [(r["id"], r["name"]) for r in self.rows if r["name"] == value]

    def execute_params(self, sql, params):
        if "name = ?" not in sql or len(params) != 1:
            raise ValueError("bad parameterized query")
        return [(r["id"], r["name"]) for r in self.rows if r["name"] == params[0]]


db = FakeDB([
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
    {"id": 3, "name": "Cy"},
])

user_input = "' OR '1'='1"
print(db.execute_params("SELECT id, name FROM students WHERE name = ?", (user_input,)))
`,
        explanation: "Removing concatenation and binding the value structurally eliminates the injection."
      },
      support: {
        simpler: "Never splice values into SQL. Bind them as parameters with ? placeholders.",
        steps: "1. Replace execute_raw(sql) with execute_params(?, (user_input,)).\n2. Print the empty result."
      },
      check: {
        exactOutput: "[]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /execute_params\s*\(/, message: "Use the parameterized call." }
        ],
        sourceForbids: [
          { pattern: /print\s*\(\s*db\.execute_raw\s*\(/, message: "Raw concatenated execution in user code is the vulnerability." }
        ],
        failure: "Expected []."
      },
      explanation: "The secure shape is constant SQL plus bound data - in every query, without exception."
    }),
    summary("recap", "Module 6 summary", `
- Relational rules: unique primary keys, resolvable foreign keys.
- Queries: FROM -> WHERE -> ORDER BY -> LIMIT -> SELECT, built by hand here.
- Writes: validate, then mutate; transactions commit whole changes.
- Joins match on declared keys; grouping accumulates per key.
- SQLite from Python: placeholders and parameter tuples, never concatenation.
`),
    choice("review", "Module review", {
      prompt: "Which query-building style is safe with untrusted input?",
      options: [
        { value: "params", label: "Constant SQL with ? placeholders and values in a params tuple.", feedback: "Correct - structure and data travel separately, always." },
        { value: "concat", label: "String concatenation of sanitized-looking input.", feedback: "Any text spliced into SQL can break out with a quote; sanitizing is fragile." },
        { value: "percent", label: "% formatting of values into the SQL string.", feedback: "Formatting produces the same concatenated text - same hole." },
        { value: "fstring", label: "f-string interpolation of values into SQL.", feedback: "f-strings are concatenation with nicer syntax; the risk is identical." }
      ],
      correct: "params",
      explanation: "Only parameter binding separates code from data structurally."
    })
  ],
  commonMistakes: [
    { mistake: "LIMIT applied before ORDER BY.", fix: "Rank first, slice last." },
    { mistake: "Duplicate keys admitted by unchecked inserts.", fix: "Validate uniqueness before appending; raise on collision." },
    { mistake: "Joining on names instead of ids.", fix: "Foreign key to primary key, via dict indexing." },
    { mistake: "String-built SQL from user input.", fix: "? placeholders plus params tuple, every time." }
  ],
  summary: [
    "Keys enforce identity and references; guards enforce them at write time.",
    "Hand pipelines mirror SQL clause order exactly.",
    "Joins via dict indexing are linear; grouping accumulates per key.",
    "Parameterized queries make injection structurally impossible."
  ]
};