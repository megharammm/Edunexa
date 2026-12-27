// Java Advanced - Module 1, Lesson 3: Lambdas and Functional Interfaces
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  "sortOrder": 3,
  "title": "Lambdas and Functional Interfaces",
  "minutes": 25,
  "objectives": [
    "Write lambdas for single-method interfaces.",
    "Choose the right standard functional interface.",
    "Capture effectively final local state.",
    "Replace an anonymous class with a lambda and explain what changes."
  ],
  "prerequisites": [
    "Java Advanced Module 1 Lessons 1-2: generics and wildcards.",
    "Java Intermediate: interfaces and polymorphism."
  ],
  "steps": [
    {
      "id": "hook",
      "kind": "read",
      "title": "Behaviour as a value",
      "body": "\nModule 1's theme continues: generics parameterised types; lambdas parameterise **behaviour**. A lambda is a compact implementation of any interface with exactly one abstract method - a **functional interface**:\n\n```java\nRunnable greet = () -> System.out.println(\"hello\");\ngreet.run();                      // hello\n\nComparator<String> byLength = (a, b) -> a.length() - b.length();\n```\n\nThe compiler infers everything from the target type: `Runnable` has one no-arg method, so `()` and the body type-check against it. Before Java 8, the same intent needed a five-line anonymous class; the lambda is that class with the ceremony removed - and unlike anonymous classes, lambdas do not introduce a new `this`.\n"
    },
    {
      "id": "stdlib",
      "kind": "read",
      "title": "The six interfaces that cover almost everything",
      "body": "\n`java.util.function` ships the shapes you need daily - prefer them over inventing your own:\n\n| Interface | Method | Means |\n|---|---|---|\n| `Function<T,R>` | `R apply(T)` | turn a T into an R |\n| `Predicate<T>` | `boolean test(T)` | yes/no question about a T |\n| `Consumer<T>` | `void accept(T)` | use a T, return nothing |\n| `Supplier<T>` | `T get()` | produce a T from nothing |\n| `BiFunction<T,U,R>` | `R apply(T,U)` | combine two inputs |\n| `UnaryOperator<T>` | `T apply(T)` | T to the same T |\n\n```java\nFunction<String, Integer> length = String::length;\nPredicate<String> empty = String::isEmpty;\nSupplier<String> fresh = () -> \"ready\";\n```\n\nThe `String::length` form is a **method reference** - a lambda (`s -> s.length()`) written as the method itself. Choose the interface by its *shape*, not by the data: \"one in, boolean out\" is a Predicate whether the input is a String, a File or a User.\n"
    },
    {
      "id": "capture",
      "kind": "read",
      "title": "What a lambda may close over",
      "body": "\nA lambda can use local variables from the enclosing scope - but only if they are **effectively final**: never reassigned after initialisation:\n\n```java\nint limit = 10;\nPredicate<Integer> under = n -> n < limit;   // fine: limit is never reassigned\n\nint count = 0;\nRunnable bad = () -> count++;                // compile error: count is reassigned\n```\n\nThe rule exists because the lambda may outlive the method call; a mutable local could not be shared safely. Need mutation? Use an array cell, an `AtomicInteger`, or - better - restructure so the lambda returns a value instead of mutating. This is the Java twin of the closure lessons from Python Advanced: state crossing a function boundary must be deliberate.\n"
    },
    {
      "id": "guided-sort",
      "kind": "code",
      "title": "Sort by a lambda",
      "prompt": "Complete the program so it sorts the words by length, shortest first, using a Comparator lambda. Do not change main.",
      "instructions": [
        "The comparator takes two strings and returns an int.",
        "Return the difference of lengths: a.length() - b.length().",
        "Collections.sort(list, comparator) does the rest."
      ],
      "starterCode": "import java.util.ArrayList;\nimport java.util.Collections;\nimport java.util.List;\n\npublic class Sorter {\n    public static void main(String[] args) {\n        List<String> words = new ArrayList<>(List.of(\"banana\", \"fig\", \"apple\"));\n        // 1) Sort with a Comparator lambda comparing lengths.\n        System.out.println(words);\n    }\n}",
      "expectedOutput": "[fig, apple, banana]",
      "expectedBehaviour": "The list is reordered by increasing length.",
      "hints": [
        "Collections.sort(words, (a, b) -> ...);",
        "Negative means a comes first: a.length() - b.length().",
        "The lambda's parameter types are inferred - write (a, b)."
      ],
      "solution": {
        "code": "import java.util.ArrayList;\nimport java.util.Collections;\nimport java.util.List;\n\npublic class Sorter {\n    public static void main(String[] args) {\n        List<String> words = new ArrayList<>(List.of(\"banana\", \"fig\", \"apple\"));\n        Collections.sort(words, (a, b) -> a.length() - b.length());\n        System.out.println(words);\n    }\n}",
        "explanation": "The lambda implements Comparator<String>'s single compare method: negative when a is shorter, so shorter words sort first."
      },
      "support": {
        "simpler": "(a, b) -> an int: negative puts a first, positive puts b first.",
        "example": "list.sort((a, b) -> b.length() - a.length());   // longest first",
        "steps": "1. Call Collections.sort with the lambda.\n2. Return the length difference.\n3. Run: [fig, apple, banana]."
      },
      "check": {
        "exactOutput": "[fig, apple, banana]",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 0,
        "minComments": 0,
        "minPrintCalls": 1,
        "sourceRequires": [
          {
            "pattern": /\(\s*\w+\s*,\s*\w+\s*\)\s*->/,
            "message": "Use a two-parameter lambda for the comparator."
          },
          {
            "pattern": /length\s*\(\s*\)\s*-\s*\w+\s*\.\s*length\s*\(\s*\)|length\s*\(\s*\)\s*-\s*\w+/,
            "message": "Compare by the difference of lengths."
          }
        ],
        "sourceForbids": [],
        "failure": "The shortest word must come first: [fig, apple, banana]."
      },
      "explanation": "Where Python passes key=..., Java passes a whole comparator lambda - same idea, behaviour as an argument."
    },
    {
      "id": "independent-predicate",
      "kind": "code",
      "title": "Filter with a Predicate",
      "prompt": "Complete the program so it prints only the even numbers, each on its own line, using a Predicate<Integer> lambda.",
      "instructions": [
        "Build the predicate: n -> n % 2 == 0.",
        "Loop the numbers and test each with predicate.test(n).",
        "Print only the passing values - 2 and 4."
      ],
      "starterCode": "import java.util.List;\nimport java.util.function.Predicate;\n\npublic class Evens {\n    public static void main(String[] args) {\n        List<Integer> numbers = List.of(1, 2, 3, 4);\n        // 1) Predicate<Integer> even = ...\n        // 2) Print each even number on its own line.\n    }\n}",
      "expectedOutput": "2\n4",
      "expectedBehaviour": "Only 2 and 4 print, one per line.",
      "hints": [
        "The predicate shape: one Integer in, boolean out.",
        "n % 2 == 0 is the test.",
        "for (int n : numbers) { if (even.test(n)) System.out.println(n); }"
      ],
      "solution": {
        "code": "import java.util.List;\nimport java.util.function.Predicate;\n\npublic class Evens {\n    public static void main(String[] args) {\n        List<Integer> numbers = List.of(1, 2, 3, 4);\n        Predicate<Integer> even = n -> n % 2 == 0;\n        for (int n : numbers) {\n            if (even.test(n)) {\n                System.out.println(n);\n            }\n        }\n    }\n}",
        "explanation": "The predicate captures the question; the loop applies it. Behaviour and data stay separated - the interface is the contract."
      },
      "support": {
        "simpler": "Predicate<T> = one T in, boolean out.",
        "example": "Predicate<String> longWord = s -> s.length() > 5;\nSystem.out.println(longWord.test(\"lambda\"));   // true",
        "steps": "1. Write even = n -> n % 2 == 0;\n2. Loop and test.\n3. Run: 2 then 4."
      },
      "check": {
        "exactOutput": "2\n4",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 2,
        "minComments": 0,
        "minPrintCalls": 1,
        "sourceRequires": [
          {
            "pattern": /Predicate\s*<\s*Integer\s*>\s+\w+\s*=/,
            "message": "Declare a Predicate<Integer>."
          },
          {
            "pattern": /%\s*2\s*==\s*0/,
            "message": "The test is n % 2 == 0."
          },
          {
            "pattern": /\.test\s*\(/,
            "message": "Apply the predicate with .test(...)."
          }
        ],
        "sourceForbids": [],
        "failure": "Only the even numbers print: 2 then 4."
      },
      "explanation": "java.util.function.Predicate is the standard 'yes/no about a T' - the lambda fills in the question."
    },
    {
      "id": "debug-not-final",
      "kind": "debug",
      "title": "The capture that will not compile",
      "prompt": "This program should print counted: 2, but javac refuses: local variables referenced from a lambda expression must be final or effectively final. Fix the capture without removing the counter.",
      "instructions": [
        "Read the error: the lambda reassigns count.",
        "A lambda may only capture variables that are never reassigned.",
        "Accumulate the count outside the lambda: count += matcher ? 1 : 0;"
      ],
      "starterCode": "import java.util.List;\n\npublic class Counter {\n    public static void main(String[] args) {\n        List<String> words = List.of(\"alpha\", \"ant\", \"gamma\");\n        int count = 0;\n        words.forEach(word -> {\n            if (word.startsWith(\"a\")) {\n                count++;\n            }\n        });\n        System.out.println(\"counted: \" + count);\n    }\n}",
      "expectedOutput": "counted: 2",
      "expectedBehaviour": "Two words start with 'a' and the program reports counted: 2.",
      "hints": [
        "count++ inside the lambda reassigns a captured local - the exact thing Java forbids.",
        "Move the mutation out: the lambda can return a boolean instead.",
        "for (String w : words) { if (w.startsWith(\"a\")) count++; } keeps the mutation outside any lambda."
      ],
      "solution": {
        "code": "import java.util.List;\n\npublic class Counter {\n    public static void main(String[] args) {\n        List<String> words = List.of(\"alpha\", \"ant\", \"gamma\");\n        int count = 0;\n        for (String word : words) {\n            if (word.startsWith(\"a\")) {\n                count++;\n            }\n        }\n        System.out.println(\"counted: \" + count);\n    }\n}",
        "explanation": "The mutation now lives in ordinary loop code, where reassignment is fine. (A stream version would use .filter(...).count() and never mutate a local at all - next lesson.)"
      },
      "support": {
        "simpler": "Lambdas may read locals, never reassign them.",
        "example": "int base = 10;\nFunction<Integer, Integer> add = n -> n + base;   // reads: fine",
        "steps": "1. Replace forEach with a plain for loop.\n2. Keep the if and count++.\n3. Run: counted: 2."
      },
      "check": {
        "exactOutput": "counted: 2",
        "sourceRequires": [
          {
            "pattern": /for\s*\(\s*String\s+\w+\s*:\s*\w+\s*\)/,
            "message": "Use a plain for loop so count++ is not inside a lambda."
          }
        ],
        "sourceForbids": [
          {
            "pattern": /forEach\s*\(/,
            "message": "Move the mutation out of the lambda: count++ cannot live inside it."
          }
        ],
        "failure": "The program must compile and report counted: 2."
      },
      "explanation": "Effectively-final capture is the compiler enforcing a safety property: a lambda must not depend on a local that could change after the method returns."
    },
    {
      "id": "recap",
      "kind": "summary",
      "title": "Common mistakes and lesson summary",
      "body": "\n**Common mistakes**\n\n- Reassigning a captured local inside a lambda - must be final or effectively final.\n- Reaching for a custom functional interface when `Function`, `Predicate`, `Consumer`, `Supplier`, `BiFunction` or `UnaryOperator` already matches.\n- Comparing with subtraction on values that can overflow - `(a, b) -> a - b` on large ints; use `Integer.compare(a, b)`.\n- Forgetting a lambda targets a functional interface: two abstract methods means no lambda.\n\n**Summary**\n\n- Lambdas implement single-abstract-method interfaces inline.\n- The six java.util.function shapes cover most needs; method references shorten them further.\n- Captured locals must be effectively final.\n- Behaviour becomes a value - assignable, passable, composable.\n"
    },
    {
      "id": "review",
      "kind": "choice",
      "title": "Lesson review",
      "prompt": "You need 'given a String, produce its uppercase form'. Which type fits?",
      "options": [
        {
          "value": "function",
          "label": "Function<String, String>",
          "feedback": "Correct - one String in, a (different) String out: R apply(T)."
        },
        {
          "value": "predicate",
          "label": "Predicate<String>",
          "feedback": "A predicate answers yes/no; it cannot produce the uppercase result."
        },
        {
          "value": "consumer",
          "label": "Consumer<String>",
          "feedback": "A consumer uses the value and returns void - nothing comes back."
        },
        {
          "value": "supplier",
          "label": "Supplier<String>",
          "feedback": "A supplier takes nothing in; here the input string matters."
        }
      ],
      "correct": "function",
      "explanation": "Shape first: one input, one output of the mapped type - Function<T,R>."
    }
  ],
  "commonMistakes": [
    {
      "mistake": "Reassigning captured locals in a lambda",
      "fix": "Keep captured variables effectively final; move mutation outside."
    },
    {
      "mistake": "Custom interfaces duplicating java.util.function",
      "fix": "Pick Function/Predicate/Consumer/Supplier/BiFunction/UnaryOperator by shape."
    },
    {
      "mistake": "Subtraction-based comparators on wide ranges",
      "fix": "Use Integer.compare(a, b) to avoid overflow."
    }
  ],
  "summary": [
    "Lambdas implement functional interfaces inline.",
    "The six standard shapes cover most behaviour parameters.",
    "Method references are lambda shorthand.",
    "Captured locals must be effectively final."
  ]
};
