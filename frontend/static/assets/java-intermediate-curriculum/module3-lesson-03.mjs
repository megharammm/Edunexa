// Java Intermediate - Module 3, Lesson 3: equals, hashCode and Ordering
// Java 21 (LTS); code activities are deterministic and require no stdin.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "equals, hashCode and Ordering",
  minutes: 30,
  objectives: [
    "Explain the equals/hashCode contract for objects used as hash keys or set members.",
    "Override equals and hashCode together using the same identity fields.",
    "Implement Comparable or a Comparator to define an explicit total ordering."
  ],
  prerequisites: [
    "Module 3 Lessons 1-2: generic types, Set and Map.",
    "Module 1: classes, fields, constructors and method overriding."
  ],
  steps: [
read("read-1", "Equality is a relationship you define", "The default `Object.equals` compares identity: whether two references point to the same object. Value objects often need logical equality instead, such as equal student IDs. Override `equals(Object)` carefully and handle `this == other`, null, and the expected type."),
read("read-2", "Hash keys need a matching hash", "If two objects are equal, their `hashCode()` values must be equal. A HashSet and HashMap use the hash to find a bucket before testing equality. Override both methods using the same identity fields; unequal objects may share a hash, but equal objects must never disagree."),
read("read-3", "Ordering is separate from equality", "`Comparable<T>` gives a class a natural order via `compareTo`; `Comparator<T>` supplies an external order. Use `Integer.compare` rather than subtracting integers, which can overflow. If a sorted set or map uses a comparator, compare as zero means it treats the keys as equivalent."),
  code(
    "guided-3",
    "Give Student value equality",
    {
      "prompt": "Implement Student equality and hashCode using the ID only. A HashSet containing Student(7, `Ari`), Student(7, `Ari K`), and Student(9, `Bo`) must print `unique=2`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class StudentDemo {\n    static final class Student {\n        private final int id;\n        private final String name;\n        Student(int id, String name) { this.id = id; this.name = name; }\n        // TODO: equals compares id; hashCode uses the same field.\n    }\n    public static void main(String[] args) {\n        Set<Student> students = new HashSet<>();\n        students.add(new Student(7, \"Ari\"));\n        students.add(new Student(7, \"Ari K\"));\n        students.add(new Student(9, \"Bo\"));\n        System.out.println(\"unique=\" + students.size());\n    }\n}",
      "expectedOutput": "unique=2",
      "expectedBehaviour": "unique=2",
      "hints": [
        "Logical equality here means equal IDs, regardless of name.",
        "Override equals(Object), not an overload such as equals(Student).",
        "HashSet needs equal IDs to produce equal hash codes."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class StudentDemo {\n    static final class Student {\n        private final int id;\n        private final String name;\n        Student(int id, String name) { this.id = id; this.name = name; }\n        @Override public boolean equals(Object other) {\n            if (this == other) return true;\n            if (!(other instanceof Student student)) return false;\n            return id == student.id;\n        }\n        @Override public int hashCode() { return Objects.hash(id); }\n    }\n    public static void main(String[] args) {\n        Set<Student> students = new HashSet<>();\n        students.add(new Student(7, \"Ari\"));\n        students.add(new Student(7, \"Ari K\"));\n        students.add(new Student(9, \"Bo\"));\n        System.out.println(\"unique=\" + students.size());\n    }\n}",
        "explanation": "The two ID-7 instances compare equal and share a hash, so HashSet stores only one of them."
      },
      "support": {
        "simpler": "Use the same identity field in both methods.",
        "example": "@Override public int hashCode() { return Objects.hash(id); }",
        "steps": "1. Handle same reference and type. 2. Compare IDs. 3. Hash ID and rerun."
      },
      "check": {
        "exactOutput": "unique=2",
        "sourceRequires": [
          {
            "pattern": new RegExp("boolean equals\\(Object other\\)"),
            "message": "Solution must include boolean equals(Object other)."
          },
          {
            "pattern": new RegExp("instanceof Student"),
            "message": "Solution must include instanceof Student."
          },
          {
            "pattern": new RegExp("hashCode\\(\\)"),
            "message": "Solution must include hashCode()."
          },
          {
            "pattern": new RegExp("Objects\\.hash\\(id\\)"),
            "message": "Solution must include Objects.hash(id)."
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
        "failure": "Expected exact output:\nunique=2"
      },
      "explanation": "The two ID-7 instances compare equal and share a hash, so HashSet stores only one of them."
    }
  ),
  code(
    "independent-3",
    "Order events by date then name",
    {
      "prompt": "Make Event implement Comparable<Event>, ordered by day then name. Sort the sample and print `2:Art`, `2:Music`, `5:Science`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class EventOrderDemo {\n    static final class Event implements Comparable<Event> {\n        final int day; final String name;\n        Event(int day, String name) { this.day = day; this.name = name; }\n        // TODO: compare day first, then name.\n        public String toString() { return day + \":\" + name; }\n    }\n    public static void main(String[] args) {\n        List<Event> events = new ArrayList<>(List.of(\n            new Event(5, \"Science\"), new Event(2, \"Music\"), new Event(2, \"Art\")));\n        Collections.sort(events);\n        for (Event event : events) System.out.println(event);\n    }\n}",
      "expectedOutput": "2:Art\n2:Music\n5:Science",
      "expectedBehaviour": "2:Art\n2:Music\n5:Science",
      "hints": [
        "Compare day values first.",
        "When days tie, compare names lexicographically.",
        "Integer.compare avoids overflow from subtraction."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class EventOrderDemo {\n    static final class Event implements Comparable<Event> {\n        final int day; final String name;\n        Event(int day, String name) { this.day = day; this.name = name; }\n        @Override public int compareTo(Event other) {\n            int byDay = Integer.compare(day, other.day);\n            return byDay != 0 ? byDay : name.compareTo(other.name);\n        }\n        public String toString() { return day + \":\" + name; }\n    }\n    public static void main(String[] args) {\n        List<Event> events = new ArrayList<>(List.of(\n            new Event(5, \"Science\"), new Event(2, \"Music\"), new Event(2, \"Art\")));\n        Collections.sort(events);\n        for (Event event : events) System.out.println(event);\n    }\n}",
        "explanation": "Comparable defines the natural order as day, followed by name; Collections.sort uses that contract."
      },
      "support": {
        "simpler": "A lexicographic order checks the first key, then the tie-breaker.",
        "example": "int byDay = Integer.compare(day, other.day);",
        "steps": "1. Compare days. 2. Compare names on a tie. 3. Sort and print."
      },
      "check": {
        "exactOutput": "2:Art\n2:Music\n5:Science",
        "sourceRequires": [
          {
            "pattern": new RegExp("implements Comparable<Event>"),
            "message": "Solution must include implements Comparable<Event>."
          },
          {
            "pattern": new RegExp("compareTo\\(Event other\\)"),
            "message": "Solution must include compareTo(Event other)."
          },
          {
            "pattern": new RegExp("Integer\\.compare"),
            "message": "Solution must include Integer.compare."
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
        "failure": "Expected exact output:\n2:Art\n2:Music\n5:Science"
      },
      "explanation": "Comparable defines the natural order as day, followed by name; Collections.sort uses that contract."
    }
  ),
  debug(
    "debug-3",
    "Equal students appear twice",
    {
      "prompt": "Student equals compares IDs, but hashCode uses the name. Equal students can land in different buckets, so the HashSet prints `count=2`. Make both methods use the same ID field; expected `count=1`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class EqualityBug {\n    static final class Student {\n        final int id; final String name;\n        Student(int id, String name) { this.id = id; this.name = name; }\n        @Override public boolean equals(Object other) {\n            if (!(other instanceof Student student)) return false;\n            return id == student.id;\n        }\n        @Override public int hashCode() { return Objects.hash(name); }\n    }\n    public static void main(String[] args) {\n        Set<Student> students = new HashSet<>();\n        students.add(new Student(3, \"Lee\"));\n        students.add(new Student(3, \"Lee K\"));\n        System.out.println(\"count=\" + students.size());\n    }\n}",
      "expectedOutput": "count=1",
      "expectedBehaviour": "count=1",
      "hints": [
        "HashSet first uses hashCode to find candidates, then equals.",
        "The equality identity is id, so hashCode must be based on id too.",
        "The rule is one-way: equal objects must have equal hashes."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class EqualityBug {\n    static final class Student {\n        final int id; final String name;\n        Student(int id, String name) { this.id = id; this.name = name; }\n        @Override public boolean equals(Object other) {\n            if (!(other instanceof Student student)) return false;\n            return id == student.id;\n        }\n        @Override public int hashCode() { return Objects.hash(id); }\n    }\n    public static void main(String[] args) {\n        Set<Student> students = new HashSet<>();\n        students.add(new Student(3, \"Lee\"));\n        students.add(new Student(3, \"Lee K\"));\n        System.out.println(\"count=\" + students.size());\n    }\n}",
        "explanation": "The broken hashCode violates the required equality contract. Once both methods use id, the duplicate is recognized."
      },
      "support": {
        "simpler": "Make the hash use exactly the same identity field as equals.",
        "example": "@Override public int hashCode() { return Objects.hash(id); }",
        "steps": "1. Inspect fields in equals. 2. Align hashCode. 3. Run the set count."
      },
      "check": {
        "exactOutput": "count=1",
        "sourceRequires": [
          {
            "pattern": new RegExp("return id == student\\.id"),
            "message": "Solution must include return id == student.id."
          },
          {
            "pattern": new RegExp("Objects\\.hash\\(id\\)"),
            "message": "Solution must include Objects.hash(id)."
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
        "failure": "Expected exact output:\ncount=1"
      },
      "explanation": "The broken hashCode violates the required equality contract. Once both methods use id, the duplicate is recognized."
    }
  ),
  summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Overriding equals without hashCode: Override both using the same identity fields when objects are hashed.\n\n- Overloading equals(Student) instead of overriding equals(Object): Use the Object parameter signature and an instanceof/type check.\n\n- Comparing integers by subtraction: Use Integer.compare to avoid overflow.\n\n- Assuming Comparable controls equality: Ordering and equality are distinct contracts; define each deliberately.\n\n**Summary**\n\n- Equal objects must have equal hash codes; use consistent identity fields.\n- Comparable defines a natural order, while Comparator can define alternate orders.\n- Use comparison helpers rather than subtracting values."),
  choice("review", "Lesson review", {
      prompt: "Which rule must hold for objects stored in HashSet?",
      options: [
        { value: "hash", label: "If a.equals(b) is true, a.hashCode() must equal b.hashCode().", feedback: "Correct - this choice matches the contract and requirements." },
        { value: "reverse", label: "If two hashes match, equals must always return true.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "order", label: "hashCode determines alphabetical iteration order.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "override", label: "Only equals needs overriding; HashSet ignores hashCode.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." }
      ],
      correct: "hash",
      explanation: "Equal objects must share a hash. The converse is not required: collisions between unequal values are allowed."
    })
  ],
  commonMistakes: [
    { mistake: "Overriding equals without hashCode", fix: "Override both using the same identity fields when objects are hashed." },
    { mistake: "Overloading equals(Student) instead of overriding equals(Object)", fix: "Use the Object parameter signature and an instanceof/type check." },
    { mistake: "Comparing integers by subtraction", fix: "Use Integer.compare to avoid overflow." },
    { mistake: "Assuming Comparable controls equality", fix: "Ordering and equality are distinct contracts; define each deliberately." }
  ],
  summary: [
    "Equal objects must have equal hash codes; use consistent identity fields.",
    "Comparable defines a natural order, while Comparator can define alternate orders.",
    "Use comparison helpers rather than subtracting values."
  ]
};
