// Java Advanced - Module 4, Lesson 3: Testing Concurrent Code
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Testing Concurrent Code",
  minutes: 30,
  objectives: [
    "Explain why tests must not depend on thread scheduling to pass.",
    "Inject the executor so production code runs on a pool and tests run inline.",
    "Write a counting executor that records what it was asked to run.",
    "Diagnose a flaky test that asserts before real threads have finished."
  ],
  prerequisites: [
    "Java Advanced Module 3 Lessons 1 and 4: executors and CompletableFuture.",
    "Java Basic Module 4 Lesson 2: the shape of a small honest test."
  ],
  steps: [
    read("hook", "A test that sometimes passes proves nothing", `
A concurrent test that passes nine runs out of ten is worse than no test: it manufactures the same false confidence as a checker that always prints PASS. The rule for testing concurrent code is the rule for all tests, made stricter - **same inputs, same assertions, every run.** Thread scheduling must never be an input.

Scheduling can still be *in* the code you test; it just cannot be in the *path the test exercises*. The tool for that is the same seam you already know from dependencies: production wires in a real pool, tests wire in something deterministic.
`),
    read("model", "The seam: inject the executor", `
Structure the pipeline around an \`Executor\` it receives instead of one it creates:

\`\`\`java
static void runAll(Executor executor, List<Runnable> jobs) {
    for (Runnable job : jobs) {
        executor.execute(job);
    }
}

// production: runAll(Executors.newFixedThreadPool(4), jobs);
// test:       runAll(Runnable::run, jobs);   // inline, deterministic
\`\`\`

\`Runnable::run\` is a method-reference executor that runs each job **on the calling thread, immediately**. The pipeline code is identical in both settings - the seam simply swaps the concurrency policy for the test. A second test double counts: a \`CountingExecutor\` wraps the real call and records how many jobs it was handed, which lets a test assert on *what was submitted*, not on what finished first.
`),
    read("apply", "What to assert, and what never to", `
Assert on things scheduling cannot reorder:

- **the log after joining** - with the inline executor, main does not continue until each job returns;
- **the submission count** - a counting executor records it before any thread starts;
- **deterministic aggregation** - same inputs, same output list.

Never assert on: completion order across real threads, timing windows ("assert after 50 ms"), or pool internals. If a pipeline must produce ordered output, test the *ordering rule* (collect by submission index) with the inline seam, then trust the rule under real threads because it is order-independent by construction. The debug step is the flaky test you will meet in every codebase that skips this lesson.
`),
    code("guided-inline-seam", "Guided practice: run jobs through the injected executor", {
      prompt: "Implement runAll so every job is executed by the injected executor. With the DIRECT seam the report must print executed=3 and then a, b, c in that fixed order.",
      instructions: [
        "runAll hands each job to the executor - it never calls job.run() itself.",
        "The DIRECT seam (Runnable::run) makes the pipeline inline and deterministic.",
        "Print the size of the log and its contents after runAll returns."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;

public class PipelineSeamDemo {

    static final Executor DIRECT = Runnable::run;

    static void runAll(Executor executor, List<Runnable> jobs) {
        // TODO: hand each job to the executor
    }

    public static void main(String[] args) {
        List<String> log = new ArrayList<>();
        List<Runnable> jobs = List.of(
            () -> log.add("a"),
            () -> log.add("b"),
            () -> log.add("c"));
        runAll(DIRECT, jobs);
        System.out.println("executed=" + log.size());
        for (String entry : log) {
            System.out.println(entry);
        }
    }
}`,
      expectedOutput: "executed=3\na\nb\nc",
      hints: [
        "executor.execute(job) is the whole method.",
        "With Runnable::run each job finishes before the next starts - order guaranteed.",
        "The log lines print only after runAll returns, so main sees the finished state."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;

public class PipelineSeamDemo {

    static final Executor DIRECT = Runnable::run;

    static void runAll(Executor executor, List<Runnable> jobs) {
        for (Runnable job : jobs) {
            executor.execute(job);
        }
    }

    public static void main(String[] args) {
        List<String> log = new ArrayList<>();
        List<Runnable> jobs = List.of(
            () -> log.add("a"),
            () -> log.add("b"),
            () -> log.add("c"));
        runAll(DIRECT, jobs);
        System.out.println("executed=" + log.size());
        for (String entry : log) {
            System.out.println(entry);
        }
    }
}`,
        explanation: "The pipeline only knows the Executor interface; the DIRECT seam runs each job inline, so executed=3 and the log order is the submission order on every run."
      },
      support: {
        simpler: "Write runAll as a loop with one call: executor.execute(job).",
        example: "for (Runnable job : jobs) { executor.execute(job); }",
        steps: "1. Implement runAll.\n2. Run.\n3. Compare executed=3, a, b, c."
      },
      check: {
        exactOutput: "executed=3\na\nb\nc",
        sourceRequires: [
          { pattern: /executor\.execute\(job\)/, message: "Hand each job to the injected executor." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The report must print executed=3 and then a, b, c in that order."
      },
      explanation: "Injecting the executor moves the concurrency decision to the caller; tests take the inline seam and become deterministic."
    }),
    code("independent-counting-executor", "Independent practice: a counting executor", {
      prompt: "Complete CountingExecutor so it records every job it is asked to run and still runs the job. The test must print submitted=3 and executed=3 - the submission count is observable even before any thread could run.",
      instructions: [
        "Increment the counter, then run the job - record first, execute after.",
        "The report prints submitted (the counter) and executed (the log size).",
        "Keep using the same jobs list; only the executor changes."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;

public class CountingSeamDemo {

    static final class CountingExecutor implements Executor {
        int submitted = 0;

        @Override
        public void execute(Runnable job) {
            // TODO: count the submission, then run the job
        }
    }

    public static void main(String[] args) {
        List<String> log = new ArrayList<>();
        CountingExecutor executor = new CountingExecutor();
        List<Runnable> jobs = List.of(
            () -> log.add("a"),
            () -> log.add("b"),
            () -> log.add("c"));
        for (Runnable job : jobs) {
            executor.execute(job);
        }
        System.out.println("submitted=" + executor.submitted);
        System.out.println("executed=" + log.size());
    }
}`,
      expectedOutput: "submitted=3\nexecuted=3",
      hints: [
        "The counter lives on the double; increment it inside execute.",
        "submitted++ then job.run() keeps the double honest.",
        "Two println lines: the counter, then the log size."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;

public class CountingSeamDemo {

    static final class CountingExecutor implements Executor {
        int submitted = 0;

        @Override
        public void execute(Runnable job) {
            submitted++;
            job.run();
        }
    }

    public static void main(String[] args) {
        List<String> log = new ArrayList<>();
        CountingExecutor executor = new CountingExecutor();
        List<Runnable> jobs = List.of(
            () -> log.add("a"),
            () -> log.add("b"),
            () -> log.add("c"));
        for (Runnable job : jobs) {
            executor.execute(job);
        }
        System.out.println("submitted=" + executor.submitted);
        System.out.println("executed=" + log.size());
    }
}`,
        explanation: "The double counts submissions before running anything, so the assertion reads a fact about the request, not a race about completion."
      },
      support: {
        simpler: "A test double is a small class that records what happened.",
        example: "submitted++;  job.run();",
        steps: "1. Implement execute.\n2. Run.\n3. Compare submitted=3, executed=3."
      },
      check: {
        exactOutput: "submitted=3\nexecuted=3",
        sourceRequires: [
          { pattern: /submitted\+\+/, message: "Count each submission." },
          { pattern: /job\.run\(\)/, message: "Still run the job after counting it." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The report must print submitted=3 and executed=3."
      },
      explanation: "Counting at submission time gives tests a scheduling-proof fact to assert on."
    }),
    debug("debug-flaky-test", "Fix the flaky test", {
      prompt: "This test hands jobs to a real cached pool and asserts immediately - sometimes it passes, sometimes lines are missing. Replace the real pool with the deterministic DIRECT seam so the assertion is scheduling-proof: executed=3, then a, b, c.",
      instructions: [
        "The bug is the policy the test wired in, not the pipeline logic.",
        "Swap the cached pool for the Runnable::run seam.",
        "The assertions must hold on every single run."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;

public class FlakyTestDemo {

    static void runAll(Executor executor, List<Runnable> jobs) {
        for (Runnable job : jobs) {
            executor.execute(job);
        }
    }

    public static void main(String[] args) {
        List<String> log = new ArrayList<>();
        List<Runnable> jobs = List.of(
            () -> log.add("a"),
            () -> log.add("b"),
            () -> log.add("c"));
        runAll(Executors.newCachedThreadPool(), jobs);   // BUG: real threads, no waiting, flaky assert
        System.out.println("executed=" + log.size());
        for (String entry : log) {
            System.out.println(entry);
        }
    }
}`,
      expectedOutput: "executed=3\na\nb\nc",
      hints: [
        "The test asserts before the pool's threads have (maybe) finished.",
        "Runnable::run runs each job before execute returns - no waiting needed.",
        "A test must never win by luck; wire the seam, not a race."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;

public class FlakyTestDemo {

    static void runAll(Executor executor, List<Runnable> jobs) {
        for (Runnable job : jobs) {
            executor.execute(job);
        }
    }

    public static void main(String[] args) {
        List<String> log = new ArrayList<>();
        List<Runnable> jobs = List.of(
            () -> log.add("a"),
            () -> log.add("b"),
            () -> log.add("c"));
        runAll(Runnable::run, jobs);
        System.out.println("executed=" + log.size());
        for (String entry : log) {
            System.out.println(entry);
        }
    }
}`,
        explanation: "The inline seam makes every execute call finish before the next begins, so the assertion after runAll sees the completed log - on every run, forever."
      },
      support: {
        simpler: "Tests want determinism; production wants throughput. The seam gives each its own.",
        example: "runAll(Runnable::run, jobs);",
        steps: "1. Replace the cached pool with Runnable::run.\n2. Run several times.\n3. executed=3, a, b, c - every time."
      },
      check: {
        exactOutput: "executed=3\na\nb\nc",
        sourceRequires: [
          { pattern: /Runnable::run/, message: "Wire the deterministic inline seam into the test." }
        ],
        sourceForbids: [
          { pattern: /newCachedThreadPool/, message: "Remove the real pool from the test path." }
        ],
        failure: "The test must print executed=3, a, b, c on every run."
      },
      explanation: "Flakiness is a wiring bug: give production the pool and the test the seam."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Asserting after handing work to real threads without waiting.
- Sleeping in a test and hoping the schedule cooperates.
- Letting completion order into assertions.

**Summary**
- Same inputs, same assertions, every run - scheduling is not an input.
- Inject the executor: pools for production, Runnable::run for tests.
- Doubles can record submissions, giving the test a scheduling-proof fact.
`),
    choice("review", "Lesson review", {
      prompt: "A test passes most runs but fails randomly. What is the first thing to check?",
      options: [
        { value: "wiring", label: "Whether the test wires real threads where it should wire a deterministic seam.", feedback: "Correct - flakiness is usually policy wired into the wrong path." },
        { value: "retry", label: "Whether the CI should re-run the test until it passes.", feedback: "Retries hide the bug and normalize the flakiness." },
        { value: "sleep", label: "Whether the assertions need a longer sleep before checking.", feedback: "Sleeps make tests slower and the race rarer, never absent." }
      ],
      correct: "wiring",
      explanation: "Determinism is a wiring decision: the seam decides whether scheduling can touch the assertions."
    })
  ],
  commonMistakes: [
    { mistake: "Handing test jobs to real threads and asserting immediately.", fix: "Use the injected inline seam for the test path." },
    { mistake: "Fighting flakiness with sleeps and retries.", fix: "Remove scheduling from the test's inputs." }
  ],
  summary: [
    "A flaky test proves nothing; determinism is non-negotiable.",
    "Inject the executor - production gets a pool, tests get Runnable::run.",
    "Counting doubles assert on submissions, which scheduling cannot reorder.",
    "Assert on joined results, never on completion order."
  ]
};