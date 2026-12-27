// Python Advanced - Module 6, Lesson 3: CSV Processing
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "CSV Processing",
  minutes: 30,
  objectives: [
    "Read CSV data with the csv module instead of manual splitting.",
    "Use DictReader to work with named columns.",
    "Write CSV output safely and deterministically.",
    "Handle common CSV edge cases such as quoted commas and missing values."
  ],
  prerequisites: [
    "Module 6, Lesson 2: JSON Processing.",
    "Comfort with dicts and lists."
  ],
  steps: [
    read("hook", "CSV looks simple until it isn't", `
CSV is a plain-text table format. A small file looks easy to parse by splitting on commas, but real CSV can contain:

- commas inside quoted fields: \`"Asha, Jr.",91\`
- quoted quotes: \`"She said ""hi"""\`
- empty values
- different line endings

Manual \`line.split(",")\` breaks on these cases. The standard \`csv\` module handles the format rules for you.
`),
    read("api", "reader, DictReader and writer", `
The \`csv\` module works with file-like objects. For in-memory text, use \`io.StringIO\`:

\`\`\`python
import csv, io

text = "name,score\nAsha,91\nRavi,84\n"
reader = csv.DictReader(io.StringIO(text))
for row in reader:
    print(row["name"], row["score"])
\`\`\`

\`DictReader\` uses the header row as keys, which makes code readable. \`csv.writer\` and \`csv.DictWriter\` handle quoting when values contain commas or newlines.

When values come from CSV they are strings. Convert types explicitly (for example \`int(row["score"])\`) when you need numbers.
`),
    read("edge", "Edge cases to plan for", `
A defensive CSV reader decides what to do about bad rows before they appear.

Common rules:

- skip or report rows with missing required columns;
- trim whitespace only when the business rule allows it;
- convert numbers with \`int()\`/\`float()\` and handle failures;
- preserve order if the output is user-visible.

CSV has no types, no schema, and no null standard. The meaning of an empty field is your application's decision.
`),
    code("guided-csv", "Read CSV rows with DictReader", {
      prompt: "Read the CSV text and print name:score for each row.",
      instructions: [
        "Use csv.DictReader over io.StringIO(text).",
        "Access columns by name.",
        "Print each row as name:score."
      ],
      starterCode: `import csv, io

text = """name,score
Asha,91
Ravi,84
Mei,95
"""

# TODO: read rows and print name:score
`,
      expectedOutput: "Asha:91\nRavi:84\nMei:95",
      expectedBehaviour: "The code parses CSV using DictReader and prints each row's name and score.",
      hints: [
        "Create reader = csv.DictReader(io.StringIO(text)).",
        "Loop over reader and read row['name'] and row['score'].",
        "Print f\"{row['name']}:{row['score']}\"."
      ],
      solution: {
        code: `import csv, io

text = """name,score
Asha,91
Ravi,84
Mei,95
"""

reader = csv.DictReader(io.StringIO(text))
for row in reader:
    print(f"{row['name']}:{row['score']}")`,
        explanation: "DictReader maps each row to a dict using the header row. This avoids fragile index-based parsing and makes the code self-documenting."
      },
      support: {
        simpler: "DictReader gives you a dict per row.",
        example: `import csv, io
for row in csv.DictReader(io.StringIO("name\\nAsha\\n")):
    print(row["name"])`,
        steps: "1. Wrap text in io.StringIO.\n2. Create DictReader.\n3. Print name:score for each row."
      },
      check: {
        exactOutput: "Asha:91\nRavi:84\nMei:95",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /csv\.DictReader/, message: "Use csv.DictReader." },
          { pattern: /StringIO/, message: "Use io.StringIO to read the in-memory CSV text." },
          { pattern: /row\[['"]name['"]\]/, message: "Access the name column by name." }
        ],
        sourceForbids: [],
        failure: "Read the CSV with DictReader and print name:score for each row."
      },
      explanation: "Using the csv module makes column access clear and handles CSV quoting rules automatically."
    }),
    code("independent-csv-sum", "Aggregate a CSV column", {
      prompt: "Compute the total score from the CSV text and print it.",
      instructions: [
        "Parse with csv.DictReader.",
        "Convert score values to int.",
        "Print the total."
      ],
      starterCode: `import csv, io

text = """name,score
Asha,91
Ravi,84
Mei,95
"""

total = 0
# TODO: parse and sum scores
print(total)`,
      expectedOutput: "270",
      expectedBehaviour: "The code sums the numeric score column after converting from strings.",
      hints: [
        "Each row['score'] is a string.",
        "Add int(row['score']) to total.",
        "Print total after the loop."
      ],
      solution: {
        code: `import csv, io

text = """name,score
Asha,91
Ravi,84
Mei,95
"""

total = 0
reader = csv.DictReader(io.StringIO(text))
for row in reader:
    total += int(row["score"])
print(total)`,
        explanation: "CSV values are text. Converting explicitly makes the numeric intent clear and fails loudly on bad data."
      },
      support: {
        simpler: "Read rows, convert score to int, add to total.",
        example: "total += int(row['score'])",
        steps: "1. Create DictReader.\n2. Loop rows.\n3. Add int(score).\n4. Print total."
      },
      check: {
        exactOutput: "270",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /DictReader/, message: "Use csv.DictReader." },
          { pattern: /int\(/, message: "Convert score values to int." }
        ],
        sourceForbids: [],
        failure: "Sum the score column as integers and print the total."
      },
      explanation: "Type conversion is part of parsing. CSV never carries type information for you."
    }),
    debug("debug-csv-split", "Fix fragile CSV parsing", {
      prompt: "This code splits on commas and breaks when a field contains a comma. Fix it to use the csv module.",
      instructions: [
        "Use csv.reader or csv.DictReader.",
        "Keep the printed names in order.",
        "Do not manually split on commas."
      ],
      starterCode: `import csv, io

text = """name,city
"Asha, Jr.",Pune
Ravi,Delhi
"""

for line in text.strip().splitlines()[1:]:
    name = line.split(",")[0]
    print(name)`,
      brokenCode: `import csv, io

text = """name,city
"Asha, Jr.",Pune
Ravi,Delhi
"""

for line in text.strip().splitlines()[1:]:
    name = line.split(",")[0]
    print(name)`,
      brokenOutput: "\"Asha\nRavi",
      fixedOutput: "Asha, Jr.\nRavi",
      expectedOutput: "Asha, Jr.\nRavi",
      diagnosis: "Manual split sees the comma inside the quoted name as a separator. The csv module understands CSV quoting rules.",
      fixedCode: `import csv, io

text = """name,city
"Asha, Jr.",Pune
Ravi,Delhi
"""

reader = csv.DictReader(io.StringIO(text))
for row in reader:
    print(row["name"])`,
      hints: [
        "DictReader handles quoted commas correctly.",
        "Read the name column with row['name']."
      ],
      solution: {
        code: `import csv, io

text = """name,city
"Asha, Jr.",Pune
Ravi,Delhi
"""

reader = csv.DictReader(io.StringIO(text))
for row in reader:
    print(row["name"])`,
        explanation: "The csv module parses the quoted field as a single value, so the comma inside the name is preserved."
      },
      explanation: "CSV quoting rules are exactly why the standard parser exists.",
      support: {
        simpler: "Never split CSV by hand unless you fully control the format.",
        example: "csv.DictReader(io.StringIO(text))"
      },
      rubric: { passed: "Uses csv module and prints full names.", failed: "Replace split(',') with csv.DictReader." },
      check: {
        type: "exact-output",
        exactOutput: "Asha, Jr.\nRavi",
        expectedOutput: "Asha, Jr.\nRavi",
        sourceRequires: [
          { pattern: /DictReader|csv\.reader/, message: "Use the csv module to parse the data." }
        ],
        sourceForbids: [
          { pattern: /split\(","\)/, message: "Do not parse CSV by splitting on commas." }
        ],
        hints: ["Use csv.DictReader(io.StringIO(text))."]
      }
    }),
    summary("m6l3-summary", "CSV with the stdlib", `
CSV is simple on the surface and tricky at the edges.

- Use \csv.DictReader\ / \csv.reader\ instead of manual splitting.
- CSV values are strings; convert types explicitly.
- The csv module handles quoted commas and other format rules.
- Decide how to treat missing or invalid values at the boundary.
`),
    choice("m6l3-choice", "Quoted comma", {
      prompt: "A CSV field contains a comma inside quotes. What is the safest way to parse it?",
      options: [
        { value: "csv", label: "Use the csv module", feedback: "Correct. The csv module implements CSV quoting rules." },
        { value: "split", label: "Use line.split(',') and rejoin pieces", feedback: "Manual reconstruction is fragile and breaks on more edge cases." },
        { value: "regex", label: "Always write a custom regex for every CSV file", feedback: "CSV parsing has enough edge cases that the stdlib parser is the better default." },
        { value: "ignore", label: "Ignore rows with commas", feedback: "Dropping valid data is not parsing." }
      ],
      correct: "csv",
      explanation: "The stdlib csv module is the default tool for CSV parsing in Python."
    })
  ],
  commonMistakes: [
    { mistake: "Parsing CSV with split(',')", fix: "Use csv.reader or DictReader so quoted fields are handled correctly." },
    { mistake: "Forgetting that CSV values are strings", fix: "Convert numbers and booleans explicitly after parsing." },
    { mistake: "Ignoring missing/invalid columns", fix: "Validate required fields and handle bad rows deliberately." }
  ],
  summary: [
    "Use the csv module for real CSV data.",
    "DictReader makes row access readable by column name.",
    "Convert string values to the types your program needs."
  ]
};
