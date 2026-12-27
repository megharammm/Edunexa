// Java Intermediate - Module 3, Lesson 5: Module 3 Assessment
// Java 21 (LTS); code activities are deterministic and require no stdin.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Module 3 Assessment",
  minutes: 35,
  objectives: [
    "Combine generics with List, Set and Map to model typed event registrations.",
    "Use value equality for unique entries and sort map/set-derived output before printing.",
    "Remove filtered items safely and produce deterministic assessment output."
  ],
  prerequisites: [
    "Module 3 Lessons 1-4: generics, collection choices, equality/ordering and safe removal.",
    "Module 2: classes, exceptions and file handling."
  ],
  steps: [
read("read-1", "Assessment brief: typed registrations", "Build a small registration report from typed data. IDs map to attendee names, a Set records unique IDs, and a List holds events in order. No raw collection or cast is needed: each type tells the compiler what the program may store."),
read("read-2", "Collection contracts work together", "Use Map for lookup, Set for uniqueness and List for sequence. Value equality matters when custom objects participate in a Set. Before printing Map or Set-derived data, explicitly sort it; collection implementation details must not decide the assessment's output."),
read("read-3", "Make filtering and output testable", "Remove archived entries with an iterator or removeIf, then print known survivors. A small program is easier to verify when the expected lines are exact and the input is built in code. Keep the responsibilities separate: add, filter, order, report."),
  code(
    "guided-5",
    "Report unique attendee counts",
    {
      "prompt": "Count attendee names in a Map, then print names sorted with their counts. Input Ada, Bo, Ada, Eve produces `Ada=2`, `Bo=1`, `Eve=1`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class ModuleThreeCheck {\n    public static void main(String[] args) {\n        String[] attendees = {\"Ada\", \"Bo\", \"Ada\", \"Eve\"};\n        Map<String, Integer> counts = new HashMap<>();\n        // TODO: count each attendee.\n        // TODO: sort names and print name=count.\n    }\n}",
      "expectedOutput": "Ada=2\nBo=1\nEve=1",
      "expectedBehaviour": "Ada=2\nBo=1\nEve=1",
      "hints": [
        "Use getOrDefault to start a new count at zero.",
        "Map keySet has no promised order.",
        "Sort a copied key list before printing."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class ModuleThreeCheck {\n    public static void main(String[] args) {\n        String[] attendees = {\"Ada\", \"Bo\", \"Ada\", \"Eve\"};\n        Map<String, Integer> counts = new HashMap<>();\n        for (String name : attendees) counts.put(name, counts.getOrDefault(name, 0) + 1);\n        List<String> names = new ArrayList<>(counts.keySet());\n        Collections.sort(names);\n        for (String name : names) System.out.println(name + \"=\" + counts.get(name));\n    }\n}",
        "explanation": "The typed map makes counting direct; sorted keys guarantee deterministic report order."
      },
      "support": {
        "simpler": "Count in Map, then sort keys for stable output.",
        "example": "counts.put(name, counts.getOrDefault(name, 0) + 1);",
        "steps": "1. Build counts. 2. Copy/sort names. 3. Print each count."
      },
      "check": {
        "exactOutput": "Ada=2\nBo=1\nEve=1",
        "sourceRequires": [
          {
            "pattern": new RegExp("Map<String, Integer>"),
            "message": "Solution must include Map<String, Integer>."
          },
          {
            "pattern": new RegExp("getOrDefault"),
            "message": "Solution must include getOrDefault."
          },
          {
            "pattern": new RegExp("Collections\\.sort"),
            "message": "Solution must include Collections.sort."
          },
          {
            "pattern": new RegExp("keySet\\(\\)"),
            "message": "Solution must include keySet()."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 3,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nAda=2\nBo=1\nEve=1"
      },
      "explanation": "The typed map makes counting direct; sorted keys guarantee deterministic report order."
    }
  ),
  code(
    "independent-5",
    "Filter and order capacity alerts",
    {
      "prompt": "Use a generic helper to copy integers above the threshold from a list, then sort and print. For 12, 4, 20, 9 with threshold 10, print 12 then 20.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class ModuleThreeCheck {\n    // TODO: generic helper receives values and a threshold; return values > threshold.\n    public static void main(String[] args) {\n        List<Integer> capacities = List.of(12, 4, 20, 9);\n        List<Integer> alerts = above(capacities, 10);\n        Collections.sort(alerts);\n        for (int alert : alerts) System.out.println(alert);\n    }\n}",
      "expectedOutput": "12\n20",
      "expectedBehaviour": "12\n20",
      "hints": [
        "Bound T with Comparable<T> so values can be compared.",
        "Create a fresh result list instead of changing the input.",
        "Keep the final sort before printing."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class ModuleThreeCheck {\n    static <T extends Comparable<T>> List<T> above(List<T> values, T threshold) {\n        List<T> result = new ArrayList<>();\n        for (T value : values) if (value.compareTo(threshold) > 0) result.add(value);\n        return result;\n    }\n    public static void main(String[] args) {\n        List<Integer> capacities = List.of(12, 4, 20, 9);\n        List<Integer> alerts = above(capacities, 10);\n        Collections.sort(alerts);\n        for (int alert : alerts) System.out.println(alert);\n    }\n}",
        "explanation": "The bounded generic helper reuses one filtering algorithm for comparable types; sorting the result makes its output explicit."
      },
      "support": {
        "simpler": "A comparable type parameter supplies an ordering operation.",
        "example": "static <T extends Comparable<T>> List<T> above(...) { ... }",
        "steps": "1. Declare bounded T. 2. Copy only values above threshold. 3. Sort result and print."
      },
      "check": {
        "exactOutput": "12\n20",
        "sourceRequires": [
          {
            "pattern": new RegExp("static <T extends Comparable<T>>"),
            "message": "Solution must declare a Comparable-bounded generic type parameter."
          },
          {
            "pattern": new RegExp("List<T>"),
            "message": "Solution must include List<T>."
          },
          {
            "pattern": new RegExp("compareTo\\(threshold\\)"),
            "message": "Solution must compare each value with the threshold."
          },
          {
            "pattern": new RegExp("Collections\\.sort"),
            "message": "Solution must include Collections.sort."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 2,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\n12\n20"
      },
      "explanation": "The bounded generic helper reuses one filtering algorithm for comparable types; sorting the result makes its output explicit."
    }
  ),
  debug(
    "debug-5",
    "Removing archived events skips one",
    {
      "prompt": "The index loop increments after removing an archived event, skipping the next element after it. Replace it with safe removeIf; expected `Open Mic`, `Hack Night`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class ModuleThreeCheck {\n    public static void main(String[] args) {\n        List<String> events = new ArrayList<>(List.of(\n            \"archived:Old Fair\", \"archived:Old Talk\", \"Open Mic\", \"Hack Night\"));\n        for (int i = 0; i < events.size(); i++) {\n            if (events.get(i).startsWith(\"archived:\")) events.remove(i);\n        }\n        for (String event : events) System.out.println(event);\n    }\n}",
      "expectedOutput": "Open Mic\nHack Night",
      "expectedBehaviour": "Open Mic\nHack Night",
      "hints": [
        "Removing index i shifts the next item into i, but the loop increments.",
        "removeIf applies the predicate safely across the collection.",
        "Print the remaining list after filtering."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class ModuleThreeCheck {\n    public static void main(String[] args) {\n        List<String> events = new ArrayList<>(List.of(\n            \"archived:Old Fair\", \"archived:Old Talk\", \"Open Mic\", \"Hack Night\"));\n        events.removeIf(event -> event.startsWith(\"archived:\"));\n        for (String event : events) System.out.println(event);\n    }\n}",
        "explanation": "The original index loop skipped a shifted archived item. removeIf handles the traversal and structural changes together."
      },
      "support": {
        "simpler": "Do not increment an index past a shifted element; express the removal predicate once.",
        "example": "events.removeIf(event -> event.startsWith(\"archived:\"));",
        "steps": "1. Remove the index loop. 2. Add a removeIf predicate. 3. Verify both survivors."
      },
      "check": {
        "exactOutput": "Open Mic\nHack Night",
        "sourceRequires": [
          {
            "pattern": new RegExp("removeIf"),
            "message": "Solution must include removeIf."
          },
          {
            "pattern": new RegExp("startsWith\\(\"archived:\"\\)"),
            "message": "Solution must include startsWith(\"archived:\")."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 2,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nOpen Mic\nHack Night"
      },
      "explanation": "The original index loop skipped a shifted archived item. removeIf handles the traversal and structural changes together."
    }
  ),
  summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Printing HashMap or HashSet directly: Sort keys or values before printing when order matters.\n\n- Removing from an indexed list without accounting for shifts: Use removeIf or an iterator's remove method.\n\n- Using raw collection types in a typed report: Keep key, value and element types explicit.\n\n**Summary**\n\n- Choose each collection by its contract and retain type parameters throughout.\n- Explicit equality and ordering rules make collection behavior predictable.\n- Sort before printing Map/Set-derived results and remove through safe APIs."),
  choice("review", "Lesson review", {
      prompt: "Which sequence best ensures reproducible output from a HashMap-based report?",
      options: [
        { value: "sorted", label: "Copy keys to a list, sort the list, then print values in that key order.", feedback: "Correct - this choice matches the contract and requirements." },
        { value: "direct", label: "Print map.entrySet directly and trust its iteration order.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "sleep", label: "Pause between output lines so the hash table settles.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "raw", label: "Use a raw Map and cast keys during printing.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." }
      ],
      correct: "sorted",
      explanation: "HashMap iteration order is not a reporting guarantee; explicit sorting supplies deterministic order."
    })
  ],
  commonMistakes: [
    { mistake: "Printing HashMap or HashSet directly", fix: "Sort keys or values before printing when order matters." },
    { mistake: "Removing from an indexed list without accounting for shifts", fix: "Use removeIf or an iterator's remove method." },
    { mistake: "Using raw collection types in a typed report", fix: "Keep key, value and element types explicit." }
  ],
  summary: [
    "Choose each collection by its contract and retain type parameters throughout.",
    "Explicit equality and ordering rules make collection behavior predictable.",
    "Sort before printing Map/Set-derived results and remove through safe APIs."
  ]
};
