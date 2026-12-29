// Python Intermediate - Module 6, Lesson 2: Querying with SQL
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.
//
// Queries run over in-memory tables (lists of dicts). Each SQL clause is
// built by hand first - WHERE as a filter loop, ORDER BY as sorted with a
// key, LIMIT as a slice - so the translation to real SQL stays obvious.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Querying with SQL",
  minutes: 30,
  objectives: [
    "Translate SELECT ... WHERE into a filter loop over table rows.",
    "Translate ORDER BY into sorted with a key, including descending order.",
    "Apply LIMIT by slicing after filtering and sorting.",
    "State the clause execution order: FROM, WHERE, ORDER BY, LIMIT."
  ],
  prerequisites: [
    "Module 6 Lesson 1: tables, keys and references.",
    "Module 5: sorting with keys and filtering loops."
  ],
  steps: [
    read("hook", "SQL is a sentence about sets", `
Most queries you will ever write have the same skeleton:

\`\`\`sql
SELECT name, score
FROM students
WHERE score >= 60
ORDER BY score DESC
LIMIT 3;
\`\`\`

Read it as instructions over a set of rows: take rows from students, keep those passing the WHERE condition, order them by score descending, keep three, and show name and score.

This lesson builds that exact pipeline by hand over list-of-dict tables. When the hand-built version is clear, the SQL version is the same sentence with the machinery hidden.
`),
    read("clauses", "WHERE, ORDER BY, LIMIT - in that execution order", `
The clauses execute in a fixed order that is **not** the order they are written in the SELECT list:

1. **FROM** - choose the table (the row set).
2. **WHERE** - filter rows by a condition. \`score >= 60\` keeps passing rows only.
3. **ORDER BY** - sort the survivors by the named column, ascending by default, \`DESC\` for descending.
4. **LIMIT** - keep only the first N rows of the ordered result.
5. **SELECT** - project the named columns into the output.

Consequences worth internalizing:

- \`LIMIT\` after \`ORDER BY\` means "top N by that ranking" - LIMIT without ORDER BY keeps an arbitrary N.
- WHERE sees full rows; SELECT projections happen last, so you can filter or sort by columns you do not output.
- \`ORDER BY score DESC, name ASC\` is the multi-criteria ranking from Module 4's sorting lesson, spelled in SQL.

Hand-built equivalents: a loop with an \`if\` is WHERE; \`sorted(rows, key=...)\` is ORDER BY; \`result[:3]\` is LIMIT.
`),
    read("patterns", "Building queries as pipelines", `
A readable hand query mirrors the clause pipeline:

\`\`\`python
def top_passing(students, limit):
    passing = []
    for row in students:              # WHERE score >= 60
        if row["score"] >= 60:
            passing.append(row)
    ranked = sorted(passing, key=lambda r: (-r["score"], r["name"]))  # ORDER BY
    return ranked[:limit]             # LIMIT
\`\`\`

Notice \`(-score, name)\`: descending score with ascending name tiebreak - the Module 4 mixed-direction tuple key, inside an ORDER BY.

Two habits prevent classic query bugs:

- **Filter before sorting.** Sorting everything then filtering wastes work and, with LIMIT, returns the wrong rows if the limit is applied first.
- **Limit last.** \`LIMIT 3\` means three rows of the final ordered result - slicing before sorting gives three arbitrary rows, sorted.

The exercises build exactly this pipeline twice: a guided top-passers query and an independent variant with its own threshold and limit.
`),
    code("guided-top-passing", "Top passing students, ranked", {
      prompt: "Filter students to score >= 60, rank by score descending then name ascending, limit to 2, and print each name on its own line.",
      instructions: [
        "Filter with a loop or comprehension keeping score >= 60 rows.",
        "Sort with key=lambda r: (-r[\"score\"], r[\"name\"]).",
        "Slice [:2] and print each row[\"name\"]."
      ],
      starterCode: `students = [
    {"name": "Ada", "score": 88},
    {"name": "Bo", "score": 95},
    {"name": "Cy", "score": 54},
    {"name": "Di", "score": 95},
]

# Filter score >= 60, rank score desc / name asc, limit 2, print names.
pass
`,
      expectedOutput: "Bo\nDi",
      expectedBehaviour: "Bo and Di tie at 95 (Bo first by name); the limit keeps exactly those two.",
      hints: [
        "passing = [r for r in students if r[\"score\"] >= 60]",
        "ranked = sorted(passing, key=lambda r: (-r[\"score\"], r[\"name\"]))",
        "ranked[:2] then print row[\"name\"] for each."
      ],
      solution: {
        code: `students = [
    {"name": "Ada", "score": 88},
    {"name": "Bo", "score": 95},
    {"name": "Cy", "score": 54},
    {"name": "Di", "score": 95},
]

passing = []
for row in students:
    if row["score"] >= 60:
        passing.append(row)

ranked = sorted(passing, key=lambda r: (-r["score"], r["name"]))
top = ranked[:2]
for row in top:
    print(row["name"])
`,
        explanation: "WHERE filters, ORDER BY ranks with a mixed-direction key, LIMIT slices - the SQL pipeline by hand."
      },
      support: {
        simpler: "Keep passers, sort best-first with names breaking ties, take two, print names.",
        example: "rows = [{\"n\": \"A\", \"s\": 5}, {\"n\": \"B\", \"s\": 9}]\nbest = sorted([r for r in rows if r[\"s\"] > 4], key=lambda r: -r[\"s\"])\nprint(best[0][\"n\"])   # B",
        steps: "1. Filter score >= 60.\n2. Sort by (-score, name).\n3. Slice [:2]; print names."
      },
      check: {
        exactOutput: "Bo\nDi",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /sorted\s*\(/, message: "Rank with sorted(...)." },
          { pattern: /-\s*r\["score"\]/, message: "Descend scores by negating the score key." },
          { pattern: /\[:\s*2\s*\]/, message: "Apply the limit with a [:2] slice." }
        ],
        sourceForbids: [],
        failure: "Expected Bo, then Di."
      },
      explanation: "Clause order matters: filter, then rank, then limit gives the true top two."
    }),
    code("independent-lowest-three", "The three lowest scores, ascending", {
      prompt: "From scores rows with name and score, take all rows, rank by score ascending then name ascending, limit to 3, and print each as name:score on one line.",
      instructions: [
        "Sort all rows with key=lambda r: (r[\"score\"], r[\"name\"]) (ascending both).",
        "Slice [:3].",
        "Print row[\"name\"] + \":\" + str(row[\"score\"]) per row."
      ],
      starterCode: `rows = [
    {"name": "Ada", "score": 88},
    {"name": "Bo", "score": 41},
    {"name": "Cy", "score": 54},
    {"name": "Di", "score": 41},
    {"name": "Ed", "score": 77},
]

# Rank ascending by (score, name), limit 3, print name:score.
pass
`,
      expectedOutput: "Bo:41\nDi:41\nCy:54",
      expectedBehaviour: "Both 41s print first in name order (Bo, Di), then Cy at 54.",
      hints: [
        "key=lambda r: (r[\"score\"], r[\"name\"]) - no negation for ascending.",
        "rows_sorted[:3] is the LIMIT.",
        "Concatenate name, colon, and str(score) for the output format."
      ],
      solution: {
        code: `rows = [
    {"name": "Ada", "score": 88},
    {"name": "Bo", "score": 41},
    {"name": "Cy", "score": 54},
    {"name": "Di", "score": 41},
    {"name": "Ed", "score": 77},
]

ranked = sorted(rows, key=lambda r: (r["score"], r["name"]))
top = ranked[:3]
for row in top:
    print(row["name"] + ":" + str(row["score"]))
`,
        explanation: "Ascending tuple keys order the two 41s by name; the slice applies LIMIT last."
      },
      support: {
        simpler: "Sort smallest first, alphabetical on ties, take three, print name:score.",
        example: "rs = [{\"n\": \"B\", \"s\": 2}, {\"n\": \"A\", \"s\": 2}]\nfor r in sorted(rs, key=lambda x: (x[\"s\"], x[\"n\"]))[:1]:\n    print(r[\"n\"])   # A",
        steps: "1. Sort by (score, name).\n2. Slice [:3].\n3. Print name:score."
      },
      check: {
        exactOutput: "Bo:41\nDi:41\nCy:54",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /sorted\s*\(/, message: "Rank with sorted(...)." },
          { pattern: /\[:\s*3\s*\]/, message: "Limit with a [:3] slice." }
        ],
        sourceForbids: [],
        failure: "Expected Bo:41, Di:41, Cy:54."
      },
      explanation: "Ascending ORDER BY with LIMIT last mirrors the SQL pipeline exactly."
    }),
    debug("debug-limit-first", "Limiting before sorting", {
      prompt: "This takes the first two rows in file order, then sorts only those - the true top scorer (Bo, 95) is left out. Reorder the pipeline: filter, sort descending, then limit 2, and print the two names.",
      instructions: [
        "LIMIT must come after ORDER BY in execution, even though it reads last in SQL.",
        "Sort all passing rows first, slice [:2] second.",
        "Print names in ranked order: Bo (95) then Ada (88) for this data with Cy filtered out."
      ],
      starterCode: `students = [
    {"name": "Ada", "score": 88},
    {"name": "Cy", "score": 54},
    {"name": "Bo", "score": 95},
]

passing = []
for row in students:
    if row["score"] >= 60:
        passing.append(row)

top = passing[:2]
ranked = sorted(top, key=lambda r: (-r["score"], r["name"]))
for row in ranked:
    print(row["name"])
`,
      expectedOutput: "Bo\nAda",
      expectedBehaviour: "Sorting before limiting keeps the true top two: Bo, then Ada.",
      hints: [
        "Swap the two steps: sorted(...) first, [:2] second.",
        "Limit-first keeps Cy (54, filtered out anyway here) and Ada - Bo never enters the slice.",
        "Filter -> sort -> slice is the execution order."
      ],
      solution: {
        code: `students = [
    {"name": "Ada", "score": 88},
    {"name": "Cy", "score": 54},
    {"name": "Bo", "score": 95},
]

passing = []
for row in students:
    if row["score"] >= 60:
        passing.append(row)

ranked = sorted(passing, key=lambda r: (-r["score"], r["name"]))
top = ranked[:2]
for row in top:
    print(row["name"])
`,
        explanation: "ORDER BY before LIMIT: the slice must cut the ranked result, not the raw table."
      },
      support: {
        simpler: "Rank everyone first. Only then take the top two. Limiting early throws winners away.",
        steps: "1. Move sorted(...) before the [:2] slice.\n2. Print the sliced names."
      },
      check: {
        exactOutput: "Bo\nAda",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /sorted\s*\(passing/, message: "Sort the passing rows before limiting." }
        ],
        sourceForbids: [],
        failure: "Expected Bo, then Ada."
      },
      explanation: "Clause execution order is the fix: sort the full filtered set, then limit."
    }),
    choice("check", "Quick check", {
      prompt: "SELECT ... ORDER BY score DESC LIMIT 2 picks which rows?",
      options: [
        { value: "top2", label: "The two highest scores overall.", feedback: "Correct - ORDER BY runs before LIMIT, so the slice cuts the ranked list." },
        { value: "first2", label: "The first two rows in table order, then sorted.", feedback: "That is LIMIT-before-ORDER-BY, the debug bug - not SQL's execution order." },
        { value: "random", label: "Two arbitrary rows.", feedback: "With ORDER BY present the result is deterministic: the top two by score." },
        { value: "both", label: "Both interpretations at once.", feedback: "One execution order exists: FROM, WHERE, ORDER BY, LIMIT." }
      ],
      correct: "top2",
      explanation: "ORDER BY executes before LIMIT; the limit keeps the best-ranked rows."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- LIMIT before ORDER BY, discarding true top rows.
- Filtering after limiting, shrinking the result below the requested count.
- Forgetting tiebreakers, leaving equal-key order to chance (or stability accidents).
- Using \`reverse=True\` when only one criterion should descend.
- Projecting columns (SELECT) before filtering/sorting needs them.
`),
    choice("review", "Lesson review", {
      prompt: "In SELECT name FROM t WHERE score > 50 ORDER BY score DESC LIMIT 5, when is the name column chosen for output?",
      options: [
        { value: "last", label: "Last - FROM, WHERE, ORDER BY and LIMIT all run on full rows first.", feedback: "Correct - projection is the final step; filtering can use unoutput columns." },
        { value: "first", label: "First - only name is loaded into memory.", feedback: "Databases may optimize storage, but logically WHERE/ORDER BY precede projection." },
        { value: "middle", label: "Between WHERE and ORDER BY.", feedback: "No such stage exists in the logical order." },
        { value: "never", label: "Name is never selected, only sorted by.", feedback: "name appears in the SELECT list precisely to be output." }
      ],
      correct: "last",
      explanation: "Logical execution: FROM -> WHERE -> ORDER BY -> LIMIT -> SELECT projection."
    })
  ],
  commonMistakes: [
    { mistake: "LIMIT before ORDER BY.", fix: "Rank the full filtered set first; slice last." },
    { mistake: "reverse=True flipping every criterion.", fix: "Negate numeric keys for per-criterion direction." },
    { mistake: "No tiebreaker in ORDER BY.", fix: "Add a secondary key (name) for deterministic output." },
    { mistake: "Filtering after limiting.", fix: "WHERE executes before LIMIT; filter the full table first." }
  ],
  summary: [
    "SQL execution order: FROM, WHERE, ORDER BY, LIMIT, SELECT.",
    "WHERE is a filter loop; ORDER BY is sorted with a key; LIMIT is a slice.",
    "Tuple keys handle multi-criteria ranking; negation descends one criterion.",
    "Limit last, or the true top rows are discarded."
  ]
};