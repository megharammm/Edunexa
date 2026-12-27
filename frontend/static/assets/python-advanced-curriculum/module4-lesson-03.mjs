// Python Advanced - Module 4, Lesson 3: asyncio Foundations
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "asyncio Foundations",
  minutes: 30,
  objectives: ["Explain the event loop, coroutines, and what await means.", "Write async functions and run them with asyncio.run.", "Use await asyncio.sleep(0) to yield control without real delay."],
  prerequisites: ["Module 4, Lesson 1: threads and the GIL.", "Python Intermediate: functions and exceptions."],
  steps: [
    read("event-loop", "The event loop and coroutines", "asyncio uses a single-threaded event loop. An async def function returns a coroutine object; it does not run until awaited or scheduled. await pauses the current coroutine at a point where it can wait, letting the loop run other ready tasks. This is cooperative concurrency: tasks yield control explicitly, so there are no surprise interleavings inside plain Python code between awaits."),
    read("await-sleep", "await and asyncio.sleep", "asyncio.sleep(delay) is an awaitable timer. In tests and deterministic examples you can use asyncio.sleep(0) to yield control once without waiting real time. Real IO awaitables (network, subprocess streams) work the same way: await gives control back to the loop until the operation is ready."),
    read("run", "Running coroutines", "asyncio.run(coro) creates an event loop, runs the coroutine to completion, and closes the loop. Top-level code in scripts often calls asyncio.run(main()). Inside an already-running coroutine you just await. Mixing blocking calls (like time.sleep) inside async code freezes the loop; the async version is await asyncio.sleep()."),
    code("guided-async-gather", "Await two coroutines", {
      prompt: "Define an async function greet(name) that awaits asyncio.sleep(0) and returns 'hi <name>'. In main, await two greetings and print them in order.",
      instructions: ["Define async def greet(name).", "Await asyncio.sleep(0) then return the greeting.", "In main await greet('Ada') and greet('Lin') and print both."],
      starterCode: `import asyncio

async def greet(name):
    # TODO: yield once and return greeting
    pass

async def main():
    # TODO: await two greetings and print them
    print('placeholder')

asyncio.run(main())`,
      expectedOutput: "hi Ada\nhi Lin",
      hints: ["await asyncio.sleep(0) yields without real delay.", "Use f'hi {name}'."],
      solution: { code: `import asyncio

async def greet(name):
    await asyncio.sleep(0)
    return f"hi {name}"

async def main():
    first = await greet("Ada")
    second = await greet("Lin")
    print(first)
    print(second)

asyncio.run(main())`, explanation: "Each await pauses greet until the sleep awaitable completes. asyncio.run drives the loop until main finishes." },
      explanation: "Awaiting the coroutine yields to the loop and returns the greeting.",
      support: { simpler: "async def creates a coroutine; await runs it.", example: "value = await greet('Ada')" },
      rubric: { passed: "Both greetings print in order.", failed: "Await greet() and print the returned values." },
      check: { exactOutput: "hi Ada\nhi Lin", type: "exact-output", expectedOutput: "hi Ada\nhi Lin", hints: ["Use await on each greet call."] , sourceRequires: [{ pattern: /async def greet/, message: "Define async def greet." }, { pattern: /await asyncio\.sleep/, message: "Await asyncio.sleep(0)." }] }
    }),
    code("independent-async-sum", "Build a result asynchronously", {
      prompt: "Create an async function add(a, b) that awaits asyncio.sleep(0) and returns the sum. From main print add(20, 22) and add(1, 2).",
      instructions: ["Define async def add(a, b).", "Await asyncio.sleep(0) before returning a+b.", "Print both results from main."],
      starterCode: `import asyncio

async def add(a, b):
    # TODO
    pass

async def main():
    # TODO
    print('placeholder')

asyncio.run(main())`,
      expectedOutput: "42\n3",
      hints: ["Return the sum after awaiting sleep(0)."],
      solution: { code: `import asyncio

async def add(a, b):
    await asyncio.sleep(0)
    return a + b

async def main():
    print(await add(20, 22))
    print(await add(1, 2))

asyncio.run(main())`, explanation: "The coroutine yields once, then returns the sum. asyncio.run executes main until all awaited work is done." },
      explanation: "asyncio.run drives main and await returns the coroutine result.",
      support: { simpler: "Await the coroutine to get its return value.", example: "print(await add(1, 2))" },
      rubric: { passed: "Prints 42 and 3.", failed: "Await add() inside main." },
      check: { exactOutput: "42\n3", type: "exact-output", expectedOutput: "42\n3", hints: ["await add(20, 22) returns 42."] , sourceRequires: [{ pattern: /async def add/, message: "Define async def add." }, { pattern: /await/, message: "Await the coroutine." }] }
    }),
    debug("debug-missing-await", "Coroutine never awaited", {
      prompt: "The code calls an async function but forgets to await it, so it prints a coroutine object representation instead of the value. Fix it.",
      starterCode: `import asyncio

async def value():
    await asyncio.sleep(0)
    return 7

async def main():
    result = value()
    print(result)

asyncio.run(main())`,
      brokenCode: `import asyncio

async def value():
    await asyncio.sleep(0)
    return 7

async def main():
    result = value()
    print(result)

asyncio.run(main())`,
      brokenOutput: "<coroutine object value at",
      fixedOutput: "7",
      expectedOutput: "7",
      diagnosis: "Calling an async function returns a coroutine object; only awaiting it runs it and gives the return value.",
      fixedCode: `import asyncio

async def value():
    await asyncio.sleep(0)
    return 7

async def main():
    result = await value()
    print(result)

asyncio.run(main())`,
      hints: ["Read the diagnosis and fix the broken code."],
      solution: { code: `import asyncio

async def value():
    await asyncio.sleep(0)
    return 7

async def main():
    result = await value()
    print(result)

asyncio.run(main())`, explanation: "Fixed to satisfy the expected behavior." },
      explanation: "Awaiting the coroutine runs it and returns its value.",
      checks: [{ label: "awaits value()", pattern: "await value\\\(\\\)" }],
      check: { exactOutput: "7", type: "contains", patterns: ["await value()"], hints: ["Use await to run the coroutine."] , sourceRequires: [{ pattern: /await value\(/, message: "Await the coroutine." }] }
    }),
    summary("m4-l3-summary", "asyncio foundations recap", "async def defines a coroutine; await runs an awaitable and yields control to the event loop. asyncio.run drives the top-level coroutine. Use asyncio.sleep(0) to yield deterministically in examples and tests."),
    choice("m4l3-choice", "What await does", {
      prompt: "What does 'await some_coroutine()' do?",
      options: [
        { value: "run", label: "Runs the awaitable and pauses this coroutine until it completes", feedback: "Correct. await yields control and resumes with the result." },
        { value: "thread", label: "Starts a new OS thread", feedback: "asyncio is single-threaded cooperative concurrency." },
        { value: "block", label: "Blocks the whole event loop forever", feedback: "await yields to the loop; blocking calls are the problem." }
      ],
      correct: "run",
      explanation: "await runs the awaitable and yields control to the event loop until it completes."
    })
  ],
  objectives: ["Explain the event loop, coroutines, and what await means.", "Write async functions and run them with asyncio.run.", "Use await asyncio.sleep(0) to yield control without real delay."],
  prerequisites: ["Module 4, Lesson 1: threads and the GIL.", "Python Intermediate: functions and exceptions."],
  commonMistakes: [
    "Calling an async function without awaiting it.",
    "Using time.sleep inside async code and blocking the loop.",
    "Expecting async to make CPU-bound code parallel.",
    "Forgetting asyncio.run at the top level."
  ],
  takeaways: [
    "A coroutine runs only when awaited or scheduled.",
    "await yields control cooperatively to the event loop.",
    "asyncio is for IO-bound concurrency, not CPU parallelism."
  ],
  summary: [
    "A coroutine runs only when awaited or scheduled.",
    "await yields control cooperatively to the event loop.",
    "asyncio is for IO-bound concurrency, not CPU parallelism."
  ],
  closingReflection: "When you read async code, look for the await points - they are the only places control can switch.",
};