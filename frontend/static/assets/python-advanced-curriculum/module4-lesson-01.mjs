// Python Advanced - Module 4, Lesson 1: Threads and the GIL
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Threads and the GIL",
  minutes: 30,
  objectives: ["Explain what the GIL protects and why threads do not speed up CPU-bound Python code.", "Use threading.Thread and join() to run IO-style work concurrently in a deterministic way.", "Collect results from threads safely by writing into per-thread slots or a shared lock-protected structure."],
  prerequisites: ["Module 1: functions as values and closures.", "Python Intermediate: exceptions and basic debugging."],
  steps: [
    read("gil", "What the GIL actually does", "CPython's Global Interpreter Lock allows only one thread to execute Python bytecode at a time. It protects interpreter internals (like reference counts) so C extensions and memory stay safe. The cost is that CPU-bound Python threads take turns instead of running in parallel. The benefit is that IO-bound threads can overlap waiting: while one thread blocks on disk or network, another can run. The rule of thumb: threads help when the program spends time waiting; they do not help when it spends time computing Python bytecode."),
    read("threads", "Thread basics: start and join", "threading.Thread(target=fn, args=(...)) creates a thread object; start() schedules it; join() waits for it to finish. join() is what makes results deterministic: without it the main thread may read results before workers finish. A thread can write its answer into a pre-allocated list slot indexed by worker number, which avoids shared-structure races without extra locks."),
    read("safety", "Shared state and locks", "When threads must update one shared object, protect the critical section with threading.Lock. The pattern is: with lock: update_shared(). Keep the locked region tiny - do work outside the lock, then acquire only to merge the result. For the simple case of one slot per worker there is no shared write, so no lock is needed."),
    code("guided-thread-join", "Collect results with join", {
      prompt: "Create two threads that each store an uppercased word into its own slot in a results list. Start both, join both, then print the results list.",
      instructions: ["Define worker(word, index, results) that stores word.upper() at results[index].", "Create results = [None, None] and two Thread objects.", "Start both threads, join both, then print(results)."],
      starterCode: `import threading

def worker(word, index, results):
    # TODO: store the uppercased word
    pass

results = [None, None]
# TODO: create, start, join two threads for "alpha" and "beta"
print(results)`,
      expectedOutput: "['ALPHA', 'BETA']",
      hints: ["Each thread writes to a different index, so no lock is needed.", "Call join() on both threads before printing."],
      solution: { code: `import threading

def worker(word, index, results):
    results[index] = word.upper()

results = [None, None]
threads = [
    threading.Thread(target=worker, args=("alpha", 0, results)),
    threading.Thread(target=worker, args=("beta", 1, results)),
]
for t in threads:
    t.start()
for t in threads:
    t.join()
print(results)`, explanation: "Each worker owns one list slot, so writes do not conflict. Joining both threads before printing makes the output deterministic regardless of scheduling order." },
      explanation: "Each worker writes to its own slot and join() makes the final print deterministic.",
      support: { simpler: "One slot per worker means no shared conflict.", example: "t = threading.Thread(target=fn, args=(1,))" },
      rubric: { passed: "Both words are uppercased in order.", failed: "Start both threads and join both before printing." },
      check: { type: "exact-output", exactOutput: "['ALPHA', 'BETA']", expectedOutput: "['ALPHA', 'BETA']", sourceRequires: [{ pattern: /Thread\(/, message: "Create Thread objects." }, { pattern: /join\(/, message: "Join both threads before printing." }], hints: ["Join both threads.", "Store into results[index]."] }
    }),
    code("independent-lock-counter", "Protect a shared counter", {
      prompt: "Run 4 threads that each increment a shared counter 100 times under a lock. Print the final counter value.",
      instructions: ["Use a lock so increments are safe.", "Each worker loops 100 times and increments under the lock.", "Join all threads and print(counter)."],
      starterCode: `import threading

counter = 0
lock = threading.Lock()

def bump():
    global counter
    # TODO: increment counter 100 times safely
    pass

threads = [threading.Thread(target=bump) for _ in range(4)]
# TODO: start, join, print
print('placeholder')`,
      expectedOutput: "400",
      hints: ["Use 'with lock:' around the increment.", "Join every thread before printing."],
      solution: { code: `import threading

counter = 0
lock = threading.Lock()

def bump():
    global counter
    for _ in range(100):
        with lock:
            counter += 1

threads = [threading.Thread(target=bump) for _ in range(4)]
for t in threads:
    t.start()
for t in threads:
    t.join()
print(counter)`, explanation: "The lock makes each increment atomic with respect to other threads, so 4 * 100 increments produce 400 reliably." },
      explanation: "A lock protects the shared counter so each increment is atomic.",
      support: { simpler: "Lock only the increment, not the whole loop body logic.", example: "with lock: counter += 1" },
      rubric: { passed: "Final count is 400.", failed: "Protect the increment with the lock and join all threads." },
      check: { exactOutput: "400", type: "exact-output", expectedOutput: "400", hints: ["Use with lock:.", "Join all threads."] , sourceRequires: [{ pattern: /Lock\(/, message: "Use a Lock." }, { pattern: /with lock:/, message: "Protect increments with the lock." }, { pattern: /join\(/, message: "Join all threads." }] }
    }),
    debug("debug-missing-join", "A result read too early", {
      prompt: "The program prints before the worker finishes. Fix it so it prints the computed value.",
      starterCode: `import threading

result = {"value": None}

def compute():
    result["value"] = sum(range(5))

t = threading.Thread(target=compute)
t.start()
print(result["value"])`,
      brokenCode: `import threading

result = {"value": None}

def compute():
    result["value"] = sum(range(5))

t = threading.Thread(target=compute)
t.start()
print(result["value"])`,
      brokenOutput: "None",
      fixedOutput: "10",
      expectedOutput: "10",
      diagnosis: "The main thread reads result before the worker has written it.",
      fixedCode: `import threading

result = {"value": None}

def compute():
    result["value"] = sum(range(5))

t = threading.Thread(target=compute)
t.start()
t.join()
print(result["value"])`,
      hints: ["Read the diagnosis and fix the broken code."],
      solution: { code: `import threading

result = {"value": None}

def compute():
    result["value"] = sum(range(5))

t = threading.Thread(target=compute)
t.start()
t.join()
print(result["value"])`, explanation: "Fixed to satisfy the expected behavior." },
      explanation: "Joining ensures the worker finishes before the main thread reads the result.",
      checks: [{ label: "joins the thread", pattern: "join\(" }, { label: "prints the value", pattern: "print\(result" }],
      check: { exactOutput: "10", type: "contains", patterns: ["join()"], hints: ["Wait for the worker before reading the result."] , sourceRequires: [{ pattern: /join\(/, message: "Join the thread before reading the result." }] }
    }),
    summary("m4-l1-summary", "Threads and the GIL recap", "The GIL means CPU-bound Python threads do not run bytecode in parallel, but IO-bound threads can overlap waits. start() schedules work; join() makes completion deterministic. Use per-worker slots to avoid shared writes, or a lock when threads must update the same object."),
    choice("m4l1-choice", "When threads help", {
      prompt: "When are threads the right choice in CPython?",
      options: [
        { value: "io", label: "For IO-bound work where tasks spend time waiting", feedback: "Correct. Threads can run while another thread is blocked on IO." },
        { value: "cpu", label: "For CPU-bound pure Python loops that need parallel bytecode execution", feedback: "The GIL prevents parallel bytecode execution." },
        { value: "nojoin", label: "Only when you never call join()", feedback: "join() is needed for deterministic completion." }
      ],
      correct: "io",
      explanation: "Threads overlap waiting on IO; the GIL prevents parallel CPU-bound bytecode execution."
    })
  ],
  objectives: ["Explain what the GIL protects and why threads do not speed up CPU-bound Python code.", "Use threading.Thread and join() to run IO-style work concurrently in a deterministic way.", "Collect results from threads safely by writing into per-thread slots or a shared lock-protected structure."],
  prerequisites: ["Module 1: functions as values and closures.", "Python Intermediate: exceptions and basic debugging."],
  commonMistakes: [
    "Assuming threads make CPU-bound Python faster in CPython.",
    "Reading a result before calling join().",
    "Locking too much code, which removes the benefit of concurrency.",
    "Sharing one mutable structure without a lock or per-worker slots."
  ],
  takeaways: [
    "Threads overlap waiting, not CPU-bound Python bytecode.",
    "join() is the determinism boundary.",
    "Protect shared writes with a lock; prefer per-worker slots when possible."
  ],
  summary: [
    "Threads overlap waiting, not CPU-bound Python bytecode.",
    "join() is the determinism boundary.",
    "Protect shared writes with a lock; prefer per-worker slots when possible."
  ],
  closingReflection: "When you reach for threads, name the wait you are overlapping. If there is no wait, threads are the wrong tool.",
};