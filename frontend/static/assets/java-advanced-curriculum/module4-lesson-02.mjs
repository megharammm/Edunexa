// Java Advanced - Module 4, Lesson 2: Measuring Before Optimizing
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Measuring Before Optimizing",
  minutes: 30,
  objectives: [
    "Explain why a guess about performance is a hypothesis, and measurement is the evidence.",
    "Count operations (element reads) as a deterministic stand-in for nanoseconds.",
    "Compare linear and binary search by measured reads, not by intuition.",
    "Diagnose an instrument that counts the same work twice."
  ],
  prerequisites: [
    "Java Advanced Module 2 Lesson 4: Big-O of everyday operations.",
    "Java Advanced Module 4 Lesson 1: allocation and retention."
  ],
  steps: [
    read("hook", "Optimize nothing until you have measured it", `
Every optimization has a price - code that is harder to read for a speedup that may not exist. The professional loop is strict: **measure, change one thing, re-measure, keep or revert.** Guessing skips the only step that produces knowledge.

Real measurements use \`System.nanoTime()\` around a workload, a profiler for hotspots (JDK Flight Recorder records a running production JVM and JMC reads it), and JMH for honest microbenchmarks. But wall-clock numbers change run to run, so this lesson's exercises measure something better for learning: **how many elements each algorithm actually reads**. Counting reads is deterministic - same input, same count, every run - and it measures the same thing the Big-O lesson predicted: how work grows with input.
`),
    read("model", "The instrument: a read counter", `
Wrap the algorithm in a tiny instrument that counts each element access:

\`\`\`java
static int linearReads(int[] data, int target) {
    int reads = 0;
    for (int value : data) {
        reads++;                    // one element read
        if (value == target) {
            return reads;           // found - stop counting
        }
    }
    return reads;                   // absent - read everything
}
\`\`\`

The count IS the measurement. For \`{2, 4, 6, 8, 10, 12}\` and target 10, linear search reads 5 elements (2, 4, 6, 8, 10). Binary search on the same data reads 2 (6, then 10). No stopwatch, no variance - and the gap grows exactly the way Module 2's Big-O table said it would.
`),
    read("apply", "Read the counter like a profiler report", `
A measurement is only useful if the instrument is trusted. Three rules keep it honest:

- **One counting point.** Count where the read happens, exactly once. An instrument with two \`reads++\` per element reports fiction.
- **Measure both the hit and the miss.** Present and absent targets are different cases; a search that looks fast on hits may read everything on misses.
- **Report before and after.** "Linear=5, binary=2" is a comparison you can act on; "binary felt faster" is not.

The exercises grade exactly this: count reads for a hit, then for a miss, then fix an instrument that counts each element twice - the same bug a profiler with two probes on one call would give you.
`),
    code("guided-hit-counts", "Guided practice: count the reads for a hit", {
      prompt: "Implement linearReads and binaryReads so the program prints linear=5 and binary=2 for target 10 in the sorted array {2, 4, 6, 8, 10, 12}.",
      instructions: [
        "linearReads counts one read per element examined and stops when it finds the target.",
        "binaryReads counts one read per mid element examined until it finds the target.",
        "Print both counts in the fixed order linear, binary."
      ],
      starterCode: `public class ReadCounterDemo {

    static final int[] DATA = {2, 4, 6, 8, 10, 12};

    static int linearReads(int[] data, int target) {
        // TODO: count one read per element examined; stop at the target
        return 0;
    }

    static int binaryReads(int[] data, int target) {
        // TODO: count one read per mid element examined
        int low = 0;
        int high = data.length - 1;
        int reads = 0;
        while (low <= high) {
            // TODO: examine the middle element and count it
        }
        return reads;
    }

    public static void main(String[] args) {
        System.out.println("linear=" + linearReads(DATA, 10));
        System.out.println("binary=" + binaryReads(DATA, 10));
    }
}`,
      expectedOutput: "linear=5\nbinary=2",
      hints: [
        "Linear reads 2, 4, 6, 8, 10 - five elements - then stops.",
        "Binary reads index 2 (value 6, too small), then index 4 (value 10, found).",
        "Count exactly once per examined element - the same line the loop uses to look."
      ],
      solution: {
        code: `public class ReadCounterDemo {

    static final int[] DATA = {2, 4, 6, 8, 10, 12};

    static int linearReads(int[] data, int target) {
        int reads = 0;
        for (int value : data) {
            reads++;
            if (value == target) {
                return reads;
            }
        }
        return reads;
    }

    static int binaryReads(int[] data, int target) {
        int low = 0;
        int high = data.length - 1;
        int reads = 0;
        while (low <= high) {
            reads++;
            int mid = (low + high) / 2;
            if (data[mid] == target) {
                return reads;
            } else if (data[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return reads;
    }

    public static void main(String[] args) {
        System.out.println("linear=" + linearReads(DATA, 10));
        System.out.println("binary=" + binaryReads(DATA, 10));
    }
}`,
        explanation: "Linear search reads five elements before finding 10; binary search reads 6 then 10. The counts are the measurement - and they are identical on every run."
      },
      support: {
        simpler: "Pretend reads++ is a probe on the array: one probe, one look.",
        example: "reads++;  if (data[mid] == target) { return reads; }",
        steps: "1. Implement linearReads.\n2. Implement binaryReads with one reads++ per iteration.\n3. Run: linear=5, binary=2."
      },
      check: {
        exactOutput: "linear=5\nbinary=2",
        sourceRequires: [
          { pattern: /reads\+\+/, message: "Count each examined element with reads++." },
          { pattern: /mid/, message: "Binary search must examine the middle element." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The report must print linear=5 and binary=2."
      },
      explanation: "Counting reads turns a performance claim into a deterministic number you can compare."
    }),
    code("independent-miss-counts", "Independent practice: count the reads for a miss", {
      prompt: "Add the miss case: target 7 is absent. Extend main so it prints linear-absent=6 and binary-absent=3 - the linear scan reads everything, binary search reads three elements and gives up.",
      instructions: [
        "Reuse the same counters - do not copy them.",
        "Print the absent-target counts after the hit counts, in the fixed order linear-absent then binary-absent.",
        "Trace binary search by hand first: indices 2, 4, 3 are the reads it makes for 7."
      ],
      starterCode: `public class ReadCounterDemo {

    static final int[] DATA = {2, 4, 6, 8, 10, 12};

    static int linearReads(int[] data, int target) {
        int reads = 0;
        for (int value : data) {
            reads++;
            if (value == target) {
                return reads;
            }
        }
        return reads;
    }

    static int binaryReads(int[] data, int target) {
        int low = 0;
        int high = data.length - 1;
        int reads = 0;
        while (low <= high) {
            reads++;
            int mid = (low + high) / 2;
            if (data[mid] == target) {
                return reads;
            } else if (data[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return reads;
    }

    public static void main(String[] args) {
        System.out.println("linear=" + linearReads(DATA, 10));
        System.out.println("binary=" + binaryReads(DATA, 10));
        // TODO: print the absent-target counts for 7
    }
}`,
      expectedOutput: "linear=5\nbinary=2\nlinear-absent=6\nbinary-absent=3",
      hints: [
        "linearReads already returns the full length for an absent target.",
        "Binary search for 7: read 6 (too small), read 10 (too big), read 8 (too big), then low > high.",
        "Two new println lines, no new methods."
      ],
      solution: {
        code: `public class ReadCounterDemo {

    static final int[] DATA = {2, 4, 6, 8, 10, 12};

    static int linearReads(int[] data, int target) {
        int reads = 0;
        for (int value : data) {
            reads++;
            if (value == target) {
                return reads;
            }
        }
        return reads;
    }

    static int binaryReads(int[] data, int target) {
        int low = 0;
        int high = data.length - 1;
        int reads = 0;
        while (low <= high) {
            reads++;
            int mid = (low + high) / 2;
            if (data[mid] == target) {
                return reads;
            } else if (data[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return reads;
    }

    public static void main(String[] args) {
        System.out.println("linear=" + linearReads(DATA, 10));
        System.out.println("binary=" + binaryReads(DATA, 10));
        System.out.println("linear-absent=" + linearReads(DATA, 7));
        System.out.println("binary-absent=" + binaryReads(DATA, 7));
    }
}`,
        explanation: "The miss case is where the structures differ most: linear reads all 6 elements, binary gives up after 3 - evidence the hit case alone would have hidden."
      },
      support: {
        simpler: "A miss still measures the same instrument - just a target that is not there.",
        example: "System.out.println(\"binary-absent=\" + binaryReads(DATA, 7));",
        steps: "1. Trace the binary reads for 7 on paper.\n2. Add the two println lines.\n3. Run and compare all four lines."
      },
      check: {
        exactOutput: "linear=5\nbinary=2\nlinear-absent=6\nbinary-absent=3",
        sourceRequires: [
          { pattern: /linear-absent=/, message: "Print the absent-target linear count." },
          { pattern: /binary-absent=/, message: "Print the absent-target binary count." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "All four counts must print: 5, 2, then 6 and 3."
      },
      explanation: "Hits and misses are separate measurements; a fair comparison reports both."
    }),
    debug("debug-double-count", "Fix the instrument that counts twice", {
      prompt: "This report claims linear search reads 10 elements for target 10 - double the truth. The instrument increments reads twice per element. Fix the counter so each examined element counts exactly once: linear=5 and binary=2.",
      instructions: [
        "Read linearReads: reads++ appears twice per iteration.",
        "Keep one counting point - where the element is examined.",
        "The binary counter is correct; do not touch it."
      ],
      starterCode: `public class ReadCounterDemo {

    static final int[] DATA = {2, 4, 6, 8, 10, 12};

    static int linearReads(int[] data, int target) {
        int reads = 0;
        for (int value : data) {
            reads++;                 // BUG: counted here...
            if (value == target) {
                reads++;             // BUG: ...and counted again
                return reads;
            }
            reads++;                 // BUG: and once more on the way past
        }
        return reads;
    }

    static int binaryReads(int[] data, int target) {
        int low = 0;
        int high = data.length - 1;
        int reads = 0;
        while (low <= high) {
            reads++;
            int mid = (low + high) / 2;
            if (data[mid] == target) {
                return reads;
            } else if (data[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return reads;
    }

    public static void main(String[] args) {
        System.out.println("linear=" + linearReads(DATA, 10));
        System.out.println("binary=" + binaryReads(DATA, 10));
    }
}`,
      expectedOutput: "linear=5\nbinary=2",
      hints: [
        "Count where the read happens: once, at the top of the loop body.",
        "The found branch returns; it must not also increment.",
        "5 is the truth - trace it: 2, 4, 6, 8, 10."
      ],
      solution: {
        code: `public class ReadCounterDemo {

    static final int[] DATA = {2, 4, 6, 8, 10, 12};

    static int linearReads(int[] data, int target) {
        int reads = 0;
        for (int value : data) {
            reads++;
            if (value == target) {
                return reads;
            }
        }
        return reads;
    }

    static int binaryReads(int[] data, int target) {
        int low = 0;
        int high = data.length - 1;
        int reads = 0;
        while (low <= high) {
            reads++;
            int mid = (low + high) / 2;
            if (data[mid] == target) {
                return reads;
            } else if (data[mid] < target) {
                low = mid + 1;
            } else {
                high = mid - 1;
            }
        }
        return reads;
    }

    public static void main(String[] args) {
        System.out.println("linear=" + linearReads(DATA, 10));
        System.out.println("binary=" + binaryReads(DATA, 10));
    }
}`,
        explanation: "One counting point at the top of the loop gives the true count: five reads for target 10. The extra increments were the whole bug - the search logic never changed."
      },
      support: {
        simpler: "An instrument must count the world once, not twice.",
        example: "reads++;  if (value == target) { return reads; }",
        steps: "1. Delete the two extra increments.\n2. Run.\n3. linear=5, binary=2."
      },
      check: {
        exactOutput: "linear=5\nbinary=2",
        sourceRequires: [
          { pattern: /reads\+\+/, message: "Keep exactly one counting point per examined element." }
        ],
        sourceForbids: [],
        failure: "The honest instrument reports linear=5 and binary=2."
      },
      explanation: "Before you believe a measurement, audit the instrument - a doubled probe reports doubled work."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Optimizing from intuition instead of measurement.
- Trusting an instrument that counts the same work twice.
- Measuring only the hit case; misses are the expensive ones.

**Summary**
- Measure, change one thing, re-measure, keep or revert.
- Counting operations is a deterministic stand-in for wall-clock time.
- Report hit and miss; the difference is the story.
`),
    choice("review", "Lesson review", {
      prompt: "Why do these exercises count element reads instead of milliseconds?",
      options: [
        { value: "deterministic", label: "Read counts are identical on every run, so the comparison is trustworthy.", feedback: "Correct - deterministic evidence beats noisy wall clocks for learning the method." },
        { value: "faster", label: "Counting is faster to run than timing.", feedback: "Speed of the instrument is not the point; trustworthiness is." },
        { value: "gc-proof", label: "Reads avoid garbage collection pauses.", feedback: "A real concern for nanoTime benchmarks, but not why we count here." }
      ],
      correct: "deterministic",
      explanation: "The measurement loop is learnable only when the evidence is stable; read counts make cause and effect visible."
    })
  ],
  commonMistakes: [
    { mistake: "Optimizing before measuring.", fix: "Count or profile first; change one thing; re-measure." },
    { mistake: "Believing an untested instrument.", fix: "Audit the counter: exactly one counting point per unit of work." }
  ],
  summary: [
    "Optimization starts with a measurement, not a guess.",
    "Counting reads is a deterministic, auditable instrument.",
    "Measure hits and misses - the miss case often pays for the structure.",
    "A doubled probe doubles the fiction; audit instruments before trusting them."
  ]
};