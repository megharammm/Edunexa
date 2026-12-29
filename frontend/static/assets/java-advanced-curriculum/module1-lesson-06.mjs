// Java Advanced - Module 1, Lesson 6: Module 1 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 1 Assessment",
  minutes: 30,
  objectives: [
    "Build a generic container with a bounded type parameter.",
    "Apply PECS in a working signature.",
    "Compose streams, optionals and records into one pipeline.",
    "Diagnose erasure and variance errors from their messages."
  ],
  prerequisites: [
    "Java Advanced Module 1 Lessons 1-5: generics, wildcards, lambdas, streams, Optional and records."
  ],
  steps: [
    read("brief", "What this assessment covers", `
Module 1 parameterised Java: types (generics, PECS), behaviour (lambdas), pipelines (streams), absence (Optional) and data (records). This assessment composes all five in one small program - the way modern Java code actually reads.

The three shapes being tested:

- A generic class with a bound: \`class Box<T extends Comparable<T>>\`.
- A PECS signature: \`? extends\` in, \`? super\` out.
- A stream pipeline ending in a terminal, consuming a record, guarded by Optional.
`),
    read("warmup", "Warm-up: read the signatures", `
Say what each signature promises before writing anything:

\`\`\`java
static <T extends Comparable<T>> T max(T a, T b)          // both sides same T, comparable
static double sum(List<? extends Number> items)           // reads numbers, any subtype
static void fill(List<? super Integer> target, int n)     // writes integers, any supertype
record Score(String player, int points) { }               // immutable pair
\`\`\`

If any line needs a second look, that lesson is where to go after the assessment. The exercises compose them.
`),
    read("setup", "How to work through the exercises", `
Each step stands alone. For the pipeline step: write the record first, then the stream, then the Optional fallback - each part is a lesson you have already passed; the assessment is about composing them without a compiler's help.

One trap to keep in mind from lesson 2: overloads that differ only in generic type do not compile. If you feel the urge to write \`print(List<String>)\` and \`print(List<Integer>)\`, you are re-fighting the erasure battle - name them differently instead.
`),
    code("guided-box", "A bounded generic box", {
      prompt: "Complete RankedBox<T extends Comparable<T>> so bigger() returns the larger of the stored value and the argument. The program prints 9.",
      instructions: [
        "The class is declared for you - keep the bound.",
        "bigger(T other) returns value.compareTo(other) >= 0 ? value : other.",
        "Do not change main."
      ],
      starterCode: `public class Ranked {
    static class RankedBox<T extends Comparable<T>> {
        private T value;

        RankedBox(T value) {
            this.value = value;
        }

        // 1) bigger(T other): return the larger via compareTo.

        T value() {
            return value;
        }
    }

    public static void main(String[] args) {
        RankedBox<Integer> box = new RankedBox<>(4);
        System.out.println(box.bigger(9));
    }
}`,
      expectedOutput: "9",
      expectedBehaviour: "bigger(9) beats the stored 4; compareTo does the comparison.",
      hints: [
        "return value.compareTo(other) >= 0 ? value : other;",
        "The bound gives T its compareTo - that is why the bound exists.",
        "No casts: both sides are T."
      ],
      solution: {
        code: `public class Ranked {
    static class RankedBox<T extends Comparable<T>> {
        private T value;

        RankedBox(T value) {
            this.value = value;
        }

        T bigger(T other) {
            return value.compareTo(other) >= 0 ? value : other;
        }

        T value() {
            return value;
        }
    }

    public static void main(String[] args) {
        RankedBox<Integer> box = new RankedBox<>(4);
        System.out.println(box.bigger(9));
    }
}`,
        explanation: "The bound turns T from 'anything' into 'anything comparable' - the method body compiles against a real capability, and the caller keeps the concrete type."
      },
      support: {
        simpler: "Bound = capability. compareTo comes free with the bound.",
        example: `static <T extends Comparable<T>> T max(T a, T b) {
    return a.compareTo(b) >= 0 ? a : b;
}`,
        steps: "1. Write bigger with the conditional expression.\n2. Use compareTo, not >.\n3. Run: 9."
      },
      check: {
        exactOutput: "9",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /compareTo\s*\(/, message: "Compare with compareTo - the bound provides it." },
          { pattern: /T\s+bigger\s*\(\s*T\s+\w+\s*\)/, message: "bigger takes and returns T." }
        ],
        sourceForbids: [],
        failure: "The larger value must come back: 9."
      },
      explanation: "Bounded generics: capability in the signature, concrete types for callers, no casts anywhere."
    }),
    code("independent-pipeline", "Records in, stream through, Optional out", {
      prompt: "The Score record is given. Complete the pipeline: filter scores above 80, map to player names, collect to a list, and print the first name or none via Optional. The program prints ada.",
      instructions: [
        "scores.stream().filter(s -> s.points() > 80) selects.",
        ".map(Score::player) transforms to names.",
        ".findFirst() returns Optional<String>; print it with orElse(\"none\")."
      ],
      starterCode: `import java.util.List;
import java.util.Optional;

public class Board {
    record Score(String player, int points) { }

    public static void main(String[] args) {
        List<Score> scores = List.of(new Score("ada", 92), new Score("bob", 71), new Score("cy", 88));
        // 1) Filter points > 80, map to player, findFirst, print or "none".
    }
}`,
      expectedOutput: "ada",
      expectedBehaviour: "The first score above 80 belongs to ada; the Optional carries it out.",
      hints: [
        "Optional<Score> best = scores.stream().filter(s -> s.points() > 80).findFirst();",
        "Then map to the name: best.map(Score::player).orElse(\"none\")",
        "Record accessors are the field names: s.points(), s.player()."
      ],
      solution: {
        code: `import java.util.List;
import java.util.Optional;

public class Board {
    record Score(String player, int points) { }

    public static void main(String[] args) {
        List<Score> scores = List.of(new Score("ada", 92), new Score("bob", 71), new Score("cy", 88));
        String top = scores.stream()
                .filter(s -> s.points() > 80)
                .map(Score::player)
                .findFirst()
                .orElse("none");
        System.out.println(top);
    }
}`,
        explanation: "Record data streams through lambdas into an Optional fallback - five module-1 ideas in one readable chain."
      },
      support: {
        simpler: "filter -> map -> findFirst -> orElse.",
        example: `String name = list.stream().filter(...).map(...).findFirst().orElse("none");`,
        steps: "1. Stream the scores.\n2. Filter, map to names.\n3. findFirst + orElse.\n4. Run: ada."
      },
      check: {
        exactOutput: "ada",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /\.filter\s*\(/, message: "Filter with a predicate." },
          { pattern: /\.findFirst\s*\(\s*\)/, message: "End the search with findFirst()." },
          { pattern: /orElse\s*\(/, message: "Fall back with orElse." }
        ],
        sourceForbids: [],
        failure: "The first qualifying player must print: ada."
      },
      explanation: "The modern Java one-liner: data record in, filtered and mapped pipeline, Optional-guarded output."
    }),
    debug("debug-variance", "The list that would not fit", {
      prompt: "This program should print [1, 2], but the compiler refuses: incompatible types - List<Object> cannot be converted to List<Integer>. Fix the copy method's parameter types using PECS.",
      instructions: [
        "Read the error: main passes List<Object> as the destination.",
        "The destination is written into: ? super Integer.",
        "The source is read from: ? extends Integer."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;

public class Variance {
    static void copyInto(List<Integer> target, List<Integer> source) {
        for (Integer value : source) {
            target.add(value);
        }
    }

    public static void main(String[] args) {
        List<Integer> source = List.of(1, 2);
        List<Object> target = new ArrayList<>();
        copyInto(target, source);
        System.out.println(target);
    }
}`,
      expectedOutput: "[1, 2]",
      expectedBehaviour: "copyInto accepts any supertype destination and fills it with the source values.",
      hints: [
        "Writing side: List<? super Integer>.",
        "Reading side: List<? extends Integer>.",
        "The loop body needs no change."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;

public class Variance {
    static void copyInto(List<? super Integer> target, List<? extends Integer> source) {
        for (Integer value : source) {
            target.add(value);
        }
    }

    public static void main(String[] args) {
        List<Integer> source = List.of(1, 2);
        List<Object> target = new ArrayList<>();
        copyInto(target, source);
        System.out.println(target);
    }
}`,
        explanation: "PECS in one signature: the source produces Integers (? extends), the target consumes them (? super). List<Object> now fits, by contract rather than by cast."
      },
      support: {
        simpler: "Producer extends, consumer super.",
        example: `static void drain(List<? extends T> in, List<? super T> out) { ... }`,
        steps: "1. Widen the target to ? super Integer.\n2. Widen the source to ? extends Integer.\n3. Run: [1, 2]."
      },
      check: {
        exactOutput: "[1, 2]",
        sourceRequires: [
          { pattern: /List<\?\s+super\s+Integer>/, message: "The destination must be List<? super Integer>." },
          { pattern: /List<\?\s+extends\s+Integer>/, message: "The source must be List<? extends Integer>." }
        ],
        sourceForbids: [],
        failure: "The Object destination must be accepted: [1, 2]."
      },
      explanation: "The variance error was the compiler saying: your signature promises more than it needs - loosen it with wildcards."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Unbounded \`T\` where a capability was needed - add the \`extends\` bound before calling methods on it.
- Concrete list types where PECS wildcards would widen the API.
- Streams with no terminal, or reused streams - silence, then IllegalStateException.
- \`.get()\` on optionals instead of \`orElse\`.

**Summary**

- Bounded generics: capability in, concrete types out.
- PECS: producer extends, consumer super.
- Records + streams + Optional compose into short, safe pipelines.
- Erasure: no same-signature overloads, no \`new T()\`.
`),
    choice("review", "Lesson review", {
      prompt: "Which signature accepts the widest range of numeric lists for a sum that only reads?",
      options: [
        { value: "extends", label: "sum(List<? extends Number> items)", feedback: "Correct - read-only access over any Number subtype: the producer wildcard." },
        { value: "number", label: "sum(List<Number> items)", feedback: "List<Integer> is not a List<Number> - invariance rejects it." },
        { value: "super", label: "sum(List<? super Number> items)", feedback: "super widens the wrong side: you would only be guaranteed Objects to read." },
        { value: "raw", label: "sum(List items) - raw", feedback: "Raw types switch generics off and fail the assessment's modern-Java bar." }
      ],
      correct: "extends",
      explanation: "Reading side, widest acceptance: ? extends Number - PECS one more time."
    })
  ],
  commonMistakes: [
    { mistake: "Unbounded type parameters lacking methods", fix: "Bound them: <T extends Comparable<T>>." },
    { mistake: "Concrete types where wildcards fit", fix: "? extends for readers, ? super for writers." },
    { mistake: "Terminal-less or reused streams", fix: "Every pipeline ends once; collect for reuse." }
  ],
  summary: [
    "Module 1: generics, variance, lambdas, streams, Optional, records.",
    "Bounds grant capabilities; wildcards widen signatures.",
    "One stream, one terminal.",
    "Composition is the modern Java style."
  ]
};