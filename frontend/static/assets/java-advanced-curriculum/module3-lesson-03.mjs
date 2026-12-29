// Java Advanced - Module 3, Lesson 3: Concurrent Collections
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// passes its security review and the owner approves exposing it.
// Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Concurrent Collections",
  minutes: 40,
  objectives: [
    "Replace shared ArrayList/HashMap mutation from many threads with concurrent collections built for it.",
    "Use ConcurrentHashMap.merge for atomic per-key counting instead of a racy get-then-put.",
    "Hand work between threads with a bounded BlockingQueue and collect its contents after producers finish.",
    "Sort a copy of concurrent results before printing, since concurrent iteration order is unspecified."
  ],
  prerequisites: [
    "Java Advanced Module 3 Lessons 1-2: Executors, futures and guarded shared state.",
    "Java Advanced Module 2: choosing collections; HashMap iteration order is unspecified."
  ],
  steps: [
    read("unsafe", "Ordinary collections are not built for concurrent mutation", `
Module 2 chose collections by invariant for single-threaded code. Thread those same structures through a pool and their internal bookkeeping becomes the bug: an \`ArrayList\` appends by writing into a backing array and bumping a size field, and two workers appending at once can overwrite each other, lose elements, or corrupt the size. A \`HashMap\`\`s bucket chains are spliced by \`put\` while another thread walks them. Nothing in their contracts promises safety under concurrent mutation:

\`\`\`java
List<String> results = new ArrayList<>();
exec.submit(() -> results.add(label));   // unsafe: races with every other add
\`\`\`

Wrapping a collection in \`Collections.synchronizedList\` makes individual calls atomic, which fixes appends but not compound sequences like check-then-add. The \`java.util.concurrent\` collections go further: each is designed so the operations you actually perform - add to a queue, merge a count - are safe and, where needed, atomic, without you holding a lock around every call.

The working rule for this lesson mirrors Lesson 1: fixed pools, fixed task sets, futures collected before reading, and a sorted copy before printing. Concurrent structures promise **safety**, never **order** - order is still something you produce at the end.
`),
    read("map", "ConcurrentHashMap: atomic per-key updates", `
Counting occurrences in parallel is the canonical concurrent-map job, and the naive translation is a trap:

\`\`\`java
counts.put(word, counts.getOrDefault(word, 0) + 1);   // get, add, put: three racy steps
\`\`\`

Two workers can both read 1, both write 2, and a count vanishes. \`ConcurrentHashMap.merge(key, 1, Integer::sum)\` performs that whole sequence as one atomic per-key operation - the map entry is locked internally, the remapping function runs, and the new value is installed indivisibly:

\`\`\`java
ConcurrentMap<String, Integer> counts = new ConcurrentHashMap<>();
counts.merge(word, 1, Integer::sum);   // safe from many threads at once
\`\`\`

Two contract details matter. \`ConcurrentHashMap\` forbids \`null\` keys and values (its \`get\` returning \`null\` must unambiguously mean "absent"), so validate inputs before merging. And iteration is **weakly consistent**: it will not throw \`ConcurrentModificationException\`, but it may or may not reflect later updates. For a printed report, copy the finished map into a \`TreeMap\` after all futures complete - sorted keys, deterministic text, no concurrent access left at all.
`),
    read("queue", "BlockingQueue: handing items between threads", `
Queues are how threads pass work and results without sharing mutable lists. A \`BlockingQueue\` adds two operations to the idea: \`put\` blocks while the queue is full, and \`take\` blocks while it is empty. Bounded queues such as \`ArrayBlockingQueue(capacity)\` therefore apply back-pressure - producers cannot outrun consumers into unbounded memory:

\`\`\`java
BlockingQueue<String> queue = new ArrayBlockingQueue<>(3);
queue.put("ada");            // blocks only if full
String head = queue.take();  // blocks only if empty
\`\`\`

With several producers running at once, the queue safely accepts every item, but the order items land in is decided by scheduling. So the deterministic pattern is: producers \`put\`, the main thread collects the producer futures, then drains the queue into a list and **sorts the copy** for output. The queue guarantees no item is lost or duplicated; the sort guarantees a reproducible report. Those are separate promises, and this lesson keeps them separate on purpose.
`),
    code("guided-counts", "Guided: concurrent counts, sorted report", {
      prompt: "Three pool tasks each merge-count one chunk of names into a shared ConcurrentHashMap: [ada, bo], [ada, cy], [bo]. After collecting the futures, print the counts with keys in sorted order.",
      instructions: [
        "Create a ConcurrentHashMap<String, Integer> counts and merge(name, 1, Integer::sum) for every name in each chunk.",
        "Submit one task per chunk to a fixed pool of 3 and get() every future.",
        "Copy counts into a TreeMap and print it: {ada=2, bo=2, cy=1}."
      ],
      starterCode: `import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class WordCountDemo {
    public static void main(String[] args) throws Exception {
        List<List<String>> chunks = List.of(
                List.of("ada", "bo"),
                List.of("ada", "cy"),
                List.of("bo"));
        ConcurrentHashMap<String, Integer> counts = new ConcurrentHashMap<>();
        ExecutorService exec = Executors.newFixedThreadPool(3);
        // 1) One task per chunk; merge-count every name into counts.
        // 2) get() every future.
        // 3) Print a TreeMap copy of counts.
    }
}`,
      expectedOutput: "{ada=2, bo=2, cy=1}",
      expectedBehaviour: "Atomic merges count ada twice, bo twice and cy once; the TreeMap copy prints keys sorted, identical on every run.",
      hints: [
        "counts.merge(name, 1, Integer::sum) is the atomic increment-from-absent-or-present idiom.",
        "Inner loop: for (String name : chunk) counts.merge(name, 1, Integer::sum);",
        "new TreeMap<>(counts) sorts by key for the report - after all futures complete."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class WordCountDemo {
    public static void main(String[] args) throws Exception {
        List<List<String>> chunks = List.of(
                List.of("ada", "bo"),
                List.of("ada", "cy"),
                List.of("bo"));
        ConcurrentHashMap<String, Integer> counts = new ConcurrentHashMap<>();
        ExecutorService exec = Executors.newFixedThreadPool(3);
        List<Future<?>> futures = new ArrayList<>();
        for (List<String> chunk : chunks) {
            futures.add(exec.submit(() -> {
                for (String name : chunk) {
                    counts.merge(name, 1, Integer::sum);
                }
                return null;
            }));
        }
        for (Future<?> future : futures) {
            future.get();
        }
        Map<String, Integer> sorted = new TreeMap<>(counts);
        System.out.println(sorted);
        exec.close();
    }
}`,
        explanation: "merge performs each absent-or-increment update atomically per key, so parallel chunks cannot lose counts the way get-then-put does. Printing a TreeMap copy after collection makes the report sorted and stable."
      },
      support: {
        simpler: "ConcurrentHashMap.merge = safe counting. TreeMap copy = sorted printing.",
        example: `counts.merge(name, 1, Integer::sum);`,
        steps: "1. Submit one merge-counting task per chunk.\n2. get() every future.\n3. Print new TreeMap<>(counts)."
      },
      check: {
        exactOutput: "{ada=2, bo=2, cy=1}",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 1,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /new\s+ConcurrentHashMap<>/, message: "Share a ConcurrentHashMap between the counting tasks." },
          { pattern: /merge\s*\(\s*name\s*,\s*1\s*,\s*Integer::sum\s*\)/, message: "Count atomically with counts.merge(name, 1, Integer::sum)." },
          { pattern: /new\s+TreeMap<>\s*\(\s*counts\s*\)/, message: "Print a TreeMap copy so keys come out sorted." }
        ],
        sourceForbids: [],
        failure: "{ada=2, bo=2, cy=1} exactly - atomic counts, sorted keys."
      },
      explanation: "The concurrent map buys atomic per-key updates; the sorted copy buys deterministic output. Each mechanism does its own job."
    }),
    code("independent-queue", "Independent: three producers, one bounded queue", {
      prompt: "Three pool tasks put cy, ada and bo into a shared ArrayBlockingQueue of capacity 3. After the producer futures complete, drain the queue into a list, sort it, and print the list and the remaining queue size.",
      instructions: [
        "Create the ArrayBlockingQueue<String> with capacity 3; one task per name calls queue.put(name).",
        "get() every producer future so all puts are finished before draining.",
        "queue.drainTo(list), sort the list, print sorted=... and remaining=queue.size()."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class QueueDemo {
    public static void main(String[] args) throws Exception {
        List<String> names = List.of("cy", "ada", "bo");
        ArrayBlockingQueue<String> queue = new ArrayBlockingQueue<>(3);
        ExecutorService exec = Executors.newFixedThreadPool(3);
        // 1) One producer task per name: queue.put(name).
        // 2) get() every future, then drainTo a list and sort it.
        // 3) Print sorted and remaining.
    }
}`,
      expectedOutput: "sorted=[ada, bo, cy]\nremaining=0",
      expectedBehaviour: "All three names pass through the queue exactly once; the drained, sorted copy prints [ada, bo, cy] and the queue is empty.",
      hints: [
        "Producer body: queue.put(name); return null; (put blocks only while full - capacity 3 never fills here).",
        "drainTo moves every queued item into the list in queue order, then Collections.sort fixes the report order.",
        "Read queue.size() after draining: 0."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class QueueDemo {
    public static void main(String[] args) throws Exception {
        List<String> names = List.of("cy", "ada", "bo");
        ArrayBlockingQueue<String> queue = new ArrayBlockingQueue<>(3);
        ExecutorService exec = Executors.newFixedThreadPool(3);
        List<Future<?>> futures = new ArrayList<>();
        for (String name : names) {
            futures.add(exec.submit(() -> {
                queue.put(name);
                return null;
            }));
        }
        for (Future<?> future : futures) {
            future.get();
        }
        List<String> drained = new ArrayList<>();
        queue.drainTo(drained);
        Collections.sort(drained);
        System.out.println("sorted=" + drained);
        System.out.println("remaining=" + queue.size());
        exec.close();
    }
}`,
        explanation: "The blocking queue guarantees each put lands exactly once under concurrent producers, while sorting the drained copy removes the scheduling-dependent landing order from the output."
      },
      support: {
        simpler: "Queue = safe handoff. Sort after draining = stable report.",
        example: `queue.drainTo(drained);
Collections.sort(drained);`,
        steps: "1. Producers put one name each.\n2. get() all futures; drain and sort.\n3. Print sorted=[ada, bo, cy], remaining=0."
      },
      check: {
        exactOutput: "sorted=[ada, bo, cy]\nremaining=0",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /new\s+ArrayBlockingQueue<>\s*\(\s*3\s*\)/, message: "Use a bounded queue of capacity 3: new ArrayBlockingQueue<>(3)." },
          { pattern: /queue\.put\s*\(\s*name\s*\)/, message: "Producers hand off with queue.put(name)." },
          { pattern: /drainTo\s*\(/, message: "Drain the finished queue with queue.drainTo(drained)." }
        ],
        sourceForbids: [],
        failure: "sorted=[ada, bo, cy] then remaining=0, exactly as shown."
      },
      explanation: "Bounded queues make concurrent handoff loss-free; collecting producers first and sorting afterward makes the result reproducible."
    }),
    debug("debug-list", "Fix the ArrayList that lost concurrent results", {
      prompt: "Three pool tasks each add one label (ada, bo, cy) to a shared ArrayList, and the program prints the sorted list. Names sometimes go missing or the list is corrupted, because ArrayList was never designed for concurrent adds. Fix it with a concurrent collection, keeping the sorted final print.",
      instructions: [
        "Identify the unsafe sharing: several workers calling add on one ordinary ArrayList.",
        "Replace the list with a ConcurrentLinkedQueue<String> that each task adds its label to.",
        "After get() on every future, copy to an ArrayList, sort, and print [ada, bo, cy]."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class ListBug {
    public static void main(String[] args) throws Exception {
        List<String> labels = List.of("ada", "bo", "cy");
        List<String> results = new ArrayList<>(); // bug: ordinary list mutated by many threads
        ExecutorService exec = Executors.newFixedThreadPool(3);
        List<Future<?>> futures = new ArrayList<>();
        for (String label : labels) {
            futures.add(exec.submit(() -> {
                results.add(label);
                return null;
            }));
        }
        for (Future<?> future : futures) {
            future.get();
        }
        Collections.sort(results);
        System.out.println(results);
        exec.close();
    }
}`,
      expectedOutput: "[ada, bo, cy]",
      expectedBehaviour: "Every label lands exactly once in the concurrent queue; the sorted copy prints [ada, bo, cy] on every run.",
      hints: [
        "ConcurrentLinkedQueue.add is safe for concurrent producers - no lost or clobbered appends.",
        "Copy into an ArrayList only after all futures complete, then sort the copy.",
        "The tasks and labels stay the same; the collection changes."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public class ListBug {
    public static void main(String[] args) throws Exception {
        List<String> labels = List.of("ada", "bo", "cy");
        ConcurrentLinkedQueue<String> results = new ConcurrentLinkedQueue<>();
        ExecutorService exec = Executors.newFixedThreadPool(3);
        List<Future<?>> futures = new ArrayList<>();
        for (String label : labels) {
            futures.add(exec.submit(() -> {
                results.add(label);
                return null;
            }));
        }
        for (Future<?> future : futures) {
            future.get();
        }
        List<String> sorted = new ArrayList<>(results);
        Collections.sort(sorted);
        System.out.println(sorted);
        exec.close();
    }
}`,
        explanation: "ArrayList appends race on its backing array and size field, so concurrent adds can lose or corrupt entries no matter how neatly the caller sorts afterward. ConcurrentLinkedQueue is built for concurrent adds; collecting futures first and sorting a copy then gives a complete, deterministic [ada, bo, cy]."
      },
      support: {
        simpler: "Many threads adding? Use a concurrent queue, then sort a copy for printing.",
        example: `ConcurrentLinkedQueue<String> results = new ConcurrentLinkedQueue<>();`,
        steps: "1. Swap the ArrayList for a ConcurrentLinkedQueue.\n2. Tasks add their labels; get() all futures.\n3. Copy, sort, print: [ada, bo, cy]."
      },
      check: {
        exactOutput: "[ada, bo, cy]",
        sourceRequires: [
          { pattern: /new\s+ConcurrentLinkedQueue<>/, message: "Collect results in a ConcurrentLinkedQueue built for concurrent adds." },
          { pattern: /future\.get\s*\(\s*\)/, message: "Finish every task with future.get() before copying and sorting." }
        ],
        sourceForbids: [
          { pattern: /List<String>\s+results\s*=\s*new\s+ArrayList<>/, message: "The shared ArrayList is the bug - replace it with a concurrent collection." }
        ],
        failure: "[ada, bo, cy] exactly - no label lost to a racing append."
      },
      explanation: "Sorting cannot recover elements a racy list already lost. Fix the structure first; the deterministic sort belongs at the end, on a safe copy."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Mutating a shared \`ArrayList\`/\`HashMap\` from pool workers and hoping appends do not collide.
- Counting with \`get\` then \`put\` in a \`ConcurrentHashMap\`, re-creating the race the class exists to prevent.
- Printing a concurrent collection directly and depending on its iteration order.
- Using an unbounded queue where a bounded \`BlockingQueue\` would apply back-pressure.

**Summary**

- Ordinary collections are not safe for concurrent mutation; use the \`java.util.concurrent\` versions for shared structures.
- \`ConcurrentHashMap.merge\` makes per-key read-modify-write atomic; \`null\` keys/values are forbidden.
- \`BlockingQueue.put\`/\`take\` hand items between threads safely; bounded capacity applies back-pressure.
- Concurrent structures promise safety, not order: collect futures, then sort a copy for any printed report.
`),
    choice("review", "Lesson review", {
      prompt: "Several pool tasks must count word occurrences in one shared map. Which counting code cannot lose an increment?",
      options: [
        { value: "merge", label: "counts.merge(word, 1, Integer::sum) on a ConcurrentHashMap", feedback: "Correct - merge performs the absent-or-increment update atomically per key." },
        { value: "getput", label: "counts.put(word, counts.getOrDefault(word, 0) + 1) on a ConcurrentHashMap", feedback: "Still three separate steps: two threads can read the same count and both write count+1." },
        { value: "hashmap", label: "The same get-then-put on a plain HashMap", feedback: "Worse - the map itself is also unsafe under concurrent mutation, not just the counting sequence." },
        { value: "synchronizedlist", label: "get-then-put on a Collections.synchronizedMap", feedback: "Each call is atomic, but the get-plus-put sequence is not; another thread can slip between them." }
      ],
      correct: "merge",
      explanation: "Thread safety of individual calls is not atomicity of a sequence. merge fuses the counting sequence into one per-key atomic operation."
    })
  ],
  commonMistakes: [
    { mistake: "Shared ArrayList/HashMap mutated by many threads", fix: "Use ConcurrentLinkedQueue/ConcurrentHashMap (or guard every compound operation)." },
    { mistake: "get-then-put counting on a ConcurrentHashMap", fix: "Use merge(word, 1, Integer::sum) for one atomic per-key update." },
    { mistake: "null keys or values in a ConcurrentHashMap", fix: "Validate inputs; the class forbids nulls so get can mean 'absent' unambiguously." },
    { mistake: "Printing concurrent iteration order", fix: "Copy after joining tasks and sort (TreeMap or sorted list) for the report." }
  ],
  summary: [
    "Concurrent collections make shared mutation safe; ordinary ones corrupt or lose updates.",
    "ConcurrentHashMap.merge counts atomically per key and forbids nulls.",
    "BlockingQueue hands items between threads; bounded queues apply back-pressure.",
    "Safety is not order - sort a copy before printing any concurrent result."
  ]
};