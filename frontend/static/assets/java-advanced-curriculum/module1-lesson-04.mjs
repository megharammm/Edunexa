// Java Advanced - Module 1, Lesson 4: The Stream API
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  "sortOrder": 4,
  "title": "The Stream API",
  "minutes": 25,
  "objectives": [
    "Build pipelines: source, intermediate operations, terminal operation.",
    "Transform with map, select with filter, reduce with collect/count.",
    "Explain laziness and why a stream runs only once.",
    "Diagnose an illegalStateException from reusing a stream."
  ],
  "prerequisites": [
    "Java Advanced Module 1 Lesson 3: lambdas and functional interfaces."
  ],
  "steps": [
    {
      "id": "hook",
      "kind": "read",
      "title": "A pipeline is a sentence",
      "body": "\nLesson 3 made behaviour a value; the Stream API makes **pipelines of behaviour** readable as sentences. Every stream has three parts:\n\n```java\nnames.stream()                     // source\n     .filter(n -> n.length() > 3)  // intermediate: lazily transforms\n     .map(String::toUpperCase)     // intermediate\n     .toList();                    // terminal: runs the pipeline\n```\n\nRead it aloud: \"names, filtered to long ones, uppercased, collected into a list.\" Each intermediate operation returns a new stream - that is what allows chaining - and the terminal operation triggers the actual work. No terminal, no execution.\n"
    },
    {
      "id": "ops",
      "kind": "read",
      "title": "The operations you will use daily",
      "body": "\nThe vocabulary is small and composable:\n\n| Operation | Kind | Does |\n|---|---|---|\n| `filter(pred)` | intermediate | keep elements passing the predicate |\n| `map(fn)` | intermediate | transform each element |\n| `sorted()` | intermediate | order (optionally with a comparator) |\n| `distinct()` | intermediate | remove duplicates |\n| `limit(n)` | intermediate | take only the first n |\n| `forEach(consumer)` | terminal | do something per element |\n| `toList()` / `collect(...)` | terminal | gather into a collection |\n| `count()` | terminal | how many survive |\n| `reduce(...)` | terminal | fold to one value |\n| `anyMatch / allMatch` | terminal | boolean questions |\n\n```java\nlong longNames = names.stream().filter(n -> n.length() > 4).count();\n```\n\nTransform-select-fold covers a remarkable share of everyday loops - and each stage is a lambda you already know how to write.\n"
    },
    {
      "id": "lazy",
      "kind": "read",
      "title": "Laziness and the one-pass rule",
      "body": "\nIntermediate operations do nothing until a terminal asks - and the terminal pulls elements through the whole pipeline one at a time. `filter` then `map` does not build two lists; each element flows through both stages as it arrives. `limit(3)` on an infinite-style source simply stops asking, exactly like Python's `islice`.\n\nThe rule that bites: **a stream is single-use.** After a terminal runs, the pipeline is spent; a second terminal on the same stream throws `IllegalStateException: stream has already been operated upon or closed`. Need two results? Build the stream twice (or collect once and work on the list). That is today's debug step.\n"
    },
    {
      "id": "guided-upper",
      "kind": "code",
      "title": "Filter and transform",
      "prompt": "Complete the pipeline so it prints the long words (length > 3) uppercased, one per line, in order. Do not change main.",
      "instructions": [
        "words.stream() starts the pipeline.",
        ".filter(w -> w.length() > 3) keeps pear and plum... check the lengths first.",
        ".map(String::toUpperCase) transforms; .forEach(System.out::println) prints."
      ],
      "starterCode": "import java.util.List;\n\npublic class Pipeline {\n    public static void main(String[] args) {\n        List<String> words = List.of(\"fig\", \"pear\", \"plum\", \"ivy\");\n        // 1) Stream, filter length > 3, uppercase, print each line.\n    }\n}",
      "expectedOutput": "PEAR\nPLUM",
      "expectedBehaviour": "fig and kiwi are filtered out (length 3); pear and plum survive and print uppercased.",
      "hints": [
        "fig and ivy have length 3 - they do not pass the filter.",
        "pear and plum have length 4 - they pass.",
        ".filter(w -> w.length() > 3).map(String::toUpperCase).forEach(System.out::println)"
      ],
      "solution": {
        "code": "import java.util.List;\n\npublic class Pipeline {\n    public static void main(String[] args) {\n        List<String> words = List.of(\"fig\", \"pear\", \"plum\", \"ivy\");\n        words.stream()\n             .filter(w -> w.length() > 3)\n             .map(String::toUpperCase)\n             .forEach(System.out::println);\n    }\n}",
        "explanation": "Each element flows through filter then map one at a time; the terminal forEach prints as values arrive. PEAR then PLUM, in source order."
      },
      "support": {
        "simpler": "stream() ... filter ... map ... terminal.",
        "example": "list.stream().filter(x -> x > 0).forEach(System.out::println);",
        "steps": "1. Start with words.stream().\n2. Add filter, map, forEach.\n3. Run: PEAR then PLUM."
      },
      "check": {
        "exactOutput": "PEAR\nPLUM",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 2,
        "minComments": 0,
        "minPrintCalls": 1,
        "sourceRequires": [
          {
            "pattern": /\.stream\s*\(\s*\)/,
            "message": "Start the pipeline with words.stream()."
          },
          {
            "pattern": /\.filter\s*\(/,
            "message": "Filter with a predicate."
          },
          {
            "pattern": /\.map\s*\(/,
            "message": "Transform with map."
          },
          {
            "pattern": /\.forEach\s*\(/,
            "message": "Print with a forEach terminal."
          }
        ],
        "sourceForbids": [],
        "failure": "Only PEAR and PLUM print, one per line."
      },
      "explanation": "Filter-then-map in one readable chain - the loop, stated as a sentence."
    },
    {
      "id": "independent-count",
      "kind": "code",
      "title": "Count with a terminal",
      "prompt": "Count how many numbers are greater than 10 and print the count. The program prints 3.",
      "instructions": [
        "numbers.stream() starts the pipeline.",
        ".filter(n -> n > 10) selects.",
        ".count() terminates and returns a long - print it."
      ],
      "starterCode": "import java.util.List;\n\npublic class Counter {\n    public static void main(String[] args) {\n        List<Integer> numbers = List.of(4, 12, 7, 19, 25, 3);\n        // 1) Count the values greater than 10 and print the result.\n    }\n}",
      "expectedOutput": "3",
      "expectedBehaviour": "12, 19 and 25 survive the filter: the count is 3.",
      "hints": [
        "long matches = numbers.stream().filter(n -> n > 10).count();",
        "count() returns long, not int.",
        "System.out.println(matches);"
      ],
      "solution": {
        "code": "import java.util.List;\n\npublic class Counter {\n    public static void main(String[] args) {\n        List<Integer> numbers = List.of(4, 12, 7, 19, 25, 3);\n        long matches = numbers.stream().filter(n -> n > 10).count();\n        System.out.println(matches);\n    }\n}",
        "explanation": "count() is the lightest terminal: no collection built, just the tally of what would have flowed through."
      },
      "support": {
        "simpler": "filter selects; count answers how many.",
        "example": "long evens = list.stream().filter(n -> n % 2 == 0).count();",
        "steps": "1. Stream and filter.\n2. Terminal count().\n3. Run: 3."
      },
      "check": {
        "exactOutput": "3",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 0,
        "minComments": 0,
        "minPrintCalls": 1,
        "sourceRequires": [
          {
            "pattern": /\.stream\s*\(\s*\)/,
            "message": "Start from numbers.stream()."
          },
          {
            "pattern": /\.count\s*\(\s*\)/,
            "message": "Terminate with count()."
          }
        ],
        "sourceForbids": [],
        "failure": "Three values exceed 10: the printed count is 3."
      },
      "explanation": "Intermediate stages build the plan; the terminal runs it and yields the answer."
    },
    {
      "id": "debug-reuse",
      "kind": "debug",
      "title": "The stream that ran twice",
      "prompt": "This program should print 3 then 12, but it crashes: IllegalStateException: stream has already been operated upon or closed. Fix it without losing either result.",
      "instructions": [
        "Read the exception: one stream, two terminal operations.",
        "A stream is single-use - the second count() is the crash.",
        "Build the stream twice from the list, or collect once and count the list."
      ],
      "starterCode": "import java.util.List;\n\npublic class Reuse {\n    public static void main(String[] args) {\n        List<Integer> numbers = List.of(4, 12, 7, 19, 25, 3);\n        var big = numbers.stream().filter(n -> n > 10);\n        System.out.println(big.count());\n        System.out.println(big.min(Integer::compareTo).orElse(0));\n    }\n}",
      "expectedOutput": "3\n12",
      "expectedBehaviour": "The count (3) and the minimum of the filtered values (12) both print.",
      "hints": [
        "big is one pipeline; count() consumed it.",
        "Run the filter fresh for the second question: numbers.stream().filter(...)...",
        "Or collect the filtered values into a list once, then count and min the list."
      ],
      "solution": {
        "code": "import java.util.List;\n\npublic class Reuse {\n    public static void main(String[] args) {\n        List<Integer> numbers = List.of(4, 12, 7, 19, 25, 3);\n        var big = numbers.stream().filter(n -> n > 10).toList();\n        System.out.println(big.size());\n        System.out.println(big.stream().min(Integer::compareTo).orElse(0));\n    }\n}",
        "explanation": "toList() gathers the filtered values once; the list can be asked any number of questions. Streams are one-shot; collections are not."
      },
      "support": {
        "simpler": "One stream, one terminal. Two questions = two streams, or collect in between.",
        "example": "var saved = stream.toList();\nsaved.size();\nsaved.stream()...",
        "steps": "1. End the first pipeline with toList().\n2. size() for the count.\n3. Stream the list again for the min.\n4. Run: 3 then 12."
      },
      "check": {
        "exactOutput": "3\n12",
        "sourceRequires": [
          {
            "pattern": /toList\s*\(\s*\)|collect\s*\(/,
            "message": "Collect the filtered values before asking two questions."
          }
        ],
        "sourceForbids": [],
        "failure": "Both answers must print without an IllegalStateException: 3 then 12."
      },
      "explanation": "The exception is the API defending its one-pass rule; collecting converts a spent pipeline into a reusable collection."
    },
    {
      "id": "recap",
      "kind": "summary",
      "title": "Common mistakes and lesson summary",
      "body": "\n**Common mistakes**\n\n- Running two terminal operations on one stream - IllegalStateException, every time.\n- Forgetting the terminal: a pipeline without one silently does nothing.\n- Calling `stream()` on a null collection - check the collection first.\n- Heavy work in `forEach` that belonged in a `map`, mutating shared state along the way.\n\n**Summary**\n\n- Pipeline = source -> intermediate (lazy) -> terminal (runs it).\n- filter selects, map transforms, sorted orders, limit bounds.\n- Terminals: forEach, toList/collect, count, reduce, anyMatch.\n- Streams are single-use; collect to a list to ask many questions.\n"
    },
    {
      "id": "review",
      "kind": "choice",
      "title": "Lesson review",
      "prompt": "What does List.of(1,2,3).stream().map(n -> n * 2) alone do?",
      "options": [
        {
          "value": "nothing",
          "label": "Nothing yet - there is no terminal, so the pipeline never runs",
          "feedback": "Correct - intermediate operations are lazy; without a terminal nothing executes."
        },
        {
          "value": "list",
          "label": "Builds a list of 2, 4, 6 immediately",
          "feedback": "That needs .toList(); the bare pipeline is inert."
        },
        {
          "value": "count",
          "label": "Returns 3",
          "feedback": "count() is a terminal - absent here."
        },
        {
          "value": "error",
          "label": "Throws immediately",
          "feedback": "Nothing runs, so nothing throws - the silence is the trap."
        }
      ],
      "correct": "nothing",
      "explanation": "Laziness means the pipeline is a plan; the terminal is the execution."
    }
  ],
  "commonMistakes": [
    {
      "mistake": "Reusing a spent stream",
      "fix": "Collect with toList() first, or build the stream again."
    },
    {
      "mistake": "Pipelines with no terminal operation",
      "fix": "End with forEach, toList, count, reduce or a match."
    },
    {
      "mistake": "Mutating shared state inside forEach",
      "fix": "Map to values and let the terminal collect the result."
    }
  ],
  "summary": [
    "Streams: source, lazy intermediates, one terminal.",
    "filter/map/sorted/limit compose the plan.",
    "toList/count/reduce/forEach run it.",
    "One stream, one terminal - collect for reuse."
  ]
};
