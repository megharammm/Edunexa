// Python Intermediate - Module 3, Lesson 2: Paths, JSON and CSV
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.
//
// The sandbox filesystem is in-memory and json is the one supported import.
// CSV text is handled with plain string operations so the parsing steps
// stay visible; pathlib is taught as a concept because the sandbox keeps
// every path a plain string key.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Paths, JSON and CSV",
  minutes: 30,
  objectives: [
    "Describe a file path as folder names plus a file name, and predict what a relative path resolves to.",
    "Use json.dumps to turn dictionaries and lists into JSON text, and json.loads to parse text back.",
    "Explain why JSON strings use double quotes while Python reprs may use single quotes.",
    "Parse simple CSV text line by line with split, without importing a CSV reader."
  ],
  prerequisites: [
    "Module 3 Lesson 1: opening, reading and writing text files.",
    "Python Basics: dictionaries, lists and string methods."
  ],
  steps: [
    read("hook", "Text that other programs can read", `
A file full of your own program's notes is enough for one program. The moment a second program - perhaps written later, perhaps by someone else - must read the same data, the format stops being private.

Two formats dominate small data files. **JSON** represents nested dictionaries and lists as text every language can parse. **CSV** represents flat tables: one row per line, fields separated by commas. This lesson builds both by hand first, so you can see exactly what the formats promise.
`),
    read("paths", "Paths: folders are part of the name", `
A **path** is the address of a file: folders separated by slashes, ending in a file name. \`reports/2026/june.txt\` means the file \`june.txt\` inside folder \`june\` inside folder \`2026\` inside folder \`reports\`, relative to where the program is running.

Two habits prevent most path bugs:

- **Relative paths** (no leading slash) start from the current working directory. They break when the program is launched from somewhere else.
- **Forward slashes** work on Windows and Unix alike in Python paths; backslashes are escape characters inside ordinary strings and cause subtle bugs.

The \`pathlib\` module wraps paths in objects with methods for joining folders and reading files. The sandbox keeps paths as plain strings - every exercise here works identically with real files, and switching to \`pathlib\` later changes how the path is built, not how it is opened.
`),
    read("json", "JSON: dictionaries you can ship", `
JSON (JavaScript Object Notation) spells values like this:

\`\`\`json
{"name": "Ada", "scores": [9, 7], "active": true}
\`\`\`

The mapping from Python is direct: dictionaries become objects, lists and tuples become arrays, strings stay strings (with **double quotes**), \`True\`/\`False\`/\`None\` become \`true\`/\`false\`/\`null\`, and numbers stay numbers.

Two functions do the conversion:

- \`json.dumps(value)\` - a dict or list becomes JSON **text** (a string). The \`indent\` argument pretty-prints it across lines.
- \`json.loads(text)\` - JSON text becomes a dict or list again.

\`\`\`python
import json

text = json.dumps({"name": "Ada", "score": 9})
print(text)                    # {"name": "Ada", "score": 9}
data = json.loads(text)
print(data["score"] + 1)       # 10
\`\`\`

Single quotes are the classic JSON bug: \`{'name': 'Ada'}\` is a Python literal, not JSON, and \`json.loads\` rejects it with \`JSONDecodeError\`. The debug exercise puts you inside that exact failure.

CSV is the older, flatter cousin. Each line is one record; commas separate fields; the first line often names the fields. \`name,score\` followed by \`Ada,9\` needs no library to read - \`split(",")\` does it - which is precisely what the independent exercise practices.
`),
    code("guided-json-roundtrip", "Turn a dict into JSON and back", {
      prompt: "Import json, dump the student dict to JSON text and print the text. Then load the text back and print the score plus one.",
      instructions: [
        "Import json at the top.",
        "Build the dict with name, score and active keys.",
        "Print json.dumps of the dict.",
        "Load the same text with json.loads and print loaded score + 1."
      ],
      starterCode: `import json

student = {"name": "Ada", "score": 9, "active": True}

# Print json.dumps(student).
# Load the dumps text back and print its score plus 1.
pass
`,
      expectedOutput: "{\"name\": \"Ada\", \"score\": 9, \"active\": true}\n10",
      expectedBehaviour: "The JSON text prints with double quotes and true, then the recovered score plus one prints 10.",
      hints: [
        "text = json.dumps(student) then print(text).",
        "json.loads(text) rebuilds the dict; index it like any dict.",
        "True becomes true in JSON text, but loads turns it back into Python True."
      ],
      solution: {
        code: `import json

student = {"name": "Ada", "score": 9, "active": True}

text = json.dumps(student)
print(text)
loaded = json.loads(text)
print(loaded["score"] + 1)
`,
        explanation: "dumps writes the dict as JSON text; loads parses the text back into an equal dict."
      },
      support: {
        simpler: "dumps turns Python values into JSON text. loads turns JSON text back into Python values.",
        example: "import json\nprint(json.dumps([1, True, None]))\n# [1, true, null]\nprint(json.loads(\"{\\\\\"a\\\\\": 1}\"))\n# {'a': 1}",
        steps: "1. import json.\n2. text = json.dumps(student); print(text).\n3. print(json.loads(text)[\"score\"] + 1)."
      },
      check: {
        exactOutput: "{\"name\": \"Ada\", \"score\": 9, \"active\": true}\n10",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /import\s+json\b/, message: "Import the json module first." },
          { pattern: /json\.dumps\s*\(/, message: "Serialize with json.dumps()." },
          { pattern: /json\.loads\s*\(/, message: "Parse back with json.loads()." }
        ],
        sourceForbids: [],
        failure: "The console should show the JSON text, then 10."
      },
      explanation: "JSON text is portable storage: any tool can read it, and loads rebuilds the Python values."
    }),
    code("independent-csv-lines", "Read a tiny CSV table by hand", {
      prompt: "A CSV text has a header line name,score and two data rows. Split it into fields, convert each score, and print each name with its score and grade point word.",
      instructions: [
        "Store the three lines in a list, header first.",
        "Skip the header; for each data line, split on commas into name and score text.",
        "Convert the score with int() and print name, score and Pass when score is at least 5, otherwise Retry.",
        "Print the two records in file order."
      ],
      starterCode: `lines = ["name,score", "Ada,9", "Linus,4"]

# For each data line: split into name and score,
# convert the score, print name, score and the grade word.
pass
`,
      expectedOutput: "Ada 9 Pass\nLinus 4 Retry",
      expectedBehaviour: "Ada passes with 9 and Linus retries with 4, printed in file order.",
      hints: [
        "lines[1:] skips the header row.",
        "parts = line.split(\",\") gives [name, score_text].",
        "int(parts[1]) converts the score; compare it with 5."
      ],
      solution: {
        code: `lines = ["name,score", "Ada,9", "Linus,4"]

for line in lines[1:]:
    parts = line.split(",")
    name = parts[0]
    score = int(parts[1])
    grade = "Pass" if score >= 5 else "Retry"
    print(name, score, grade)
`,
        explanation: "Splitting each line on commas recovers the fields; the header names them but is not data."
      },
      support: {
        simpler: "CSV lines are sentences separated by commas. split(\",\") cuts each line at the commas.",
        example: "row = \"Grace,8\"\nparts = row.split(\",\")\nprint(parts[0], int(parts[1]) + 1)\n# Grace 9",
        steps: "1. Skip lines[0] by slicing lines[1:].\n2. parts = line.split(\",\").\n3. Convert, compare with 5, print."
      },
      check: {
        exactOutput: "Ada 9 Pass\nLinus 4 Retry",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /\.split\s*\(\s*","/, message: "Split each CSV line on commas." },
          { pattern: /int\s*\(/, message: "Convert the score text with int()." }
        ],
        sourceForbids: [],
        failure: "The console should show Ada 9 Pass, then Linus 4 Retry."
      },
      explanation: "Manual CSV parsing is just split plus conversion, row by row, skipping the header."
    }),
    debug("debug-single-quotes", "JSON with single quotes", {
      prompt: "json.loads crashes with JSONDecodeError. Fix the text so it is valid JSON and the program prints the name.",
      instructions: [
        "Read the error: loads expects JSON, and JSON strings use double quotes.",
        "Single quotes are Python literal syntax, not JSON syntax.",
        "Change only the quoting inside the JSON text."
      ],
      starterCode: `import json

text = "{'name': 'Ada'}"
data = json.loads(text)
print(data["name"])
`,
      expectedOutput: "Ada",
      expectedBehaviour: "The JSON parses and the program prints Ada.",
      hints: [
        "JSONDecodeError at the first single quote.",
        "Valid JSON: {\"name\": \"Ada\"} with escaped double quotes inside this Python string.",
        "In the starter string that looks like: \"{\\\"name\\\": \\\"Ada\\\"}\""
      ],
      solution: {
        code: `import json

text = "{\\"name\\": \\"Ada\\"}"
data = json.loads(text)
print(data["name"])
`,
        explanation: "JSON object keys and strings must use double quotes; loads returns a normal dict."
      },
      support: {
        simpler: "JSON is strict about quotes: double quotes only, everywhere.",
        steps: "1. Spot the single quotes inside the JSON text.\n2. Replace them with escaped double quotes.\n3. Run loads again."
      },
      check: {
        exactOutput: "Ada",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /json\.loads\s*\(/, message: "Parse the text with json.loads()." },
          { pattern: /\\"name\\"\s*:\s*\\"Ada\\"/, message: "The JSON text needs double-quoted keys and values." }
        ],
        sourceForbids: [
          { pattern: /'\{/, message: "Single-quoted JSON text is not valid JSON." }
        ],
        failure: "The console should show Ada."
      },
      explanation: "JSONDecodeError here means malformed JSON text - most often single quotes where double quotes belong."
    }),
    choice("check", "Quick check", {
      prompt: "After text = json.dumps({\"a\": [1, 2]}), what is text?",
      options: [
        { value: "string", label: "A string containing {\"a\": [1, 2]} as JSON text.", feedback: "Correct - dumps returns text; loads is required to turn it back into values." },
        { value: "dict", label: "A dict equal to the input.", feedback: "That is what loads returns. dumps moves the other direction, into text." },
        { value: "file", label: "A file handle positioned at the start.", feedback: "dumps works entirely in memory and returns a string, not a handle." },
        { value: "bytes", label: "Bytes encoded in UTF-8.", feedback: "json.dumps returns str; encoding to bytes is a separate step (json.dumps(...).encode())." }
      ],
      correct: "string",
      explanation: "dumps: values -> text. loads: text -> values. The two directions meet in the middle."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Writing JSON with single quotes, or trailing commas: \`json.loads\` is strict about JSON syntax.
- Expecting \`dumps\` to write a file: it returns a string; \`write()\` is still your job.
- Forgetting the header row is not data when parsing CSV by hand.
- Splitting CSV naively on every comma when a field itself contains one - real CSV readers handle quoted fields; hand parsing is for simple tables.
- Mixing path separators: forward slashes work everywhere; backslashes inside strings need escaping.
`),
    choice("review", "Lesson review", {
      prompt: "A teammate's tool reads your saved data with strict JSON rules. Which value survives a dumps/loads round-trip unchanged in type?",
      options: [
        { value: "dict", label: "A dict of strings, numbers, booleans, None, lists and dicts.", feedback: "Correct - those are exactly the JSON types, and loads rebuilds them." },
        { value: "tuple", label: "A tuple, which loads back as a tuple.", feedback: "Tuples serialize as arrays and load back as lists - close, but not identical." },
        { value: "set", label: "A set of names.", feedback: "Sets have no JSON representation; dumps raises TypeError for them." },
        { value: "instance", label: "An instance of your Student class.", feedback: "Custom objects are not JSON serializable until you convert them to dicts yourself." }
      ],
      correct: "dict",
      explanation: "JSON round-trips its own six types faithfully; everything else needs explicit conversion."
    })
  ],
  commonMistakes: [
    { mistake: "Single quotes inside JSON text.", fix: "JSON strings and keys use double quotes only; escape them inside Python strings." },
    { mistake: "Treating dumps output as a dict.", fix: "dumps returns text. Indexing it like a dict fails; loads it first." },
    { mistake: "Parsing the CSV header as data.", fix: "Skip line 1 (or use it as field names) before converting rows." },
    { mistake: "Backslashes in Windows paths inside normal strings.", fix: "Use forward slashes in paths, or raw strings, so \\n-style escapes do not corrupt the path." }
  ],
  summary: [
    "Paths are folder names plus a file name; relative paths depend on the launch directory.",
    "json.dumps turns values into text (Python-style separators, double quotes); json.loads parses text back.",
    "JSONDecodeError almost always means malformed JSON text, classically single quotes.",
    "Simple CSV reads as split-on-commas per line, skipping the header."
  ]
};