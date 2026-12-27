// Python Intermediate - Module 6, Lesson 3: Changing Data
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.
//
// Tables are lists of dicts; INSERT/UPDATE/DELETE are functions that
// validate first and mutate a working copy, mirroring transactional SQL.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Changing Data",
  minutes: 30,
  objectives: [
    "Insert a row only after primary-key validation, raising ValueError on duplicates.",
    "Update rows by key and report how many rows changed.",
    "Delete by building a new list instead of removing during iteration.",
    "Explain transactions: validate everything, then commit the whole change."
  ],
  prerequisites: [
    "Module 6 Lesson 1: keys and uniqueness checks.",
    "Module 3: raising and catching ValueError."
  ],
  steps: [
    read("hook", "Writes are where integrity is won or lost", `
Reads are forgiving: a bad query returns odd rows and you notice. Writes are not: a duplicate admitted today corrupts every report tomorrow.

SQL answers with three verbs - \`INSERT\`, \`UPDATE\`, \`DELETE\` - each guarded by the same integrity rules from Lesson 1, enforced by the database at write time. This lesson implements those guards by hand over list-of-dict tables: validate the key, change a working copy, and only then commit.
`),
    read("insert-update", "INSERT and UPDATE with validation", `
An insert must prove the primary key is free before appending:

\`\`\`python
def add_student(table, row):
    for existing in table:
        if existing["id"] == row["id"]:
            raise ValueError(f"duplicate id: {row['id']}")
    updated = list(table)       # working copy
    updated.append(row)
    return updated              # caller assigns the result back
\`\`\`

An update finds rows by key and changes named fields, reporting how many rows it touched:

\`\`\`python
def update_score(table, student_id, new_score):
    updated = list(table)       # working copy
    changed = 0
    for i in range(len(updated)):
        if updated[i]["id"] == student_id:
            row = dict(updated[i])
            row["score"] = new_score
            updated[i] = row
            changed += 1
    return changed, updated     # caller assigns both back
\`\`\`

Returning the changed count matters: \`0\` means the key did not exist - a silent no-op that callers deserve to hear about.

Both operations follow the same shape: **validate, copy, mutate the copy, return it** - the caller assigns the result, exactly how a transaction commits a working copy. The guided exercise inserts through exactly this guard, catching the duplicate case by name.
`),
    read("delete-transactions", "DELETE safely, and transactions", `
Deleting while iterating a list skips elements, because each removal shifts the rest left while the loop index advances. The safe pattern collects survivors into a new list and swaps it in:

\`\`\`python
def delete_student(table, student_id):
    kept = []
    for row in table:
        if row["id"] != student_id:
            kept.append(row)
    return kept
\`\`\`

Building a new list also makes **transactions** easy to reason about. A transaction bundles changes: validate everything first, apply to a working copy, and commit only if every check passes - otherwise discard the copy and the table is untouched:

\`\`\`python
working = list(table)        # shallow working copy for the lesson model
# validate every operation against working...
table[:] = working           # commit: swap contents in one step
\`\`\`

Real databases make this atomic and durable; the lesson model keeps the discipline visible: no partial writes escape.
`),
    code("guided-insert-guard", "Insert with a duplicate guard", {
      prompt: "Write add_student(table, row) raising ValueError with message duplicate id: <id> when the id exists, else appends and returns the row. Add id 3 successfully, print the table size, then try adding id 2 again and print refused: with the message.",
      instructions: [
        "Loop existing rows; on id match raise ValueError(f\"duplicate id: {row['id']}\").",
        "Append to a working copy list(table) and return it; assign students = add_student(...).",
        "Print len(table) after the successful insert.",
        "Catch ValueError as e around the duplicate insert and print refused: plus e."
      ],
      starterCode: `def add_student(table, row):
    # Raise ValueError("duplicate id: <id>") when row["id"] exists.
    # Otherwise return a new table: list(table) copy with row appended.
    pass


students = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
]

students = add_student(students, {"id": 3, "name": "Cy"})
print(len(students))

try:
    students = add_student(students, {"id": 2, "name": "Di"})
except ValueError as e:
    print("refused:", e)
`,
      expectedOutput: "3\nrefused: duplicate id: 2",
      expectedBehaviour: "The fresh id inserts (size 3); the duplicate id 2 is refused by name.",
      hints: [
        "for existing in table: if existing[\"id\"] == row[\"id\"]: raise ValueError(f\"duplicate id: {row['id']}\")",
        "Append only to the returned copy after the full scan finds no match.",
        "print(\"refused:\", e) shows the raised message."
      ],
      solution: {
        code: `def add_student(table, row):
    for existing in table:
        if existing["id"] == row["id"]:
            raise ValueError(f"duplicate id: {row['id']}")
    updated = list(table)
    updated.append(row)
    return updated


students = [
    {"id": 1, "name": "Ada"},
    {"id": 2, "name": "Bo"},
]

students = add_student(students, {"id": 3, "name": "Cy"})
print(len(students))

try:
    students = add_student(students, {"id": 2, "name": "Di"})
except ValueError as e:
    print("refused:", e)
`,
        explanation: "Validate-then-copy-and-append keeps the primary-key invariant; the caller assigns the returned table, so the duplicate never enters it."
      },
      support: {
        simpler: "Check the guest list before adding a name. Duplicate id? Refuse out loud.",
        example: "def add(xs, x):\n    if x in xs:\n        raise ValueError(\"dup\")\n    xs.append(x)",
        steps: "1. Scan for the id; raise on match.\n2. Copy list(table), append, return the copy.\n3. Catch at the call site."
      },
      check: {
        exactOutput: "3\nrefused: duplicate id: 2",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /raise\s+ValueError\s*\(/, message: "Raise ValueError on duplicate ids." },
          { pattern: /except\s+ValueError\b/, message: "Catch the refusal at the call site." }
        ],
        sourceForbids: [],
        failure: "Expected 3, then refused: duplicate id: 2."
      },
      explanation: "INSERT integrity is validate-first: bad rows raise instead of corrupting the table."
    }),
    code("independent-update-count", "Update by key, report the count", {
      prompt: "Write update_score(table, student_id, new_score) returning (changed_count, new_table) with the matching row updated in a copy. Call it for id 2 (score 95), print the count and the row; then call it for missing id 9 and print that count too.",
      instructions: [
        "Work on a copy: updated = list(table); loop indices and replace the matching row with an updated dict copy, counting changed.",
        "Return (changed, updated) after the loop (changed is 0 when the id is absent); callers assign both back.",
        "Print update result for id 2, print the updated row score via a lookup loop or direct index, then print update result for id 9."
      ],
      starterCode: `def update_score(table, student_id, new_score):
    # Return (changed, new_table) with the matching row updated in a copy.
    pass


students = [
    {"id": 1, "name": "Ada", "score": 88},
    {"id": 2, "name": "Bo", "score": 70},
]

changed, students = update_score(students, 2, 95)
print(changed)
print(students[1]["score"])
changed, students = update_score(students, 9, 50)
print(changed)
`,
      expectedOutput: "1\n95\n0",
      expectedBehaviour: "Updating id 2 changes 1 row to 95; missing id 9 changes 0 rows.",
      hints: [
        "changed += 1 inside the matching branch only.",
        "Returning changed makes a missing key visible instead of silent.",
        "students[1] is Bo's row after the update."
      ],
      solution: {
        code: `def update_score(table, student_id, new_score):
    updated = list(table)
    changed = 0
    for i in range(len(updated)):
        if updated[i]["id"] == student_id:
            row = dict(updated[i])
            row["score"] = new_score
            updated[i] = row
            changed += 1
    return changed, updated


students = [
    {"id": 1, "name": "Ada", "score": 88},
    {"id": 2, "name": "Bo", "score": 70},
]

changed, students = update_score(students, 2, 95)
print(changed)
print(students[1]["score"])
changed, students = update_score(students, 9, 50)
print(changed)
`,
        explanation: "Key-targeted update on a working copy: missing keys report 0 changed instead of failing silently, and the caller assigns the returned table."
      },
      support: {
        simpler: "Find the row by id, change its score, count how many you changed.",
        example: "def set_score(rows, i, v):\n    updated = list(rows)\n    n = 0\n    for idx in range(len(updated)):\n        if updated[idx][\"id\"] == i:\n            row = dict(updated[idx])\n            row[\"score\"] = v\n            updated[idx] = row\n            n += 1\n    return n, updated",
        steps: "1. Copy list(table); loop indices.\n2. Replace matching row copy, count += 1.\n3. Return (changed, updated)."
      },
      check: {
        exactOutput: "1\n95\n0",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /changed\s*\+=\s*1/, message: "Count changed rows with changed += 1." },
          { pattern: /row\["score"\]\s*=/, message: "Assign the new score on the matching row." }
        ],
        sourceForbids: [],
        failure: "Expected 1, 95, 0."
      },
      explanation: "UPDATE by key plus a changed count mirrors affected-rows reporting in real SQL."
    }),
    debug("debug-delete-skip", "Deleting while iterating skips rows", {
      prompt: "delete_low removes rows during iteration, so after removing Ada the loop skips Bo and keeps a row that should be gone. Rewrite it to build a kept list and return it, removing both Ada and Bo (scores below 60), keeping Cy.",
      instructions: [
        "Removing shifts the list left while the loop advances - the next row is skipped.",
        "Build kept = [] and append survivors; return kept.",
        "Print each remaining row name: only Cy remains."
      ],
      starterCode: `def delete_low(table):
    for row in table:
        if row["score"] < 60:
            table.remove(row)
    return table


students = [
    {"name": "Ada", "score": 50},
    {"name": "Bo", "score": 55},
    {"name": "Cy", "score": 90},
]

remaining = delete_low(students)
for row in remaining:
    print(row["name"])
`,
      expectedOutput: "Cy",
      expectedBehaviour: "Only Cy (score 90) survives the deletion.",
      hints: [
        "kept = []; if row[\"score\"] >= 60: kept.append(row); return kept",
        "Never mutate the list you are iterating.",
        "Returning a new list is the transactional shape too."
      ],
      solution: {
        code: `def delete_low(table):
    kept = []
    for row in table:
        if row["score"] >= 60:
            kept.append(row)
    return kept


students = [
    {"name": "Ada", "score": 50},
    {"name": "Bo", "score": 55},
    {"name": "Cy", "score": 90},
]

remaining = delete_low(students)
for row in remaining:
    print(row["name"])
`,
        explanation: "Building the survivor list avoids mutation-during-iteration skips entirely."
      },
      support: {
        simpler: "Walk the list once, copying only survivors into a new list. The original loop never fights removals.",
        steps: "1. kept = [].\n2. Append rows with score >= 60.\n3. Return kept."
      },
      check: {
        exactOutput: "Cy",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /kept\.append\s*\(/, message: "Build the survivor list with kept.append(...)." }
        ],
        sourceForbids: [
          { pattern: /\.remove\s*\(row\)/, message: "Removing during iteration skips rows." }
        ],
        failure: "Expected Cy."
      },
      explanation: "Filter-into-new-list is the safe delete pattern, iteration mutation is the skip bug."
    }),
    choice("check", "Quick check", {
      prompt: "An INSERT with a duplicate primary key reaches a real database. What happens?",
      options: [
        { value: "rejected", label: "The database rejects it with an integrity error and the table is unchanged.", feedback: "Correct - uniqueness is enforced at write time, atomically." },
        { value: "overwrites", label: "The new row overwrites the old one.", feedback: "Plain INSERT never overwrites; that would lose data silently. (Upsert syntax is a separate, explicit choice.)" },
        { value: "both", label: "Both rows are kept with the same key.", feedback: "That destroys the key's meaning; databases exist to prevent it." },
        { value: "ignored", label: "The insert is silently ignored.", feedback: "Silent ignores hide bugs; integrity violations raise errors." }
      ],
      correct: "rejected",
      explanation: "Constraint enforcement at write time is what keeps tables trustworthy."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Appending without the duplicate-key scan.
- Mutating a list while iterating it (the skip bug).
- Updates that silently no-op on missing keys with no count reported.
- Partial writes: applying some changes before validation fails.
- Deleting by index captured earlier, after earlier deletions shifted positions.
`),
    choice("review", "Lesson review", {
      prompt: "Why build a survivor list for DELETE instead of removing in place?",
      options: [
        { value: "skip", label: "In-place removal shifts elements and skips the next row each time.", feedback: "Correct - mutation during iteration is the classic skip bug." },
        { value: "speed", label: "New lists are always faster.", feedback: "The point is correctness, not speed; either way scales fine at lesson size." },
        { value: "types", label: "Lists cannot hold fewer items after removal.", feedback: "remove() works fine outside iteration; the loop is the problem." },
        { value: "order", label: "Survivor lists sort rows automatically.", feedback: "Order is preserved as encountered; no sorting happens." }
      ],
      correct: "skip",
      explanation: "Filter-to-new-list eliminates the mutation-during-iteration hazard entirely."
    })
  ],
  commonMistakes: [
    { mistake: "Inserting without a duplicate-key check.", fix: "Scan for the key first; raise ValueError on collision." },
    { mistake: "remove() inside the iteration loop.", fix: "Build a kept list and return it." },
    { mistake: "Silent no-op updates on missing keys.", fix: "Return the changed count; 0 means not found." },
    { mistake: "Partial writes before validation completes.", fix: "Validate against a working copy; commit all at once." }
  ],
  summary: [
    "INSERT validates the primary key before appending.",
    "UPDATE targets by key and reports affected rows.",
    "DELETE filters into a new list - never mutate while iterating.",
    "Transactions generalize validate-then-commit to many changes."
  ]
};