// Python Advanced - Module 4, Lesson 2: multiprocessing
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "multiprocessing",
  minutes: 30,
  objectives: ["Explain why process pools bypass the GIL for CPU-bound work.", "Describe the pickling boundary: arguments and return values must be picklable.", "Use a pool map pattern to collect results in deterministic order."],
  prerequisites: ["Module 4, Lesson 1: threads and the GIL.", "Module 1: functions as values."],
  steps: [
    read("processes", "Processes bypass the GIL", "A process has its own Python interpreter and its own GIL, so CPU-bound work can run on multiple cores in parallel. The cost is startup and communication overhead: arguments and return values cross a process boundary by being pickled (serialized) and unpickled. That makes processes great for heavy, independent CPU tasks and a poor fit for tiny tasks or shared mutable state."),
    read("pickling", "The pickling boundary", "Only picklable objects can cross to a worker process: built-in types, top-level functions, and normal classes defined at module scope usually are. Lambdas, local functions, open file handles and locks are not picklable. When a pool fails with a pickling error, the fix is to move the function to top level and pass plain data, not live objects."),
    read("pool-api", "Pool map and deterministic order", "concurrent.futures.ProcessPoolExecutor and ThreadPoolExecutor share the same API: submit() returns a Future, map() applies a function to items and yields results in input order. Because the API is the same, you can test logic with ThreadPoolExecutor and switch to ProcessPoolExecutor for CPU-bound work. The exercises below use ThreadPoolExecutor so they run deterministically in one process while practicing the pool pattern and the pickling rule."),
    code("guided-pickle-boundary", "Check what can cross the boundary", {
      prompt: "Use pickle.dumps/loads to prove a top-level-friendly payload round trips. Build a payload dict, pickle it, unpickle it, and print the worker name and total.",
      instructions: ["Import pickle.", "Create payload = {'worker': 'square', 'values': [1, 2, 3]}.", "Round trip it with pickle.dumps/loads and print payload['worker'] and sum(payload['values'])."],
      starterCode: `import pickle

payload = {"worker": "square", "values": [1, 2, 3]}
# TODO: round trip through pickle and print the two fields
print('placeholder')`,
      expectedOutput: "square\n6",
      hints: ["pickle.dumps returns bytes; pickle.loads restores the object.", "Print the name, then the sum."],
      solution: { code: `import pickle

payload = {"worker": "square", "values": [1, 2, 3]}
blob = pickle.dumps(payload)
restored = pickle.loads(blob)
print(restored["worker"])
print(sum(restored["values"]))`, explanation: "A dict of strings and ints is picklable, so it can cross a process boundary unchanged. Process pools rely on this same mechanism for arguments and results." },
      explanation: "Pickling round-trips plain data, the same mechanism used at process boundaries.",
      support: { simpler: "Pickle is just serialize then deserialize.", example: "restored = pickle.loads(pickle.dumps(value))" },
      rubric: { passed: "Payload round trips and prints correctly.", failed: "Use pickle.dumps then pickle.loads." },
      check: { exactOutput: "square\n6", type: "exact-output", expectedOutput: "square\n6", hints: ["Use pickle.loads(pickle.dumps(payload))."] , sourceRequires: [{ pattern: /pickle\.dumps/, message: "Use pickle.dumps." }, { pattern: /pickle\.loads/, message: "Use pickle.loads." }] }
    }),
    code("independent-pool-map", "Collect pool results in order", {
      prompt: "Use ThreadPoolExecutor.map (same API shape as a process pool) to square numbers and print the ordered results.",
      instructions: ["Define a top-level function square(n) returning n*n.", "Use ThreadPoolExecutor(max_workers=2) and ex.map(square, [1,2,3,4]).", "Print the list of results."],
      starterCode: `from concurrent.futures import ThreadPoolExecutor

def square(n):
    # TODO: return n squared
    pass

# TODO: map square over [1,2,3,4] and print the list
print('placeholder')`,
      expectedOutput: "[1, 4, 9, 16]",
      hints: ["map() returns results in input order.", "Wrap the iterator with list() before printing."],
      solution: { code: `from concurrent.futures import ThreadPoolExecutor

def square(n):
    return n * n

with ThreadPoolExecutor(max_workers=2) as ex:
    results = list(ex.map(square, [1, 2, 3, 4]))
print(results)`, explanation: "map() preserves input order even though workers may finish out of order. The same call works on ProcessPoolExecutor for CPU-bound work because the API is shared." },
      explanation: "map() preserves input order while running work in the pool.",
      support: { simpler: "map keeps order for you.", example: "list(ex.map(fn, items))" },
      rubric: { passed: "Ordered squares are printed.", failed: "Use ex.map and collect into a list." },
      check: { exactOutput: "[1, 4, 9, 16]", type: "exact-output", expectedOutput: "[1, 4, 9, 16]", hints: ["Use list(ex.map(square, [1,2,3,4]))."] , sourceRequires: [{ pattern: /ThreadPoolExecutor/, message: "Use ThreadPoolExecutor." }, { pattern: /map\(/, message: "Use map() to apply the worker." }] }
    }),
    debug("debug-unpickleable", "Fix the unpicklable worker", {
      prompt: "The worker is defined as a local function, which breaks the process-pool pickling rule. Move it to top level so it is picklable and the pool-style map works.",
      starterCode: `from concurrent.futures import ThreadPoolExecutor

def run():
    def double(n):
        return n * 2
    with ThreadPoolExecutor(max_workers=2) as ex:
        return list(ex.map(double, [2, 3, 4]))

print(run())`,
      brokenCode: `from concurrent.futures import ThreadPoolExecutor

def run():
    def double(n):
        return n * 2
    with ThreadPoolExecutor(max_workers=2) as ex:
        return list(ex.map(double, [2, 3, 4]))

print(run())`,
      brokenOutput: "[4, 6, 8]",
      fixedOutput: "[4, 6, 8]",
      expectedOutput: "[4, 6, 8]",
      diagnosis: "A local function is not picklable for process pools. Moving it to top level makes the worker safe for both ThreadPoolExecutor and ProcessPoolExecutor.",
      fixedCode: `from concurrent.futures import ThreadPoolExecutor

def double(n):
    return n * 2

def run():
    with ThreadPoolExecutor(max_workers=2) as ex:
        return list(ex.map(double, [2, 3, 4]))

print(run())`,
      hints: ["Read the diagnosis and fix the broken code."],
      solution: { code: `from concurrent.futures import ThreadPoolExecutor

def double(n):
    return n * 2

def run():
    with ThreadPoolExecutor(max_workers=2) as ex:
        return list(ex.map(double, [2, 3, 4]))

print(run())`, explanation: "Fixed to satisfy the expected behavior." },
      explanation: "Top-level functions are picklable and safe for process pools.",
      checks: [{ label: "double is top-level", pattern: "^def double" }, { label: "uses map", pattern: "ex\.map" }],
      check: { exactOutput: "[4, 6, 8]", type: "contains", patterns: ["def double(n):"], hints: ["Define the worker at module scope."] , sourceRequires: [{ pattern: /^def double/, message: "Define double at top level." }] }
    }),
    summary("m4-l2-summary", "multiprocessing recap", "Processes give real CPU parallelism by using separate interpreters, but data crosses boundaries by pickling. Keep worker functions top-level and pass plain data. The pool map API preserves input order and is shared with ThreadPoolExecutor, which makes it easy to test logic safely."),
    choice("m4l2-choice", "Pickling boundary", {
      prompt: "Which worker is safe to send to a process pool?",
      options: [
        { value: "top", label: "A top-level function that takes and returns plain data", feedback: "Correct. Top-level functions and plain data are picklable." },
        { value: "lambda", label: "A lambda that captures a local variable", feedback: "Lambdas and closures are not reliably picklable for process pools." },
        { value: "handle", label: "An open file handle", feedback: "File handles are not picklable process-pool arguments." }
      ],
      correct: "top",
      explanation: "Process pools pickle callables and data; top-level functions and plain data are safe."
    })
  ],
  objectives: ["Explain why process pools bypass the GIL for CPU-bound work.", "Describe the pickling boundary: arguments and return values must be picklable.", "Use a pool map pattern to collect results in deterministic order."],
  prerequisites: ["Module 4, Lesson 1: threads and the GIL.", "Module 1: functions as values."],
  commonMistakes: [
    "Passing lambdas or local functions to a process pool.",
    "Expecting shared global state to be visible across processes.",
    "Using processes for tiny tasks where startup cost dominates.",
    "Forgetting that map() already preserves input order."
  ],
  takeaways: [
    "Processes bypass the GIL but pay serialization and startup costs.",
    "Picklable top-level functions and plain data cross process boundaries safely.",
    "The Executor map API keeps results in input order."
  ],
  summary: [
    "Processes bypass the GIL but pay serialization and startup costs.",
    "Picklable top-level functions and plain data cross process boundaries safely.",
    "The Executor map API keeps results in input order."
  ],
  closingReflection: "When a CPU-bound job is slow, the first question is not 'how many processes' but 'is the work big enough to pay the pickling cost?'",
};