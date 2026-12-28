// Python Advanced - Module 5, Lesson 4: Memory Profiling and Optimization
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Memory Profiling and Optimization",
  minutes: 30,
  objectives: [
    "Explain why memory use matters for performance and reliability.",
    "Measure memory-relevant behaviour with simple Python tools.",
    "Reduce unnecessary allocations in a hot path.",
    "Choose data representations that fit the workload."
  ],
  prerequisites: [
    "Module 5, Lesson 1: Measuring Before Optimizing.",
    "Module 2: classes, slots and object layout."
  ],
  steps: [
    read("hook", "Fast code can still be too expensive", `
Performance is not only CPU time. A program can be "fast enough" per operation but still fail because it allocates too much memory, creates pressure on the garbage collector, or copies large data repeatedly.

Common memory problems look like this:

- building a huge list when you only needed to iterate once;
- copying the same string/data structure in a loop;
- storing millions of Python objects when a compact representation would do;
- keeping references around so memory cannot be released.

The fix starts the same way as CPU optimisation: measure, then change one thing.
`),
    read("tools", "Tools for seeing memory", `
Python gives several useful tools:

\`\`\`python
import sys, tracemalloc

sys.getsizeof(obj)          # size of the object itself (shallow)
tracemalloc.start()
# ... run work ...
current, peak = tracemalloc.get_traced_memory()
\`\`\`

\`sys.getsizeof\` is shallow: it tells you the size of the container object, not every object it references. A list of a million ints is much larger than the list header alone.

\`tracemalloc\` tracks Python memory allocations and can report current and peak memory. Peak memory is often the important number because a short-lived spike can still crash a worker.

For object-heavy designs, \`__slots__\` (from Module 2) can reduce per-instance overhead by avoiding a per-instance \`__dict__\`. It is a trade-off: less flexibility, lower memory for many instances.
`),
    read("patterns", "Common memory optimizations", `
A few patterns solve many memory issues:

**Stream instead of materialize.** If you only need to process rows once, iterate over them instead of building a full list.

**Avoid repeated copies.** \`text += chunk\` in a loop creates a new string each time. Collect parts and \`"".join(parts)\` instead.

**Use compact representations.** A tuple or \`@dataclass(slots=True)\` can be smaller than a dict per record when you have many records.

**Release references.** Data kept in a global cache or list stays alive as long as the reference exists.

The right optimisation depends on the measured problem. Do not make code obscure for a tiny memory saving that does not matter.
`),
    code("guided-join", "Remove repeated string allocation", {
      prompt: "Complete build_report so it builds the report with join instead of repeated string concatenation.",
      instructions: [
        "Collect formatted lines in a list.",
        "Append one line per record in order.",
        "Return a single string joined with '\n'."
      ],
      starterCode: `def build_report(records):
    parts = []
    for name, score in records:
        # TODO: append the formatted line "name: score"
        pass
    # TODO: return the joined report
    return ""

records = [("Asha", 91), ("Ravi", 84), ("Mei", 95)]
print(build_report(records))`,
      expectedOutput: "Asha: 91\nRavi: 84\nMei: 95",
      expectedBehaviour: "The function collects lines and joins them once, avoiding repeated string object creation.",
      hints: [
        "Append f\"{name}: {score}\" for each record.",
        "Use '\n'.join(parts) to produce the final string.",
        "Do not use += on a growing report string inside the loop."
      ],
      solution: {
        code: `def build_report(records):
    parts = []
    for name, score in records:
        parts.append(f"{name}: {score}")
    return "\\n".join(parts)

records = [("Asha", 91), ("Ravi", 84), ("Mei", 95)]
print(build_report(records))`,
        explanation: "Each += on a string creates a new string object. Joining once allocates the result in one pass, which is both clearer and kinder to memory."
      },
      support: {
        simpler: "Collect pieces in a list, then join once at the end.",
        example: `parts = []
parts.append("a")
parts.append("b")
print("\\n".join(parts))`,
        steps: "1. Append each formatted line.\n2. Join parts with a newline.\n3. Return the result."
      },
      check: {
        exactOutput: "Asha: 91\nRavi: 84\nMei: 95",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /append\(/, message: "Collect lines in a list with append()." },
          { pattern: /join\(/, message: "Join the collected lines into one string." }
        ],
        sourceForbids: [
          { pattern: /report\s*\+=/, message: "Avoid repeated string concatenation in the loop." }
        ],
        failure: "Append formatted lines to parts and return '\n'.join(parts)."
      },
      explanation: "The output is the same, but the allocation pattern is much better for large inputs."
    }),
    code("independent-tracemalloc", "Measure shallow sizes with sys.getsizeof", {
      prompt: "tracemalloc traces allocations over time and reports current and peak memory, but that tracing is not available in this workspace. Measure shallow object sizes with sys.getsizeof() instead: print whether a three-item list is larger than an empty list, and whether \"abcd\" is larger than \"a\".",
      instructions: [
        "Import sys and call sys.getsizeof(obj) on each object.",
        "getsizeof is shallow: it measures the object itself, not every object it references.",
        "Print both comparisons. Each should be True."
      ],
      starterCode: `import sys

items = [1, 2, 3]
# TODO: print whether items is larger than an empty list
# TODO: print whether "abcd" is larger than "a"
print('placeholder')`,
      expectedOutput: "True\nTrue",
      expectedBehaviour: "Shallow sizes grow with the container/string itself: the three-item list is larger than an empty list, and the longer string is larger than the shorter one. This is not allocation tracing: tracemalloc remains the tool for current/peak allocation over time in CPython.",
      hints: [
        "Compare sys.getsizeof(items) with sys.getsizeof([]).",
        "Compare sys.getsizeof(\"abcd\") with sys.getsizeof(\"a\").",
        "Each comparison prints True on its own line."
      ],
      solution: {
        code: `import sys

items = [1, 2, 3]
print(sys.getsizeof(items) > sys.getsizeof([]))
print(sys.getsizeof("abcd") > sys.getsizeof("a"))`,
        explanation: "sys.getsizeof reports the shallow size of one object: the list header plus its slots, and the string's own storage. It does not trace allocations over time the way tracemalloc does, and it does not include the size of referenced objects."
      },
      support: {
        simpler: "Measure each object itself, then compare the two sizes.",
        example: `import sys
print(sys.getsizeof([1, 2, 3]) > sys.getsizeof([]))`,
        steps: "1. Import sys.\n2. Compare getsizeof(items) with getsizeof([]).\n3. Compare getsizeof(\"abcd\") with getsizeof(\"a\")."
      },
      check: {
        exactOutput: "True\nTrue",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /sys\.getsizeof\(items\)/, message: "Measure the list with sys.getsizeof(items)." },
          { pattern: /sys\.getsizeof\(\[\]\)/, message: "Compare against an empty list with sys.getsizeof([])." },
          { pattern: /sys\.getsizeof\("abcd"\)/, message: "Measure the longer string with sys.getsizeof(\"abcd\")." }
        ],
        sourceForbids: [
          { pattern: /tracemalloc/, message: "This exercise measures shallow sizes with sys.getsizeof(); tracemalloc allocation tracing is not available in this workspace." }
        ],
        failure: "Print sys.getsizeof(items) > sys.getsizeof([]) and sys.getsizeof(\"abcd\") > sys.getsizeof(\"a\"), each on its own line."
      },
      explanation: "Shallow size and allocation tracing answer different questions: getsizeof sizes one object now, while tracemalloc tracks allocations over time to report current and peak memory."
    }),
    debug("debug-copy", "Fix an unnecessary copy", {
      prompt: "This code builds an extra full copy of every record even though it only needs the total score. Fix it to compute the total directly.",
      instructions: [
        "Do not create a copied list of dicts.",
        "Sum scores in one pass.",
        "Keep the printed total the same."
      ],
      starterCode: `records = [
    {"name": "Asha", "score": 91},
    {"name": "Ravi", "score": 84},
    {"name": "Mei", "score": 95},
]

copied = [dict(record) for record in records]
total = 0
for record in copied:
    total += record["score"]
print(total)`,
      brokenCode: `records = [
    {"name": "Asha", "score": 91},
    {"name": "Ravi", "score": 84},
    {"name": "Mei", "score": 95},
]

copied = [dict(record) for record in records]
total = 0
for record in copied:
    total += record["score"]
print(total)`,
      brokenOutput: "270",
      fixedOutput: "270",
      expectedOutput: "270",
      diagnosis: "The code copies every record before reading one field. The copy adds allocations but no value.",
      fixedCode: `records = [
    {"name": "Asha", "score": 91},
    {"name": "Ravi", "score": 84},
    {"name": "Mei", "score": 95},
]

total = 0
for record in records:
    total += record["score"]
print(total)`,
      hints: [
        "Read scores directly from records.",
        "Delete the copied list entirely."
      ],
      solution: {
        code: `records = [
    {"name": "Asha", "score": 91},
    {"name": "Ravi", "score": 84},
    {"name": "Mei", "score": 95},
]

total = 0
for record in records:
    total += record["score"]
print(total)`,
        explanation: "The copy was pure overhead. Removing unnecessary allocations reduces memory pressure and usually simplifies the code."
      },
      explanation: "Not every allocation is harmful, but accidental allocations in loops and large datasets add up quickly.",
      support: {
        simpler: "If you only read data, you usually do not need to copy it.",
        example: "for record in records: total += record['score']"
      },
      rubric: { passed: "No copied list; total is computed directly.", failed: "Remove the dict-copy loop and sum scores from records." },
      check: {
        type: "exact-output",
        exactOutput: "270",
        expectedOutput: "270",
        sourceRequires: [
          { pattern: /for\s+record\s+in\s+records/, message: "Iterate over records directly." }
        ],
        sourceForbids: [
          { pattern: /dict\(record\)/, message: "Do not copy every record when you only need to read a field." }
        ],
        hints: ["Sum from records directly."]
      }
    }),
    summary("m5l4-summary", "Measure memory, then reduce waste", `
Memory optimisation is about avoiding unnecessary work and unnecessary objects.

- Use \\tracemalloc\ to observe current and peak Python allocations.
- \\sys.getsizeof\ is shallow; container contents matter too.
- Common wins include streaming, joining strings once, and avoiding accidental copies.
- Apply memory-focused tools like \__slots__\ only when many objects make the trade worthwhile.
`),
    choice("m5l4-choice", "Peak memory", {
      prompt: "Why can peak memory be more important than final memory usage?",
      options: [
        { value: "spike", label: "A temporary spike can exhaust memory even if the program ends with a small result", feedback: "Correct. Programs fail at the peak, not at the tidy final state." },
        { value: "final", label: "Because final memory is always zero in Python", feedback: "Python programs do not always end with zero traced memory." },
        { value: "sizeof", label: "Because sys.getsizeof measures peak memory automatically", feedback: "sys.getsizeof measures an object's shallow size, not program peak memory." },
        { value: "cpu", label: "Because peak memory means CPU usage was high", feedback: "Memory and CPU are related sometimes, but peak memory is specifically about allocation size." }
      ],
      correct: "spike",
      explanation: "A workload can briefly allocate far more than it keeps, and that spike is what triggers memory errors."
    })
  ],
  commonMistakes: [
    { mistake: "Assuming getsizeof gives total deep memory use", fix: "Remember getsizeof is shallow; use tracemalloc or specialised tools for allocation behaviour." },
    { mistake: "Building full intermediate lists when one pass is enough", fix: "Stream or aggregate in one pass when you do not need the full materialized data." },
    { mistake: "Copying data 'just in case'", fix: "Copy only when you need isolation; otherwise read the original structure." }
  ],
  summary: [
    "Peak memory matters because spikes can break otherwise correct programs.",
    "tracemalloc measures allocation behaviour; getsizeof is only a shallow size.",
    "Avoid accidental copies and repeated allocations in hot paths."
  ]
};
