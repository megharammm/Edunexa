// Java Intermediate - Module 3, Lesson 4: Iterating and Removing Safely
// Java 21 (LTS); code activities are deterministic and require no stdin.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Iterating and Removing Safely",
  minutes: 27,
  objectives: [
    "Explain why modifying an ArrayList structurally during enhanced-for iteration is unsafe.",
    "Remove matching elements with Iterator.remove or collection removeIf.",
    "Use iterators only for the collection they traverse and verify the retained sequence."
  ],
  prerequisites: [
    "Java Basic: loops and ArrayList.",
    "Module 3: List and Set operations."
  ],
  steps: [
read("read-1", "An enhanced for hides the iterator", "A for-each loop is concise for reading values, but its iterator is managed behind the scenes. Removing directly from an ArrayList during that traversal can trigger ConcurrentModificationException or skip work. Do not structurally modify a collection behind the active iterator."),
read("read-2", "Iterator owns traversal and removal", "When removal depends on a condition during traversal, explicitly create an `Iterator<T>`. Call `next()`, inspect that item, and call `iterator.remove()` to remove the current element safely. Do not call `list.remove` instead; that bypasses the iterator's bookkeeping."),
read("read-3", "Bulk removal can be clearer", "For a simple predicate, `removeIf` expresses the intent directly and updates the collection safely. Choose one approach, not both at once. After removal, print the remaining list in its known sequence; a List keeps insertion order."),
  code(
    "guided-4",
    "Remove cancelled IDs with an iterator",
    {
      "prompt": "Use Iterator.remove to remove cancelled ID 8 from the list. Print remaining IDs in order: 3, 5, 9.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class IteratorDemo {\n    public static void main(String[] args) {\n        List<Integer> ids = new ArrayList<>(List.of(3, 8, 5, 9));\n        Iterator<Integer> iterator = ids.iterator();\n        while (iterator.hasNext()) {\n            int id = iterator.next();\n            // TODO: safely remove the cancelled ID 8.\n        }\n        for (int id : ids) System.out.println(id);\n    }\n}",
      "expectedOutput": "3\n5\n9",
      "expectedBehaviour": "3\n5\n9",
      "hints": [
        "Call next before deciding whether to remove that value.",
        "Use iterator.remove, not ids.remove.",
        "The iterator remains valid for the next element."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class IteratorDemo {\n    public static void main(String[] args) {\n        List<Integer> ids = new ArrayList<>(List.of(3, 8, 5, 9));\n        Iterator<Integer> iterator = ids.iterator();\n        while (iterator.hasNext()) {\n            int id = iterator.next();\n            if (id == 8) iterator.remove();\n        }\n        for (int id : ids) System.out.println(id);\n    }\n}",
        "explanation": "Iterator.remove updates both the list and the active iterator consistently."
      },
      "support": {
        "simpler": "The iterator can safely remove the element it just returned.",
        "example": "if (id == cancelledId) iterator.remove();",
        "steps": "1. Traverse with while/hasNext. 2. Read with next. 3. Remove matching item via iterator."
      },
      "check": {
        "exactOutput": "3\n5\n9",
        "sourceRequires": [
          {
            "pattern": new RegExp("Iterator<Integer>"),
            "message": "Solution must include Iterator<Integer>."
          },
          {
            "pattern": new RegExp("iterator\\.remove\\(\\)"),
            "message": "Solution must include iterator.remove()."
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
        "failure": "Expected exact output:\n3\n5\n9"
      },
      "explanation": "Iterator.remove updates both the list and the active iterator consistently."
    }
  ),
  code(
    "independent-4",
    "Use removeIf for archived events",
    {
      "prompt": "Remove all archived event names with removeIf. Print remaining events in order: `Hack Night`, then `Film Club`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class RemoveIfDemo {\n    public static void main(String[] args) {\n        List<String> events = new ArrayList<>(List.of(\n            \"Hack Night\", \"archived:Old Fair\", \"Film Club\", \"archived:Old Talk\"));\n        // TODO: remove values whose names start with archived:.\n        for (String event : events) System.out.println(event);\n    }\n}",
      "expectedOutput": "Hack Night\nFilm Club",
      "expectedBehaviour": "Hack Night\nFilm Club",
      "hints": [
        "removeIf takes a predicate returning true for elements to delete.",
        "Use startsWith with the exact archived prefix.",
        "Print after the predicate has completed."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class RemoveIfDemo {\n    public static void main(String[] args) {\n        List<String> events = new ArrayList<>(List.of(\n            \"Hack Night\", \"archived:Old Fair\", \"Film Club\", \"archived:Old Talk\"));\n        events.removeIf(event -> event.startsWith(\"archived:\"));\n        for (String event : events) System.out.println(event);\n    }\n}",
        "explanation": "removeIf performs the structural edits as a collection operation, without mutating behind an enhanced-for loop."
      },
      "support": {
        "simpler": "A single matching rule is concise with Collection.removeIf.",
        "example": "events.removeIf(event -> event.startsWith(\"archived:\"));",
        "steps": "1. Write the predicate. 2. Remove matching items. 3. Print survivors."
      },
      "check": {
        "exactOutput": "Hack Night\nFilm Club",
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
        "failure": "Expected exact output:\nHack Night\nFilm Club"
      },
      "explanation": "removeIf performs the structural edits as a collection operation, without mutating behind an enhanced-for loop."
    }
  ),
  debug(
    "debug-4",
    "Removing in for-each breaks traversal",
    {
      "prompt": "This loop removes cancelled ID 8 directly from the list while for-each is traversing it and fails. Replace the traversal with an Iterator and remove safely. Expected 3, 5, 9 on separate lines.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class RemoveBug {\n    public static void main(String[] args) {\n        List<Integer> ids = new ArrayList<>(List.of(3, 8, 5, 9));\n        for (int id : ids) {\n            if (id == 8) ids.remove(Integer.valueOf(id));\n        }\n        for (int id : ids) System.out.println(id);\n    }\n}",
      "expectedOutput": "3\n5\n9",
      "expectedBehaviour": "3\n5\n9",
      "hints": [
        "The active for-each iterator detects external structural modification.",
        "Create an explicit Iterator and use its remove method.",
        "Do not call ids.remove inside the traversal."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class RemoveBug {\n    public static void main(String[] args) {\n        List<Integer> ids = new ArrayList<>(List.of(3, 8, 5, 9));\n        Iterator<Integer> iterator = ids.iterator();\n        while (iterator.hasNext()) {\n            int id = iterator.next();\n            if (id == 8) iterator.remove();\n        }\n        for (int id : ids) System.out.println(id);\n    }\n}",
        "explanation": "Direct list mutation invalidates the iterator used by the enhanced-for loop. Explicit iterator removal keeps the traversal state consistent."
      },
      "support": {
        "simpler": "Give the active iterator ownership of both traversal and removal.",
        "example": "Iterator<Integer> iterator = ids.iterator();",
        "steps": "1. Replace for-each with while/hasNext. 2. Call next. 3. Use iterator.remove."
      },
      "check": {
        "exactOutput": "3\n5\n9",
        "sourceRequires": [
          {
            "pattern": new RegExp("Iterator<Integer>"),
            "message": "Solution must include Iterator<Integer>."
          },
          {
            "pattern": new RegExp("iterator\\.remove\\(\\)"),
            "message": "Solution must include iterator.remove()."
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
        "failure": "Expected exact output:\n3\n5\n9"
      },
      "explanation": "Direct list mutation invalidates the iterator used by the enhanced-for loop. Explicit iterator removal keeps the traversal state consistent."
    }
  ),
  summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Calling list.remove inside enhanced-for: Use Iterator.remove or removeIf instead.\n\n- Calling iterator.remove before next: Remove is legal only after next and at most once per next call.\n\n- Using removeIf while separately traversing the same collection: Choose one removal strategy and keep mutation ownership clear.\n\n**Summary**\n\n- Do not structurally mutate an ArrayList behind its active enhanced-for iterator.\n- Use Iterator.remove during conditional traversal or removeIf for a simple predicate.\n- A List retains survivor order, which makes post-removal verification straightforward."),
  choice("review", "Lesson review", {
      prompt: "Which is safe when removing matching items during traversal of an ArrayList?",
      options: [
        { value: "iterator", label: "Use an explicit Iterator and call iterator.remove() after next().", feedback: "Correct - this choice matches the contract and requirements." },
        { value: "direct", label: "Call list.remove from inside enhanced-for.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "index", label: "Always remove by index inside a for-each loop.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "catch", label: "Catch ConcurrentModificationException and continue.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." }
      ],
      correct: "iterator",
      explanation: "The active iterator must perform the removal, or use a collection method such as removeIf for a simple predicate."
    })
  ],
  commonMistakes: [
    { mistake: "Calling list.remove inside enhanced-for", fix: "Use Iterator.remove or removeIf instead." },
    { mistake: "Calling iterator.remove before next", fix: "Remove is legal only after next and at most once per next call." },
    { mistake: "Using removeIf while separately traversing the same collection", fix: "Choose one removal strategy and keep mutation ownership clear." }
  ],
  summary: [
    "Do not structurally mutate an ArrayList behind its active enhanced-for iterator.",
    "Use Iterator.remove during conditional traversal or removeIf for a simple predicate.",
    "A List retains survivor order, which makes post-removal verification straightforward."
  ]
};
