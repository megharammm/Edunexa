// Java Intermediate - Module 4, Lesson 2: Records and Enums
// Java 21 (LTS); code activities are deterministic and require no stdin.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Records and Enums",
  minutes: 27,
  objectives: [
    "Use a Java record for an immutable data carrier with generated accessors and value methods.",
    "Validate record constructor arguments with a compact constructor.",
    "Represent a fixed set of states with an enum and compare enum constants directly."
  ],
  prerequisites: [
    "Module 1: constructors, fields and methods.",
    "Module 3: equality and ordering."
  ],
  steps: [
read("read-1", "Records reduce data-carrier boilerplate", "A record declares its components in the header: `record Event(String name, int day)`. The compiler supplies a canonical constructor, accessors, equals, hashCode and toString. Records are implicitly final and their component fields are final, making them useful for immutable data."),
read("read-2", "Validate at construction", "A compact constructor can validate or normalize components without repeating the parameter list. Reject invalid state immediately, such as a blank event name or a day outside the supported range. A record is still a class with behavior; it is simply concise for transparent data."),
read("read-3", "Enums constrain state", "An enum defines a finite set of named constants, for example `Status.PLANNED`, `Status.CANCELLED`, and `Status.FULL`. Compare enum values with `==`; do not represent them as arbitrary strings. Enums can also hold fields and methods, but keep this beginner model small."),
  code(
    "guided-2",
    "Model a validated Event record",
    {
      "prompt": "Define record Event(name, day) with a compact constructor rejecting blank names and days below 1. Print the record's name and day for `Art Fair`, day 4 as `Art Fair@4`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "public class RecordDemo {\n    record Event(String name, int day) {\n        // TODO: compact constructor; reject blank name or day < 1.\n    }\n    public static void main(String[] args) {\n        Event event = new Event(\"Art Fair\", 4);\n        System.out.println(event.name() + \"@\" + event.day());\n    }\n}",
      "expectedOutput": "Art Fair@4",
      "expectedBehaviour": "Art Fair@4",
      "hints": [
        "A compact constructor uses the record name and braces, without repeating parameters.",
        "Validate before the instance is created.",
        "Record accessors use component names followed by parentheses."
      ],
      "solution": {
        "code": "public class RecordDemo {\n    record Event(String name, int day) {\n        public Event {\n            if (name == null || name.isBlank() || day < 1) {\n                throw new IllegalArgumentException(\"invalid event\");\n            }\n        }\n    }\n    public static void main(String[] args) {\n        Event event = new Event(\"Art Fair\", 4);\n        System.out.println(event.name() + \"@\" + event.day());\n    }\n}",
        "explanation": "The record supplies data-carrier methods, while its compact constructor protects the invariant at the creation boundary."
      },
      "support": {
        "simpler": "Use a compact constructor to reject invalid component values.",
        "example": "public Event { if (day < 1) throw new IllegalArgumentException(); }",
        "steps": "1. Add compact constructor. 2. Validate. 3. Read via name() and day()."
      },
      "check": {
        "exactOutput": "Art Fair@4",
        "sourceRequires": [
          {
            "pattern": new RegExp("record Event\\(String name, int day\\)"),
            "message": "Solution must include record Event(String name, int day)."
          },
          {
            "pattern": new RegExp("public Event \\{"),
            "message": "Solution must include public Event {."
          },
          {
            "pattern": new RegExp("IllegalArgumentException"),
            "message": "Solution must include IllegalArgumentException."
          },
          {
            "pattern": new RegExp("event\\.name\\(\\)"),
            "message": "Solution must include event.name()."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 1,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nArt Fair@4"
      },
      "explanation": "The record supplies data-carrier methods, while its compact constructor protects the invariant at the creation boundary."
    }
  ),
  code(
    "independent-2",
    "Filter events by enum status",
    {
      "prompt": "Define enum Status with PLANNED, CANCELLED and FULL, then print the names of planned events only. Input yields `Open Mic`, `Hack Night`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class StatusDemo {\n    // TODO: enum Status with PLANNED, CANCELLED, FULL.\n    record Event(String name, Status status) {}\n    public static void main(String[] args) {\n        List<Event> events = List.of(\n            new Event(\"Open Mic\", Status.PLANNED),\n            new Event(\"Old Fair\", Status.CANCELLED),\n            new Event(\"Hack Night\", Status.PLANNED));\n        // TODO: print names whose status is PLANNED.\n    }\n}",
      "expectedOutput": "Open Mic\nHack Night",
      "expectedBehaviour": "Open Mic\nHack Night",
      "hints": [
        "Declare the finite status vocabulary with enum.",
        "Compare enum constants directly with ==.",
        "Print the record component only when status is PLANNED."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class StatusDemo {\n    enum Status { PLANNED, CANCELLED, FULL }\n    record Event(String name, Status status) {}\n    public static void main(String[] args) {\n        List<Event> events = List.of(\n            new Event(\"Open Mic\", Status.PLANNED),\n            new Event(\"Old Fair\", Status.CANCELLED),\n            new Event(\"Hack Night\", Status.PLANNED));\n        for (Event event : events) {\n            if (event.status() == Status.PLANNED) System.out.println(event.name());\n        }\n    }\n}",
        "explanation": "Enum constants represent a closed set of states, and records keep each event's name/status pair concise."
      },
      "support": {
        "simpler": "A status enum prevents arbitrary spellings and typos.",
        "example": "if (event.status() == Status.PLANNED) { ... }",
        "steps": "1. Declare enum. 2. Loop through records. 3. Filter by enum constant."
      },
      "check": {
        "exactOutput": "Open Mic\nHack Night",
        "sourceRequires": [
          {
            "pattern": new RegExp("enum Status"),
            "message": "Solution must include enum Status."
          },
          {
            "pattern": new RegExp("Status\\.PLANNED"),
            "message": "Solution must include Status.PLANNED."
          },
          {
            "pattern": new RegExp("status\\(\\) == Status\\.PLANNED"),
            "message": "Solution must include status() == Status.PLANNED."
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
      "explanation": "Enum constants represent a closed set of states, and records keep each event's name/status pair concise."
    }
  ),
  debug(
    "debug-2",
    "A status string bypasses the enum",
    {
      "prompt": "The program stores status as a String and compares it with `==`, so the event is not selected. Use the Status enum and compare its constant; output `selected=Open Mic`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "public class EnumBug {\n    record Event(String name, String status) {}\n    public static void main(String[] args) {\n        Event event = new Event(\"Open Mic\", new String(\"PLANNED\"));\n        if (event.status() == \"PLANNED\") {\n            System.out.println(\"selected=\" + event.name());\n        } else {\n            System.out.println(\"selected=none\");\n        }\n    }\n}",
      "expectedOutput": "selected=Open Mic",
      "expectedBehaviour": "selected=Open Mic",
      "hints": [
        "String == checks reference identity, not text equality.",
        "A finite state is better modeled as an enum.",
        "Compare enum constants with ==."
      ],
      "solution": {
        "code": "public class EnumBug {\n    enum Status { PLANNED, CANCELLED }\n    record Event(String name, Status status) {}\n    public static void main(String[] args) {\n        Event event = new Event(\"Open Mic\", Status.PLANNED);\n        if (event.status() == Status.PLANNED) {\n            System.out.println(\"selected=\" + event.name());\n        } else {\n            System.out.println(\"selected=none\");\n        }\n    }\n}",
        "explanation": "String reference comparison is unreliable for content, and free-form strings allow typos. An enum encodes the allowed states and compares by constant identity."
      },
      "support": {
        "simpler": "Replace open-ended text with a finite enum state.",
        "example": "enum Status { PLANNED, CANCELLED }",
        "steps": "1. Add Status enum. 2. Change record component. 3. Compare enum constant."
      },
      "check": {
        "exactOutput": "selected=Open Mic",
        "sourceRequires": [
          {
            "pattern": new RegExp("enum Status"),
            "message": "Solution must include enum Status."
          },
          {
            "pattern": new RegExp("Status\\.PLANNED"),
            "message": "Solution must include Status.PLANNED."
          },
          {
            "pattern": new RegExp("status\\(\\) == Status\\.PLANNED"),
            "message": "Solution must include status() == Status.PLANNED."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 1,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nselected=Open Mic"
      },
      "explanation": "String reference comparison is unreliable for content, and free-form strings allow typos. An enum encodes the allowed states and compares by constant identity."
    }
  ),
  summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Writing boilerplate accessors for every record component: Use the generated accessor such as event.name().\n\n- Skipping constructor validation for invariants: Use a compact constructor to reject invalid values.\n\n- Representing a fixed state vocabulary as strings: Use enum constants and compare them directly.\n\n**Summary**\n\n- Records supply concise immutable data-carrier behavior.\n- Compact constructors enforce invariants at creation time.\n- Enums represent finite state sets more safely than arbitrary strings."),
  choice("review", "Lesson review", {
      prompt: "What does a Java record provide automatically for its components?",
      options: [
        { value: "values", label: "A canonical constructor, accessors, and value-oriented equals/hashCode/toString.", feedback: "Correct - this choice matches the contract and requirements." },
        { value: "mutable", label: "Public mutable fields that can change at any time.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "enum", label: "A finite list of enum constants.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "inherit", label: "The ability to extend any class.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." }
      ],
      correct: "values",
      explanation: "Records are concise immutable data carriers; they do not create enums, mutable public fields, or permit extending arbitrary classes."
    })
  ],
  commonMistakes: [
    { mistake: "Writing boilerplate accessors for every record component", fix: "Use the generated accessor such as event.name()." },
    { mistake: "Skipping constructor validation for invariants", fix: "Use a compact constructor to reject invalid values." },
    { mistake: "Representing a fixed state vocabulary as strings", fix: "Use enum constants and compare them directly." }
  ],
  summary: [
    "Records supply concise immutable data-carrier behavior.",
    "Compact constructors enforce invariants at creation time.",
    "Enums represent finite state sets more safely than arbitrary strings."
  ]
};
