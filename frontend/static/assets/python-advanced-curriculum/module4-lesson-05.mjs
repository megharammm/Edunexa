// Python Advanced - Module 4, Lesson 5: Choosing a Concurrency Model
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Choosing a Concurrency Model",
  minutes: 25,
  objectives: ["Classify work as IO-bound or CPU-bound.", "Choose threads, processes, or asyncio based on the bottleneck.", "Explain why the wrong model adds complexity without speed."],
  prerequisites: ["Module 4, Lessons 1-4."],
  steps: [
    read("bottleneck", "Start with the bottleneck", "Concurrency models solve different bottlenecks. IO-bound work waits on network, disk, or user input - threads or asyncio can overlap the waits. CPU-bound work burns Python bytecode - processes give real parallelism because each process has its own GIL. The wrong model adds complexity but no speed: threads for CPU-bound Python just take turns; asyncio for CPU-bound code blocks the loop."),
    read("decision", "A simple decision rule", "Ask two questions. 1) Is the task mostly waiting? If yes, prefer asyncio when the IO library supports it, or threads when integrating blocking libraries. 2) Is the task mostly computing in Python? If yes, prefer processes (or a native extension that releases the GIL). If tasks are tiny, stay single-threaded - coordination cost can exceed the work."),
    read("tradeoffs", "Trade-offs to state out loud", "Threads share memory but need locks. Processes isolate memory but need pickling and IPC. Asyncio avoids locks for most state but requires async-aware libraries and careful await points. A good design keeps the concurrent boundary small: compute or fetch in workers, merge results in one place."),
    code("guided-classify", "Classify tasks", {
      prompt: "Build a small classifier function that returns 'threads-or-asyncio' for io-bound and 'processes' for cpu-bound. Print the classification for three tasks.",
      instructions: ["Define classify(kind) returning the model name.", "Print classify('io-bound'), classify('cpu-bound'), classify('io-bound')."],
      starterCode: `def classify(kind):
    # TODO: return the recommended model
    pass

print(classify('io-bound'))
print(classify('cpu-bound'))
print(classify('io-bound'))`,
      expectedOutput: "threads-or-asyncio\nprocesses\nthreads-or-asyncio",
      hints: ["IO-bound waits; CPU-bound computes.", "Return the exact strings used by the tests."],
      solution: { code: `def classify(kind):
    if kind == "cpu-bound":
        return "processes"
    return "threads-or-asyncio"

print(classify("io-bound"))
print(classify("cpu-bound"))
print(classify("io-bound"))`, explanation: "The classifier encodes the rule of thumb: overlap waits with threads/asyncio, parallelize CPU-bound Python with processes." },
      explanation: "The rule maps CPU-bound work to processes and IO-bound work to threads or asyncio.",
      support: { simpler: "Two buckets are enough for the rule of thumb.", example: "if kind == 'cpu-bound': ..." },
      rubric: { passed: "Three classifications printed correctly.", failed: "Return the exact model strings." },
      check: { exactOutput: "threads-or-asyncio\nprocesses\nthreads-or-asyncio", type: "exact-output", expectedOutput: "threads-or-asyncio\nprocesses\nthreads-or-asyncio", hints: ["cpu-bound -> processes."] , sourceRequires: [{ pattern: /def classify/, message: "Define classify." }, { pattern: /cpu-bound/, message: "Check for cpu-bound work." }] }
    }),
    code("independent-report", "Build a decision report", {
      prompt: "Given a list of task dicts, print one line per task: '<name>: <model>'. Use the same rule: cpu-bound -> processes, otherwise threads-or-asyncio.",
      instructions: ["Loop through tasks in order.", "Format each line as name: model.", "Print each line."],
      starterCode: `tasks = [
    {"name": "fetch-logs", "kind": "io-bound"},
    {"name": "resize-images", "kind": "cpu-bound"},
    {"name": "write-report", "kind": "io-bound"},
]

# TODO: print decision lines
print('placeholder')`,
      expectedOutput: "fetch-logs: threads-or-asyncio\nresize-images: processes\nwrite-report: threads-or-asyncio",
      hints: ["Reuse the same classification rule.", "Use an f-string for formatting."],
      solution: { code: `tasks = [
    {"name": "fetch-logs", "kind": "io-bound"},
    {"name": "resize-images", "kind": "cpu-bound"},
    {"name": "write-report", "kind": "io-bound"},
]

for task in tasks:
    model = "processes" if task["kind"] == "cpu-bound" else "threads-or-asyncio"
    print(f"{task['name']}: {model}")`, explanation: "The report makes the decision explicit per task. In a real system this mapping drives executor selection." },
      explanation: "Each task is classified by bottleneck and printed as name: model.",
      support: { simpler: "One loop, one if, one print.", example: "print(f\"{task['name']}: {model}\")" },
      rubric: { passed: "All three decision lines print.", failed: "Keep task order and exact formatting." },
      check: { exactOutput: "fetch-logs: threads-or-asyncio\nresize-images: processes\nwrite-report: threads-or-asyncio", type: "exact-output", expectedOutput: "fetch-logs: threads-or-asyncio\nresize-images: processes\nwrite-report: threads-or-asyncio", hints: ["Format is name: model."] , sourceRequires: [{ pattern: /for task in tasks/, message: "Loop through tasks." }, { pattern: /print\(/, message: "Print each decision line." }] }
    }),
    debug("debug-wrong-model", "Fix the wrong recommendation", {
      prompt: "The classifier recommends threads for CPU-bound work. Fix it to recommend processes.",
      starterCode: `def recommend(kind):
    if kind == "cpu-bound":
        return "threads"
    return "threads-or-asyncio"

print(recommend("cpu-bound"))
print(recommend("io-bound"))`,
      brokenCode: `def recommend(kind):
    if kind == "cpu-bound":
        return "threads"
    return "threads-or-asyncio"

print(recommend("cpu-bound"))
print(recommend("io-bound"))`,
      brokenOutput: "threads\nthreads-or-asyncio",
      fixedOutput: "processes\nthreads-or-asyncio",
      expectedOutput: "processes\nthreads-or-asyncio",
      diagnosis: "CPU-bound Python needs separate processes to bypass the GIL; threads would take turns on one core.",
      fixedCode: `def recommend(kind):
    if kind == "cpu-bound":
        return "processes"
    return "threads-or-asyncio"

print(recommend("cpu-bound"))
print(recommend("io-bound"))`,
      hints: ["Read the diagnosis and fix the broken code."],
      solution: { code: `def recommend(kind):
    if kind == "cpu-bound":
        return "processes"
    return "threads-or-asyncio"

print(recommend("cpu-bound"))
print(recommend("io-bound"))`, explanation: "Fixed to satisfy the expected behavior." },
      explanation: "CPU-bound Python needs processes to bypass the GIL.",
      checks: [{ label: "returns processes", pattern: "processes" }],
      check: { exactOutput: "processes\nthreads-or-asyncio", type: "contains", patterns: ["processes"], hints: ["CPU-bound Python needs processes."] , sourceRequires: [{ pattern: /processes/, message: "Return processes for CPU-bound work." }] }
    }),
    summary("m4-l5-summary", "Choosing a concurrency model recap", "Classify the bottleneck first. IO-bound work fits threads or asyncio; CPU-bound Python fits processes. Keep the concurrent boundary small and avoid concurrency entirely when tasks are too small to benefit."),
    choice("m4l5-choice", "CPU-bound Python", {
      prompt: "A Python program spends most of its time computing hashes in pure Python. Best first choice?",
      options: [
        { value: "proc", label: "multiprocessing / process pool", feedback: "Correct. Processes bypass the GIL for CPU-bound Python." },
        { value: "threads", label: "More threads in one process", feedback: "The GIL prevents parallel CPU-bound bytecode execution." },
        { value: "asyncio", label: "asyncio.gather", feedback: "Asyncio overlaps waits; it does not speed CPU-bound code." }
      ],
      correct: "proc",
      explanation: "CPU-bound Python needs separate processes to run on multiple cores."
    })
  ],
  objectives: ["Classify work as IO-bound or CPU-bound.", "Choose threads, processes, or asyncio based on the bottleneck.", "Explain why the wrong model adds complexity without speed."],
  prerequisites: ["Module 4, Lessons 1-4."],
  commonMistakes: [
    "Picking a model by trend instead of bottleneck.",
    "Using threads for CPU-bound Python and expecting speedup.",
    "Using asyncio with blocking libraries.",
    "Adding concurrency before measuring."
  ],
  takeaways: [
    "The bottleneck picks the model.",
    "Threads/asyncio overlap waits; processes parallelize CPU-bound Python.",
    "Simple single-threaded code is often the right baseline."
  ],
  summary: [
    "The bottleneck picks the model.",
    "Threads/asyncio overlap waits; processes parallelize CPU-bound Python.",
    "Simple single-threaded code is often the right baseline."
  ],
  closingReflection: "A concurrency choice you can explain in one sentence ('this is IO-bound, so we overlap waits') is usually a good one.",
};