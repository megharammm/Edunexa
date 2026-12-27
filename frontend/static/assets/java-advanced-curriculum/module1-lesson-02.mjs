// Java Advanced - Module 1, Lesson 2: Wildcards and Erasure
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Wildcards and Erasure",
  minutes: 25,
  objectives: [
    "Explain why List<Integer> is not a List<Number>.",
    "Read from a producer with ? extends.",
    "Write into a consumer with ? super.",
    "Explain why overloads cannot differ only in generic type."
  ],
  prerequisites: [
    "Java Advanced Module 1 Lesson 1: generics fundamentals."
  ],
  steps: [
    read("hook", "Invariance is not hostility", `
Generics are checked at compile time, so you might expect \`List<Integer>\` to count as a \`List<Number>\` - an Integer is a Number, after all. It does not:

\`\`\`java
List<Integer> ints = new ArrayList<>();
List<Number> nums = ints;          // compile-time error
nums.add(1.5);                     // would have stored a Double in a List<Integer>
\`\`\`

That refusal is the compiler protecting the list's element type from the outside. If \`List<Integer>\` were acceptable where \`List<Number>\` is wanted, anyone could add a \`Double\` through the wider reference - and the original list's contract would be broken. Generics are **invariant**: two instantiations are unrelated types, whatever their elements' relationship.

Wildcards are how you say precisely what you plan to do with the list, so the compiler can still prove safety.
`),
    read("pecs", "PECS: producer extends, consumer super", `
Use \`? extends\` when you will only **read** from the structure - it produces values:

\`\`\`java
static double sum(List<? extends Number> numbers) {
    double total = 0;
    for (Number n : numbers) {     // reading: every element is at least a Number
        total += n.doubleValue();
    }
    return total;
}
\`\`\`

Now \`sum\` accepts \`List<Integer>\`, \`List<Double>\`, \`List<Number>\` - and still cannot add anything, because the compiler does not know which subtype the list really holds.

Use \`? super\` when you will only **write** into the structure - it consumes values:

\`\`\`java
static void fill(List<? super Integer> target) {
    target.add(42);                // writing: an Integer fits any supertype list
}
\`\`\`

Mnemonic: **PECS - Producer Extends, Consumer Super**. \`? extends\` = read-only view; \`? super\` = write-only view; a plain \`T\` = read and write.
`),
    read("erasure", "What the bytecode sees", `
Lesson 1 established erasure; now its practical teeth. \`List<Integer>\` and \`List<String>\` erase to the same raw \`List\`, so the *compiler-generated* bridge methods would collide:

\`\`\`java
void print(List<String> words)  { }
void print(List<Integer> nums)  { }   // compile error: same erasure
\`\`\`

Because the runtime keeps no generic information, no dispatch could ever choose between them. When you need type-specific behaviour at one call site, overload on genuinely different parameter types, or take the \`Class<T>\` along:

\`\`\`java
static <T> T read(String json, Class<T> type) { ... }   // runtime type supplied explicitly
\`\`\`

The same erasure explains why you cannot do \`new T()\` or \`instanceof T\` - and why \`List<String>.class\` does not exist, only \`List.class\`.
`),
    code("guided-sum", "Sum any list of numbers", {
      prompt: "Complete sum so it accepts a List of any Number subtype and returns the total of the elements' double values. Do not change main.",
      instructions: [
        "The parameter type is List<? extends Number>.",
        "Loop with the enhanced for over Number elements.",
        "Add each doubleValue() to the total and return it."
      ],
      starterCode: `import java.util.List;

public class Sums {
    static double sum(List<Number> numbers) {
        // 1) Widen the parameter to List<? extends Number>.
        double total = 0;
        for (Number n : numbers) {
            total += n.doubleValue();
        }
        return total;
    }

    public static void main(String[] args) {
        System.out.println(sum(List.of(1, 2, 3)));
    }
}`,
      expectedOutput: "6.0",
      expectedBehaviour: "sum(List.of(1, 2, 3)) - a List<Integer> - compiles and returns 6.0.",
      hints: [
        "List<? extends Number> is the read-only widening.",
        "Enhanced for element type: Number.",
        "The body already works; only the signature is wrong."
      ],
      solution: {
        code: `import java.util.List;

public class Sums {
    static double sum(List<? extends Number> numbers) {
        double total = 0;
        for (Number n : numbers) {
            total += n.doubleValue();
        }
        return total;
    }

    public static void main(String[] args) {
        System.out.println(sum(List.of(1, 2, 3)));
    }
}`,
        explanation: "The wildcard says: I will only read Numbers out of this list, whatever its exact element type is. List<Integer> finally fits."
      },
      support: {
        simpler: "? extends X means: some specific subtype of X, and I promise only to read.",
        example: `static int count(List<? extends Object> items) {
    return items.size();
}`,
        steps: "1. Change the parameter to List<? extends Number>.\n2. Run: 6.0."
      },
      check: {
        exactOutput: "6.0",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /List<\?\s+extends\s+Number>/, message: "Use List<? extends Number> as the parameter type." }
        ],
        sourceForbids: [],
        failure: "A List<Integer> must be accepted; the sum is 6.0."
      },
      explanation: "Producer-side wildcards are the daily-driver use of variance: one method, every numeric list."
    }),
    code("independent-copy", "Copy into a wider destination", {
      prompt: "Write copyInto so it copies every Integer from source into target, where target may be a List<Integer>, List<Number> or List<Object>. Do not change main.",
      instructions: [
        "source is a producer: List<? extends Integer>.",
        "target is a consumer: List<? super Integer>.",
        "A for-each loop with target.add(...) is enough."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;

public class Copier {
    // 1) source: List<? extends Integer>, target: List<? super Integer>
    static void copyInto(List<Integer> target, List<Integer> source) {
        // 2) Replace both parameter types, then copy each element.
    }

    public static void main(String[] args) {
        List<Integer> source = List.of(1, 2);
        List<Object> target = new ArrayList<>();
        copyInto(target, source);
        System.out.println(target);
    }
}`,
      expectedOutput: "[1, 2]",
      expectedBehaviour: "copyInto accepts a List<Object> as the destination and fills it with 1 and 2.",
      hints: [
        "Reading side: ? extends Integer.",
        "Writing side: ? super Integer.",
        "Enhanced for over source, add into target."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;

public class Copier {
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
        explanation: "PECS both ways at once: the source produces Integers, the target consumes them. Any supertype destination is now legal."
      },
      support: {
        simpler: "Read from extends, write to super - the compiler checks the promise on every operation.",
        example: `static void put(List<? super String> out) {
    out.add("text");
}`,
        steps: "1. Fix both parameter types.\n2. Add the copy loop.\n3. Run: [1, 2]."
      },
      check: {
        exactOutput: "[1, 2]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /List<\?\s+super\s+Integer>/, message: "The destination must be List<? super Integer>." },
          { pattern: /List<\?\s+extends\s+Integer>/, message: "The source must be List<? extends Integer>." },
          { pattern: /\.add\s*\(/, message: "Copy with target.add(...)." }
        ],
        sourceForbids: [],
        failure: "A List<Object> destination must be accepted; it ends up as [1, 2]."
      },
      explanation: "One method now serves every safe combination of exact list types - variance expressing intent, not loosening it."
    }),
    debug("debug-same-erasure", "Two overloads, one erasure", {
      prompt: "This program should print [a, b], but javac reports: both methods have same erasure. Erasure makes both print methods identical at run time. Fix it by removing the conflicting overload.",
      instructions: [
        "Read the error and the two print signatures.",
        "Ask what List<String> and List<Integer> become after erasure.",
        "Delete the Integer overload; change nothing else."
      ],
      starterCode: `import java.util.List;

public class Printer {
    static void print(List<String> words) {
        System.out.println(words);
    }

    static void print(List<Integer> numbers) {
        System.out.println(numbers);
    }

    public static void main(String[] args) {
        print(List.of("a", "b"));
    }
}`,
      expectedOutput: "[a, b]",
      expectedBehaviour: "One print method remains and the program compiles.",
      hints: [
        "Both signatures erase to print(List).",
        "The runtime cannot distinguish them, so the compiler refuses outright.",
        "Keep the String overload - that is the one main uses."
      ],
      solution: {
        code: `import java.util.List;

public class Printer {
    static void print(List<String> words) {
        System.out.println(words);
    }

    public static void main(String[] args) {
        print(List.of("a", "b"));
    }
}`,
        explanation: "Erasure leaves only raw List in the bytecode, so two 'overloads' would share one identity. Deleting one resolves the collision; a different name would also work."
      },
      support: {
        simpler: "Overloading needs different parameter types - after erasure, List<String> and List<Integer> are the same parameter type.",
        steps: "1. Compare the two print signatures.\n2. Delete the List<Integer> version.\n3. Rebuild: [a, b]."
      },
      check: {
        exactOutput: "[a, b]",
        sourceRequires: [
          { pattern: /static\s+void\s+print\s*\(\s*List<String>\s+\w+\s*\)/, message: "Keep exactly one print(List<String> words) method." }
        ],
        sourceForbids: [
          { pattern: /print\s*\(\s*List<Integer>/, message: "Remove the List<Integer> overload - it erases to the same signature." }
        ],
        failure: "Exactly one print method may remain; the output is [a, b]."
      },
      explanation: "same erasure is the compiler telling you the JVM has no room for that distinction - generics live only in the source."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Passing \`List<Integer>\` where \`List<Number>\` is declared - invariance forbids it; use \`? extends\`.
- Adding through a \`? extends\` view - the compiler refuses, because the true element type is unknown.
- Reading *specific* values out of a \`? super\` view - only \`Object\` is guaranteed.
- Overloading only on generic type arguments - erased signatures collide.

**Summary**

- \`List<A>\` and \`List<B>\` are unrelated types: generics are invariant.
- \`? extends\` = producer, read-only; \`? super\` = consumer, write-only (PECS).
- Erasure erases the parameter at run time, so no \`new T()\`, \`instanceof T\`, or same-erasure overloads.
- Wildcards document intent; the compiler enforces it.
`),
    choice("review", "Lesson review", {
      prompt: "A method receives a list it will only add Integers into. Which parameter type accepts the widest range of destinations?",
      options: [
        { value: "super", label: "List<? super Integer>", feedback: "Correct - the method consumes Integers, and any supertype list can safely hold them." },
        { value: "extends", label: "List<? extends Integer>", feedback: "A write through an extends-view cannot be proven safe; the compiler refuses add." },
        { value: "exact", label: "List<Integer>", feedback: "Works, but needlessly narrow: List<Number> and List<Object> destinations would be rejected." },
        { value: "raw", label: "List (raw)", feedback: "Raw types switch generics off entirely - banned in modern Java." }
      ],
      correct: "super",
      explanation: "Consumer super: when the method writes, accept every list that can hold the element type."
    })
  ],
  commonMistakes: [
    { mistake: "Expecting covariance from generics", fix: "Declare ? extends on the reading side instead of a concrete supertype." },
    { mistake: "Writing through ? extends", fix: "Switch that parameter to ? super T or a concrete type." },
    { mistake: "Overloads differing only in generic arguments", fix: "Rename the methods or take Class<T> as a parameter." }
  ],
  summary: [
    "Generics are invariant: List<Integer> is not List<Number>.",
    "PECS: producers with ? extends, consumers with ? super.",
    "Erasure removes type parameters at run time.",
    "Same-erasure overloads do not compile."
  ]
};