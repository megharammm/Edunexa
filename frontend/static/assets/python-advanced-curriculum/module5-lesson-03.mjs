// Python Advanced - Module 5, Lesson 3: Profiling Python Applications
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Profiling Python Applications",
  minutes: 30,
  objectives: [
    "Explain the difference between timing one snippet and profiling a whole program.",
    "Use cProfile concepts: ncalls, tottime and cumtime.",
    "Identify a hotspot from profile-style data.",
    "Refactor a small hotspot candidate into a measurable function boundary."
  ],
  prerequisites: [
    "Module 5, Lesson 1: Measuring Before Optimizing.",
    "Module 5, Lesson 2: Algorithms in Practice."
  ],
  steps: [
    read("hook", "A timer tells you 'slow'; a profiler tells you 'where'", `
A single timer answers one question: how long did this workload take? That is useful for before/after comparisons, but it does not tell you which function caused the time.

A profiler answers a different question: where did the program spend its time? That matters when a request passes through parsing, validation, computation, formatting and I/O. The slow step is often not the step you planned to optimise.

Use timers for whole-workload baselines. Use profilers when you need to locate the hotspot inside that workload.
`),
    read("cprofile", "What cProfile gives you", `
\`cProfile\` runs Python code and records call counts and timing. A typical run looks like:

\`\`\`python
import cProfile

cProfile.run("main()", sort="cumtime")
\`\`\`

The useful columns are:

- \\ncalls\: how many times the function ran.
- \\tottime\: time spent in that function only.
- \cumtime\: time in that function plus functions it called.

A function with high \\tottime\ is expensive itself. A function with high \cumtime\ may just be the entry point that calls expensive children. You usually start at high cumtime, then drill down to the real leaf hotspot.
`),
    read("workflow", "Profiling workflow", `
Profiling is most effective when the workload is realistic.

\`\`\`text
1. Build a representative input.
2. Run cProfile on the real entry point.
3. Sort by cumtime, then inspect tottime.
4. Confirm the hotspot with a focused timer.
5. Change one thing and profile again.
\`\`\`

A profiling trap is to profile a toy case that does not exercise the real path. Another trap is to optimise based on one call count when the production path calls the function thousands of times.

When you report a finding, be specific: "normalize_text was called 50,000 times and took 70% of tottime" is useful. "The code is slow" is not.
`),
    code("guided-profile-read", "Summarise a profile row", {
      prompt: "Complete hotspot_summary so it returns the name and tottime of the row with the largest tottime.",
      instructions: [
        "Loop through rows and keep the one with the greatest tottime.",
        "Return a string in the form 'name:tottime'.",
        "Format tottime to three decimal places."
      ],
      starterCode: `def hotspot_summary(rows):
    # TODO: return "name:tottime" for the row with largest tottime
    pass

rows = [
    {"name": "main", "calls": 1, "tottime": 0.001, "cumtime": 0.240},
    {"name": "parse_line", "calls": 20000, "tottime": 0.060, "cumtime": 0.090},
    {"name": "normalize", "calls": 20000, "tottime": 0.140, "cumtime": 0.140},
]
print(hotspot_summary(rows))`,
      expectedOutput: "normalize:0.140",
      expectedBehaviour: "The function selects the row with highest tottime and formats it as name:tottime.",
      hints: [
        "Track best = rows[0] then compare best['tottime'].",
        "Use format(value, '.3f') or f\"{value:.3f}\".",
        "Return the formatted string, then print it."
      ],
      solution: {
        code: `def hotspot_summary(rows):
    best = rows[0]
    for row in rows[1:]:
        if row["tottime"] > best["tottime"]:
            best = row
    return f"{best['name']}:{best['tottime']:.3f}"

rows = [
    {"name": "main", "calls": 1, "tottime": 0.001, "cumtime": 0.240},
    {"name": "parse_line", "calls": 20000, "tottime": 0.060, "cumtime": 0.090},
    {"name": "normalize", "calls": 20000, "tottime": 0.140, "cumtime": 0.140},
]
print(hotspot_summary(rows))`,
        explanation: "The summary picks the leaf hotspot by tottime. main has the largest cumtime but almost no tottime, so the expensive work is in functions it calls."
      },
      support: {
        simpler: "This is a max-by-key loop with simple string formatting.",
        example: `best = rows[0]
for row in rows[1:]:
    if row["tottime"] > best["tottime"]:
        best = row`,
        steps: "1. Find the row with max tottime.\n2. Format to three decimals.\n3. Return name:tottime."
      },
      check: {
        exactOutput: "normalize:0.140",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /tottime/, message: "Select the hotspot by tottime." },
          { pattern: /for\s+row\s+in/, message: "Scan rows with a loop." },
          { pattern: /0*\.3f|format\(/, message: "Format tottime to three decimal places." }
        ],
        sourceForbids: [],
        failure: "Return the name and tottime of the row with the largest tottime, formatted to three decimals."
      },
      explanation: "Profiling becomes actionable when you can point at one function, one metric and one reason."
    }),
    code("independent-profile-filter", "Report expensive functions", {
      prompt: "Write expensive_functions(rows, limit) that returns the names of rows whose tottime is >= limit, in the same order.",
      instructions: [
        "Create an empty result list.",
        "Append row['name'] when row['tottime'] is greater than or equal to limit.",
        "Return the list."
      ],
      starterCode: `def expensive_functions(rows, limit):
    # TODO: collect names whose tottime >= limit
    pass

rows = [
    {"name": "main", "tottime": 0.001},
    {"name": "parse_line", "tottime": 0.060},
    {"name": "normalize", "tottime": 0.140},
    {"name": "render", "tottime": 0.020},
]
print(expensive_functions(rows, 0.05))`,
      expectedOutput: "['parse_line', 'normalize']",
      expectedBehaviour: "The function filters rows by tottime threshold and returns matching names in order.",
      hints: [
        "Use a simple for loop and an if condition.",
        "Compare with >= so equal values are included.",
        "Return the names, not the whole rows."
      ],
      solution: {
        code: `def expensive_functions(rows, limit):
    result = []
    for row in rows:
        if row["tottime"] >= limit:
            result.append(row["name"])
    return result

rows = [
    {"name": "main", "tottime": 0.001},
    {"name": "parse_line", "tottime": 0.060},
    {"name": "normalize", "tottime": 0.140},
    {"name": "render", "tottime": 0.020},
]
print(expensive_functions(rows, 0.05))`,
        explanation: "A threshold filter is a simple way to turn raw profile rows into an action list. In real work the threshold comes from your performance budget."
      },
      support: {
        simpler: "Filter a list of dicts by one numeric field.",
        example: `out = []
for row in rows:
    if row["tottime"] >= limit:
        out.append(row["name"])`,
        steps: "1. Make result list.\n2. Loop rows.\n3. Append matching names.\n4. Return result."
      },
      check: {
        exactOutput: "['parse_line', 'normalize']",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /def\s+expensive_functions/, message: "Define expensive_functions(rows, limit)." },
          { pattern: /tottime/, message: "Filter by tottime." },
          { pattern: /append\(/, message: "Collect matching names." }
        ],
        sourceForbids: [],
        failure: "Return the names of rows whose tottime is >= limit in the original order."
      },
      explanation: "After finding hotspots, the next step is to focus on the few functions that matter most."
    }),
    debug("debug-wrong-metric", "Fix the wrong profile metric", {
      prompt: "This report is supposed to find the function that spent the most time inside itself, but it uses cumtime. Fix it to use tottime.",
      instructions: [
        "Compare rows by tottime, not cumtime.",
        "Keep the output format the same.",
        "Do not rename the function."
      ],
      starterCode: `def hottest(rows):
    best = rows[0]
    for row in rows[1:]:
        if row["cumtime"] > best["cumtime"]:
            best = row
    return best["name"]

rows = [
    {"name": "main", "tottime": 0.001, "cumtime": 0.300},
    {"name": "normalize", "tottime": 0.180, "cumtime": 0.180},
    {"name": "parse", "tottime": 0.090, "cumtime": 0.110},
]
print(hottest(rows))`,
      brokenCode: `def hottest(rows):
    best = rows[0]
    for row in rows[1:]:
        if row["cumtime"] > best["cumtime"]:
            best = row
    return best["name"]

rows = [
    {"name": "main", "tottime": 0.001, "cumtime": 0.300},
    {"name": "normalize", "tottime": 0.180, "cumtime": 0.180},
    {"name": "parse", "tottime": 0.090, "cumtime": 0.110},
]
print(hottest(rows))`,
      brokenOutput: "main",
      fixedOutput: "normalize",
      expectedOutput: "normalize",
      diagnosis: "cumtime includes children, so main wins even though it does almost no work itself. The function asked for 'time inside itself', which is tottime.",
      fixedCode: `def hottest(rows):
    best = rows[0]
    for row in rows[1:]:
        if row["tottime"] > best["tottime"]:
            best = row
    return best["name"]

rows = [
    {"name": "main", "tottime": 0.001, "cumtime": 0.300},
    {"name": "normalize", "tottime": 0.180, "cumtime": 0.180},
    {"name": "parse", "tottime": 0.090, "cumtime": 0.110},
]
print(hottest(rows))`,
      hints: [
        "The prompt says 'time inside itself'.",
        "Switch both comparisons to tottime."
      ],
      solution: {
        code: `def hottest(rows):
    best = rows[0]
    for row in rows[1:]:
        if row["tottime"] > best["tottime"]:
            best = row
    return best["name"]

rows = [
    {"name": "main", "tottime": 0.001, "cumtime": 0.300},
    {"name": "normalize", "tottime": 0.180, "cumtime": 0.180},
    {"name": "parse", "tottime": 0.090, "cumtime": 0.110},
]
print(hottest(rows))`,
        explanation: "main is the top-level caller. normalize is the actual hotspot by self time. Choosing the wrong metric sends you to the wrong function."
      },
      explanation: "cumtime and tottime answer different questions. Pick the one that matches the decision you need to make.",
      support: {
        simpler: "tottime = inside this function; cumtime = this function plus callees.",
        example: "if row['tottime'] > best['tottime']:"
      },
      rubric: { passed: "Uses tottime and prints normalize.", failed: "Compare by tottime, not cumtime." },
      check: {
        type: "exact-output",
        exactOutput: "normalize",
        expectedOutput: "normalize",
        sourceRequires: [
          { pattern: /row["tottime"]s*>s*best["tottime"]/, message: "Compare rows by tottime." }
        ],
        sourceForbids: [
          { pattern: /cumtime/, message: "Use tottime for the 'time inside itself' metric." }
        ],
        hints: ["Use tottime in the comparison."]
      }
    }),
    summary("m5l3-summary", "Profiling finds the hotspot", `
Profiling turns a vague slowdown into a concrete location.

- Use \cProfile\ when you need to know where time went inside a program.
- \\tottime\ measures time inside a function; \cumtime\ includes called functions.
- Start with realistic workload data and sort by the metric that matches your question.
- After profiling, confirm and fix one hotspot at a time.
`),
    choice("m5l3-choice", "Reading profile columns", {
      prompt: "A function has very high cumtime but very low tottime. What does that usually mean?",
      options: [
        { value: "calls", label: "It mostly delegates work to functions it calls", feedback: "Correct. Its own body is cheap, but the functions below it consume time." },
        { value: "fast", label: "It is the best optimisation target because it is fast", feedback: "Low tottime means little time is spent inside it." },
        { value: "never", label: "It was never called", feedback: "A never-called function would not accumulate meaningful cumtime." },
        { value: "memory", label: "It uses the most memory", feedback: "cProfile columns shown here are about calls and time, not memory." }
      ],
      correct: "calls",
      explanation: "High cumtime with low tottime points to a coordinator function; drill into its callees for the real hotspot."
    })
  ],
  commonMistakes: [
    { mistake: "Reading cumtime when you need the leaf hotspot", fix: "Use tottime to find where work is actually executed inside a function." },
    { mistake: "Profiling an unrealistic tiny input", fix: "Profile a workload that represents the real path and data size." },
    { mistake: "Changing several things after one profile", fix: "Change one thing, measure again, and keep the evidence." }
  ],
  summary: [
    "Timers measure duration; profilers locate where duration comes from.",
    "tottime is self time, cumtime includes callees.",
    "Profile realistic workloads and act on the hottest meaningful function."
  ]
};
