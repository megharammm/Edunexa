// Python Advanced - Module 4, Lesson 6: Module 4 Assessment
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 4 Assessment",
  minutes: 40,
  objectives: ["Use threads and a lock to compute a deterministic shared result.", "Use asyncio.gather to collect async results in order.", "Fix an async bug where a coroutine is not awaited."],
  prerequisites: ["Module 4, Lessons 1-5."],
  steps: [
    read("assessment-map", "Assessment map: concurrency choices", "This assessment checks the module's core decisions: protect shared state when threads mutate it, use asyncio.gather for concurrent awaits, and always await coroutines. The code stays deterministic - no real network, no timing assertions, no process spawning."),
    read("contracts", "Contracts to keep straight", "Threads: join before reading results. Locks: protect only the shared update. Async: await every coroutine/gather call; asyncio.run drives main. Model choice: CPU-bound Python means processes; IO-bound means threads or asyncio."),
    read("strategy", "Strategy", "For the thread step, store or merge results under a lock and join all workers. For the async step, return values from coroutines and gather them. For the debug step, look for the missing await."),
    code("guided-thread-merge", "Merge thread results safely", {
      prompt: "Run 3 threads that each add a number to a shared total under a lock. Print the total.",
      instructions: ["Use a Lock around the shared total update.", "Start and join all threads.", "Print total."],
      starterCode: `import threading

total = 0
lock = threading.Lock()

def add(value):
    global total
    # TODO: add value under lock
    pass

threads = [threading.Thread(target=add, args=(n,)) for n in [10, 20, 12]]
# TODO: start/join and print total
print('placeholder')`,
      expectedOutput: "42",
      hints: ["with lock: total += value", "Join every thread before printing."],
      solution: { code: `import threading

total = 0
lock = threading.Lock()

def add(value):
    global total
    with lock:
        total += value

threads = [threading.Thread(target=add, args=(n,)) for n in [10, 20, 12]]
for t in threads:
    t.start()
for t in threads:
    t.join()
print(total)`, explanation: "Each thread adds one value. The lock prevents lost updates, and joins make the final print deterministic." },
      explanation: "A lock protects the shared total so concurrent increments are not lost.",
      support: { simpler: "Lock only the update.", example: "with lock: total += value" },
      rubric: { passed: "Prints 42.", failed: "Lock the update and join all threads." },
      check: { type: "exact-output", exactOutput: "42", expectedOutput: "42", sourceRequires: [{ pattern: /with lock:/, message: "Protect the shared update with the lock." }, { pattern: /join\(/, message: "Join the threads before printing." }], hints: ["Join all threads."] }
    }),
    code("independent-async-report", "Async report with gather", {
      prompt: "Define async fetch(name) that awaits sleep(0) and returns '<name>:ok'. Gather three names and print the sorted results.",
      instructions: ["await asyncio.sleep(0) in fetch.", "Use asyncio.gather for 'api', 'db', 'cache'.", "Sort results and print."],
      starterCode: `import asyncio

async def fetch(name):
    # TODO
    pass

async def main():
    # TODO
    print('placeholder')

asyncio.run(main())`,
      expectedOutput: "['api:ok', 'cache:ok', 'db:ok']",
      hints: ["Gather returns values in argument order, but sort makes it explicit."],
      solution: { code: `import asyncio

async def fetch(name):
    await asyncio.sleep(0)
    return f"{name}:ok"

async def main():
    results = await asyncio.gather(fetch("api"), fetch("db"), fetch("cache"))
    print(sorted(results))

asyncio.run(main())`, explanation: "gather runs the fetches concurrently. Sorting makes the output deterministic regardless of input order." },
      explanation: "gather runs the coroutines concurrently and sorting makes the printed order deterministic.",
      support: { simpler: "Return a formatted string from each coroutine.", example: "return f'{name}:ok'" },
      rubric: { passed: "Sorted results printed.", failed: "Await gather and sort." },
      check: { type: "exact-output", exactOutput: "['api:ok', 'cache:ok', 'db:ok']", expectedOutput: "['api:ok', 'cache:ok', 'db:ok']", sourceRequires: [{ pattern: /asyncio\.gather/, message: "Use asyncio.gather to run the fetches." }, { pattern: /sorted\(/, message: "Sort results before printing." }], hints: ["print(sorted(results))."] }
    }),
    debug("debug-timeout-choice", "Fix the blocking async call", {
      prompt: "The coroutine uses time.sleep, which blocks the event loop. Replace it with an awaited asyncio.sleep.",
      instructions: ["Replace time.sleep with await asyncio.sleep(0).", "Keep the async/await structure."],
      starterCode: `import asyncio, time

async def work():
    time.sleep(0)
    return 'done'

async def main():
    print(await work())

asyncio.run(main())`,
      brokenCode: `import asyncio, time

async def work():
    time.sleep(0)
    return 'done'

async def main():
    print(await work())

asyncio.run(main())`,
      brokenOutput: "done",
      fixedOutput: "done",
      expectedOutput: "done",
      diagnosis: "time.sleep blocks the whole event loop. In async code use await asyncio.sleep(...) so other tasks can run.",
      fixedCode: `import asyncio

async def work():
    await asyncio.sleep(0)
    return "done"

async def main():
    print(await work())

asyncio.run(main())`,
      hints: ["Use await asyncio.sleep(0).", "Remove the blocking time.sleep call."],
      solution: { code: `import asyncio

async def work():
    await asyncio.sleep(0)
    return "done"

async def main():
    print(await work())

asyncio.run(main())`, explanation: "await asyncio.sleep yields to the event loop instead of blocking it." },
      explanation: "Replace blocking time.sleep with awaited asyncio.sleep so the event loop can run other tasks.",
      checks: [{ label: "awaits asyncio.sleep", pattern: "await asyncio\.sleep" }],
      check: { type: "contains", exactOutput: "done", expectedOutput: "done", sourceRequires: [{ pattern: /await asyncio\.sleep/, message: "Use await asyncio.sleep(...)." }], patterns: ["await asyncio.sleep"], hints: ["Use await asyncio.sleep(0)."] }
    }),
    summary("m4-l6-summary", "Module 4 assessment recap", "You used a lock to protect shared thread state, gathered async results in order, and replaced a blocking sleep with an awaited async sleep. The model choice stays the same: threads/asyncio for waits, processes for CPU-bound Python."),
    choice("m4l6-choice", "Blocking the loop", {
      prompt: "Which call blocks the asyncio event loop?",
      options: [
        { value: "tsleep", label: "time.sleep(1)", feedback: "Correct. It blocks the whole thread, including the event loop." },
        { value: "asleep", label: "await asyncio.sleep(1)", feedback: "This yields to the loop while waiting." },
        { value: "qget", label: "await q.get()", feedback: "This awaits and lets other tasks run." }
      ],
      correct: "tsleep",
      explanation: "time.sleep blocks the OS thread; await asyncio.sleep yields to the event loop."
    })
  ],
  commonMistakes: [
    "Updating shared state without a lock.",
    "Calling gather without await.",
    "Blocking the event loop with time.sleep.",
    "Choosing threads for CPU-bound Python."
  ],
  takeaways: [
    "Locks protect shared mutable state across threads.",
    "Await gather to actually run concurrent coroutines.",
    "Async code must yield with await, not blocking sleeps."
  ],
  summary: [
    "Locks protect shared mutable state across threads.",
    "Await gather to actually run concurrent coroutines.",
    "Async code must yield with await, not blocking sleeps."
  ]
};
