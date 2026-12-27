// Python Advanced - Module 4, Lesson 4: Async Patterns
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Async Patterns",
  minutes: 30,
  objectives: ["Use asyncio.gather to run awaitables concurrently and collect results.", "Apply timeouts with asyncio.wait_for to bound waiting.", "Use an asyncio.Queue to pass work between producer and consumer coroutines."],
  prerequisites: ["Module 4, Lesson 3: asyncio foundations."],
  steps: [
    read("gather", "gather: concurrent awaits", "asyncio.gather(*aws) schedules awaitables concurrently on the same loop and returns their results in the same order as the inputs. It is the async equivalent of 'start all, then wait for all'. If one task fails, the exception propagates (and you can control cancellation with return_exceptions)."),
    read("timeouts", "Timeouts and cancellation", "asyncio.wait_for(aw, timeout) raises asyncio.TimeoutError if the awaitable does not finish in time and cancels it. Timeouts are essential at system boundaries: a slow network call should not hang the whole program forever. Always handle TimeoutError where a fallback or error report is needed."),
    read("queues", "asyncio.Queue for producer/consumer", "asyncio.Queue is an async-safe queue. Producers await queue.put(item); consumers await queue.get(). A sentinel value (like None) tells consumers to stop. Because asyncio is single-threaded, you don't need locks for queue operations, but you still need the await points so both sides can run."),
    code("guided-gather", "Gather results in order", {
      prompt: "Run three async workers with gather and print their results in input order.",
      instructions: ["Define async def work(name, value) that awaits sleep(0) and returns f'{name}={value}'.", "Use asyncio.gather to run three workers.", "Print the list of results."],
      starterCode: `import asyncio

async def work(name, value):
    await asyncio.sleep(0)
    # TODO: return formatted result
    pass

async def main():
    # TODO: gather three workers and print results
    print('placeholder')

asyncio.run(main())`,
      expectedOutput: "['a=1', 'b=2', 'c=3']",
      hints: ["asyncio.gather returns results in argument order.", "Wrap with list() if needed for printing."],
      solution: { code: `import asyncio

async def work(name, value):
    await asyncio.sleep(0)
    return f"{name}={value}"

async def main():
    results = await asyncio.gather(work("a", 1), work("b", 2), work("c", 3))
    print(list(results))

asyncio.run(main())`, explanation: "gather schedules all three coroutines and returns their results in the same order as the arguments, even if they complete at different times." },
      explanation: "gather runs awaitables concurrently and preserves argument order.",
      support: { simpler: "gather = run together, keep order.", example: "results = await asyncio.gather(a(), b())" },
      rubric: { passed: "Results list is in order.", failed: "Use asyncio.gather and print list(results)." },
      check: { exactOutput: "['a=1', 'b=2', 'c=3']", type: "exact-output", expectedOutput: "['a=1', 'b=2', 'c=3']", hints: ["await asyncio.gather(...)."] , sourceRequires: [{ pattern: /asyncio\.gather/, message: "Use asyncio.gather." }, { pattern: /await/, message: "Await the gathered work." }] }
    }),
    code("independent-queue", "Producer and consumer with a queue", {
      prompt: "Use an asyncio.Queue: producer puts 'one', 'two', then None; consumer collects until None and prints the list.",
      instructions: ["Create an asyncio.Queue.", "Producer puts three values (including sentinel None).", "Consumer reads until None, appends to a list, then prints it."],
      starterCode: `import asyncio

async def producer(q):
    # TODO: put items and sentinel
    pass

async def consumer(q):
    seen = []
    # TODO: read until None
    print(seen)

async def main():
    q = asyncio.Queue()
    await asyncio.gather(producer(q), consumer(q))

asyncio.run(main())`,
      expectedOutput: "['one', 'two']",
      hints: ["Use await q.put(...) and await q.get().", "Stop when item is None."],
      solution: { code: `import asyncio

async def producer(q):
    for item in ["one", "two", None]:
        await q.put(item)

async def consumer(q):
    seen = []
    while True:
        item = await q.get()
        if item is None:
            break
        seen.append(item)
    print(seen)

async def main():
    q = asyncio.Queue()
    await asyncio.gather(producer(q), consumer(q))

asyncio.run(main())`, explanation: "The producer enqueues work and a sentinel. The consumer awaits items until it sees the sentinel, then prints the collected values." },
      explanation: "A sentinel None tells the consumer when to stop.",
      support: { simpler: "None is a stop signal.", example: "item = await q.get()" },
      rubric: { passed: "Prints ['one', 'two'].", failed: "Use a sentinel None to stop the consumer." },
      check: { exactOutput: "['one', 'two']", type: "exact-output", expectedOutput: "['one', 'two']", hints: ["Put None last; break on None."] , sourceRequires: [{ pattern: /Queue\(/, message: "Use an asyncio.Queue." }, { pattern: /await q\.put/, message: "Put items into the queue." }, { pattern: /await q\.get/, message: "Get items from the queue." }] }
    }),
    debug("debug-missing-await-gather", "Gather result ignored", {
      prompt: "The code builds gather but never awaits it, so no work runs. Fix it.",
      starterCode: `import asyncio

async def f():
    await asyncio.sleep(0)
    return 1

async def main():
    results = asyncio.gather(f(), f())
    print('done')

asyncio.run(main())`,
      brokenCode: `import asyncio

async def f():
    await asyncio.sleep(0)
    return 1

async def main():
    results = asyncio.gather(f(), f())
    print('done')

asyncio.run(main())`,
      brokenOutput: "done",
      fixedOutput: "[1, 1]",
      expectedOutput: "[1, 1]",
      diagnosis: "asyncio.gather returns an awaitable; without await the coroutines are never driven to completion.",
      fixedCode: `import asyncio

async def f():
    await asyncio.sleep(0)
    return 1

async def main():
    results = await asyncio.gather(f(), f())
    print(list(results))

asyncio.run(main())`,
      hints: ["Read the diagnosis and fix the broken code."],
      solution: { code: `import asyncio

async def f():
    await asyncio.sleep(0)
    return 1

async def main():
    results = await asyncio.gather(f(), f())
    print(list(results))

asyncio.run(main())`, explanation: "Fixed to satisfy the expected behavior." },
      explanation: "gather must be awaited so the scheduled coroutines actually run.",
      checks: [{ label: "awaits gather", pattern: "await asyncio\.gather" }],
      check: { exactOutput: "[1, 1]", type: "contains", patterns: ["await asyncio.gather"], hints: ["Await the gather call."] , sourceRequires: [{ pattern: /await asyncio\.gather/, message: "Await asyncio.gather." }] }
    }),
    summary("m4-l4-summary", "Async patterns recap", "gather runs awaitables concurrently and preserves input order. wait_for bounds waiting with a timeout. asyncio.Queue coordinates producers and consumers with awaited put/get and a sentinel for shutdown."),
    choice("m4l4-choice", "Queue shutdown", {
      prompt: "How should a producer tell an async consumer there is no more work?",
      options: [
        { value: "sentinel", label: "Put a sentinel value like None and have the consumer break on it", feedback: "Correct. A sentinel is an explicit shutdown signal." },
        { value: "close", label: "Force-close the event loop from inside the consumer", feedback: "That is abrupt and breaks other tasks." },
        { value: "sleep", label: "Use time.sleep to wait", feedback: "sleep blocks and does not signal completion." }
      ],
      correct: "sentinel",
      explanation: "A sentinel value is an explicit, cooperative shutdown signal for a consumer loop."
    })
  ],
  objectives: ["Use asyncio.gather to run awaitables concurrently and collect results.", "Apply timeouts with asyncio.wait_for to bound waiting.", "Use an asyncio.Queue to pass work between producer and consumer coroutines."],
  prerequisites: ["Module 4, Lesson 3: asyncio foundations."],
  commonMistakes: [
    "Forgetting to await gather().",
    "Using a blocking queue.Queue inside async code.",
    "Leaving consumers with no sentinel so they wait forever.",
    "Ignoring TimeoutError and hanging on slow operations."
  ],
  takeaways: [
    "gather gives concurrent execution with ordered results.",
    "Timeouts protect boundaries from slow operations.",
    "A sentinel cleanly shuts down a consumer loop."
  ],
  summary: [
    "gather gives concurrent execution with ordered results.",
    "Timeouts protect boundaries from slow operations.",
    "A sentinel cleanly shuts down a consumer loop."
  ],
  closingReflection: "Async patterns are mostly about coordination: start work together, bound the wait, and define how it stops.",
};