// Python Advanced - Module 6, Lesson 9: Capstone Project - Concurrent Log Analysis Service
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 9,
  title: "Capstone Project: Concurrent Log Analysis Service",
  minutes: 45,
  objectives: [
    "Integrate parsing, validation, aggregation and reporting in one small service.",
    "Handle malformed input safely while processing valid log records.",
    "Apply concurrency-safe design choices and testable pure functions.",
    "Produce a deterministic summary report from structured log data."
  ],
  prerequisites: [
    "Python Advanced Modules 1-6, especially regex parsing, JSON/CSV handling, validation, profiling and concurrency choices."
  ],
  steps: [
    read("brief", "Project brief", `
Build a small **Concurrent Log Analysis Service** core (stdlib-only). It ingests web-server log lines, validates them, aggregates metrics, and prints a deterministic report.

**Requirements**
- Parse log lines in the format: \`LEVEL ts=2026-12-26T09:30:00Z endpoint=/api status=200 ms=12\`
- Validate required fields: level (INFO/WARN/ERROR), timestamp (UTC ISO-like), endpoint (starts with /), status (int 100-599), ms (int >= 0).
- Reject malformed lines with a clear error count (do not crash the whole batch).
- Aggregate: total valid, per-level counts, top endpoint by hit count (tie-break alphabetically).
- Keep parsing/aggregation as pure testable functions; I/O/concurrency stays at the edge.

**Incremental tasks**
1. Parse + validate one line.
2. Aggregate many lines.
3. Handle malformed lines and produce final report.
4. (Design note) For multi-file ingestion use ThreadPoolExecutor for I/O-bound files or asyncio for async sources; keep aggregation deterministic.
`),
    read("example", "Example input/output", `
Input lines:
\`\`\`text
INFO ts=2026-12-26T09:30:00Z endpoint=/api status=200 ms=12
WARN ts=2026-12-26T09:31:00Z endpoint=/api status=429 ms=30
ERROR ts=2026-12-26T09:31:05Z endpoint=/login status=500 ms=80
BAD LINE
INFO ts=2026-12-26T09:32:00Z endpoint=/api status=200 ms=10
\`\`\`

Expected report:
\`\`\`text
valid=4
invalid=1
INFO=2
WARN=1
ERROR=1
top=/api
\`\`\`

Error handling: malformed lines increment \`invalid\`; valid lines still aggregate. Testing: assert parser rejects bad status/ms/endpoint and aggregator counts are deterministic.
`),
    read("design", "Design, testing and debugging notes", `
Design for testability:
- \`parse_line(line) -> dict | None\` (pure)
- \`summarize(lines) -> dict\` (pure)
- \`format_report(summary) -> str\` (pure)

Debugging checklist:
- Does regex require full field set?
- Are status/ms converted to int before range checks?
- Is tie-breaking deterministic for top endpoint?
- Are malformed lines counted but not fatal?

Concurrency note: parsing independent files can run in threads (I/O-bound). Shared aggregation should be merged after worker results (or protected by a lock) to avoid races.
`),
    code("guided-parse", "Parse and validate a log line", {
      prompt: "Complete parse_line to return a dict for valid lines or None for invalid lines.",
      instructions: [
        "Use a regex to capture level, ts, endpoint, status, ms.",
        "Validate level, endpoint prefix, status range 100-599, ms >= 0.",
        "Return a dict with keys level, endpoint, status, ms on success; otherwise None."
      ],
      starterCode: `import re

LINE = re.compile(r'^(?P<level>INFO|WARN|ERROR) ts=(?P<ts>\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z) endpoint=(?P<endpoint>/\\S*) status=(?P<status>\\d{3}) ms=(?P<ms>\\d+)$')

def parse_line(line):
    # TODO: parse and validate
    return None

print(parse_line("INFO ts=2026-12-26T09:30:00Z endpoint=/api status=200 ms=12")["endpoint"])
print(parse_line("BAD LINE"))`,
      expectedOutput: "/api\nNone",
      expectedBehaviour: "Valid lines parse into a dict; malformed lines return None.",
      hints: [
        "m = LINE.match(line); if not m: return None",
        "Convert status/ms to int and validate ranges.",
        "Return the normalized dict."
      ],
      solution: {
        code: `import re

LINE = re.compile(r'^(?P<level>INFO|WARN|ERROR) ts=(?P<ts>\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z) endpoint=(?P<endpoint>/\\S*) status=(?P<status>\\d{3}) ms=(?P<ms>\\d+)$')

def parse_line(line):
    m = LINE.match(line)
    if not m:
        return None
    status = int(m.group("status"))
    ms = int(m.group("ms"))
    endpoint = m.group("endpoint")
    if not endpoint.startswith("/") or status < 100 or status > 599 or ms < 0:
        return None
    return {
        "level": m.group("level"),
        "ts": m.group("ts"),
        "endpoint": endpoint,
        "status": status,
        "ms": ms,
    }

print(parse_line("INFO ts=2026-12-26T09:30:00Z endpoint=/api status=200 ms=12")["endpoint"])
print(parse_line("BAD LINE"))`,
        explanation: "The regex enforces structure; explicit checks enforce meaning. Returning None makes invalid input safe to count."
      },
      support: {
        simpler: "Match first, then validate numbers/ranges.",
        example: "m = LINE.match(line)\nif not m: return None",
        steps: "1. Match regex.\n2. Convert status/ms.\n3. Validate.\n4. Return dict or None."
      },
      check: {
        exactOutput: "/api\nNone",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /LINE\.match/, message: "Use the regex to parse the line." },
          { pattern: /return None/, message: "Return None for invalid lines." },
          { pattern: /startswith\("\/"\)|startswith\('\/'\)/, message: "Validate endpoint starts with /." }
        ],
        sourceForbids: [],
        failure: "Parse valid lines into a dict and return None for invalid lines."
      },
      explanation: "A pure parser is easy to unit test and safe to reuse in concurrent ingestion."
    }),
    code("independent-report", "Aggregate a batch into a report", {
      prompt: "Complete summarize(lines) to count valid/invalid lines, per-level totals, and top endpoint (alphabetical tie-break).",
      instructions: [
        "Use parse_line for each line.",
        "Count invalid lines when parse_line returns None.",
        "Track per-level counts and endpoint hit counts for valid lines.",
        "Return a dict with keys valid, invalid, levels, top."
      ],
      starterCode: `import re

LINE = re.compile(r'^(?P<level>INFO|WARN|ERROR) ts=(?P<ts>\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z) endpoint=(?P<endpoint>/\\S*) status=(?P<status>\\d{3}) ms=(?P<ms>\\d+)$')

def parse_line(line):
    m = LINE.match(line)
    if not m:
        return None
    status = int(m.group("status"))
    ms = int(m.group("ms"))
    endpoint = m.group("endpoint")
    if not endpoint.startswith("/") or status < 100 or status > 599 or ms < 0:
        return None
    return {"level": m.group("level"), "endpoint": endpoint, "status": status, "ms": ms}

def summarize(lines):
    # TODO: aggregate
    return {"valid": 0, "invalid": 0, "levels": {}, "top": ""}

lines = [
    "INFO ts=2026-12-26T09:30:00Z endpoint=/api status=200 ms=12",
    "WARN ts=2026-12-26T09:31:00Z endpoint=/api status=429 ms=30",
    "ERROR ts=2026-12-26T09:31:05Z endpoint=/login status=500 ms=80",
    "BAD LINE",
    "INFO ts=2026-12-26T09:32:00Z endpoint=/api status=200 ms=10",
]
report = summarize(lines)
print(report["valid"])
print(report["invalid"])
print(report["levels"]["INFO"])
print(report["top"])`,
      expectedOutput: "4\n1\n2\n/api",
      expectedBehaviour: "The aggregator produces deterministic counts and selects the top endpoint with alphabetical tie-break.",
      hints: [
        "Use dict.get for counts.",
        "Pick top endpoint by (-count, endpoint) or explicit compare.",
        "Only valid lines affect level/endpoint counts."
      ],
      solution: {
        code: `import re

LINE = re.compile(r'^(?P<level>INFO|WARN|ERROR) ts=(?P<ts>\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z) endpoint=(?P<endpoint>/\\S*) status=(?P<status>\\d{3}) ms=(?P<ms>\\d+)$')

def parse_line(line):
    m = LINE.match(line)
    if not m:
        return None
    status = int(m.group("status"))
    ms = int(m.group("ms"))
    endpoint = m.group("endpoint")
    if not endpoint.startswith("/") or status < 100 or status > 599 or ms < 0:
        return None
    return {"level": m.group("level"), "endpoint": endpoint, "status": status, "ms": ms}

def summarize(lines):
    valid = 0
    invalid = 0
    levels = {}
    endpoints = {}
    for line in lines:
        row = parse_line(line)
        if row is None:
            invalid += 1
            continue
        valid += 1
        levels[row["level"]] = levels.get(row["level"], 0) + 1
        endpoints[row["endpoint"]] = endpoints.get(row["endpoint"], 0) + 1
    top = ""
    if endpoints:
        top = sorted(endpoints.items(), key=lambda item: (-item[1], item[0]))[0][0]
    return {"valid": valid, "invalid": invalid, "levels": levels, "top": top}

lines = [
    "INFO ts=2026-12-26T09:30:00Z endpoint=/api status=200 ms=12",
    "WARN ts=2026-12-26T09:31:00Z endpoint=/api status=429 ms=30",
    "ERROR ts=2026-12-26T09:31:05Z endpoint=/login status=500 ms=80",
    "BAD LINE",
    "INFO ts=2026-12-26T09:32:00Z endpoint=/api status=200 ms=10",
]
report = summarize(lines)
print(report["valid"])
print(report["invalid"])
print(report["levels"]["INFO"])
print(report["top"])`,
        explanation: "Aggregation is deterministic: malformed lines are counted separately, and top endpoint uses a stable tie-break."
      },
      support: {
        simpler: "Count invalid/valid first, then build per-level and per-endpoint maps.",
        example: "levels[row['level']] = levels.get(row['level'], 0) + 1",
        steps: "1. Parse each line.\n2. Update invalid/valid counters.\n3. Update maps.\n4. Compute top endpoint."
      },
      check: {
        exactOutput: "4\n1\n2\n/api",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 4,
        sourceRequires: [
          { pattern: /def summarize/, message: "Define summarize(lines)." },
          { pattern: /parse_line/, message: "Reuse parse_line for validation/parsing." },
          { pattern: /invalid/, message: "Track invalid line count." }
        ],
        sourceForbids: [],
        failure: "Summarize the batch and print valid, invalid, INFO count, and top endpoint."
      },
      explanation: "This is the core project service logic: parse, validate, aggregate, report."
    }),
    debug("debug-validation", "Fix the missing validation", {
      prompt: "The aggregator accepts a bad status code. Fix parse_line so status must be between 100 and 599.",
      instructions: [
        "Reject status values outside 100-599.",
        "Keep the rest of the parser the same."
      ],
      starterCode: `import re

LINE = re.compile(r'^(?P<level>INFO|WARN|ERROR) ts=(?P<ts>\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z) endpoint=(?P<endpoint>/\\S*) status=(?P<status>\\d{3}) ms=(?P<ms>\\d+)$')

def parse_line(line):
    m = LINE.match(line)
    if not m:
        return None
    status = int(m.group("status"))
    ms = int(m.group("ms"))
    endpoint = m.group("endpoint")
    if not endpoint.startswith("/" ) or ms < 0:
        return None
    return {"level": m.group("level"), "endpoint": endpoint, "status": status, "ms": ms}

print(parse_line("INFO ts=2026-12-26T09:30:00Z endpoint=/api status=700 ms=12"))`,
      brokenCode: `import re

LINE = re.compile(r'^(?P<level>INFO|WARN|ERROR) ts=(?P<ts>\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z) endpoint=(?P<endpoint>/\\S*) status=(?P<status>\\d{3}) ms=(?P<ms>\\d+)$')

def parse_line(line):
    m = LINE.match(line)
    if not m:
        return None
    status = int(m.group("status"))
    ms = int(m.group("ms"))
    endpoint = m.group("endpoint")
    if not endpoint.startswith("/") or ms < 0:
        return None
    return {"level": m.group("level"), "endpoint": endpoint, "status": status, "ms": ms}

print(parse_line("INFO ts=2026-12-26T09:30:00Z endpoint=/api status=700 ms=12"))`,
      brokenOutput: "{'level': 'INFO', 'endpoint': '/api', 'status': 700, 'ms': 12}",
      fixedOutput: "None",
      expectedOutput: "None",
      diagnosis: "The parser checked endpoint and ms but forgot the status range. A 700 status is syntactically numeric but semantically invalid.",
      fixedCode: `import re

LINE = re.compile(r'^(?P<level>INFO|WARN|ERROR) ts=(?P<ts>\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z) endpoint=(?P<endpoint>/\\S*) status=(?P<status>\\d{3}) ms=(?P<ms>\\d+)$')

def parse_line(line):
    m = LINE.match(line)
    if not m:
        return None
    status = int(m.group("status"))
    ms = int(m.group("ms"))
    endpoint = m.group("endpoint")
    if not endpoint.startswith("/") or status < 100 or status > 599 or ms < 0:
        return None
    return {"level": m.group("level"), "endpoint": endpoint, "status": status, "ms": ms}

print(parse_line("INFO ts=2026-12-26T09:30:00Z endpoint=/api status=700 ms=12"))`,
      hints: [
        "Add a status range check: status < 100 or status > 599.",
        "Return None when invalid."
      ],
      solution: {
        code: `import re

LINE = re.compile(r'^(?P<level>INFO|WARN|ERROR) ts=(?P<ts>\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z) endpoint=(?P<endpoint>/\\S*) status=(?P<status>\\d{3}) ms=(?P<ms>\\d+)$')

def parse_line(line):
    m = LINE.match(line)
    if not m:
        return None
    status = int(m.group("status"))
    ms = int(m.group("ms"))
    endpoint = m.group("endpoint")
    if not endpoint.startswith("/") or status < 100 or status > 599 or ms < 0:
        return None
    return {"level": m.group("level"), "endpoint": endpoint, "status": status, "ms": ms}

print(parse_line("INFO ts=2026-12-26T09:30:00Z endpoint=/api status=700 ms=12"))`,
        explanation: "Validation completes the parser: syntax match is not enough, the values must also make sense."
      },
      explanation: "The capstone's core lesson is boundary discipline: parse, validate, then aggregate.",
      support: { simpler: "Reject out-of-range HTTP status codes.", example: "if status < 100 or status > 599: return None" },
      rubric: { passed: "Invalid status returns None.", failed: "Add the 100-599 status range check." },
      check: {
        type: "exact-output",
        exactOutput: "None",
        expectedOutput: "None",
        sourceRequires: [{ pattern: /status < 100|status > 599/, message: "Validate the status code range." }],
        sourceForbids: [],
        hints: ["Check status is between 100 and 599."]
      }
    }),
    summary("m6l9-summary", "Capstone recap", `
You built the core of a Concurrent Log Analysis Service: parse lines, validate fields, count invalid input, aggregate valid records, and emit a deterministic report.

The same engineering rules applied: pure functions for logic, explicit validation at boundaries, deterministic output for tests, and safe concurrency choices at the edges.
`),
    choice("m6l9-choice", "Safe concurrency", {
      prompt: "You need to ingest many independent log files. What is the safest design for this service?",
      options: [
        { value: "pure", label: "Parse files concurrently, then merge deterministic summaries in a controlled step", feedback: "Correct. Keep parsing pure and isolate shared-state updates during merge." },
        { value: "global", label: "Let every worker mutate global counters without synchronization", feedback: "Unsynchronized shared mutation causes races and lost updates." },
        { value: "crash", label: "Crash the whole batch on the first malformed line", feedback: "Malformed input should be counted/reported, not take down the whole batch." },
        { value: "guess", label: "Skip validation because the regex already matched", feedback: "A match is not full validation; range and meaning checks still matter." }
      ],
      correct: "pure",
      explanation: "Concurrency is safest when workers do independent pure work and shared state is merged deliberately."
    })
  ],
  commonMistakes: [
    "Counting malformed lines as valid records.",
    "Skipping range validation after regex parsing.",
    "Mutating shared counters from concurrent workers without synchronization.",
    "Making top-endpoint selection nondeterministic when counts tie."
  ],
  takeaways: [
    "Pure parsing/aggregation functions make the service testable.",
    "Malformed input should be reported, not crash the batch.",
    "Concurrent ingestion needs controlled merging of shared results."
  ],
  summary: [
    "Pure parsing/aggregation functions make the service testable.",
    "Malformed input should be reported, not crash the batch.",
    "Concurrent ingestion needs controlled merging of shared results."
  ]
};
