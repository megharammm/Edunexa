// Java Intermediate - Module 3, Lesson 2: List, Set, Map
// Java 21 (LTS); code activities are deterministic and require no stdin.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "List, Set, Map",
  minutes: 28,
  objectives: [
    "Choose List for ordered duplicates, Set for uniqueness, and Map for key-to-value lookup.",
    "Use collection interfaces with concrete implementations suited to the task.",
    "Sort Set or Map data explicitly before printing when order matters."
  ],
  prerequisites: [
    "Module 3 Lesson 1: parameterized types and generic collections.",
    "Java Basic: arrays, loops and ArrayList."
  ],
  steps: [
read("read-1", "Choose by the question", "A `List` preserves sequence and allows duplicates. A `Set` answers whether a distinct value is present. A `Map<K,V>` associates each key with one value. Choose based on the operation the program needs, not on a familiar class name."),
read("read-2", "Program to the interface", "Declare a variable as `List<String>` and construct an `ArrayList<>`, or declare `Set<String>` and construct a `HashSet<>`. The interface describes available operations while the implementation supplies behavior. `Map` stores key/value pairs; adding an existing key replaces its prior value."),
read("read-3", "Hashing does not promise display order", "HashSet and HashMap are optimized for lookup, not a stable print sequence. If output order matters, copy values and sort them, or use a sorted structure. In these lessons, sort before printing Set/Map contents so output stays deterministic across runs."),
  code(
    "guided-2",
    "Count words with a map",
    {
      "prompt": "Count the words `tea, rice, tea, pear` in a Map, then print entries by key order: `pear=1`, `rice=1`, `tea=2`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class CollectionDemo {\n    public static void main(String[] args) {\n        String[] words = {\"tea\", \"rice\", \"tea\", \"pear\"};\n        Map<String, Integer> counts = new HashMap<>();\n        // TODO: count each word with getOrDefault.\n        // TODO: sort keys before printing key=count.\n    }\n}",
      "expectedOutput": "pear=1\nrice=1\ntea=2",
      "expectedBehaviour": "pear=1\nrice=1\ntea=2",
      "hints": [
        "getOrDefault(word, 0) supplies the first count.",
        "Copy keySet into a list and sort that list.",
        "Print only after sorting keys."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class CollectionDemo {\n    public static void main(String[] args) {\n        String[] words = {\"tea\", \"rice\", \"tea\", \"pear\"};\n        Map<String, Integer> counts = new HashMap<>();\n        for (String word : words) {\n            counts.put(word, counts.getOrDefault(word, 0) + 1);\n        }\n        List<String> keys = new ArrayList<>(counts.keySet());\n        Collections.sort(keys);\n        for (String key : keys) {\n            System.out.println(key + \"=\" + counts.get(key));\n        }\n    }\n}",
        "explanation": "Map gives direct key-to-count lookup; sorting a copied key list makes printed order deterministic."
      },
      "support": {
        "simpler": "Count with Map.put, then sort its keys before output.",
        "example": "counts.put(word, counts.getOrDefault(word, 0) + 1);",
        "steps": "1. Visit each word. 2. Update its count. 3. Sort keys and print."
      },
      "check": {
        "exactOutput": "pear=1\nrice=1\ntea=2",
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
            "pattern": new RegExp("keySet\\(\\)"),
            "message": "Solution must include keySet()."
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
        "minOutputLines": 3,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\npear=1\nrice=1\ntea=2"
      },
      "explanation": "Map gives direct key-to-count lookup; sorting a copied key list makes printed order deterministic."
    }
  ),
  code(
    "independent-2",
    "Deduplicate and sort tags",
    {
      "prompt": "Use a Set to remove duplicate tags from `java, rust, java, go`; sort before printing. Expected: `go`, `java`, `rust`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class TagDemo {\n    public static void main(String[] args) {\n        String[] input = {\"java\", \"rust\", \"java\", \"go\"};\n        Set<String> tags = new HashSet<>();\n        // TODO: add every input tag.\n        // TODO: copy to a List, sort, and print each tag.\n    }\n}",
      "expectedOutput": "go\njava\nrust",
      "expectedBehaviour": "go\njava\nrust",
      "hints": [
        "Set.add ignores a duplicate value.",
        "HashSet iteration order is not guaranteed.",
        "Sort a list copied from the set before printing."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class TagDemo {\n    public static void main(String[] args) {\n        String[] input = {\"java\", \"rust\", \"java\", \"go\"};\n        Set<String> tags = new HashSet<>();\n        for (String tag : input) tags.add(tag);\n        List<String> sorted = new ArrayList<>(tags);\n        Collections.sort(sorted);\n        for (String tag : sorted) System.out.println(tag);\n    }\n}",
        "explanation": "The Set answers the uniqueness question, while explicit sorting provides deterministic output independent of hash iteration order."
      },
      "support": {
        "simpler": "Set handles uniqueness; a sorted List handles readable output order.",
        "example": "List<String> sorted = new ArrayList<>(tags);\nCollections.sort(sorted);",
        "steps": "1. Add all tags to the Set. 2. Copy to List. 3. Sort and print."
      },
      "check": {
        "exactOutput": "go\njava\nrust",
        "sourceRequires": [
          {
            "pattern": new RegExp("Set<String>"),
            "message": "Solution must include Set<String>."
          },
          {
            "pattern": new RegExp("HashSet"),
            "message": "Solution must include HashSet."
          },
          {
            "pattern": new RegExp("Collections\\.sort"),
            "message": "Solution must include Collections.sort."
          },
          {
            "pattern": new RegExp("new ArrayList<>\\(tags\\)"),
            "message": "Solution must include new ArrayList<>(tags)."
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
        "failure": "Expected exact output:\ngo\njava\nrust"
      },
      "explanation": "The Set answers the uniqueness question, while explicit sorting provides deterministic output independent of hash iteration order."
    }
  ),
  debug(
    "debug-2",
    "Duplicate registrations counted twice",
    {
      "prompt": "A student is registered twice because the program stores IDs in a List. Fix the data structure to enforce uniqueness and sort before printing. Expected `count=3`, then IDs 104, 208, 311.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class RegistrationBug {\n    public static void main(String[] args) {\n        List<Integer> ids = new ArrayList<>();\n        ids.add(311);\n        ids.add(104);\n        ids.add(208);\n        ids.add(104);\n        System.out.println(\"count=\" + ids.size());\n        for (int id : ids) System.out.println(id);\n    }\n}",
      "expectedOutput": "count=3\n104\n208\n311",
      "expectedBehaviour": "count=3\n104\n208\n311",
      "hints": [
        "The List preserves duplicates, which is not the desired registration rule.",
        "Use a Set for uniqueness.",
        "Sort a copy before printing because HashSet has no ordering guarantee."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class RegistrationBug {\n    public static void main(String[] args) {\n        Set<Integer> ids = new HashSet<>();\n        ids.add(311);\n        ids.add(104);\n        ids.add(208);\n        ids.add(104);\n        List<Integer> sorted = new ArrayList<>(ids);\n        Collections.sort(sorted);\n        System.out.println(\"count=\" + ids.size());\n        for (int id : sorted) System.out.println(id);\n    }\n}",
        "explanation": "The duplicated ID is a data-model bug: registration is unique by ID, so Set is the correct abstraction. Sorting separately makes output stable."
      },
      "support": {
        "simpler": "Use Set for distinct IDs and a sorted copy for output.",
        "example": "Set<Integer> ids = new HashSet<>();",
        "steps": "1. Replace List with Set. 2. Copy and sort. 3. Print count and IDs."
      },
      "check": {
        "exactOutput": "count=3\n104\n208\n311",
        "sourceRequires": [
          {
            "pattern": new RegExp("Set<Integer>"),
            "message": "Solution must include Set<Integer>."
          },
          {
            "pattern": new RegExp("HashSet"),
            "message": "Solution must include HashSet."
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
        "minOutputLines": 4,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\ncount=3\n104\n208\n311"
      },
      "explanation": "The duplicated ID is a data-model bug: registration is unique by ID, so Set is the correct abstraction. Sorting separately makes output stable."
    }
  ),
  summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Using List when uniqueness is required: Use Set when duplicates are not valid data.\n\n- Assuming HashSet or HashMap iteration is sorted: Sort a copy or use a sorted implementation before printing.\n\n- Using Map as a list of pairs: Model direct key-to-value lookup with Map<K,V> and choose meaningful key/value types.\n\n**Summary**\n\n- List preserves sequence and permits duplicates; Set enforces uniqueness; Map associates keys and values.\n- Use interfaces for declarations and suitable implementations for construction.\n- Sort Set/Map data before printing when deterministic order is required."),
  choice("review", "Lesson review", {
      prompt: "Which collection best models unique student IDs when lookup by ID is required?",
      options: [
        { value: "map", label: "Map<Integer, Student>, because each ID maps to one student record.", feedback: "Correct - this choice matches the contract and requirements." },
        { value: "list", label: "ArrayList<Integer>, because a list automatically removes duplicates.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "set", label: "HashSet<Integer>, because it represents unique values and supports membership lookup.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "array", label: "int[] only, because arrays guarantee uniqueness.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." }
      ],
      correct: "map",
      explanation: "A Map naturally associates an ID key with a Student value; a Set is suitable for IDs alone, but not the record lookup described."
    })
  ],
  commonMistakes: [
    { mistake: "Using List when uniqueness is required", fix: "Use Set when duplicates are not valid data." },
    { mistake: "Assuming HashSet or HashMap iteration is sorted", fix: "Sort a copy or use a sorted implementation before printing." },
    { mistake: "Using Map as a list of pairs", fix: "Model direct key-to-value lookup with Map<K,V> and choose meaningful key/value types." }
  ],
  summary: [
    "List preserves sequence and permits duplicates; Set enforces uniqueness; Map associates keys and values.",
    "Use interfaces for declarations and suitable implementations for construction.",
    "Sort Set/Map data before printing when deterministic order is required."
  ]
};
