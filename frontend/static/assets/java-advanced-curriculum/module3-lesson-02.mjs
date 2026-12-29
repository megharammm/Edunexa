// Java Advanced - Module 3, Lesson 2: Synchronization and Visibility
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// passes its security review and the owner approves exposing it.
// Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Synchronization and Visibility",
  minutes: 40,
  objectives: [
    "Explain a lost update as a read-modify-write race between two tasks incrementing one counter.",
    "Distinguish visibility (volatile) from atomicity: volatile does not make increment safe.",
    "Protect shared mutable state with synchronized methods or an AtomicInteger, chosen by the operation needed.",
    "Collect every increment through futures before reading the final total, so the expected value is exact."
  ],
  prerequisites: [
    "Java Advanced Module 3 Lesson 1: Threads and Executors, Future.get collection order.",
    "Java Intermediate: encapsulation and mutable objects."
  ],
  steps: [
    read("race", "A counter increment is three steps, not one", `
Shared mutable state is where concurrency stops being about ordering and starts being about correctness. \`count++\` looks like one operation, but the JVM performs it as three:

1. **Read** the current value into a register.
2. **Add one** to that copy.
3. **Write** the result back.

Two tasks incrementing at the same moment can both read 41, both compute 42, and both write 42 - two increments, one counted. That is a **lost update**, and it needs no exotic timing: a pool of workers on a multi-core machine reaches it routinely.

\`\`\`java
class Counter {
    private int value;
    void increment() { value++; }   // read, add, write - not atomic
}
\`\`\`

The total after many increments is therefore not a fixed number you can assert on, and no amount of hoping helps. The fix is to make the whole read-modify-write indivisible, which is the subject of the third section - but first, the half-fix that fools people.
`),
    read("volatile", "volatile: visibility yes, atomicity no", `
Under the Java Memory Model, a thread may cache a plain field's value in a register or CPU cache and keep working on a stale copy. A reader on another core can then observe an outdated value long after a write happened - a **visibility** failure.

\`volatile\` fixes exactly that half of the problem. Declaring \`private volatile boolean ready;\` guarantees that a write to \`ready\` is flushed so other threads see it promptly, and subsequent reads see the latest value. This is the correct tool for a one-way flag such as "stop" or "initialised".

What \`volatile\` does **not** do is make a compound operation atomic:

\`\`\`java
private volatile int count;
void increment() { count++; }   // still read, add, write - still racy
\`\`\`

Every thread sees the freshest \`count\`, yet two threads can still read the same fresh value and lose one increment between them. Visibility and atomicity are different promises; conflating them is the classic Module 3 bug, and the debug step makes you fix it for real.
`),
    read("guard", "Guard shared state: synchronized and atomics", `
Two standard guards make a read-modify-write indivisible. \`synchronized\` on a method or block admits only one thread at a time (mutual exclusion) and, as a bonus, establishes a **happens-before** edge: everything the previous thread did before releasing the lock is visible to the next thread that acquires it.

\`\`\`java
class Counter {
    private int value;
    synchronized void add(int n) { value += n; }
    synchronized int value() { return value; }
}
\`\`\`

For the common single-variable updates - count, add, compare-and-set - the \`java.util.concurrent.atomic\` types do the same job without explicit locking: \`AtomicInteger.addAndGet(1)\` is atomic by construction.

Choose by shape: \`synchronized\` guards a multi-step invariant spanning several fields; an \`AtomicInteger\` guards one variable's arithmetic; \`volatile\` publishes a flag. In every case here, tasks are submitted to a fixed pool and collected with \`Future.get()\` before the total is read, so the final value is a fixed sum of fixed increments - exact, on every run.
`),
    code("guided-counter", "Guided: a synchronized counter under three tasks", {
      prompt: "Three pool tasks each call increment() 1000 times on one shared Counter. Guard Counter with synchronized methods, collect all futures, then print the total.",
      instructions: [
        "Make Counter.addOne() and Counter.value() synchronized so increments cannot interleave.",
        "Submit three tasks; each loops 1000 times calling counter.addOne().",
        "get() every future, then print total=... and close the pool."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class CounterDemo {
    static class Counter {
        private int value = 0;

        void addOne() {
            // 1) Guard this increment so concurrent tasks cannot lose updates.
        }

        int value() {
            // 2) Guard this read the same way.
        }
    }

    public static void main(String[] args) throws Exception {
        Counter counter = new Counter();
        ExecutorService exec = Executors.newFixedThreadPool(3);
        // 3) Submit three tasks; each adds one, 1000 times.
        // 4) get() all futures, print total, close the pool.
    }
}`,
      expectedOutput: "total=3000",
      expectedBehaviour: "Three tasks times 1000 guarded increments give exactly 3000, however the increments interleave.",
      hints: [
        "Prefix the method declarations: synchronized void addOne() and synchronized int value().",
        "Each task is a loop: for (int i = 0; i < 1000; i++) counter.addOne();",
        "Read counter.value() only after every future.get() has returned."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class CounterDemo {
    static class Counter {
        private int value = 0;

        synchronized void addOne() {
            value++;
        }

        synchronized int value() {
            return value;
        }
    }

    public static void main(String[] args) throws Exception {
        Counter counter = new Counter();
        ExecutorService exec = Executors.newFixedThreadPool(3);
        List<Future<?>> futures = new ArrayList<>();
        for (int t = 0; t < 3; t++) {
            futures.add(exec.submit(() -> {
                for (int i = 0; i < 1000; i++) {
                    counter.addOne();
                }
                return null;
            }));
        }
        for (Future<?> future : futures) {
            future.get();
        }
        System.out.println("total=" + counter.value());
        exec.close();
    }
}`,
        explanation: "synchronized makes each read-add-write indivisible and publishes each write to the next lock holder, so all 3000 increments land. Collecting the futures before reading the total removes scheduling from the result entirely."
      },
      support: {
        simpler: "One lock at a time inside the counter: increments queue up instead of colliding.",
        example: `synchronized void addOne() {
    value++;
}`,
        steps: "1. Synchronize addOne() and value().\n2. Submit 3 tasks looping 1000 increments each.\n3. get() all futures, print the total, close."
      },
      check: {
        exactOutput: "total=3000",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 1,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /synchronized\s+void\s+addOne\s*\(\s*\)/, message: "Guard the increment: synchronized void addOne()." },
          { pattern: /synchronized\s+int\s+value\s*\(\s*\)/, message: "Guard the read too: synchronized int value()." },
          { pattern: /future\.get\s*\(\s*\)/, message: "Collect every task with future.get() before reading the total." }
        ],
        sourceForbids: [],
        failure: "total=3000 exactly - all three thousand guarded increments counted."
      },
      explanation: "Mutual exclusion turns a racy read-modify-write into a queue of indivisible increments with a fixed sum."
    }),
    code("independent-atomic", "Independent: totals with an AtomicInteger", {
      prompt: "Amounts 10, 20 and 30 are each added twice to one shared AtomicInteger by three pool tasks. Print the total and the task count after collecting every future.",
      instructions: [
        "Create an AtomicInteger total starting at 0, shared by all tasks.",
        "For each amount, submit a task that calls total.addAndGet(amount) twice.",
        "After get() on every future, print total=... and tasks=3, then close the pool."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

public class AtomicDemo {
    public static void main(String[] args) throws Exception {
        List<Integer> amounts = List.of(10, 20, 30);
        AtomicInteger total = new AtomicInteger(0);
        ExecutorService exec = Executors.newFixedThreadPool(3);
        // 1) One task per amount; each adds its amount twice.
        // 2) get() every future.
        // 3) Print total and the task count (amounts.size()).
    }
}`,
      expectedOutput: "total=120\ntasks=3",
      expectedBehaviour: "Each amount lands twice - (10 + 20 + 30) added two times - for a total of 120.",
      hints: [
        "addAndGet(amount) performs the read-add-write atomically and returns the new value.",
        "Two addAndGet calls per task give the factor of two.",
        "Print amounts.size() as the task count: one task per amount."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

public class AtomicDemo {
    public static void main(String[] args) throws Exception {
        List<Integer> amounts = List.of(10, 20, 30);
        AtomicInteger total = new AtomicInteger(0);
        ExecutorService exec = Executors.newFixedThreadPool(3);
        List<Future<?>> futures = new ArrayList<>();
        for (int amount : amounts) {
            futures.add(exec.submit(() -> {
                total.addAndGet(amount);
                total.addAndGet(amount);
                return null;
            }));
        }
        for (Future<?> future : futures) {
            future.get();
        }
        System.out.println("total=" + total.get());
        System.out.println("tasks=" + amounts.size());
        exec.close();
    }
}`,
        explanation: "addAndGet is a single atomic read-modify-write, so no increment can be lost even though three workers race. The fixed task set and future collection make 120 the only possible total."
      },
      support: {
        simpler: "AtomicInteger.addAndGet does in one indivisible step what synchronized does under a lock.",
        example: `total.addAndGet(amount);`,
        steps: "1. Submit one task per amount, adding twice.\n2. get() every future.\n3. Print total=120 and tasks=3."
      },
      check: {
        exactOutput: "total=120\ntasks=3",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /new\s+AtomicInteger\s*\(\s*0\s*\)/, message: "Share one AtomicInteger starting at 0." },
          { pattern: /addAndGet\s*\(\s*amount\s*\)/, message: "Add atomically with total.addAndGet(amount)." },
          { pattern: /future\.get\s*\(\s*\)/, message: "Collect every task before reading the total." }
        ],
        sourceForbids: [],
        failure: "total=120 and tasks=3, exactly as shown."
      },
      explanation: "For a single counter, an atomic type replaces manual locking with hardware-supported indivisible updates - same fixed total, less ceremony."
    }),
    debug("debug-volatile", "Fix the volatile counter that still lost increments", {
      prompt: "Two tasks each increment a shared counter 1000 times, so the total should be 2000. The counter is declared volatile, yet totals below 2000 appear - increments are lost. Fix the counter so every increment lands, keeping the two-task structure.",
      instructions: [
        "Name what volatile guarantees (others see fresh writes) and what it cannot fix (the read-add-write inside ++).",
        "Replace the plain int and its ++ with an AtomicInteger and incrementAndGet(), or guard with synchronized.",
        "Collect both futures before printing total=...; the expected total is exactly 2000."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class CountBug {
    static class Counter {
        private volatile int value = 0; // bug: volatile publishes, but ++ is still three racy steps

        void increment() {
            value++;
        }

        int value() {
            return value;
        }
    }

    public static void main(String[] args) throws Exception {
        Counter counter = new Counter();
        ExecutorService exec = Executors.newFixedThreadPool(2);
        List<Future<?>> futures = new ArrayList<>();
        for (int t = 0; t < 2; t++) {
            futures.add(exec.submit(() -> {
                for (int i = 0; i < 1000; i++) {
                    counter.increment();
                }
                return null;
            }));
        }
        for (Future<?> future : futures) {
            future.get();
        }
        System.out.println("total=" + counter.value());
        exec.close();
    }
}`,
      expectedOutput: "total=2000",
      expectedBehaviour: "Both tasks' 1000 increments land: the total is exactly 2000 on every run.",
      hints: [
        "Volatile fixes stale reads; it cannot fuse read-add-write into one step.",
        "AtomicInteger.incrementAndGet() is the fused single-variable operation.",
        "The task structure and counts stay the same - only the counter changes."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

public class CountBug {
    static class Counter {
        private final AtomicInteger value = new AtomicInteger(0);

        void increment() {
            value.incrementAndGet();
        }

        int value() {
            return value.get();
        }
    }

    public static void main(String[] args) throws Exception {
        Counter counter = new Counter();
        ExecutorService exec = Executors.newFixedThreadPool(2);
        List<Future<?>> futures = new ArrayList<>();
        for (int t = 0; t < 2; t++) {
            futures.add(exec.submit(() -> {
                for (int i = 0; i < 1000; i++) {
                    counter.increment();
                }
                return null;
            }));
        }
        for (Future<?> future : futures) {
            future.get();
        }
        System.out.println("total=" + counter.value());
        exec.close();
    }
}`,
        explanation: "volatile guaranteed that each thread saw fresh writes, but ++ still decomposed into read-add-write raced by the other worker, losing updates. AtomicInteger.incrementAndGet fuses the operation, so 2 x 1000 increments always total 2000."
      },
      support: {
        simpler: "volatile = seen promptly. Atomic = counted correctly. You needed counted.",
        example: `value.incrementAndGet();`,
        steps: "1. Swap the volatile int for an AtomicInteger.\n2. increment() calls incrementAndGet().\n3. Read the total after both futures complete: 2000."
      },
      check: {
        exactOutput: "total=2000",
        sourceRequires: [
          { pattern: /new\s+AtomicInteger\s*\(\s*0\s*\)/, message: "Hold the count in an AtomicInteger." },
          { pattern: /incrementAndGet\s*\(\s*\)/, message: "Increment atomically with incrementAndGet()." }
        ],
        sourceForbids: [
          { pattern: /volatile\s+int\s+value/, message: "The volatile int is the bug - visibility alone cannot make ++ atomic." }
        ],
        failure: "total=2000 exactly, from an atomic counter - no lost increments."
      },
      explanation: "Match the guarantee to the failure: staleness needs volatile, lost updates need atomicity or a lock. This bug was always lost updates."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Expecting \`volatile\` to make \`count++\` safe; visibility is not atomicity, and increments still race.
- Reading a shared total before joining the tasks that update it, then asserting on a mid-flight value.
- Guarding only the write while leaving a compound invariant (check-then-act across two fields) unguarded.
- Synchronizing on unrelated objects, so two 'guarded' paths actually take different locks.

**Summary**

- \`value++\` is read-add-write: without a guard, concurrent increments collide and updates are lost.
- \`volatile\` publishes writes so other threads see them; it does not fuse operations.
- \`synchronized\` methods/blocks give mutual exclusion plus happens-before visibility for multi-step invariants.
- \`AtomicInteger\` gives indivisible single-variable updates without explicit locks.
- Join every task (\`Future.get()\`) before reading shared state for a result.
`),
    choice("review", "Lesson review", {
      prompt: "A shared counter is declared volatile, but concurrent increments still lose updates. Why?",
      options: [
        { value: "atomicity", label: "volatile ensures visibility of writes, but ++ is a non-atomic read-add-write that still races", feedback: "Correct - everyone sees the latest value, yet two threads can read the same latest value and both write +1." },
        { value: "pool", label: "Thread pools always lose increments", feedback: "Pools are fine; the unguarded compound operation is the problem, pool or not." },
        { value: "get", label: "future.get() resets the counter", feedback: "get() only waits for the task result; it does not touch shared state." },
        { value: "cache", label: "volatile is ignored on multi-core machines", feedback: "The opposite: volatile exists precisely to defeat stale per-core caches - it just does not add atomicity." }
      ],
      correct: "atomicity",
      explanation: "volatile and atomicity solve different problems. A counter undergoing ++ needs the operation fused - AtomicInteger or synchronized - not merely published."
    })
  ],
  commonMistakes: [
    { mistake: "volatile relied on for atomic increment", fix: "Use AtomicInteger.incrementAndGet/addAndGet, or a synchronized method, for read-modify-write." },
    { mistake: "Reading shared state before tasks finish", fix: "Collect all futures first; the get() calls create the happens-before edge to the final reads." },
    { mistake: "Guarding one field of a multi-field invariant", fix: "Synchronize the whole compound operation under one lock." },
    { mistake: "Assuming synchronized on different objects excludes", fix: "Contended code must lock on the same monitor instance." }
  ],
  summary: [
    "Increment is read-add-write and races without a guard: lost updates result.",
    "volatile publishes writes (visibility) but never makes compound operations atomic.",
    "synchronized guards multi-step invariants; AtomicInteger guards single-variable updates.",
    "Join tasks with Future.get() before reading any shared total."
  ]
};