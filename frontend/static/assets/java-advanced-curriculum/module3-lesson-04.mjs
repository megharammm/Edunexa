// Java Advanced - Module 3, Lesson 4: Asynchronous Patterns
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// passes its security review and the owner approves exposing it.
// Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Asynchronous Patterns",
  minutes: 40,
  objectives: [
    "Build pipelines with CompletableFuture.supplyAsync, thenApply and thenCombine instead of nested callbacks.",
    "Fan out independent work as a list of futures and join them in input order for deterministic results.",
    "Keep the original future and the transformed future straight when chaining stages.",
    "Diagnose a discarded thenApply result that silently leaves the pre-transform value in place."
  ],
  prerequisites: [
    "Java Advanced Module 3 Lessons 1-3: executors, futures and concurrent collections.",
    "Java Advanced Module 1: lambdas, method references and the Stream API."
  ],
  steps: [
    read("pipeline", "Stages: supply, transform, combine", `
Escaping callback pyramids is the point of \`CompletableFuture\`: each stage returns a **new** future, and you wire stages together instead of nesting them. The three verbs cover most pipelines:

\`\`\`java
CompletableFuture<Integer> base = CompletableFuture.supplyAsync(() -> 21, exec);
CompletableFuture<Integer> doubled = base.thenApply(x -> x * 2);
int answer = doubled.join();   // 42, at the boundary where a value is needed
\`\`\`

- \`supplyAsync(supplier, exec)\` starts a stage that computes a value on the given executor.
- \`thenApply(fn)\` transforms the previous stage's result into the next stage's input.
- \`thenCombine(other, fn)\` merges two independent stages with a combining function - the fan-in shape for "price plus shipping".

Two disciplines keep this readable. First, **name every stage**: \`base\`, \`doubled\`, \`total\` - a discarded stage result is invisible in a long fluent chain. Second, **join only at the boundary**: \`join()\` (or \`get()\`) waits for that stage; calling it mid-pipeline in the same thread would block the very work you parallelised. Until the final join, stages merely describe a computation graph.
`),
    read("fanout", "Fan-out, fan-in: a list of futures, joined in order", `
Independent items want independent stages. The fan-out/fan-in pattern collects one future per item, then joins them **in input order** - the asynchronous version of Lesson 1's future list:

\`\`\`java
List<CompletableFuture<Integer>> stages = new ArrayList<>();
for (int n : numbers) {
    stages.add(CompletableFuture.supplyAsync(() -> n * n, exec));
}
List<Integer> squares = stages.stream()
        .map(CompletableFuture::join)     // input order, not completion order
        .toList();
\`\`\`

\`join()\` on each stage in list order reproduces the input sequence no matter which stage finished first, and \`join\` throws the stage's exception directly instead of wrapping it as \`get()\` does in \`ExecutionException\` - handy at a boundary, but know which exception type your handler catches. \`CompletableFuture.allOf(stages...).join()\` is the equivalent "wait for all" when you want a single completion signal before joining the individual stages.

Determinism rule, unchanged from Lesson 1: fixed inputs, fixed executor, results joined in a chosen order, aggregation on the collecting thread. Asynchronous describes **how** work runs; it must never leak completion order into what the program prints.
`),
    read("pitfalls", "Pitfalls: discarded stages and the common pool", `
The pattern's sharp edges are worth naming before the exercises:

- **Discarded stages.** \`thenApply\` does not mutate its receiver; it returns a new future. Calling \`stage.thenApply(x -> x * 2);\` and then joining \`stage\` yields the **original** value, and the doubled stage evaporates. The debug step is built on exactly this.
- **Unbounded surprises.** \`supplyAsync\` without an executor runs on the shared ForkJoinPool common pool, whose parallelism tracks your CPU count. For lesson-scale determinism - and in production, for isolation - pass your own fixed executor so the work runs where you decided.
- **Blocked stages.** A stage that blocks (sleeps, waits on I/O, joins another stage) occupies a pool worker while producing nothing. Keep stages as pure computations; put all waiting at the final join in the main thread.

None of these need sleeps or timing to reproduce: the discarded-stage bug is wrong by construction, every run, which is what makes it a clean debugging exercise.
`),
    code("guided-fanout", "Guided: fan-out squares, joined in input order", {
      prompt: "Fan out one supplyAsync stage per number (2, 3, 5, 6) on a fixed pool of 2, computing n * n. Join the stages in input order and print the squares list and their sum.",
      instructions: [
        "Create the executor with Executors.newFixedThreadPool(2) and pass it to every supplyAsync.",
        "Collect one CompletableFuture<Integer> per number into a list.",
        "Join in list order (map to squares), print squares=... and sum=..., then close the pool."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class AsyncDemo {
    public static void main(String[] args) {
        List<Integer> numbers = List.of(2, 3, 5, 6);
        ExecutorService exec = Executors.newFixedThreadPool(2);
        // 1) One supplyAsync(() -> n * n, exec) stage per number.
        // 2) Join the stages in input order into a squares list.
        // 3) Print squares and their sum, then close the pool.
    }
}`,
      expectedOutput: "squares=[4, 9, 25, 36]\nsum=74",
      expectedBehaviour: "Stages joined in input order give [4, 9, 25, 36] and sum 74, whichever stage a worker finished first.",
      hints: [
        "stages.add(CompletableFuture.supplyAsync(() -> n * n, exec)); inside the loop.",
        "squares = stages.stream().map(CompletableFuture::join).toList();",
        "sum with squares.stream().mapToInt(Integer::intValue).sum();"
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class AsyncDemo {
    public static void main(String[] args) {
        List<Integer> numbers = List.of(2, 3, 5, 6);
        ExecutorService exec = Executors.newFixedThreadPool(2);
        List<CompletableFuture<Integer>> stages = new ArrayList<>();
        for (int n : numbers) {
            stages.add(CompletableFuture.supplyAsync(() -> n * n, exec));
        }
        List<Integer> squares = stages.stream()
                .map(CompletableFuture::join)
                .toList();
        int sum = squares.stream().mapToInt(Integer::intValue).sum();
        System.out.println("squares=" + squares);
        System.out.println("sum=" + sum);
        exec.close();
    }
}`,
        explanation: "Fan-out creates one independent stage per input; joining in list order fixes the result sequence to the input sequence. The executor is explicit and fixed, and the main thread joins only at collection time."
      },
      support: {
        simpler: "One future per item, joined in the order you submitted them.",
        example: `stages.add(CompletableFuture.supplyAsync(() -> n * n, exec));`,
        steps: "1. Fan out one stage per number on the fixed pool.\n2. Join in input order; sum the squares.\n3. Print both lines; close the pool."
      },
      check: {
        exactOutput: "squares=[4, 9, 25, 36]\nsum=74",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /supplyAsync\s*\(\s*\(\)\s*->\s*n\s*\*\s*n\s*,\s*exec\s*\)/, message: "Fan out on your executor: supplyAsync(() -> n * n, exec)." },
          { pattern: /CompletableFuture::join/, message: "Join stages in input order with CompletableFuture::join." }
        ],
        sourceForbids: [],
        failure: "squares=[4, 9, 25, 36] then sum=74, exactly as shown."
      },
      explanation: "Asynchronous fan-out with ordered fan-in: parallelism in execution, sequence in results."
    }),
    code("independent-combine", "Independent: price plus shipping, fee applied", {
      prompt: "Compute an item price of 80 and shipping of 15 as two supplyAsync stages on one fixed pool. Combine them with thenCombine, then apply a 5 fee with thenApply. Print item, shipping and the final total.",
      instructions: [
        "Create item and shipping stages with supplyAsync on a fixed pool of 2.",
        "subtotal = item.thenCombine(shipping, (a, b) -> a + b); total = subtotal.thenApply(x -> x + 5); keeping each returned future in its own variable.",
        "Join item, shipping and total for the three print lines, then close the pool."
      ],
      starterCode: `import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class PriceDemo {
    public static void main(String[] args) {
        ExecutorService exec = Executors.newFixedThreadPool(2);
        // 1) item stage: 80. shipping stage: 15. Both supplyAsync on exec.
        // 2) subtotal via thenCombine; total via thenApply (+5 fee).
        // 3) Print item=, shipping= and total= from joined values.
    }
}`,
      expectedOutput: "item=80\nshipping=15\ntotal=100",
      expectedBehaviour: "80 and 15 combine to 95, the fee stage makes 100; each printed value is joined from its own stage.",
      hints: [
        "thenCombine's function takes both stage results: (price, ship) -> price + ship.",
        "Chain the fee onto the subtotal future, and keep that new future: int total = ...join().",
        "Joining an already-completed stage in main returns immediately with its value."
      ],
      solution: {
        code: `import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class PriceDemo {
    public static void main(String[] args) {
        ExecutorService exec = Executors.newFixedThreadPool(2);
        CompletableFuture<Integer> item = CompletableFuture.supplyAsync(() -> 80, exec);
        CompletableFuture<Integer> shipping = CompletableFuture.supplyAsync(() -> 15, exec);
        CompletableFuture<Integer> subtotal = item.thenCombine(shipping, (a, b) -> a + b);
        CompletableFuture<Integer> total = subtotal.thenApply(x -> x + 5);
        System.out.println("item=" + item.join());
        System.out.println("shipping=" + shipping.join());
        System.out.println("total=" + total.join());
        exec.close();
    }
}`,
        explanation: "thenCombine fans in two independent stages and thenApply adds the fee stage; every intermediate future is named and kept, and joins happen only when values are printed at the boundary."
      },
      support: {
        simpler: "Two stages combine into a third; a fourth adds the fee. Join at the end.",
        example: `CompletableFuture<Integer> total = subtotal.thenApply(x -> x + 5);`,
        steps: "1. Supply 80 and 15 on the pool.\n2. thenCombine to 95, thenApply +5 to 100.\n3. Join and print all three values."
      },
      check: {
        exactOutput: "item=80\nshipping=15\ntotal=100",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /thenCombine\s*\(\s*shipping\s*,\s*\(a,\s*b\)\s*->\s*a\s*\+\s*b\s*\)/, message: "Combine the stages: item.thenCombine(shipping, (a, b) -> a + b)." },
          { pattern: /thenApply\s*\(\s*x\s*->\s*x\s*\+\s*5\s*\)/, message: "Apply the fee stage: subtotal.thenApply(x -> x + 5), keeping the returned future." },
          { pattern: /total\.join\s*\(\s*\)/, message: "Read the final value with total.join()." }
        ],
        sourceForbids: [],
        failure: "item=80, shipping=15, total=100 on three lines, exactly as shown."
      },
      explanation: "Named stages plus boundary joins: the pipeline reads as the computation it performs, with no discarded transforms."
    }),
    debug("debug-discarded", "Fix the doubling that never happened", {
      prompt: "This program supplies 21, applies a doubling stage, and prints the result - but it prints 21, not 42, every run. The transform stage is being discarded. Fix it so the printed value is the transformed one.",
      instructions: [
        "Ask what stage.thenApply(...) returns, and what happens to that return value in the starter.",
        "Assign the transformed future to its own variable (for example doubled).",
        "Join the transformed future, not the original stage."
      ],
      starterCode: `import java.util.concurrent.CompletableFuture;

public class ChainBug {
    public static void main(String[] args) {
        CompletableFuture<Integer> stage = CompletableFuture.supplyAsync(() -> 21);
        stage.thenApply(x -> x * 2);   // bug: the new future is thrown away
        System.out.println(stage.join());
    }
}`,
      expectedOutput: "42",
      expectedBehaviour: "The joined value is the doubling stage's result: 42.",
      hints: [
        "thenApply never mutates its receiver; it builds a new future describing the next stage.",
        "CompletableFuture<Integer> doubled = stage.thenApply(x -> x * 2); keeps it.",
        "Print doubled.join() - the stage that actually contains 42."
      ],
      solution: {
        code: `import java.util.concurrent.CompletableFuture;

public class ChainBug {
    public static void main(String[] args) {
        CompletableFuture<Integer> stage = CompletableFuture.supplyAsync(() -> 21);
        CompletableFuture<Integer> doubled = stage.thenApply(x -> x * 2);
        System.out.println(doubled.join());
    }
}`,
        explanation: "thenApply returns a new future and leaves the receiver untouched, so discarding the return value discarded the doubling. Naming the returned future and joining it prints 42 - the stage that was meant to be read."
      },
      support: {
        simpler: "thenApply makes a NEW future. Keep it, then join it.",
        example: `CompletableFuture<Integer> doubled = stage.thenApply(x -> x * 2);`,
        steps: "1. Store the thenApply result in doubled.\n2. Join doubled, not stage.\n3. The printout is 42."
      },
      check: {
        exactOutput: "42",
        sourceRequires: [
          { pattern: /CompletableFuture<Integer>\s+doubled\s*=\s*stage\.thenApply\s*\(\s*x\s*->\s*x\s*\*\s*2\s*\)/, message: "Keep the transformed future: CompletableFuture<Integer> doubled = stage.thenApply(x -> x * 2)." },
          { pattern: /doubled\.join\s*\(\s*\)/, message: "Join the transformed future: doubled.join()." }
        ],
        sourceForbids: [
          { pattern: /^\s*stage\.thenApply\(x -> x \* 2\);/m, message: "A bare stage.thenApply(...) statement discards the transform - assign its result." }
        ],
        failure: "The program must print 42 - the doubling stage, joined and kept."
      },
      explanation: "Every stage-combining method returns a new future. Discarding a return value in a fluent pipeline is discarding that stage of the computation."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Calling \`thenApply\` and discarding the returned future, then joining the original stage.
- Joining (blocking on) a stage in the middle of building a pipeline, serialising the work.
- \`supplyAsync\` with no executor, silently sharing the common pool with unrelated work.
- Joining futures in completion order (or printing from stages) and shipping scheduler order as output.

**Summary**

- \`supplyAsync\`, \`thenApply\` and \`thenCombine\` build named computation stages; none of them mutate their receiver.
- Fan-out collects one future per item; fan-in joins them in input order for deterministic results.
- \`join()\` belongs at the boundary where a value is consumed, not inside stage construction.
- Pass your own fixed executor; keep stages as pure computations with no blocking inside.
`),
    choice("review", "Lesson review", {
      prompt: "stage.thenApply(x -> x * 2); is called, then stage.join() prints the undoubled value. What went wrong?",
      options: [
        { value: "discarded", label: "thenApply returned a new future that was discarded; stage itself never changed", feedback: "Correct - chaining methods build new futures; the transform existed only in the thrown-away return value." },
        { value: "async", label: "supplyAsync had not finished yet when join() was called", feedback: "join() waits for completion, so timing is not the issue - the wrong future was joined." },
        { value: "commonpool", label: "The common pool ran the transform on a different thread", feedback: "Threads are irrelevant here; the doubled future was never stored or joined at all." },
        { value: "int", label: "Integer values cannot be transformed by lambdas", feedback: "Lambdas transform values freely; the result simply has to be kept in a variable." }
      ],
      correct: "discarded",
      explanation: "Pipeline methods are pure constructors of new futures. The fix is always the same: assign the returned future and join that one."
    })
  ],
  commonMistakes: [
    { mistake: "Discarded thenApply/thenCombine result", fix: "Assign every stage to a named future and join the final stage." },
    { mistake: "join() used mid-pipeline", fix: "Build the whole graph first; join only where a value is consumed." },
    { mistake: "supplyAsync without an executor", fix: "Pass your own fixed ExecutorService for controlled, reproducible parallelism." },
    { mistake: "Completion order reaching output", fix: "Join a list of futures in input order, or sort aggregated results before printing." }
  ],
  summary: [
    "CompletableFuture stages are immutable descriptions: supply, apply, combine each return a new future.",
    "Fan-out/fan-in joins futures in input order, keeping asynchronous execution deterministic.",
    "Join at the boundary; keep stages non-blocking pure computations.",
    "A discarded stage return value silently discards that step of the computation."
  ]
};