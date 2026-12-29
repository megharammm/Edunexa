// Java Intermediate - Module 4, Lesson 4: Final Project: Campus Event Manager
// Java 21 (LTS); code activities are deterministic and require no stdin.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Final Project: Campus Event Manager",
  minutes: 45,
  objectives: [
    "Build a small event manager with validated event data and composition-based notification.",
    "Use a Map for unique event lookup and sort map-derived output before printing.",
    "Persist and reload a deterministic event report with a self-created temp file and try-with-resources."
  ],
  prerequisites: [
    "Module 1: classes, encapsulation, interfaces and polymorphism.",
    "Module 2: exceptions and try-with-resources file IO.",
    "Module 3: generics, collections, equality, ordering and safe iteration.",
    "Module 4 Lessons 1-3: composition, records/enums and small test habits."
  ],
  steps: [
read("read-1", "Project brief: manage campus events", "Build a console-style model for campus events. Each event has an ID, name, day and capacity; the manager registers and cancels events, lists them by day, and counts attendees. Keep methods small and validate values at object boundaries."),
read("read-2", "Compose roles and choose collections", "Use a `Map<String, Event>` for lookup by ID and a notification interface for announcements. Records or a small class can model immutable event data. A duplicate ID or full capacity should be rejected explicitly rather than silently overwriting or exceeding a limit."),
read("read-3", "Persistence is a round trip", "For this lesson's runnable project slice, create a temp file in the program, write a sorted event summary with a try-with-resources writer, then read it back after the writer closes. Delete the temp file in a finally block. No fixed paths, pre-existing files or stdin are needed; exact output makes the round trip testable."),
  code(
    "guided-4",
    "Register and list events",
    {
      "prompt": "Create validated Event records and an EventManager backed by Map<String, Event>. Register two events, then list them sorted by ID, printing `E1=Art Fair`, `E2=Hack Night`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class CampusEvents {\n    record Event(String id, String name, int day, int capacity) {\n        // TODO: reject blank id/name and day/capacity below 1.\n    }\n    static class EventManager {\n        private final Map<String, Event> events = new HashMap<>();\n        void register(Event event) {\n            // TODO: reject duplicate id.\n        }\n        void list() {\n            // TODO: sort IDs before printing id=name.\n        }\n    }\n    public static void main(String[] args) {\n        EventManager manager = new EventManager();\n        manager.register(new Event(\"E2\", \"Hack Night\", 5, 40));\n        manager.register(new Event(\"E1\", \"Art Fair\", 2, 80));\n        manager.list();\n    }\n}",
      "expectedOutput": "E1=Art Fair\nE2=Hack Night",
      "expectedBehaviour": "E1=Art Fair\nE2=Hack Night",
      "hints": [
        "Use the record compact constructor to enforce the event invariant.",
        "putIfAbsent returns null only when the key was absent.",
        "Copy and sort Map keys before listing."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class CampusEvents {\n    record Event(String id, String name, int day, int capacity) {\n        public Event {\n            if (id == null || id.isBlank() || name == null || name.isBlank() || day < 1 || capacity < 1) {\n                throw new IllegalArgumentException(\"invalid event\");\n            }\n        }\n    }\n    static class EventManager {\n        private final Map<String, Event> events = new HashMap<>();\n        void register(Event event) {\n            if (events.putIfAbsent(event.id(), event) != null) throw new IllegalArgumentException(\"duplicate id\");\n        }\n        void list() {\n            List<String> ids = new ArrayList<>(events.keySet());\n            Collections.sort(ids);\n            for (String id : ids) System.out.println(id + \"=\" + events.get(id).name());\n        }\n    }\n    public static void main(String[] args) {\n        EventManager manager = new EventManager();\n        manager.register(new Event(\"E2\", \"Hack Night\", 5, 40));\n        manager.register(new Event(\"E1\", \"Art Fair\", 2, 80));\n        manager.list();\n    }\n}",
        "explanation": "The slice combines validated record data, key-based lookup, duplicate rejection and explicit sorting for stable map output."
      },
      "support": {
        "simpler": "Validate at the record boundary, reject duplicate keys, and sort keys before display.",
        "example": "events.putIfAbsent(event.id(), event)",
        "steps": "1. Validate Event. 2. Register only new IDs. 3. Sort IDs and list."
      },
      "check": {
        "exactOutput": "E1=Art Fair\nE2=Hack Night",
        "sourceRequires": [
          {
            "pattern": new RegExp("record Event\\(String id, String name, int day, int capacity\\)"),
            "message": "Solution must include record Event(String id, String name, int day, int capacity)."
          },
          {
            "pattern": new RegExp("Map<String, Event>"),
            "message": "Solution must include Map<String, Event>."
          },
          {
            "pattern": new RegExp("putIfAbsent"),
            "message": "Solution must include putIfAbsent."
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
        "failure": "Expected exact output:\nE1=Art Fair\nE2=Hack Night"
      },
      "explanation": "The slice combines validated record data, key-based lookup, duplicate rejection and explicit sorting for stable map output."
    }
  ),
  code(
    "independent-4",
    "Persist and reload the event schedule",
    {
      "prompt": "Create a temp file, write `2|Art Fair` and `5|Hack Night` using a try-with-resources BufferedWriter, close it, read with a try-with-resources BufferedReader, print `loaded=2` and each row, then delete the file.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.io.*;\nimport java.nio.file.*;\npublic class CampusPersistence {\n    public static void main(String[] args) {\n        Path path = null;\n        try {\n            path = Files.createTempFile(\"campus-events\", \".txt\");\n            // TODO: write two rows in try-with-resources.\n            // TODO: read rows in try-with-resources and print count + lines.\n        } catch (IOException e) {\n            System.out.println(\"io error\");\n        } finally {\n            if (path != null) {\n                try { Files.deleteIfExists(path); } catch (IOException ignored) { }\n            }\n        }\n    }\n}",
      "expectedOutput": "loaded=2\n2|Art Fair\n5|Hack Night",
      "expectedBehaviour": "loaded=2\n2|Art Fair\n5|Hack Night",
      "hints": [
        "Create the temp file inside main, not at a fixed path.",
        "Close the writer before opening the reader.",
        "Use finally to delete the created path."
      ],
      "solution": {
        "code": "import java.io.*;\nimport java.nio.file.*;\nimport java.util.*;\npublic class CampusPersistence {\n    public static void main(String[] args) {\n        Path path = null;\n        try {\n            path = Files.createTempFile(\"campus-events\", \".txt\");\n            try (BufferedWriter writer = Files.newBufferedWriter(path)) {\n                writer.write(\"2|Art Fair\"); writer.newLine();\n                writer.write(\"5|Hack Night\"); writer.newLine();\n            }\n            List<String> rows = new ArrayList<>();\n            try (BufferedReader reader = Files.newBufferedReader(path)) {\n                String line;\n                while ((line = reader.readLine()) != null) rows.add(line);\n            }\n            System.out.println(\"loaded=\" + rows.size());\n            for (String row : rows) System.out.println(row);\n        } catch (IOException e) {\n            System.out.println(\"io error\");\n        } finally {\n            if (path != null) {\n                try { Files.deleteIfExists(path); } catch (IOException ignored) { }\n            }\n        }\n    }\n}",
        "explanation": "The writer closes before the reader opens, so the round trip sees complete data; finally cleans up the self-created file."
      },
      "support": {
        "simpler": "Sequential resource blocks establish the write-close-read order.",
        "example": "try (BufferedWriter writer = Files.newBufferedWriter(path)) { ... }",
        "steps": "1. Create temp file. 2. Write and close. 3. Read, print, clean up."
      },
      "check": {
        "exactOutput": "loaded=2\n2|Art Fair\n5|Hack Night",
        "sourceRequires": [
          {
            "pattern": new RegExp("Files\\.createTempFile"),
            "message": "Solution must include Files.createTempFile."
          },
          {
            "pattern": new RegExp("try \\(BufferedWriter"),
            "message": "Solution must include try (BufferedWriter."
          },
          {
            "pattern": new RegExp("try \\(BufferedReader"),
            "message": "Solution must include try (BufferedReader."
          },
          {
            "pattern": new RegExp("Files\\.deleteIfExists"),
            "message": "Solution must include Files.deleteIfExists."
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
        "failure": "Expected exact output:\nloaded=2\n2|Art Fair\n5|Hack Night"
      },
      "explanation": "The writer closes before the reader opens, so the round trip sees complete data; finally cleans up the self-created file."
    }
  ),
  debug(
    "debug-4",
    "The schedule is read before it is saved",
    {
      "prompt": "The program opens a reader before writing, so the report is empty. Move the write into a try-with-resources block first, then read after close. Expected two loaded rows in sorted order.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.io.*;\nimport java.nio.file.*;\nimport java.util.*;\npublic class CampusRoundTripBug {\n    public static void main(String[] args) {\n        Path path = null;\n        try {\n            path = Files.createTempFile(\"campus\", \".txt\");\n            List<String> rows = new ArrayList<>();\n            try (BufferedReader reader = Files.newBufferedReader(path)) {\n                String line; while ((line = reader.readLine()) != null) rows.add(line);\n            }\n            Files.writeString(path, \"5|Hack Night\\n2|Art Fair\\n\");\n            Collections.sort(rows); // BUG: sorting an empty, premature read.\n            System.out.println(\"loaded=\" + rows.size());\n            for (String row : rows) System.out.println(row);\n        } catch (IOException e) {\n            System.out.println(\"io error\");\n        } finally {\n            if (path != null) { try { Files.deleteIfExists(path); } catch (IOException ignored) { } }\n        }\n    }\n}",
      "expectedOutput": "loaded=2\n2|Art Fair\n5|Hack Night",
      "expectedBehaviour": "loaded=2\n2|Art Fair\n5|Hack Night",
      "hints": [
        "Read-after-write ordering matters; the file starts empty.",
        "Write with a try-with-resources writer first.",
        "Open the reader only after the writer closes, then sort loaded rows."
      ],
      "solution": {
        "code": "import java.io.*;\nimport java.nio.file.*;\nimport java.util.*;\npublic class CampusRoundTripBug {\n    public static void main(String[] args) {\n        Path path = null;\n        try {\n            path = Files.createTempFile(\"campus\", \".txt\");\n            try (BufferedWriter writer = Files.newBufferedWriter(path)) {\n                writer.write(\"5|Hack Night\"); writer.newLine();\n                writer.write(\"2|Art Fair\"); writer.newLine();\n            }\n            List<String> rows = new ArrayList<>();\n            try (BufferedReader reader = Files.newBufferedReader(path)) {\n                String line; while ((line = reader.readLine()) != null) rows.add(line);\n            }\n            Collections.sort(rows);\n            System.out.println(\"loaded=\" + rows.size());\n            for (String row : rows) System.out.println(row);\n        } catch (IOException e) {\n            System.out.println(\"io error\");\n        } finally {\n            if (path != null) { try { Files.deleteIfExists(path); } catch (IOException ignored) { } }\n        }\n    }\n}",
        "explanation": "The starter reads before writing, so it collects no rows. A sequential writer block followed by a reader block fixes the actual ordering bug and uses resource-safe IO."
      },
      "support": {
        "simpler": "Complete the persistence write before opening the reader.",
        "example": "try (BufferedWriter writer = Files.newBufferedWriter(path)) { ... }",
        "steps": "1. Create file. 2. Write and close. 3. Read all rows, sort, print and delete."
      },
      "check": {
        "exactOutput": "loaded=2\n2|Art Fair\n5|Hack Night",
        "sourceRequires": [
          {
            "pattern": new RegExp("Files\\.createTempFile"),
            "message": "Solution must include Files.createTempFile."
          },
          {
            "pattern": new RegExp("try \\(BufferedWriter"),
            "message": "Solution must include try (BufferedWriter."
          },
          {
            "pattern": new RegExp("try \\(BufferedReader"),
            "message": "Solution must include try (BufferedReader."
          },
          {
            "pattern": new RegExp("Files\\.deleteIfExists"),
            "message": "Solution must include Files.deleteIfExists."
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
        "failure": "Expected exact output:\nloaded=2\n2|Art Fair\n5|Hack Night"
      },
      "explanation": "The starter reads before writing, so it collects no rows. A sequential writer block followed by a reader block fixes the actual ordering bug and uses resource-safe IO."
    }
  ),
  summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Allowing Map.put to silently replace an existing event: Check putIfAbsent or containsKey and reject duplicates explicitly.\n\n- Printing map keys in hash iteration order: Sort keys before output.\n\n- Reading while the writer is still open or before writing: Use sequential try-with-resources blocks: write/close, then read.\n\n- Using a fixed path or stdin in the project exercise: Create a temp file within the solution and clean it up.\n\n- Putting every responsibility in main: Keep event validation, management and persistence responsibilities small and separate.\n\n**Summary**\n\n- Validated event data and explicit duplicate handling protect project invariants.\n- Use Map for ID lookup, compose notification behavior, and sort map-derived output.\n- Create a temp file, write and close with try-with-resources, then read and clean up."),
  choice("review", "Lesson review", {
      prompt: "Which design best supports predictable event lookup, duplicate prevention and output?",
      options: [
        { value: "manager", label: "Use Map<String, Event> with duplicate-key rejection, then sort keys before printing.", feedback: "Correct - this choice matches the contract and requirements." },
        { value: "list", label: "Use raw List and cast values whenever needed.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "inherit", label: "Make EventManager extend BufferedWriter to reuse file output.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "path", label: "Assume a fixed file already exists and read it from stdin.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." }
      ],
      correct: "manager",
      explanation: "Map models ID lookup, explicit duplicate handling protects uniqueness, and sorting creates deterministic output."
    })
  ],
  commonMistakes: [
    { mistake: "Allowing Map.put to silently replace an existing event", fix: "Check putIfAbsent or containsKey and reject duplicates explicitly." },
    { mistake: "Printing map keys in hash iteration order", fix: "Sort keys before output." },
    { mistake: "Reading while the writer is still open or before writing", fix: "Use sequential try-with-resources blocks: write/close, then read." },
    { mistake: "Using a fixed path or stdin in the project exercise", fix: "Create a temp file within the solution and clean it up." },
    { mistake: "Putting every responsibility in main", fix: "Keep event validation, management and persistence responsibilities small and separate." }
  ],
  summary: [
    "Validated event data and explicit duplicate handling protect project invariants.",
    "Use Map for ID lookup, compose notification behavior, and sort map-derived output.",
    "Create a temp file, write and close with try-with-resources, then read and clean up."
  ]
};
