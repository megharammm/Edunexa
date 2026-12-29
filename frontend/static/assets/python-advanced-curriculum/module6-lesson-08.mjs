// Python Advanced - Module 6, Lesson 8: Dates and Time Zones
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 8,
  title: "Dates and Time Zones",
  minutes: 30,
  objectives: [
    "Parse and format dates with datetime and strptime/strftime.",
    "Understand the difference between naive and aware datetimes.",
    "Use timezone-aware UTC datetimes for reliable comparisons.",
    "Avoid common date/time bugs in logs and scheduling."
  ],
  prerequisites: [
    "Module 6, Lesson 5: Validation at the Boundary."
  ],
  steps: [
    read("hook", "Time is easy until it isn't", `
Dates and times look simple in a log line: \`2026-12-26 09:30:00\`. But real systems need to answer harder questions: whose local time is that? was daylight saving in effect? can you safely compare two timestamps?

Bugs around time cause missed jobs, wrong ordering, and confusing audit logs. The fix is to be explicit about format and timezone.
`),
    read("aware", "Naive vs aware datetimes", `
A **naive** datetime has no timezone information. An **aware** datetime includes a timezone/offset.

\`\`\`python
from datetime import datetime, timezone

naive = datetime(2026, 12, 26, 9, 30)          # no tz
aware = datetime(2026, 12, 26, 9, 30, tzinfo=timezone.utc)
\`\`\`

Comparing naive and aware datetimes raises TypeError. Mixing them is a common bug.

For logs and APIs, a good default is UTC: store/compare in UTC, convert to local time only for display.
`),
    read("parse", "Parsing and formatting", `
Use \`strptime\` to parse a known format and \`strftime\` to format output.

\`\`\`python
from datetime import datetime, timezone

dt = datetime.strptime("2026-12-26 09:30:00", "%Y-%m-%d %H:%M:%S")
dt = dt.replace(tzinfo=timezone.utc)
print(dt.strftime("%Y-%m-%dT%H:%M:%SZ"))
\`\`\`

If the input format is wrong, \`strptime\` raises \`ValueError\`. Handle that at the boundary just like invalid JSON.
`),
    code("guided-utc", "Parse and normalize to UTC", {
      prompt: "Parse the timestamp string, attach UTC timezone, and print it in ISO-like UTC format.",
      instructions: [
        "Parse with datetime.strptime using '%Y-%m-%d %H:%M:%S'.",
        "Attach timezone.utc with replace(tzinfo=timezone.utc).",
        "Print using strftime('%Y-%m-%dT%H:%M:%SZ')."
      ],
      starterCode: `from datetime import datetime, timezone

text = "2026-12-26 09:30:00"
# TODO: parse, make UTC-aware, print ISO-like UTC string
`,
      expectedOutput: "2026-12-26T09:30:00Z",
      expectedBehaviour: "The code parses a naive timestamp, marks it as UTC, and prints a normalized UTC string.",
      hints: [
        "dt = datetime.strptime(text, '%Y-%m-%d %H:%M:%S')",
        "dt = dt.replace(tzinfo=timezone.utc)",
        "print(dt.strftime('%Y-%m-%dT%H:%M:%SZ'))"
      ],
      solution: {
        code: `from datetime import datetime, timezone

text = "2026-12-26 09:30:00"
dt = datetime.strptime(text, "%Y-%m-%d %H:%M:%S")
dt = dt.replace(tzinfo=timezone.utc)
print(dt.strftime("%Y-%m-%dT%H:%M:%SZ"))`,
        explanation: "Parsing gives a datetime object; attaching UTC makes the timestamp explicit and safe to compare with other UTC timestamps."
      },
      support: {
        simpler: "Parse first, then make timezone explicit.",
        example: "datetime.strptime(text, '%Y-%m-%d %H:%M:%S').replace(tzinfo=timezone.utc)",
        steps: "1. Parse.\n2. Attach UTC.\n3. Format and print."
      },
      check: {
        exactOutput: "2026-12-26T09:30:00Z",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /strptime/, message: "Parse the timestamp with datetime.strptime()." },
          { pattern: /timezone\.utc/, message: "Make the datetime UTC-aware." },
          { pattern: /strftime/, message: "Format the output with strftime()." }
        ],
        sourceForbids: [],
        failure: "Parse the timestamp, attach UTC, and print the normalized UTC string."
      },
      explanation: "Normalizing timestamps makes logs and comparisons consistent."
    }),
    code("independent-compare", "Compare UTC timestamps", {
      prompt: "Parse both UTC timestamps and print 'late' if a is after b, otherwise 'ok'.",
      instructions: [
        "Parse both strings as UTC-aware datetimes.",
        "Compare them with >.",
        "Print 'late' or 'ok'."
      ],
      starterCode: `from datetime import datetime, timezone

a = "2026-12-26 10:00:00"
b = "2026-12-26 09:30:00"
# TODO: parse as UTC and compare
`,
      expectedOutput: "late",
      expectedBehaviour: "The code compares two aware UTC datetimes correctly.",
      hints: [
        "Parse each with the same format and tzinfo=timezone.utc.",
        "Use if dt_a > dt_b: print('late') else: print('ok')."
      ],
      solution: {
        code: `from datetime import datetime, timezone

a = "2026-12-26 10:00:00"
b = "2026-12-26 09:30:00"
fmt = "%Y-%m-%d %H:%M:%S"
dt_a = datetime.strptime(a, fmt).replace(tzinfo=timezone.utc)
dt_b = datetime.strptime(b, fmt).replace(tzinfo=timezone.utc)
if dt_a > dt_b:
    print("late")
else:
    print("ok")`,
        explanation: "Aware UTC datetimes compare by actual moment. Keeping both on the same timezone avoids ambiguous comparisons."
      },
      support: {
        simpler: "Make both timestamps UTC-aware before comparing.",
        example: "if dt_a > dt_b: print('late')",
        steps: "1. Parse a.\n2. Parse b.\n3. Compare.\n4. Print late/ok."
      },
      check: {
        exactOutput: "late",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /strptime/, message: "Parse both timestamps." },
          { pattern: /timezone\.utc/, message: "Use UTC-aware datetimes." }
        ],
        sourceForbids: [],
        failure: "Parse both timestamps as UTC and print 'late' when a is after b."
      },
      explanation: "Timestamp comparisons are only reliable when timezone meaning is explicit."
    }),
    debug("debug-naive", "Fix the naive/aware comparison", {
      prompt: "This code compares a UTC-aware datetime with a naive datetime and crashes. Fix it by making both UTC-aware.",
      instructions: [
        "Attach timezone.utc to the parsed log time.",
        "Keep the comparison logic the same."
      ],
      starterCode: `from datetime import datetime, timezone

log_time = datetime.strptime("2026-12-26 09:30:00", "%Y-%m-%d %H:%M:%S")
deadline = datetime(2026, 12, 26, 9, 0, tzinfo=timezone.utc)
print(log_time > deadline)`,
      brokenCode: `from datetime import datetime, timezone

log_time = datetime.strptime("2026-12-26 09:30:00", "%Y-%m-%d %H:%M:%S")
deadline = datetime(2026, 12, 26, 9, 0, tzinfo=timezone.utc)
print(log_time > deadline)`,
      brokenOutput: "TypeError",
      fixedOutput: "True",
      expectedOutput: "True",
      diagnosis: "Python refuses to compare naive and aware datetimes because the timezone meaning is ambiguous. Make the log time UTC-aware.",
      fixedCode: `from datetime import datetime, timezone

log_time = datetime.strptime("2026-12-26 09:30:00", "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
deadline = datetime(2026, 12, 26, 9, 0, tzinfo=timezone.utc)
print(log_time > deadline)`,
      hints: [
        "Add .replace(tzinfo=timezone.utc) to log_time.",
        "Both sides must be aware (or both naive, but aware UTC is better)."
      ],
      solution: {
        code: `from datetime import datetime, timezone

log_time = datetime.strptime("2026-12-26 09:30:00", "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
deadline = datetime(2026, 12, 26, 9, 0, tzinfo=timezone.utc)
print(log_time > deadline)`,
        explanation: "Once both datetimes are UTC-aware, the comparison is unambiguous and works as intended."
      },
      explanation: "Naive/aware mismatches are a common production bug in logs and schedulers.",
      support: { simpler: "Make timezone explicit on both values.", example: "dt.replace(tzinfo=timezone.utc)" },
      rubric: { passed: "Both datetimes are UTC-aware and comparison prints True.", failed: "Attach timezone.utc to log_time." },
      check: {
        type: "exact-output",
        exactOutput: "True",
        expectedOutput: "True",
        sourceRequires: [{ pattern: /replace\(tzinfo=timezone\.utc\)/, message: "Attach UTC timezone to the parsed log time." }],
        sourceForbids: [],
        hints: ["Make log_time UTC-aware."]
      }
    }),
    summary("m6l8-summary", "Dates and time zones", `
Time handling needs explicit formats and explicit timezone meaning.

- Use \\strptime\ / \\strftime\ for known timestamp formats.
- Naive and aware datetimes should not be mixed.
- UTC is a safe default for storage and comparison.
- Handle parse errors at the boundary.
`),
    choice("m6l8-choice", "Best default", {
      prompt: "A service stores event timestamps from multiple regions. What is the safest default?",
      options: [
        { value: "utc", label: "Store and compare timestamps in UTC, convert for display", feedback: "Correct. UTC gives a consistent reference for comparison and ordering." },
        { value: "local", label: "Store each timestamp in whatever local time the server has", feedback: "Server-local time creates ambiguity and DST bugs." },
        { value: "string", label: "Keep timestamps as unparsed strings and compare lexicographically without validation", feedback: "String comparison only works for strict formats and still needs validation." },
        { value: "naive", label: "Drop timezone info to keep things simple", feedback: "Dropping timezone info loses meaning and causes comparison bugs." }
      ],
      correct: "utc",
      explanation: "UTC normalization is the standard baseline for cross-region timestamps."
    })
  ],
  commonMistakes: [
    { mistake: "Mixing naive and aware datetimes", fix: "Make timezone explicit on both sides, preferably UTC." },
    { mistake: "Parsing timestamps without handling invalid formats", fix: "Catch ValueError at the boundary and report the bad input." },
    { mistake: "Using local server time as a hidden assumption", fix: "Store/compare in UTC and convert only for display." }
  ],
  summary: [
    "Parse with strptime, format with strftime, and make timezone explicit.",
    "Use UTC-aware datetimes for reliable comparisons.",
    "Reject or handle invalid timestamp formats at the boundary."
  ]
};
