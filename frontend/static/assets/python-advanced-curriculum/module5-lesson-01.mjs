// Python Advanced - Module 5, Lesson 1: Measuring Before Optimizing
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Measuring Before Optimizing",
  minutes: 30,
  objectives: [
    "Explain why guessing at performance is unreliable and measurement comes first.",
    "Measure execution time correctly with time.perf_counter and timeit.",
    "Read a simple cProfile-style ranking to find the real hotspot.",
    "Avoid common timing mistakes such as including setup or using wall-clock time poorly."
  ],
  prerequisites: [
    "Python Advanced Module 4: choosing the right concurrency model.",
    "Comfort with functions, loops and basic data structures."
  ],
  steps: [
    read("hook", "The slow part is rarely the part you suspect", `
Performance work starts with evidence, not instinct. Developers are famously bad at guessing hotspots: the line that "looks expensive" is often cheap, while a small helper called thousands of times dominates runtime.

A professional workflow is:

1. Define the workload you care about.
2. Measure a baseline.
3. Find the hotspot.
4. Change one thing.
5. Measure again.

If you skip measurement, you may optimise code that does not matter and make the program harder to read without making it faster.
`),
    read("timing", "Timing tools and what they mean", `
Python gives you several timing tools, and each has a job:

\`\`\`python
import time

start = time.perf_counter()
work()
elapsed = time.perf_counter() - start
\`\`\`

\`perf_counter()\` is a high-resolution clock for measuring elapsed time. It is better than \`time.time()\` for benchmarks because it is designed for short intervals.

For tiny snippets, \`timeit\` runs the code many times to reduce noise:

\`\`\`python
import timeit
timeit.timeit("sum(range(1000))", number=1000)
\`\`\`

Two rules keep measurements honest:

- Time the same workload before and after a change.
- Do not include unrelated setup unless setup is what you are measuring.

For bigger programs, \`cProfile\` records how many calls happened and where time went. The hottest function by cumulative time is usually the first place to inspect.
`),
    read("profile", "Reading a profile result", `
A profiler output is a table, not a verdict. A simplified view looks like this:

\`\`\`text
ncalls  tottime  cumtime  function
1       0.001    0.120    main
50000   0.090    0.090    normalize
50000   0.020    0.029    parse_line
\`\`\`

\`tottime\` is time spent inside the function itself. \`cumtime\` includes functions it called. \`ncalls\` tells you how often it ran.

In this example \`normalize\` is the hotspot: it runs 50,000 times and owns most total time. Optimising \`main\` would be noise. Optimising \`normalize\` could matter.

The measurement also tells you what not to do: if a function takes 1% of runtime, making it twice as fast saves only 0.5% overall.
`),
    code("guided-timing", "Measure two implementations fairly", {
      prompt: "Complete the timing harness so it measures both functions with perf_counter and prints the faster name.",
      instructions: [
        "Record a start time before each function call and an end time after it.",
        "Store elapsed seconds as end - start.",
        "Compare the two elapsed values and print 'join' or 'loop' for the faster one.",
        "Keep the workload identical for both functions."
      ],
      starterCode: `import time

def build_join(parts):
    return ",".join(parts)

def build_loop(parts):
    out = ""
    for i, part in enumerate(parts):
        if i:
            out += ","
        out += part
    return out

parts = ["item"] * 2000

start = time.perf_counter()
build_join(parts)
join_elapsed = 0.0  # TODO: compute elapsed time
# TODO: measure build_loop(parts) into loop_elapsed

loop_elapsed = 0.0
if join_elapsed <= loop_elapsed:
    print("join")
else:
    print("loop")`,
      expectedOutput: "join",
      expectedBehaviour: "Both implementations run on the same input. The harness uses perf_counter around each call and reports the faster implementation name.",
      hints: [
        "Use end = time.perf_counter() after the call, then subtract start.",
        "Measure build_loop the same way as build_join.",
        "Do not print the raw times; the check expects the winner name."
      ],
      solution: {
        code: `import time

def build_join(parts):
    return ",".join(parts)

def build_loop(parts):
    out = ""
    for i, part in enumerate(parts):
        if i:
            out += ","
        out += part
    return out

parts = ["item"] * 2000

start = time.perf_counter()
build_join(parts)
join_elapsed = time.perf_counter() - start

start = time.perf_counter()
build_loop(parts)
loop_elapsed = time.perf_counter() - start

if join_elapsed <= loop_elapsed:
    print("join")
else:
    print("loop")`,
        explanation: "perf_counter gives a high-resolution elapsed time. Both functions use the same parts list, so the comparison is fair; join avoids repeated string concatenation overhead."
      },
      support: {
        simpler: "A timing harness is just start, work, end, subtract.",
        example: `import time
start = time.perf_counter()
work()
elapsed = time.perf_counter() - start`,
        steps: "1. Compute join_elapsed as perf_counter() - start.\n2. Measure build_loop with its own start/end.\n3. Print the faster name."
      },
      check: {
        exactOutput: "join",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /perf_counter\(\)/, message: "Use time.perf_counter() for timing." },
          { pattern: /join_elapsed\s*=\s*time\.perf_counter\(\)\s*-\s*start/, message: "Compute join_elapsed from perf_counter() - start." },
          { pattern: /loop_elapsed\s*=\s*time\.perf_counter\(\)\s*-\s*start/, message: "Measure build_loop with perf_counter() as well." }
        ],
        sourceForbids: [],
        failure: "Measure both functions with perf_counter on the same workload and print the faster implementation name."
      },
      explanation: "Fair timing means same input, same machine, same measurement tool. perf_counter is the right default for elapsed-time benchmarks."
    }),
    code("independent-hotspot", "Pick the hotspot from profile data", {
      prompt: "Given a small profile table as data, print the function name with the largest cumulative time.",
      instructions: [
        "Iterate through the rows.",
        "Track the row with the greatest cumtime.",
        "Print the winning function name.",
        "Do not hard-code 'normalize'; compute it from the rows."
      ],
      starterCode: `rows = [
    {"name": "main", "calls": 1, "tottime": 0.001, "cumtime": 0.120},
    {"name": "normalize", "calls": 50000, "tottime": 0.090, "cumtime": 0.090},
    {"name": "parse_line", "calls": 50000, "tottime": 0.020, "cumtime": 0.029},
]

# TODO: find the row with the largest cumtime and print its name
print("TODO")`,
      expectedOutput: "main",
      expectedBehaviour: "The code scans cumulative times and prints the function name with the largest cumtime.",
      hints: [
        "Start with best = rows[0].",
        "Update best when a row has a larger cumtime.",
        "Print best['name'] at the end."
      ],
      solution: {
        code: `rows = [
    {"name": "main", "calls": 1, "tottime": 0.001, "cumtime": 0.120},
    {"name": "normalize", "calls": 50000, "tottime": 0.090, "cumtime": 0.090},
    {"name": "parse_line", "calls": 50000, "tottime": 0.020, "cumtime": 0.029},
]

best = rows[0]
for row in rows[1:]:
    if row["cumtime"] > best["cumtime"]:
        best = row
print(best["name"])`,
        explanation: "The hottest cumulative path here is main because cumtime includes children. In a real profile you would then drill into main's callees to find the expensive leaf work."
      },
      support: {
        simpler: "This is a normal max-by loop over dictionaries.",
        example: `best = items[0]
for item in items[1:]:
    if item["score"] > best["score"]:
        best = item`,
        steps: "1. Keep the current best row.\n2. Compare cumtime.\n3. Print the best row's name."
      },
      check: {
        exactOutput: "main",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /cumtime/, message: "Compare rows by cumtime." },
          { pattern: /for\s+row\s+in/, message: "Scan the rows with a loop instead of hard-coding the answer." }
        ],
        sourceForbids: [
          { pattern: /print\(["']normalize["']\)/, message: "Do not hard-code the answer; compute the max cumtime row." }
        ],
        failure: "Find the row with the largest cumtime and print its name."
      },
      explanation: "Profiling data is only useful when you read the right column. cumtime answers 'where is total time going?', which is the first optimisation question."
    }),
    debug("debug-bad-benchmark", "Fix a misleading benchmark", {
      prompt: "This benchmark includes setup work inside the timed region, so it measures the wrong thing. Fix it so only the lookup is timed.",
      instructions: [
        "Build the data structure before starting the timer.",
        "Start perf_counter immediately before the lookup loop.",
        "Compute elapsed after the loop finishes."
      ],
      starterCode: `import time

start = time.perf_counter()
names = ["user" + str(i) for i in range(5000)]
lookup = set(names)
found = "user4999" in lookup
elapsed = time.perf_counter() - start
print(found)`,
      brokenCode: `import time

start = time.perf_counter()
names = ["user" + str(i) for i in range(5000)]
lookup = set(names)
found = "user4999" in lookup
elapsed = time.perf_counter() - start
print(found)`,
      brokenOutput: "True",
      fixedOutput: "True",
      expectedOutput: "True",
      diagnosis: "The timer starts before building the list and set, so the measurement includes setup cost. A fair benchmark moves setup out of the timed region.",
      fixedCode: `import time

names = ["user" + str(i) for i in range(5000)]
lookup = set(names)

start = time.perf_counter()
found = "user4999" in lookup
elapsed = time.perf_counter() - start
print(found)`,
      hints: [
        "Create names and lookup before calling perf_counter for start.",
        "Only the membership test should sit between start and end."
      ],
      solution: {
        code: `import time

names = ["user" + str(i) for i in range(5000)]
lookup = set(names)

start = time.perf_counter()
found = "user4999" in lookup
elapsed = time.perf_counter() - start
print(found)`,
        explanation: "Setup and measurement were mixed together. Moving setup before the timer means elapsed represents the lookup cost you intended to measure."
      },
      explanation: "A benchmark that times setup answers the wrong question and can send optimisation effort in the wrong direction.",
      support: {
        simpler: "Build inputs first, then start the clock.",
        example: "data = make_data()\nstart = time.perf_counter()\nrun(data)\nelapsed = time.perf_counter() - start"
      },
      rubric: { passed: "Setup is outside the timed region.", failed: "Move list/set construction before start = time.perf_counter()." },
      check: {
        type: "exact-output",
        exactOutput: "True",
        expectedOutput: "True",
        sourceRequires: [
          { pattern: /lookup = set\(names\)[\s\S]*start = time\.perf_counter\(\)/, message: "Build the lookup set before starting the timer." },
          { pattern: /start = time\.perf_counter\(\)[\s\S]*found = "user4999" in lookup/, message: "Start the timer immediately before the lookup." }
        ],
        hints: ["Setup first, then start the timer."]
      }
    }),
    summary("m5l1-summary", "Measure, then optimise", `
You saw the core performance rule: measure before changing code.

- \perf_counter()\ is the default tool for elapsed-time measurement.
- \\timeit\ is useful for small snippets because it repeats work to reduce noise.
- \cProfile\ and similar tables show where time actually goes.
- A fair benchmark uses the same workload and excludes unrelated setup.

The fastest-looking code is not always the fastest code; the measured code is.
`),
    choice("m5l1-choice", "Fair measurement", {
      prompt: "You changed a function and want to know if it is faster. What is the best next step?",
      options: [
        { value: "same", label: "Measure the same workload before and after the change", feedback: "Correct. A baseline and an after-measurement on the same workload make the comparison meaningful." },
        { value: "gut", label: "Keep the change because the new code looks cleaner", feedback: "Cleaner code can be good, but it does not prove a performance improvement." },
        { value: "once", label: "Run it once with different input sizes and pick the nicest number", feedback: "Different inputs answer a different question and make the comparison noisy." },
        { value: "setup", label: "Include file loading and printing in the timed region so it feels realistic", feedback: "Only include setup/output if that is the cost you mean to measure; otherwise it hides the real signal." }
      ],
      correct: "same",
      explanation: "Performance claims need a baseline, the same workload, and a repeatable measurement."
    })
  ],
  commonMistakes: [
    { mistake: "Timing setup together with the code under test", fix: "Build inputs first, then start the clock around only the work you care about." },
    { mistake: "Using one noisy run as proof", fix: "Repeat small measurements with timeit or run enough work that noise is smaller than the signal." },
    { mistake: "Optimising a function that is not a hotspot", fix: "Read profile totals/cumulative time first and focus on the biggest contributor." }
  ],
  summary: [
    "Measure before optimising so effort goes to real bottlenecks.",
    "Use perf_counter for elapsed time and timeit for tiny repeated snippets.",
    "Profiles show where time accumulates; optimise the hotspot, not a guess."
  ]
};
