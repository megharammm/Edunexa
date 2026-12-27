// Python Intermediate - Module 3, Lesson 6: Module 3 Assessment
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 3 Assessment",
  minutes: 40,
  objectives: [
    "Read numbers from a file, convert them safely, and report a computed total.",
    "Serialize a report dict to JSON, reload it, and use a loaded field.",
    "Combine try, except, else and finally in one function with a guaranteed report line.",
    "Define and catch a custom exception type with its message intact."
  ],
  prerequisites: [
    "Module 3 Lessons 1-5: files, JSON, exceptions, custom exceptions, context managers."
  ],
  steps: [
    read("brief", "How this assessment works", `
This assessment combines the whole module: files in and out, JSON round-trips, guarded conversions, custom exception types, and a context manager whose cleanup must not hide errors.

Each coding task prints a small report. The debug task gives you a context manager that swallows too much - your job is to make the error visible again.

The sandbox filesystem starts empty for every run, so each task creates the files it reads. Real programs would meet existing files; the operations are identical.
`),
    code("assess-file-sum", "Sum the numbers in a file, skipping bad lines", {
      prompt: "Write the lines 10, x and 5 to scores.txt. Reopen the file, convert each line with int() inside try, add successes to a total, print skipped for bad lines, and print total 15 style total line at the end.",
      instructions: [
        "Write the three lines with a with block.",
        "Reopen and loop over readlines(), stripping each line first.",
        "try: total += int(line). except ValueError: print skipped with the line.",
        "Print total and the total value as the last line."
      ],
      starterCode: `with open("scores.txt", "w") as f:
    f.writelines(["10\\n", "x\\n", "5\\n"])

total = 0
with open("scores.txt") as f:
    for raw in f.readlines():
        line = raw.rstrip()
        # try: convert and add; except ValueError: print skipped + line
        pass

print("total", total)
`,
      expectedOutput: "skipped x\ntotal 15",
      expectedBehaviour: "The bad line prints skipped x; the two good lines sum to total 15.",
      hints: [
        "int(line) raises ValueError on \"x\" - catch exactly that.",
        "Add to total only on the success path (inside try after int()).",
        "Print skipped with the stripped line text."
      ],
      solution: {
        code: `with open("scores.txt", "w") as f:
    f.writelines(["10\\n", "x\\n", "5\\n"])

total = 0
with open("scores.txt") as f:
    for raw in f.readlines():
        line = raw.rstrip()
        try:
            total += int(line)
        except ValueError:
            print("skipped", line)

print("total", total)
`,
        explanation: "Each line is converted under guard; failures are reported and skipped, successes accumulate."
      },
      support: {
        simpler: "int() on a bad line raises ValueError. Catch it, say skipped, and carry on with the next line.",
        example: "try:\n    n = int(\"42\")\n    print(n + 1)\nexcept ValueError:\n    print(\"bad\")\n# 43",
        steps: "1. Write the file.\n2. Loop lines; try int, except prints skipped.\n3. Print total at the end."
      },
      check: {
        exactOutput: "skipped x\ntotal 15",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /except\s+ValueError\b/, message: "Guard each conversion with except ValueError." },
          { pattern: /\.readlines\s*\(\s*\)/, message: "Read the scores back with readlines()." }
        ],
        sourceForbids: [],
        failure: "Expected skipped x, then total 15."
      },
      explanation: "Guarded conversion turns corrupt lines into reports instead of crashes, and the total stays correct."
    }),
    code("assess-json-report", "A JSON report that reloads itself", {
      prompt: "Build report = {\"title\": \"Week 1\", \"completed\": 3, \"total\": 5}. Print json.dumps(report, indent=2). Then loads the text back and print completed divided by total as a percent string like 60%.",
      instructions: [
        "Import json and build the dict in the given key order.",
        "Print dumps with indent=2.",
        "Load the text, compute completed * 100 // total, and print it followed by %."
      ],
      starterCode: `import json

report = {"title": "Week 1", "completed": 3, "total": 5}

# Print the indented JSON text.
# Reload it and print the completion percent.
pass
`,
      expectedOutput: "{\n  \"title\": \"Week 1\",\n  \"completed\": 3,\n  \"total\": 5\n}\n60%",
      expectedBehaviour: "The indented JSON prints, then 60% from the reloaded values.",
      hints: [
        "json.dumps(report, indent=2) pretty-prints across lines.",
        "loaded = json.loads(text) - keep the text in a variable first.",
        "loaded[\"completed\"] * 100 // loaded[\"total\"] gives 60; print(str(...)+\"%\") or print the number and % together with sep."
      ],
      solution: {
        code: `import json

report = {"title": "Week 1", "completed": 3, "total": 5}

text = json.dumps(report, indent=2)
print(text)
loaded = json.loads(text)
percent = loaded["completed"] * 100 // loaded["total"]
print(str(percent) + "%")
`,
        explanation: "dumps with indent produces readable JSON text; loads rebuilds the dict for the calculation."
      },
      support: {
        simpler: "dumps makes text, loads reads it back. Same dict in, same dict out.",
        example: "import json\nt = json.dumps({\"a\": 1}, indent=2)\nprint(t)\nprint(json.loads(t)[\"a\"] + 1)\n# {\\n  \"a\": 1\\n}\\n# 2",
        steps: "1. text = json.dumps(report, indent=2); print it.\n2. loaded = json.loads(text).\n3. percent from loaded fields; print with %."
      },
      check: {
        exactOutput: "{\n  \"title\": \"Week 1\",\n  \"completed\": 3,\n  \"total\": 5\n}\n60%",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /json\.dumps\s*\(/, message: "Serialize with json.dumps()." },
          { pattern: /indent\s*=\s*2\b/, message: "Pretty-print with indent=2." },
          { pattern: /json\.loads\s*\(/, message: "Reload the report with json.loads()." }
        ],
        sourceForbids: [],
        failure: "Expected the indented JSON report, then 60%."
      },
      explanation: "The round-trip proves the text form is faithful: values used after reload match the originals."
    }),
    code("assess-safe-average", "Average with every clause earning its place", {
      prompt: "Write average(values) that tries total = sum(values) and count = len(values), returns total / count computed in else after printing computed, catches ZeroDivisionError printing cannot average empty, and always prints done in finally. Call it with [10, 20] and with [].",
      instructions: [
        "try: compute total and count; result stays unset until else.",
        "except ZeroDivisionError as e: print cannot average empty; result = None.",
        "else: print computed; result = total / count (compute the division in else so empty lists raise inside try-free code? No: division by zero length must raise in try - put the division in try and only the print in else).",
        "finally: print done. Return result after the statement."
      ],
      starterCode: `def average(values):
    try:
        total = sum(values)
        result = total / len(values)
    except ZeroDivisionError:
        # Print: cannot average empty
        result = None
    else:
        # Print: computed
        pass
    finally:
        # Print: done
        pass
    return result


print(average([10, 20]))
print(average([]))
`,
      expectedOutput: "computed\ndone\n15.0\ncannot average empty\ndone\nNone",
      expectedBehaviour: "The real list prints computed, done, 15.0; the empty list prints cannot average empty, done, None.",
      hints: [
        "result = total / len(values) inside try raises ZeroDivisionError for [].",
        "else runs only when try completes, so computed prints only for real data.",
        "finally prints done on both paths before the return value reaches print."
      ],
      solution: {
        code: `def average(values):
    try:
        total = sum(values)
        result = total / len(values)
    except ZeroDivisionError:
        print("cannot average empty")
        result = None
    else:
        print("computed")
    finally:
        print("done")
    return result


print(average([10, 20]))
print(average([]))
`,
        explanation: "Division lives in try so empty input raises there; else confirms success and finally reports on both paths."
      },
      support: {
        simpler: "try divides. except handles the empty case. else announces success. finally always announces done.",
        example: "try:\n    r = 10 / 2\nexcept ZeroDivisionError:\n    r = 0\nelse:\n    print(\"ok\")\nfinally:\n    print(\"end\")\nprint(r)",
        steps: "1. Divide inside try.\n2. except: print cannot average empty, result None.\n3. else: print computed. finally: print done."
      },
      check: {
        exactOutput: "computed\ndone\n15.0\ncannot average empty\ndone\nNone",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 5,
        sourceRequires: [
          { pattern: /except\s+ZeroDivisionError\b/, message: "Catch ZeroDivisionError for empty input." },
          { pattern: /\belse\s*:/, message: "Announce success from the else block." },
          { pattern: /\bfinally\s*:/, message: "Always print done from finally." }
        ],
        sourceForbids: [],
        failure: "Expected computed/done/15.0, then cannot average empty/done/None."
      },
      explanation: "Each clause reports exactly its path: success, handled failure, and always."
    }),
    code("assess-custom-below-minimum", "A custom refusal with a number in it", {
      prompt: "Define BelowMinimumError(ValueError). Write require_minimum(value) that raises it with message below minimum: <value> when value < 10, otherwise returns value. Call it with 12 (print the result), then with 3 inside try and print refused: plus the message.",
      instructions: [
        "Define the class subclassing ValueError with pass.",
        "Raise with f-string message below minimum: {value} when value < 10.",
        "Print require_minimum(12) normally.",
        "Catch BelowMinimumError as e for the 3 call and print refused: and e."
      ],
      starterCode: `class BelowMinimumError(ValueError):
    pass


def require_minimum(value):
    # Raise BelowMinimumError(f"below minimum: {value}") when value < 10.
    # Otherwise return value.
    pass


print(require_minimum(12))

try:
    print(require_minimum(3))
except BelowMinimumError as e:
    print("refused:", e)
`,
      expectedOutput: "12\nrefused: below minimum: 3",
      expectedBehaviour: "12 passes through; 3 is refused with the value named in the message.",
      hints: [
        "raise BelowMinimumError(f\"below minimum: {value}\")",
        "Subclassing ValueError means except ValueError would also catch it.",
        "print the call inside try so only the failing call reaches except."
      ],
      solution: {
        code: `class BelowMinimumError(ValueError):
    pass


def require_minimum(value):
    if value < 10:
        raise BelowMinimumError(f"below minimum: {value}")
    return value


print(require_minimum(12))

try:
    print(require_minimum(3))
except BelowMinimumError as e:
    print("refused:", e)
`,
        explanation: "The custom type names the failure, the f-string carries the offending value, and the handler prints both."
      },
      support: {
        simpler: "Your own error class plus raise with a message: callers catch your exact refusal.",
        example: "class TooSmallError(Exception):\n    pass\n\ntry:\n    raise TooSmallError(\"too small: 2\")\nexcept TooSmallError as e:\n    print(e)",
        steps: "1. Define BelowMinimumError(ValueError).\n2. Raise with the f-string message when value < 10.\n3. Catch by name; print refused: + e."
      },
      check: {
        exactOutput: "12\nrefused: below minimum: 3",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /class\s+BelowMinimumError\s*\(\s*ValueError\s*\)/, message: "Define BelowMinimumError subclassing ValueError." },
          { pattern: /raise\s+BelowMinimumError\s*\(/, message: "Raise the custom type for small values." },
          { pattern: /except\s+BelowMinimumError\b/, message: "Catch the custom type by name." }
        ],
        sourceForbids: [],
        failure: "Expected 12, then refused: below minimum: 3."
      },
      explanation: "A named custom type plus a precise message makes the refusal self-describing at the catch site."
    }),
    debug("assess-debug-quiet-context", "Assessment debug: the silent cleanup", {
      prompt: "Quiet.__exit__ returns True, so the ValueError inside the with block disappears and after with prints instead of caught outside. Fix __exit__ so the error reaches the outer handler.",
      instructions: [
        "Trace the flow: raise inside with, __exit__ returns True, exception suppressed.",
        "Cleanup should still print; only the verdict changes.",
        "Return False from __exit__."
      ],
      starterCode: `class Quiet:
    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        print("cleaning up")
        return True


try:
    with Quiet():
        raise ValueError("boom")
    print("after with")
except ValueError:
    print("caught outside")
`,
      expectedOutput: "cleaning up\ncaught outside",
      expectedBehaviour: "Cleanup runs, the error propagates, and caught outside prints - after with never prints.",
      hints: [
        "Truthiness of the __exit__ return value decides suppression.",
        "return False lets the ValueError continue to the outer except.",
        "Keep the cleanup print; change only the return."
      ],
      solution: {
        code: `class Quiet:
    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        print("cleaning up")
        return False


try:
    with Quiet():
        raise ValueError("boom")
    print("after with")
except ValueError:
    print("caught outside")
`,
        explanation: "False from __exit__ declines to suppress, so the outer handler sees the original ValueError."
      },
      support: {
        simpler: "__exit__ returning True hides errors. False passes them on.",
        steps: "1. See that after with prints: error was swallowed.\n2. Change return True to return False.\n3. Run again."
      },
      check: {
        exactOutput: "cleaning up\ncaught outside",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /return\s+False\b/, message: "__exit__ must return False to propagate the error." }
        ],
        sourceForbids: [
          { pattern: /return\s+True\b/, message: "Returning True suppresses the exception." }
        ],
        failure: "Expected cleaning up, then caught outside."
      },
      explanation: "Cleanup and suppression are separate decisions: __exit__ does the first in its body and the second with its return value."
    }),
    summary("recap", "Module 3 summary", `
- Files: mode letters decide creation and permission; \`with\` guarantees closing.
- JSON: dumps to text, loads back to values; double quotes only, single quotes are the classic decode error.
- Exceptions: specific types in except, success-only code in else, guaranteed cleanup in finally.
- Custom exceptions: one-line subclasses of Exception or ValueError, raised with informative messages.
- Context managers: \`__enter__\` supplies the bound value; \`__exit__\` cleans up and its truthiness decides suppression.
`),
    choice("review", "Module review", {
      prompt: "Which combination correctly reads a file and guarantees it closes even if processing raises?",
      options: [
        { value: "with", label: "with open(path) as f: process(f)", feedback: "Correct - the with protocol closes on every exit path, including exceptions." },
        { value: "finally-open", label: "f = open(path) inside try, f.close() in finally - also correct.", feedback: "Also correct mechanically - finally guarantees the close; with is the same guarantee packaged." },
        { value: "else-close", label: "Close in the else block after processing.", feedback: "else is skipped when processing raises - the exact moment closing matters most." },
        { value: "after", label: "Close after the try/except statement.", feedback: "An escaping exception or return jumps over it; no guarantee." }
      ],
      correct: "with",
      explanation: "with (like finally) runs cleanup on every path; else and trailing code do not."
    })
  ],
  commonMistakes: [
    { mistake: "Converting unguarded lines and crashing on the first bad one.", fix: "Wrap each conversion in try/except ValueError and report-and-skip." },
    { mistake: "Suppression by accident: truthy __exit__ returns.", fix: "Return False unless deliberately handling the exception inside __exit__." },
    { mistake: "Returning from try while expecting else to run.", fix: "else needs normal completion; move the return after the statement." },
    { mistake: "Catching the custom type with a sibling builtin.", fix: "Catch the subclass or its actual builtin parent (ValueError here)." }
  ],
  summary: [
    "Guarded reads turn bad lines into skipped reports, not crashes.",
    "JSON round-trips preserve values for later computation.",
    "try/except/else/finally separates risky, success-only, handled and guaranteed code.",
    "__exit__ truthiness is the suppression switch - falsy propagates."
  ]
};