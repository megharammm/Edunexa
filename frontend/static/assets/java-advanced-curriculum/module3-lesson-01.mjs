// Java Advanced - Module 3, Lesson 1: Threads and Executors
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// passes its security review and the owner approves exposing it.
// Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Threads and Executors",
  minutes: 35,
  objectives: [
    "Submit work as tasks to a fixed thread pool instead of starting a raw Thread per job.",
    "Use Callable tasks and Future.get to collect results in submission order, regardless of completion order.",
    "Close an ExecutorService so its worker threads do not keep the program alive.",
    "Diagnose output that prints in completion order because tasks print for themselves."
  ],
  prerequisites: [
    "Java Advanced Module 1: lambdas and the Stream API.",
    "Java Advanced Module 2: choosing collections and deterministic ordering."
  ],
  steps: [
    read("hook", "Tasks go to a pool, not to a new Thread each time", `
A \`Thread\` is an operating-system resource with real creation cost, and a program that starts one per small job pays that cost thousands of times while gaining no control over how many run at once. The professional replacement is to describe the work as a task and hand it to an **executor**:

\`\`\`java
ExecutorService exec = Executors.newFixedThreadPool(2);
exec.submit(() -> System.out.println("hi"));
exec.close();
\`\`\`

The pool owns a fixed number of worker threads, queues the tasks you submit, and reuses its threads. You decide the concurrency level in one place (\`newFixedThreadPool(2)\`), which is also the back-pressure knob: a queue that grows without bound is a design smell you can see.

Submitting with \`submit\` and a \`Runnable\` is fire-and-forget. When the work computes a value, submit a \`Callable\` instead and keep the returned \`Future\` - that handle is how the main thread eventually collects answers in the order it chooses, which the next section shows.
`),
    read("futures", "Future.get: collect in the order you choose", `
Concurrency makes completion order unknowable: of three tasks started together, any may finish first. \`Future.get()\` is the tool that turns that chaos back into a sequence:

\`\`\`java
List<Future<String>> futures = new ArrayList<>();
for (String word : words) {
    futures.add(exec.submit(() -> word.toUpperCase()));
}
for (Future<String> future : futures) {
    System.out.println(future.get());   // submission order, every run
}
\`\`\`

Two facts do the heavy lifting. First, \`get()\` **blocks** until that task's result exists, so reading the futures back in submission order prints submission order even though the tasks finished whenever they finished. Second, the result (or a thrown exception, wrapped in \`ExecutionException\`) travels through the \`Future\`, so the main thread - not the workers - owns printing and error handling.

Notice what is absent: no sleeping to "give tasks time", no shared result list being appended from many threads. The workers compute; the main thread collects, in order, after each \`get()\` hands it a safely published value.
`),
    read("lifecycle", "Pool lifecycle: close what you opened", `
An \`ExecutorService\` keeps its worker threads alive until it is shut down. A program that submits work and walks away can therefore hang at exit with nothing left to print - the pool is waiting for work that will never come:

\`\`\`java
try (ExecutorService exec = Executors.newFixedThreadPool(2)) {
    // submit and collect here
}   // close() waits for submitted tasks to finish, then stops the workers
\`\`\`

\`close()\` (Java 19 and later; these lessons target Java 21) is the try-with-resources friendly form of \`shutdown()\`: it refuses new submissions, lets queued and running tasks complete, and terminates the workers. Place the \`get()\` calls **inside** the try block; place nothing that depends on results after the block except the already-collected values.

The rule for this whole module: every pool is created in the lesson code with a fixed size, every task count is fixed, and every result is collected through \`Future.get()\` before anything is printed. That combination is what makes concurrent output reproducible enough to put in an expected-output box at all.
`),
    code("guided-uppercase", "Guided: uppercase words through a fixed pool", {
      prompt: "Use a fixed pool of 2 threads to uppercase ada, bo and cy. Collect the futures in submission order and print the results on three lines. Do not change the words.",
      instructions: [
        "Create the pool with Executors.newFixedThreadPool(2) inside a try-with-resources block, or close it yourself.",
        "Submit one Callable per word that returns word.toUpperCase(), and store each Future in a list.",
        "Call get() on the futures in list order and print each result from the main thread."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class TaskDemo {
    public static void main(String[] args) throws Exception {
        List<String> words = List.of("ada", "bo", "cy");
        ExecutorService exec = Executors.newFixedThreadPool(2);
        // 1) Submit one Callable per word; keep the Futures in a list.
        // 2) Print future.get() for each future, in list order.
        // 3) Close the pool.
    }
}`,
      expectedOutput: "ADA\nBO\nCY",
      expectedBehaviour: "The three uppercase words print in submission order on every run, because the main thread collects the futures in that order.",
      hints: [
        "Callable<String> task = () -> word.toUpperCase(); then futures.add(exec.submit(task));",
        "The loop variable word is safe to capture: each iteration gets its own value.",
        "Print only in the main thread; the workers just return strings."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class TaskDemo {
    public static void main(String[] args) throws Exception {
        List<String> words = List.of("ada", "bo", "cy");
        ExecutorService exec = Executors.newFixedThreadPool(2);
        List<Future<String>> futures = new ArrayList<>();
        for (String word : words) {
            futures.add(exec.submit(() -> word.toUpperCase()));
        }
        for (Future<String> future : futures) {
            System.out.println(future.get());
        }
        exec.close();
    }
}`,
        explanation: "Submission order is preserved by collecting futures in list order: each get() waits for its own task, so the print order is the submission order even though the two workers may finish tasks in either order."
      },
      support: {
        simpler: "Workers return values through Futures. The main thread prints them in order.",
        example: `futures.add(exec.submit(() -> word.toUpperCase()));
System.out.println(future.get());`,
        steps: "1. Create the fixed pool of 2.\n2. Submit one uppercase Callable per word and keep the futures.\n3. Print future.get() in list order, then close the pool."
      },
      check: {
        exactOutput: "ADA\nBO\nCY",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /newFixedThreadPool\s*\(\s*2\s*\)/, message: "Create a fixed pool of 2: Executors.newFixedThreadPool(2)." },
          { pattern: /exec\.submit\s*\(/, message: "Submit each task with exec.submit(...)." },
          { pattern: /future\.get\s*\(\s*\)/, message: "Collect each result with future.get() in submission order." }
        ],
        sourceForbids: [],
        failure: "ADA, BO and CY must print in that order on three lines, every run."
      },
      explanation: "A fixed pool plus futures collected in submission order makes concurrent work produce sequential, reproducible output."
    }),
    code("independent-squares", "Independent: squares summed through futures", {
      prompt: "Using a fixed pool of 2, compute the squares of 1, 2, 3 and 4 as Callable tasks. Print the collected squares list, then their sum.",
      instructions: [
        "Submit one Callable<Integer> per number that returns n * n, keeping futures in a list.",
        "Collect the results with get() in submission order into an ArrayList<Integer> and add them to a running sum.",
        "Print squares=... and sum=... exactly as shown, then close the pool."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class SquareDemo {
    public static void main(String[] args) throws Exception {
        List<Integer> numbers = List.of(1, 2, 3, 4);
        ExecutorService exec = Executors.newFixedThreadPool(2);
        // 1) Submit n * n callables; keep the futures.
        // 2) Collect get() results in order; accumulate the sum.
        // 3) Print squares and sum, then close the pool.
    }
}`,
      expectedOutput: "squares=[1, 4, 9, 16]\nsum=30",
      expectedBehaviour: "The collected list is [1, 4, 9, 16] in input order and the sum is 30, identical on every run.",
      hints: [
        "futures.add(exec.submit(() -> n * n)) inside the loop over numbers.",
        "Collect into an ArrayList so the list prints in submission order.",
        "Add each collected value to sum as you call get()."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class SquareDemo {
    public static void main(String[] args) throws Exception {
        List<Integer> numbers = List.of(1, 2, 3, 4);
        ExecutorService exec = Executors.newFixedThreadPool(2);
        List<Future<Integer>> futures = new ArrayList<>();
        for (int n : numbers) {
            futures.add(exec.submit(() -> n * n));
        }
        List<Integer> squares = new ArrayList<>();
        int sum = 0;
        for (Future<Integer> future : futures) {
            int square = future.get();
            squares.add(square);
            sum += square;
        }
        System.out.println("squares=" + squares);
        System.out.println("sum=" + sum);
        exec.close();
    }
}`,
        explanation: "The workers compute squares in parallel, but the futures list fixes the collection order, so squares and sum are deterministic aggregates of fixed inputs."
      },
      support: {
        simpler: "Submit value tasks, collect them in order, aggregate on the main thread.",
        example: `futures.add(exec.submit(() -> n * n));`,
        steps: "1. Submit one n*n task per number.\n2. get() each future in order; collect and sum.\n3. Print both lines, then close."
      },
      check: {
        exactOutput: "squares=[1, 4, 9, 16]\nsum=30",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /newFixedThreadPool\s*\(\s*2\s*\)/, message: "Use a fixed pool of 2 workers." },
          { pattern: /submit\s*\(\s*\(\)\s*->\s*n\s*\*\s*n\s*\)/, message: "Submit the square task: exec.submit(() -> n * n)." },
          { pattern: /future\.get\s*\(\s*\)/, message: "Collect results with future.get() in submission order." }
        ],
        sourceForbids: [],
        failure: "squares=[1, 4, 9, 16] then sum=30, exactly as shown."
      },
      explanation: "Parallel computation with ordered collection: the sum cannot depend on scheduling because every fixed input contributes exactly once."
    }),
    debug("debug-order", "Fix the labels that printed in finishing order", {
      prompt: "This program should print label=ada, label=bo, label=cy in that order. Instead each task prints for itself, so the lines come out in whatever order the workers finish. Fix it so the tasks return values and the main thread prints them in submission order.",
      instructions: [
        "Find who prints in the starter code, and move that printing to the main thread.",
        "Change each submitted task from a printing Runnable to a Callable that returns \"label=\" + label.",
        "Collect the futures with get() in submission order, and print only there."
      ],
      starterCode: `import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class OrderBug {
    public static void main(String[] args) throws Exception {
        List<String> labels = List.of("ada", "bo", "cy");
        ExecutorService exec = Executors.newFixedThreadPool(3);
        for (String label : labels) {
            exec.submit(() -> {
                System.out.println("label=" + label); // bug: workers print when they finish
                return null;
            });
        }
        exec.close();
    }
}`,
      expectedOutput: "label=ada\nlabel=bo\nlabel=cy",
      expectedBehaviour: "The main thread prints the three labels in submission order from the collected future results.",
      hints: [
        "A task that returns its string instead of printing it gives the main thread the ordering decision.",
        "Keep every Future in a list, then print from future.get() in list order.",
        "Completion order becomes irrelevant once printing happens after collection."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class OrderBug {
    public static void main(String[] args) throws Exception {
        List<String> labels = List.of("ada", "bo", "cy");
        ExecutorService exec = Executors.newFixedThreadPool(3);
        List<Future<String>> futures = new ArrayList<>();
        for (String label : labels) {
            futures.add(exec.submit(() -> "label=" + label));
        }
        for (Future<String> future : futures) {
            System.out.println(future.get());
        }
        exec.close();
    }
}`,
        explanation: "The bug was letting workers own the output order: each print happened at completion time, which scheduling decides. Returning the string through the Future and printing in submission order after get() makes the order a property of the code, not of the scheduler."
      },
      support: {
        simpler: "Workers compute and return. One thread prints, in order.",
        example: `futures.add(exec.submit(() -> "label=" + label));`,
        steps: "1. Make each task return its label string.\n2. Keep the futures and get() them in order.\n3. Print in the main thread only."
      },
      check: {
        exactOutput: "label=ada\nlabel=bo\nlabel=cy",
        sourceRequires: [
          { pattern: /submit\s*\(\s*\(\)\s*->\s*"label=" \+ label\s*\)/, message: "Submit a value-returning task: exec.submit(() -> \"label=\" + label)." },
          { pattern: /future\.get\s*\(\s*\)/, message: "Collect and print via future.get() in submission order." }
        ],
        sourceForbids: [
          { pattern: /System\.out\.println\(\\"label=/, message: "Workers must not print the label themselves; the main thread prints after get()." }
        ],
        failure: "label=ada, label=bo, label=cy in exactly that order, printed by the main thread."
      },
      explanation: "Never let completion order reach the console: collect results first, then print in the order you chose."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Printing from inside worker tasks and shipping completion order as if it were program order.
- Starting a raw \`Thread\` per job instead of a fixed pool with a chosen concurrency level.
- Forgetting to close the executor, leaving worker threads alive at exit.
- Sleeping in the main thread to 'wait for tasks' instead of collecting \`Future.get()\`.

**Summary**

- Describe work as tasks; a fixed pool owns the threads and the queue.
- \`Callable\` plus \`Future.get()\` collected in submission order gives deterministic, reproducible output.
- The main thread owns ordering, aggregation and printing; workers return values.
- Always close the pool, and only after its results have been collected.
`),
    choice("review", "Lesson review", {
      prompt: "Three pool tasks compute values in parallel. Which program prints all three values in submission order on every run?",
      options: [
        { value: "collect", label: "Keep each Future, call get() in submission order, print in the main thread", feedback: "Correct - get() in list order makes print order match submission order, whatever the completion order was." },
        { value: "selfprint", label: "Each task prints its own value when it finishes", feedback: "That prints completion order, which the scheduler - not your code - decides." },
        { value: "sleep", label: "Sleep in main until the tasks have 'had time', then read a shared list", feedback: "Sleeping is not synchronization: tasks may still be queued, and a shared ArrayList is not safe to append concurrently." },
        { value: "bigpool", label: "Use a pool as large as the task count so all tasks start at once", feedback: "Starting together does not order finishing; parallel tasks still complete in an unspecified order." }
      ],
      correct: "collect",
      explanation: "Order is restored at collection time: futures retrieved in submission order, printed by one thread - deterministic output from concurrent work."
    })
  ],
  commonMistakes: [
    { mistake: "Workers printing their own results", fix: "Return values through Futures and print in the main thread after get() in submission order." },
    { mistake: "Raw Thread per task", fix: "Submit tasks to a fixed thread pool whose size you choose deliberately." },
    { mistake: "Pool never closed", fix: "Call close() (or try-with-resources) after collecting results so workers terminate." },
    { mistake: "Thread.sleep used as synchronization", fix: "Block on Future.get() (or a latch) - a real happens-before edge, not a hope." }
  ],
  summary: [
    "Fixed pools run submitted tasks on reused worker threads.",
    "Future.get() in submission order makes output order deterministic.",
    "Workers return values; the main thread collects, aggregates and prints.",
    "Close every executor after its results are collected."
  ]
};