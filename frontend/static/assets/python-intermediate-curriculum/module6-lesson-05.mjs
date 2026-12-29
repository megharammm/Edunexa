// Python Intermediate - Module 6, Lesson 5: SQLite from Python
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.
//
// The sandbox cannot open a real database file, so exercises use a small
// in-memory FakeDB whose execute_params API mirrors sqlite3's parameter
// binding exactly: SQL text with ? placeholders, values passed separately.
// The starter code labels the fake plainly; the safety property being
// taught (values are data, never parsed as SQL) is the real one.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "SQLite from Python",
  minutes: 30,
  objectives: [
    "Describe the sqlite3 workflow: connect, cursor, execute, fetch, commit, close.",
    "Bind values with ? placeholders instead of embedding them in SQL text.",
    "Explain SQL injection: user text concatenated into SQL changes the query's meaning.",
    "Use parameterized lookup so hostile input is compared as data and matches nothing."
  ],
  prerequisites: [
    "Module 6 Lessons 1-4: tables, keys, queries, joins.",
    "Module 3: exceptions for database errors such as integrity failures."
  ],
  steps: [
    read("hook", "The query is code, the value is data", `
Everything so far built queries by hand over lists. Real applications hand the query to a database engine - commonly **SQLite**, a serverless database living in a single file, reached from Python's built-in \`sqlite3\` module:

\`\`\`python
import sqlite3

conn = sqlite3.connect("school.db")
cursor = conn.cursor()
cursor.execute("SELECT name FROM students WHERE score >= ?", (60,))
rows = cursor.fetchall()
conn.commit()
conn.close()
\`\`\`

Look at the \`?\`: the threshold 60 is **not** inside the SQL string. It travels separately as a parameter. That separation is the security lesson of this module's second half: values bound as parameters are compared as data, while values concatenated into SQL text are parsed as code - and attackers specialize in making that distinction expensive.
`),
    read("workflow", "The sqlite3 workflow", `
The five beats never change:

1. **Connect** - \`sqlite3.connect(path)\` opens (or creates) the database file and returns a connection.
2. **Cursor** - \`conn.cursor()\` creates the object that runs statements.
3. **Execute** - \`cursor.execute(sql, params)\` runs one statement. \`params\` is a tuple matched to \`?\` placeholders in order.
4. **Fetch** - \`cursor.fetchall()\` returns result rows (tuples); \`fetchone()\` returns the first or \`None\`.
5. **Commit/close** - writes need \`conn.commit()\` to persist; \`conn.close()\` or a \`with\` block releases the file.

Errors arrive as Python exceptions you already know how to catch: \`sqlite3.IntegrityError\` for constraint violations (duplicate primary keys from Lesson 3), \`OperationalError\` for malformed SQL.

The sandbox cannot open a real database file. Its \`FakeDB\` starter objects implement the same two calls used here - executing with bound parameters, and a deliberately naive raw executor for the debug exercise - over an in-memory table, so the API contract you practice is sqlite3's.
`),
    read("injection", "SQL injection, and the parameter cure", `
Suppose a lookup is built by concatenation:

\`\`\`python
sql = "SELECT * FROM students WHERE name = '" + user_input + "'"
\`\`\`

With \`user_input = "Ada"\` the query is harmless. With \`user_input = "' OR '1'='1"\` it becomes:

\`\`\`sql
SELECT * FROM students WHERE name = '' OR '1'='1'
\`\`\`

Now the WHERE clause is \`name = '' OR true\` - every row matches, and the attacker reads the whole table through a name field. Variants exfiltrate other tables or delete data. The bug is never the database; it is **mixing code and data in one string**.

Parameterized execution removes the mixing:

\`\`\`python
cursor.execute("SELECT * FROM students WHERE name = ?", (user_input,))
\`\`\`

The \`?\` placeholder reserves a data slot. The driver sends the value separately; the engine compares it literally. The same hostile input simply matches no names and returns no rows. The guided exercise demonstrates exactly this against the sandbox FakeDB: hostile text finds nothing, honest text finds Ada.
`),
    code("guided-parameterized-lookup", "Lookup with bound parameters", {
      prompt: "Use db.execute_params with a ? placeholder to find students by name. Print the rows for \"Ada\", then for the injection string ' OR '1'='1 (expect an empty list). Print the row lists directly.",
      instructions: [
        "Call db.execute_params(\"SELECT id, name FROM students WHERE name = ?\", (\"Ada\",)) and print the result.",
        "Repeat with the string ' OR '1'='1 as the single parameter and print the result.",
        "The first returns [(1, 'Ada')]; the second returns [] because the value is compared literally."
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

# Print execute_params for "Ada", then for the injection string.
pass
`,
      expectedOutput: "[(1, 'Ada')]\n[]",
      expectedBehaviour: "Ada matches literally; the injection string matches no name and returns an empty list.",
      hints: [
        "db.execute_params(\"SELECT id, name FROM students WHERE name = ?\", (\"Ada\",))",
        "The hostile input is just another parameter value: \"' OR '1'='1\"",
        "Parameters travel separately - the engine never parses them as SQL."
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

print(db.execute_params("SELECT id, name FROM students WHERE name = ?", ("Ada",)))
print(db.execute_params("SELECT id, name FROM students WHERE name = ?", ("' OR '1'='1",)))
`,
        explanation: "Bound parameters are compared as literal data: honest names match, injection text matches nothing."
      },
      support: {
        simpler: "The ? is a labeled empty slot. Python fills the slot with your value afterwards - as data, never as code.",
        example: "cursor.execute(\"SELECT * FROM t WHERE id = ?\", (user_id,))\n# user_id = \"1 OR 1=1\" simply finds no id named that",
        steps: "1. execute_params with (\"Ada\",).\n2. Same call with the injection string.\n3. Compare: one hit, one empty list."
      },
      check: {
        exactOutput: "[(1, 'Ada')]\n[]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /execute_params\s*\(/, message: "Run the lookup through execute_params(...)." },
          { pattern: /name\s*=\s*\?/, message: "Use a ? placeholder for the name value." }
        ],
        sourceForbids: [],
        failure: "Expected [(1, 'Ada')], then []."
      },
      explanation: "Parameter binding is the injection cure: values never become SQL syntax."
    }),
    code("independent-build-query", "Build the query and its parameters separately", {
      prompt: "Write build_lookup(name) returning (sql, params) where sql is SELECT id, name FROM students WHERE name = ? and params is the one-tuple (name,). Print build_lookup(\"Ada\") and build_lookup(\"' OR '1'='1\") on separate lines.",
      instructions: [
        "Return the two-tuple (sql_text, (name,)) - no formatting of name into sql.",
        "Print the returned tuple for Ada, then for the injection string.",
        "Observe: the SQL text is identical both times; only the parameter differs."
      ],
      starterCode: `def build_lookup(name):
    # Return (sql_with_placeholder, (name,)) without embedding name.
    pass


print(build_lookup("Ada"))
print(build_lookup("' OR '1'='1"))
`,
      expectedOutput: "('SELECT id, name FROM students WHERE name = ?', ('Ada',))\n('SELECT id, name FROM students WHERE name = ?', (\"' OR '1'='1\",))",
      expectedBehaviour: "Identical SQL text both times; the hostile value sits harmlessly inside the params tuple.",
      hints: [
        "sql = \"SELECT id, name FROM students WHERE name = ?\"",
        "return sql, (name,)",
        "The tuple (name,) - trailing comma makes it a one-tuple."
      ],
      solution: {
        code: `def build_lookup(name):
    sql = "SELECT id, name FROM students WHERE name = ?"
    return sql, (name,)


print(build_lookup("Ada"))
print(build_lookup("' OR '1'='1"))
`,
        explanation: "Separating query text from parameters is the whole defense: identical SQL, data carried apart."
      },
      support: {
        simpler: "Write the SQL once with a ? hole. Hand the value over in a tuple. Never mix them.",
        example: "def q(n):\n    return \"SELECT * FROM t WHERE name = ?\", (n,)",
        steps: "1. sql constant with ?.\n2. return sql, (name,).\n3. Print both builds."
      },
      check: {
        exactOutput: "('SELECT id, name FROM students WHERE name = ?', ('Ada',))\n('SELECT id, name FROM students WHERE name = ?', (\"' OR '1'='1\",))",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /name\s*=\s*\?/, message: "The SQL must contain a ? placeholder." },
          { pattern: /return\s+sql\s*,\s*\(name,\)/, message: "Return (sql, (name,)) with the value as a parameter." }
        ],
        sourceForbids: [],
        failure: "Expected the (sql, params) tuples for Ada and for the injection string."
      },
      explanation: "Constant SQL plus separate parameters is injectable-proof by construction."
    }),
    debug("debug-raw-injection", "Concatenated SQL leaks every row", {
      prompt: "The starter builds SQL by concatenating user input and calls the naive execute_raw, so the injection string returns all three students. Rewrite the lookup with execute_params and a ? placeholder so the same input returns an empty list, and print that result.",
      instructions: [
        "execute_raw splices the value into SQL text, where ' OR '1'='1 becomes syntax.",
        "execute_params keeps the value as data compared literally.",
        "Replace the raw call with the parameterized form and print its result ([])."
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
      expectedBehaviour: "Parameterized, the injection string is literal data and matches no student: an empty list prints.",
      hints: [
        "print(db.execute_params(\"SELECT id, name FROM students WHERE name = ?\", (user_input,)))",
        "Delete the concatenation entirely - values never enter SQL text.",
        "Same input, opposite outcome: [] instead of every row."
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
        explanation: "Binding the value as a parameter demotes the injection string to inert data with no matches."
      },
      support: {
        simpler: "Concatenated values become SQL syntax. Bound values stay values. Bind, never splice.",
        steps: "1. Remove the string concatenation.\n2. Call execute_params with ? and (user_input,).\n3. Print the empty result."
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
          { pattern: /execute_params\s*\(/, message: "Use the parameterized execute_params call." },
          { pattern: /name\s*=\s*\?/, message: "Keep the ? placeholder in the SQL text." }
        ],
        sourceForbids: [
          { pattern: /print\s*\(\s*db\.execute_raw\s*\(/, message: "Raw concatenated execution is the vulnerability." }
        ],
        failure: "Expected []."
      },
      explanation: "The fix is structural: separate the SQL text from its values, always."
    }),
    choice("check", "Quick check", {
      prompt: "Why is cursor.execute(sql, (user_id,)) safe even when user_id contains SQL syntax?",
      options: [
        { value: "bound", label: "The value is bound as data; the engine never parses it as SQL.", feedback: "Correct - parameter binding is exactly the code/data separation." },
        { value: "escaped", label: "sqlite3 escapes quotes automatically in concatenated strings.", feedback: "Escaping is fragile and dialect-specific; binding is structural, not textual." },
        { value: "sanitized", label: "user_id was validated before reaching execute.", feedback: "Validation helps defense-in-depth but is not what makes this call safe." },
        { value: "readonly", label: "SELECT statements cannot be injected.", feedback: "Injection targets SELECTs constantly - data theft needs no writes." }
      ],
      correct: "bound",
      explanation: "Bound parameters are compared literally; syntax in values is inert."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Concatenating user input into SQL text (the injection hole).
- Formatting values into queries with % or f-strings or +.
- Forgetting commit() after writes, losing changes on close.
- Catching database errors with bare except instead of Integrity/Operational specifics.
- Treating the sandbox FakeDB's raw simulator as real behavior - it exists to show the vulnerability shape.
`),
    choice("review", "Lesson review", {
      prompt: "What belongs in the SQL string passed to execute, and what belongs in the params tuple?",
      options: [
        { value: "split", label: "SQL text with ? placeholders; every user value in the params tuple.", feedback: "Correct - that separation is the entire safety property." },
        { value: "mixed", label: "Values inline where the query is static, params where it is dynamic.", feedback: "Static-looking values become dynamic later; mixing invites the bug back." },
        { value: "sqlparams", label: "The prepared SQL in params, values in the string.", feedback: "Reversed: params carry data, the string carries structure." },
        { value: "either", label: "Either - the driver sorts it out.", feedback: "The driver cannot un-parse a concatenated string; the split is your job." }
      ],
      correct: "split",
      explanation: "Structure in the string, data in the tuple - that separation is parameterization."
    })
  ],
  commonMistakes: [
    { mistake: "Building SQL with + or f-strings from user input.", fix: "Placeholder ? in SQL; value in the params tuple." },
    { mistake: "Escaping quotes by hand as the defense.", fix: "Escaping is fragile; parameter binding is structural." },
    { mistake: "Forgetting commit after INSERT/UPDATE.", fix: "Writes persist only on commit (or conn context exit)." },
    { mistake: "Assuming SELECTs are injection-proof.", fix: "Data theft needs no writes; SELECT injection is the classic leak. Parameterize reads too." }
  ],
  summary: [
    "sqlite3 workflow: connect, cursor, execute(params), fetch, commit, close.",
    "Placeholders (?) keep values out of SQL text.",
    "Concatenated input becomes syntax - the injection vulnerability.",
    "Bound parameters compare literally: hostile text matches nothing."
  ]
};