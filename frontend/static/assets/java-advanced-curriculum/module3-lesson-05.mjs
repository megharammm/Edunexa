// Java Advanced - Module 3, Lesson 5: Module 3 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Module 3 Assessment",
  minutes: 40,
  objectives: [
    "Submit Callable work to a fixed pool and collect results with Future.get in submission order.",
    "Fan out independent labels with CompletableFuture and join them deterministically.",
    "Shut down every ExecutorService so worker threads do not keep the JVM alive.",
    "Diagnose a program that prints correct results but never exits."
  ],
  prerequisites: [
    "Java Advanced Module 3 Lessons 1-4: executors, synchronization, concurrent collections and CompletableFuture."
  ],
  steps: [
    read("hook", "The assessment: a deterministic concurrent pipeline", `
This assessment builds one small program that uses every Module 3 tool correctly: a **shipment tracker**. Hardcoded events carry a city and a crate count; three aggregation tasks run on a fixed pool; an independent labeling step fans out with \`CompletableFuture\`; the report prints in a fixed order.

The one rule the whole module kept coming back to: **never let completion order leak into the output**. Workers finish when they finish; a correct program collects results by submission order (or sorts) and prints from \`main\` after every task has been joined. If your report can come out two different ways on two runs, the bug is in the design, not the machine.
`),
    read("model", "The three tools, one table", `
| Need | Tool | Determinism rule |
|---|---|---|
| Run jobs on a pool | \`ExecutorService\` + \`Callable\` | collect with \`Future.get()\` in submission order |
| Aggregate from many tasks | \`ConcurrentHashMap.merge\` | sort entries before printing |
| Independent enrichment | \`CompletableFuture.supplyAsync\` | \`join()\` in a fixed order |

\`\`\`java
ExecutorService pool = Executors.newFixedThreadPool(3);
try {
    Future<Integer> future = pool.submit(() -> totalFor(events, "Chennai"));
    System.out.println(future.get());   // submission order, not completion order
} finally {
    pool.shutdown();                   // workers must not outlive the work
}
\`\`\`

\`shutdown()\` is part of correctness, not tidiness: a pool thread is a non-daemon thread, and the JVM waits for non-daemon threads before exiting. Forget it and a program that printed all its answers still sits there, alive and doing nothing.
`),
    read("apply", "Read the brief, then check the three traps", `
Brief: given six events across three cities, print one \`City:total\` line per city in the order Chennai, Delhi, Pune; then print a fixed-order region report via \`CompletableFuture\`. Totals: Chennai 40+15=55, Delhi 25+10=35, Pune 30+5=35.

Before you run anything, check the three traps this assessment grades:

- **Printing from inside a task.** The moment a worker prints, output order belongs to the scheduler. Workers return values; main prints.
- **Collecting by completion.** \`invokeAll\`/\`get()\` in list order keeps submission order; a completion service does not - know which one you are holding.
- **The pool that never dies.** Every code path you write this lesson ends in \`shutdown()\`.
`),
    code("guided-aggregate", "Guided practice: collect in submission order", {
      prompt: "Implement cratesFor and the collection loop so the report prints Chennai:55, Delhi:35 and Pune:35 - in that fixed order, from a fixed pool of three threads.",
      instructions: [
        "cratesFor sums the crates of the events belonging to the given city.",
        "Submit the three jobs in the fixed order Chennai, Delhi, Pune and collect each with Future.get before printing.",
        "shut the pool down in a finally block."
      ],
      starterCode: `import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class ShipmentAssessment {

    record Event(String city, int crates) {}

    static final List<Event> EVENTS = List.of(
        new Event("Chennai", 40), new Event("Delhi", 25),
        new Event("Chennai", 15), new Event("Pune", 30),
        new Event("Delhi", 10), new Event("Pune", 5));

    static int cratesFor(List<Event> events, String city) {
        // TODO: sum the crates of this city's events
        return 0;
    }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(3);
        try {
            List<String> cities = List.of("Chennai", "Delhi", "Pune");
            for (String city : cities) {
                // TODO: submit a job for this city and print City:total
            }
        } finally {
            pool.shutdown();
        }
    }
}`,
      expectedOutput: "Chennai:55\nDelhi:35\nPune:35",
      hints: [
        "One Callable per city: () -> cratesFor(EVENTS, city).",
        "pool.submit(job).get() inside the loop keeps submission order.",
        "Print inside main only - workers return numbers, they do not print."
      ],
      solution: {
        code: `import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class ShipmentAssessment {

    record Event(String city, int crates) {}

    static final List<Event> EVENTS = List.of(
        new Event("Chennai", 40), new Event("Delhi", 25),
        new Event("Chennai", 15), new Event("Pune", 30),
        new Event("Delhi", 10), new Event("Pune", 5));

    static int cratesFor(List<Event> events, String city) {
        int total = 0;
        for (Event event : events) {
            if (event.city().equals(city)) {
                total += event.crates();
            }
        }
        return total;
    }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(3);
        try {
            List<String> cities = List.of("Chennai", "Delhi", "Pune");
            for (String city : cities) {
                Callable<Integer> job = () -> cratesFor(EVENTS, city);
                Integer total = pool.submit(job).get();
                System.out.println(city + ":" + total);
            }
        } finally {
            pool.shutdown();
        }
    }
}`,
        explanation: "Each job is submitted in the fixed city order and collected immediately with get(), so the report order is the submission order no matter which worker finishes first."
      },
      support: {
        simpler: "Write cratesFor first and run it directly in main; only then add the pool.",
        example: "Integer total = pool.submit(() -> cratesFor(EVENTS, city)).get();",
        steps: "1. Implement cratesFor.\n2. Submit and get per city in the loop.\n3. Run: three lines, fixed order."
      },
      check: {
        exactOutput: "Chennai:55\nDelhi:35\nPune:35",
        sourceRequires: [
          { pattern: /pool\.submit/, message: "Submit each job to the pool." },
          { pattern: /\.get\(\)/, message: "Collect each result with Future.get before printing." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The report must print Chennai:55, Delhi:35, Pune:35 - always in that order."
      },
      explanation: "Collect-then-print in submission order is the smallest determinism rule that scales to every executor job."
    }),
    code("independent-fanout", "Independent practice: CompletableFuture labels", {
      prompt: "Complete the region report: fan out three supplyAsync jobs that return the fixed labels Chennai=South, Delhi=North and Pune=South, join them in that same order and print the three lines.",
      instructions: [
        "One CompletableFuture.supplyAsync per label, created in the fixed order.",
        "join() each future in that same order into a list, then print from main.",
        "No pool is needed here - supplyAsync uses the common pool; the program still exits because join completes."
      ],
      starterCode: `import java.util.List;
import java.util.concurrent.CompletableFuture;

public class RegionLabels {

    public static void main(String[] args) {
        // TODO: three supplyAsync jobs for Chennai=South, Delhi=North, Pune=South
        // TODO: join them in that order and print each line
    }
}`,
      expectedOutput: "Chennai=South\nDelhi=North\nPune=South",
      hints: [
        "supplyAsync(() -> \"Chennai=South\") is the whole job.",
        "join() blocks until the label is ready; call it in the fixed order.",
        "Printing happens after every join - main owns the output."
      ],
      solution: {
        code: `import java.util.List;
import java.util.concurrent.CompletableFuture;

public class RegionLabels {

    public static void main(String[] args) {
        CompletableFuture<String> chennai = CompletableFuture.supplyAsync(() -> "Chennai=South");
        CompletableFuture<String> delhi = CompletableFuture.supplyAsync(() -> "Delhi=North");
        CompletableFuture<String> pune = CompletableFuture.supplyAsync(() -> "Pune=South");
        List<String> report = List.of(chennai.join(), delhi.join(), pune.join());
        for (String line : report) {
            System.out.println(line);
        }
    }
}`,
        explanation: "The three jobs run concurrently on the common pool, but the report order comes from the order the joins are called - completion speed cannot reorder it."
      },
      support: {
        simpler: "supplyAsync returns a future of the value; join turns it back into the value.",
        example: "CompletableFuture<String> f = CompletableFuture.supplyAsync(() -> \"Delhi=North\");",
        steps: "1. Create the three futures in order.\n2. join() them into a list.\n3. Print the list."
      },
      check: {
        exactOutput: "Chennai=South\nDelhi=North\nPune=South",
        sourceRequires: [
          { pattern: /supplyAsync/, message: "Fan out with CompletableFuture.supplyAsync." },
          { pattern: /join\(\)/, message: "Collect each label with join before printing." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The three region lines must print in the fixed order Chennai, Delhi, Pune."
      },
      explanation: "CompletableFuture buys concurrency without owning an ExecutorService; join in a fixed order keeps the report deterministic."
    }),
    debug("debug-no-shutdown", "Fix the program that never exits", {
      prompt: "This tracker prints all three totals correctly - and then hangs forever. The pool is never shut down, so its non-daemon worker keeps the JVM alive. Add the shutdown so the program prints its report and exits.",
      instructions: [
        "Run the starter: three lines appear, then the program does not return.",
        "A pool thread is non-daemon; the JVM waits for it. shutdown() is the fix.",
        "Keep the results identical - only the lifetime is buggy."
      ],
      starterCode: `import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class HungTracker {

    static int total(String city) {
        int sum = 0;
        for (String event : List.of("Chennai:40", "Chennai:15", "Delhi:25")) {
            String[] parts = event.split(":");
            if (parts[0].equals(city)) {
                sum += Integer.parseInt(parts[1]);
            }
        }
        return sum;
    }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        System.out.println("Chennai:" + pool.submit(() -> total("Chennai")).get());
        System.out.println("Delhi:" + pool.submit(() -> total("Delhi")).get());
        // BUG: the pool is never shut down - the program never exits
    }
}`,
      expectedOutput: "Chennai:55\nDelhi:25",
      hints: [
        "The output is already correct - read what happens after the last line.",
        "pool.shutdown() lets existing tasks finish and releases the workers.",
        "A try/finally guarantees shutdown even if a task throws."
      ],
      solution: {
        code: `import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class HungTracker {

    static int total(String city) {
        int sum = 0;
        for (String event : List.of("Chennai:40", "Chennai:15", "Delhi:25")) {
            String[] parts = event.split(":");
            if (parts[0].equals(city)) {
                sum += Integer.parseInt(parts[1]);
            }
        }
        return sum;
    }

    public static void main(String[] args) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            System.out.println("Chennai:" + pool.submit(() -> total("Chennai")).get());
            System.out.println("Delhi:" + pool.submit(() -> total("Delhi")).get());
        } finally {
            pool.shutdown();
        }
    }
}`,
        explanation: "shutdown() in a finally block ends the workers' lifetime once the work is done, so the JVM can exit after the last line."
      },
      support: {
        simpler: "Every ExecutorService you create must be shut down on every path.",
        example: "try { ... } finally { pool.shutdown(); }",
        steps: "1. Wrap the submissions in try.\n2. Add finally { pool.shutdown(); }.\n3. Run: two lines, then the program exits."
      },
      check: {
        exactOutput: "Chennai:55\nDelhi:25",
        sourceRequires: [
          { pattern: /shutdown\(\)/, message: "Shut the pool down so the JVM can exit." }
        ],
        sourceForbids: [],
        failure: "The program must print Chennai:55 and Delhi:25 and then terminate."
      },
      explanation: "Correct output with a leaked pool is still a broken program: resource lifetime is part of concurrent correctness."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Printing from inside worker tasks - output order becomes scheduler luck.
- Collecting by completion instead of submission order.
- Forgetting shutdown(), leaving the JVM alive after the work is done.

**Summary**
- Fixed pool, fixed data, collect-then-print: that is deterministic concurrency.
- Future.get in submission order; join in a fixed order; sort shared maps before printing.
- A pool you create is a pool you must shut down.
`),
    choice("review", "Lesson review", {
      prompt: "A concurrent report printed its lines correctly but the program never exited. What is the most likely cause?",
      options: [
        { value: "pool-alive", label: "An ExecutorService was never shut down, so its non-daemon worker keeps the JVM alive.", feedback: "Correct - shutdown() is part of correctness." },
        { value: "future-get", label: "A Future.get() call is still waiting for a result.", feedback: "Then the lines would never all print; here they did." },
        { value: "join-order", label: "The joins were called in completion order.", feedback: "That changes line order, not program lifetime." }
      ],
      correct: "pool-alive",
      explanation: "Non-daemon pool threads outlive their usefulness until shutdown() - the classic never-exits bug."
    })
  ],
  commonMistakes: [
    { mistake: "Letting workers print results.", fix: "Workers return values; main prints after collecting." },
    { mistake: "Creating a pool without shutdown().", fix: "Wrap the work in try/finally with pool.shutdown()." }
  ],
  summary: [
    "Collect with Future.get in submission order for deterministic reports.",
    "CompletableFuture joins in a fixed order give concurrency without reordering output.",
    "shutdown() ends the workers' lifetime; skipping it leaves the JVM running.",
    "Completion order must never leak into program output."
  ]
};