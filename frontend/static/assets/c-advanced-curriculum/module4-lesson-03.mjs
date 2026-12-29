// C Advanced - Module 4, Lesson 3: Testing Concurrent Code
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved C runner. Content targets C17.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Testing Concurrent Code",
  minutes: 35,
  objectives: [
    "Test an algorithm by injecting a deterministic callback instead of relying on real threads.",
    "Write a small harness that runs the same work twice and compares exact outputs.",
    "Separate the atomic counter, the state update and the printed report.",
    "Diagnose a test that reads a shared counter without joining or completing the workers."
  ],
  prerequisites: [
    "C Advanced Module 3: function pointer dispatch and callback contracts.",
    "C Advanced Module 4 Lessons 1-2: UB awareness and deterministic measurement."
  ],
  steps: [
    read("hook", "The test is the seam, not the scheduler", `
C Advanced concurrency testing is not a C concurrency course; the runner remains disabled. The test habit that transfers from every language is simpler: **inject the unit of work, run it on a deterministic seam, and assert the same output twice**.

The production seam may be a function pointer or a callback table that dispatches real work. The test seam is an inline callback that records the call and updates only the test state. If the test must read a shared result, it waits for all work to finish - a \`join\` in one language, a future in Java, a worker table in C - before the assertion."
`),
    read("model", "A test has a driver and an oracle", `
The smallest concurrency test has two halves:

- **Driver**: runs the worker function N times, feeding the exact same input.",
- **Oracle**: knows the expected result - it does not derive by the same bug the code is supposed to test.

A callback seam makes that shape visible:

\`\`\`c
typedef int (*worker_fn)(int);

static int run_twice(worker_fn worker, int input) {
    int first = worker(input);
    int second = worker(input);
    return first + second;
}
\`\`\`

The test injects \`worker\` that returns 7 and asserts 14. It never guesses from a thread: the callback table decides whether the job is inline or parallel, but the test itself is deterministic. That is the same divide as the production pool and the inline executor seam in higher-level languages."
`),
    read("apply", "A shared counter is not a test result", `
Shared state is a tricky bug source. A worker may increment a local copy, a different thread or callback may update a global, and the test prints the global before all work is done. The fix is to **separate**:

1. Work returns a value - no printing.",
2. The aggregator merges values in submission order.",
3. The test reads the aggregate only after the run returns.

The debug step is exactly this: a callback increments a shared counter but the test prints the counter's initial value. Move the assertion after the work has been driven and after the callback has returned - two lifetime boundaries that a flaky test forgets.
`),
    code("guided-injected-worker", "Guided practice: test a callback twice", {
      prompt: "Implement run_twice and the fixed worker test callback so the harness prints first=7, second=7, sum=14.",
      instructions: [
        "worker is a function pointer taking int and returning int.",
        "run_twice calls worker(input) exactly twice and returns the sum.",
        "The fixed callback returns 7 for every input."
      ],
      starterCode: `#include <stdio.h>

typedef int (*worker_fn)(int);

static int fixed_worker(int input) {
    (void) input;
    return 7;
}

static int run_twice(worker_fn worker, int input) {
    /* TODO: call exactly twice and sum the results */
    return 0;
}

int main(void) {
    printf("first=%d\\n", fixed_worker(1));
    printf("second=%d\\n", fixed_worker(1));
    printf("sum=%d\\n", run_twice(fixed_worker, 1));
    return 0;
}`,
      expectedOutput: "first=7\nsecond=7\nsum=14",
      hints: [
        "The sum is worker(input) + worker(input).",
        "No worker should print - the harness owns the report.",
        "The fixed callback ignores input and returns 7."
      ],
      solution: {
        code: `#include <stdio.h>

typedef int (*worker_fn)(int);

static int fixed_worker(int input) {
    (void) input;
    return 7;
}

static int run_twice(worker_fn worker, int input) {
    int first = worker(input);
    int second = worker(input);
    return first + second;
}

int main(void) {
    printf("first=%d\\n", fixed_worker(1));
    printf("second=%d\\n", fixed_worker(1));
    printf("sum=%d\\n", run_twice(fixed_worker, 1));
    return 0;
}`,
        explanation: "The callback is the only worker seam, and the harness calls it twice. The oracle is the fixed return 7, so sum 14 is the expected fact - no scheduler or timing is involved."
      },
      support: {
        simpler: "Store the first and second results, then return their sum.",
        example: "int first = worker(input); int second = worker(input);",
        steps: "1. Implement run_twice.\n2. Run.\n3. first=7, second=7, sum=14."
      },
      check: {
        exactOutput: "first=7\nsecond=7\nsum=14",
        sourceRequires: [
          { pattern: /typedef int \(\*worker_fn\)/, message: "Keep the callback contract in a typedef." },
          { pattern: /worker\(input\)/, message: "Call the injected worker exactly twice." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The report must print first=7, second=7, sum=14."
      },
      explanation: "Injection makes a test deterministic: fixed input, fixed callback, fixed report - the only variables are the values the harness knows."
    }),
    code("independent-compare-twice", "Independent practice: compare a result with a second run", {
      prompt: "Implement run_repeated with a 3-run callback and assert in main that both runs return the same result. Print stable=6, stable=6, matched=1.",
      instructions: [
        "run_repeated calls the callback three times and sums the 2, 2, 2 results.",
        "main calls run_repeated twice and compares the totals.",
        "Only print after both full runs have returned."
      ],
      starterCode: `#include <stdio.h>

typedef int (*worker_fn)(int);

static int stable_worker(int input) {
    return input * 2;
}

static int run_repeated(worker_fn worker, int input) {
    /* TODO: call three times and sum */
    return 0;
}

int main(void) {
    int first_run = run_repeated(stable_worker, 1);
    int second_run = run_repeated(stable_worker, 1);
    printf("stable=%d\\n", first_run);
    printf("stable=%d\\n", second_run);
    printf("matched=%d\\n", first_run == second_run);
    return 0;
}`,
      expectedOutput: "stable=6\nstable=6\nmatched=1",
      hints: [
        "stable_worker(1) = 2 on every call; three calls sum to 6.",
        "Run both totals before the first print - the test owns the report.",
        "A boolean printed with %d is 1 for true, 0 for false."
      ],
      solution: {
        code: `#include <stdio.h>

typedef int (*worker_fn)(int);

static int stable_worker(int input) {
    return input * 2;
}

static int run_repeated(worker_fn worker, int input) {
    int sum = 0;
    for (int i = 0; i < 3; ++i) {
        sum += worker(input);
    }
    return sum;
}

int main(void) {
    int first_run = run_repeated(stable_worker, 1);
    int second_run = run_repeated(stable_worker, 1);
    printf("stable=%d\\n", first_run);
    printf("stable=%d\\n", second_run);
    printf("matched=%d\\n", first_run == second_run);
    return 0;
}`,
        explanation: "Both totals are computed before the report - 6 and 6 - and the comparison in main returns 1, proving the same fixed worker produced the same result twice."
      },
      support: {
        simpler: "Loop exactly three times and add each callback result.",
        example: "sum += worker(input);",
        steps: "1. Implement run_repeated.\n2. Run twice.\n3. stable=6, stable=6, matched=1."
      },
      check: {
        exactOutput: "stable=6\nstable=6\nmatched=1",
        sourceRequires: [
          { pattern: /for \(int i = 0; i < 3/, message: "Run the callback exactly three times." },
          { pattern: /first_run == second_run/, message: "Compare both complete runs." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The report must print stable=6 twice and matched=1."
      },
      explanation: "The test does not reason from timing - it compares two complete, fixed aggregate results."
    }),
    debug("debug-assert-before-return", "Fix the assertion that sees a local before it finishes", {
      prompt: "This test asks the worker to run twice but prints the first-run total while the second call is still in a local copy. The callback total is 6, and the final program must print run=6 then run=6 then matched=1. Complete the harness so the assertion happens after both calls return.",
      instructions: [
        "run_twice currently adds only the first callback result - it never calls the worker for the second.",
        "Store first and second, return their sum.",
        "main already prints after the run function returns; keep that lifetime."
      ],
      starterCode: `#include <stdio.h>

typedef int (*worker_fn)(int);

static int fixed_worker(int input) {
    return input * 3;
}

static int run_twice(worker_fn worker, int input) {
    int only_first = worker(input);   /* BUG: the second call is missing */
    return only_first;
}

int main(void) {
    int first_run = run_twice(fixed_worker, 1);
    int second_run = run_twice(fixed_worker, 1);
    printf("run=%d\\n", first_run);
    printf("run=%d\\n", second_run);
    printf("matched=%d\\n", first_run == second_run);
    return 0;
}`,
      expectedOutput: "run=6\nrun=6\nmatched=1",
      hints: [
        "fixed_worker(1) = 3 - with two calls the result is 6.",
        "Store first and second before adding them.",
        "The print in main already comes after run_twice returns."
      ],
      solution: {
        code: `#include <stdio.h>

typedef int (*worker_fn)(int);

static int fixed_worker(int input) {
    return input * 3;
}

static int run_twice(worker_fn worker, int input) {
    int first = worker(input);
    int second = worker(input);
    return first + second;
}

int main(void) {
    int first_run = run_twice(fixed_worker, 1);
    int second_run = run_twice(fixed_worker, 1);
    printf("run=%d\\n", first_run);
    printf("run=%d\\n", second_run);
    printf("matched=%d\\n", first_run == second_run);
    return 0;
}`,
        explanation: "Both callback calls return before run_twice returns; main receives complete totals 6 and 6, and the match test happens after both runs - no intermediate local is asserted against." 
      },
      support: {
        simpler: "A return is the completion boundary - add first and second only after both calls finish.",
        example: "int first = worker(input); int second = worker(input);",
        steps: "1. Add the missing call.\n2. Return first + second.\n3. Run: run=6, run=6, matched=1."
      },
      check: {
        exactOutput: "run=6\nrun=6\nmatched=1",
        sourceRequires: [
          { pattern: /int second = worker\(input\)/, message: "Call the worker twice and store both results." }
        ],
        sourceForbids: [
          { pattern: /only_first/, message: "The single-call local is the bug - replace it." }
        ],
        failure: "The report must print run=6 twice and matched=1."
      },
      explanation: "A test sees the result only after the worker contract has finished - local state before a return is not an oracle."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Reading the shared result before all work has returned.",
- Printing inside the worker - the oracle never sees a complete result.",
- Trying to test scheduling instead of testing the fixed callback contract.

**Summary**
- Inject callbacks for deterministic work units.",
- Workers return values; the harness owns the oracle.",
- Run both complete experiments before comparing; no timing sleeps.",
- Shared state, if any, is read after the finish boundary."
  `),
    choice("review", "Lesson review", {
      prompt: "Why does run_twice return a sum instead of printing the two values?",
      options: [
        { value: "test-seam", label: "The harness owns the report and can compare the complete result with a fixed oracle.", feedback: "Correct - the worker returns values, the harness decides what evidence looks like." },
        { value: "speed", label: "Printing slows the callback.", feedback: "There is no real concurrency here; ownership of the report is the design reason." },
        { value: "linked", label: "The linker cannot handle callback output.", feedback: "Output ownership has nothing to do with linking." }
      ],
      correct: "test-seam",
      explanation: "A testable worker returns its result; the harness decides whether that result matches the oracle."
    })
  ],
  commonMistakes: [
    { mistake: "Asserting shared state before workers finish.", fix: "Read only after the run/return boundary completes." },
    { mistake: "Making the callback print and the harness guess.", fix: "Return values; the harness prints and compares." }
  ],
  summary: [
    "Injection removes scheduling from the test's inputs.",
    "Workers return values and the harness owns the oracle.",
    "Run the complete experiment, then compare the totals.",
    "Shared state is read only after the finish boundary."
  ]
};