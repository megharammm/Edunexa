// Python Advanced - Module 5, Lesson 6: Module 5 Assessment
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 5 Assessment",
  minutes: 40,
  objectives: [
    "Use a set-based approach to remove a repeated-scan bottleneck.",
    "Measure elapsed time around a workload with perf_counter.",
    "Fix a memory-wasting string-building pattern.",
    "Choose optimisation actions based on evidence."
  ],
  prerequisites: [
    "Module 5, Lessons 1-5."
  ],
  steps: [
    read("assessment-map", "Assessment map: performance workflow", `
This assessment pulls the module together:

- reason about growth and pick an efficient data structure;
- measure time around a real workload;
- remove an avoidable allocation pattern;
- make a decision based on evidence.

The code stays deterministic and stdlib-only. Do not guess; use the patterns from the module.
`),
    read("contracts", "Contracts to keep straight", `
A good performance answer has three parts:

1. **Correctness** - same result as before.
2. **Evidence** - measured or clearly reasoned bottleneck.
3. **Fit** - the fix matches the problem (set for membership, join for string building, cache for repeated pure calls).

A "fast" change that changes output is wrong. A complex change with no measurable gain is not worth keeping.
`),
    read("strategy", "Strategy", `
For the set task, build the lookup once and filter in one pass. For the timing task, put \`perf_counter()\` around the workload only. For the debug task, replace repeated concatenation with collecting parts and joining once.
`),
    code("guided-dedupe", "Dedupe with stable order", {
      prompt: "Return values with duplicates removed, keeping the first time each value appears.",
      instructions: [
        "Track seen values in a set.",
        "Append a value to result only the first time it appears.",
        "Return the result list."
      ],
      starterCode: `def dedupe(values):
    seen = set()
    result = []
    for value in values:
        # TODO: keep first occurrences only
        pass
    return result

print(dedupe(["api", "db", "api", "cache", "db", "api"]))`,
      expectedOutput: "['api', 'db', 'cache']",
      expectedBehaviour: "The function removes duplicates while preserving first-seen order and uses set membership for O(1) average checks.",
      hints: [
        "If value is not in seen, add it to seen and append to result.",
        "Do not append when the value was already seen."
      ],
      solution: {
        code: `def dedupe(values):
    seen = set()
    result = []
    for value in values:
        if value not in seen:
            seen.add(value)
            result.append(value)
    return result

print(dedupe(["api", "db", "api", "cache", "db", "api"]))`,
        explanation: "The seen set makes membership checks cheap, and the result list preserves the original first-seen order."
      },
      explanation: "This pattern is a common performance and correctness win when you need uniqueness without sorting.",
      support: {
        simpler: "Seen set for membership, result list for order.",
        example: "if value not in seen:\n    seen.add(value)\n    result.append(value)"
      },
      rubric: { passed: "Returns first occurrences in order.", failed: "Use a seen set and append only unseen values." },
      check: {
        type: "exact-output",
        exactOutput: "['api', 'db', 'cache']",
        expectedOutput: "['api', 'db', 'cache']",
        sourceRequires: [
          { pattern: /seen\s*=\s*set\(\)/, message: "Use a seen set." },
          { pattern: /not in seen/, message: "Check whether the value has been seen before." },
          { pattern: /append\(/, message: "Append first occurrences to result." }
        ],
        hints: ["Only append unseen values."]
      }
    }),
    code("independent-timed-sum", "Time a workload and report it", {
      prompt: "Measure how long it takes to sum range(100000) using perf_counter, then print 'ok' when elapsed is non-negative.",
      instructions: [
        "Record start with time.perf_counter().",
        "Run total = sum(range(100000)).",
        "Compute elapsed as time.perf_counter() - start.",
        "Print 'ok' when elapsed >= 0 else 'bad'."
      ],
      starterCode: `import time

# TODO: measure the workload
elapsed = -1.0
if elapsed >= 0:
    print("ok")
else:
    print("bad")`,
      expectedOutput: "ok",
      expectedBehaviour: "The code times the workload with perf_counter and reports a valid non-negative elapsed value.",
      hints: [
        "Capture start before the sum and subtract after it.",
        "The value can be very small, but it should not be negative."
      ],
      solution: {
        code: `import time

start = time.perf_counter()
total = sum(range(100000))
elapsed = time.perf_counter() - start
if elapsed >= 0:
    print("ok")
else:
    print("bad")`,
        explanation: "The timer wraps only the workload. perf_counter is monotonic for elapsed timing, so a non-negative duration is the expected result."
      },
      explanation: "The measurement pattern is the same one used for real baselines: start, work, end, subtract.",
      support: {
        simpler: "Wrap the work between two perf_counter calls.",
        example: "start = time.perf_counter()\nwork()\nelapsed = time.perf_counter() - start"
      },
      rubric: { passed: "Uses perf_counter and prints ok.", failed: "Measure the sum workload with perf_counter." },
      check: {
        type: "exact-output",
        exactOutput: "ok",
        expectedOutput: "ok",
        sourceRequires: [
          { pattern: /perf_counter\(\)/, message: "Use time.perf_counter()." },
          { pattern: /sum\(range\(100000\)\)/, message: "Run the required workload." },
          { pattern: /elapsed\s*=\s*time\.perf_counter\(\)\s*-\s*start/, message: "Compute elapsed from perf_counter() - start." }
        ],
        hints: ["Compute elapsed after the sum."]
      }
    }),
    debug("debug-string-builder", "Fix the slow report builder", {
      prompt: "This report builder uses repeated string concatenation. Fix it to collect parts and join once.",
      instructions: [
        "Append each line to a list.",
        "Return '\n'.join(parts).",
        "Keep the output identical."
      ],
      starterCode: `def build_report(rows):
    report = ""
    for name, status in rows:
        report += name + ":" + status + "\\n"
    return report.strip()

print(build_report([("api", "ok"), ("db", "ok"), ("cache", "warm")]))`,
      brokenCode: `def build_report(rows):
    report = ""
    for name, status in rows:
        report += name + ":" + status + "\\n"
    return report.strip()

print(build_report([("api", "ok"), ("db", "ok"), ("cache", "warm")]))`,
      brokenOutput: "api:ok\ndb:ok\ncache:warm",
      fixedOutput: "api:ok\ndb:ok\ncache:warm",
      expectedOutput: "api:ok\ndb:ok\ncache:warm",
      diagnosis: "The code builds a new string on every iteration. Collecting lines and joining once keeps the result the same with fewer allocations.",
      fixedCode: `def build_report(rows):
    parts = []
    for name, status in rows:
        parts.append(name + ":" + status)
    return "\\n".join(parts)

print(build_report([("api", "ok"), ("db", "ok"), ("cache", "warm")]))`,
      hints: [
        "Use a parts list and append.",
        "Join once at the end."
      ],
      solution: {
        code: `def build_report(rows):
    parts = []
    for name, status in rows:
        parts.append(name + ":" + status)
    return "\\n".join(parts)

print(build_report([("api", "ok"), ("db", "ok"), ("cache", "warm")]))`,
        explanation: "Join avoids repeated intermediate strings. It is the standard Python pattern for building text from many pieces."
      },
      explanation: "This is a small code change with a clear memory and time benefit on large inputs.",
      support: {
        simpler: "Append strings to a list, then join.",
        example: "parts.append(line); return '\n'.join(parts)"
      },
      rubric: { passed: "Uses join and preserves output.", failed: "Replace += string building with append + join." },
      check: {
        type: "exact-output",
        exactOutput: "api:ok\ndb:ok\ncache:warm",
        expectedOutput: "api:ok\ndb:ok\ncache:warm",
        sourceRequires: [
          { pattern: /append\(/, message: "Collect report lines in a list." },
          { pattern: /join\(/, message: "Join the collected lines once." }
        ],
        sourceForbids: [
          { pattern: /report\s*\+=/, message: "Do not use repeated string concatenation." }
        ],
        hints: ["Use parts.append(...) and '\n'.join(parts)."]
      }
    }),
    summary("m5l6-summary", "Module 5 assessment recap", `
You applied the performance workflow end to end: choose the right data structure, measure with perf_counter, and remove avoidable allocations.

The same rule held in every case: make the change that matches the evidence, and keep the output correct.
`),
    choice("m5l6-choice", "Best next step", {
      prompt: "A profile shows one function dominates runtime. What should you do next?",
      options: [
        { value: "focus", label: "Inspect that hotspot, form one hypothesis, change it, and measure again", feedback: "Correct. Focus on the measured hotspot and keep the loop controlled." },
        { value: "rewrite", label: "Rewrite the whole codebase in a different style", feedback: "A rewrite is expensive and unfocused when one hotspot is already known." },
        { value: "random", label: "Try random micro-optimisations across unrelated files", feedback: "Unrelated tweaks waste time and blur the evidence." },
        { value: "skip", label: "Skip measuring after the fix because the hotspot was obvious", feedback: "You still need to confirm the fix actually helped." }
      ],
      correct: "focus",
      explanation: "A profile narrows the search; the next step is still a controlled experiment."
    })
  ],
  commonMistakes: [
    "Optimising without a baseline measurement.",
    "Using a list for repeated membership checks when a set fits.",
    "Building large strings with repeated concatenation.",
    "Keeping a change that is not measurably better."
  ],
  takeaways: [
    "Use evidence to pick the hotspot and the right fix.",
    "Sets, caching and join are common, practical optimisation tools.",
    "A correct, measured improvement beats speculative complexity."
  ],
  summary: [
    "Use evidence to pick the hotspot and the right fix.",
    "Sets, caching and join are common, practical optimisation tools.",
    "A correct, measured improvement beats speculative complexity."
  ]
};
