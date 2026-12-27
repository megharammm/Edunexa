// Java Advanced - Module 2, Lesson 2: equals and hashCode Contracts
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// passes its security review and the owner approves exposing it.
// Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "equals and hashCode Contracts",
  minutes: 30,
  objectives: [
    "State the equals contract and the rule that equal objects must have equal hash codes.",
    "Implement equals and hashCode over the same fields using Objects.equals and Objects.hash.",
    "Explain why different objects may share a hash code without being equal.",
    "Diagnose a HashSet that accepts duplicates because hashCode uses a field equals ignores."
  ],
  prerequisites: [
    "Java Advanced Module 2 Lesson 1: Choosing Collections.",
    "Java Intermediate: Object, classes and fields."
  ],
  steps: [
    read("hook", "Identity is not equality", `
By default, \`equals\` compares identity: two objects are equal only if they are the same object. A \`HashSet\` built on that default stores three different "ada" strings' worth of objects as three entries, because each one is a distinct object:

\`\`\`java
record-free class:
class Tag {
    String code;
    Tag(String code) { this.code = code; }
} // no equals/hashCode: new Tag("b2") never equals another new Tag("b2")

Set<Tag> tags = new HashSet<>();
tags.add(new Tag("b2"));
tags.add(new Tag("b2"));   // size is 2 - the set saw two different objects
\`\`\`

Hash-based collections work in two steps: \`hashCode()\` picks a **bucket**, then \`equals\` decides among the objects in that bucket. For that search to find a previously stored equal object, equal objects must land in the same bucket - which is why the contract ties the two methods together. Override one for your type and you must override the other, over the same fields.
`),
    read("contract", "The contract, field by field", `
**equals** must be reflexive (\`x.equals(x)\`), symmetric, transitive, consistent, and \`x.equals(null)\` is false. In practice:

\`\`\`java
@Override
public boolean equals(Object other) {
    if (this == other) return true;
    if (!(other instanceof Tag that)) return false;
    return Objects.equals(code, that.code);
}

@Override
public int hashCode() {
    return Objects.hash(code);
}
\`\`\`

Both methods read the **same fields**. That sameness is the whole lesson:

- Equal objects (same fields) must produce the same hash. If \`hashCode\` reads a field \`equals\` ignores, two equal objects can hash differently and the set stores both - the bug you will debug.
- Unequal objects **may** share a hash code. That is a collision: the bucket holds both and \`equals\` says no. Collisions cost time, never correctness.
- \`Objects.hash(...)\` and \`Objects.equals(a, b)\` handle null fields for you; hand-rolled \`code.hashCode()\` throws NullPointerException on a null code.

A field used by either method must not change while the object sits in a hash structure - Lesson 4 debugs exactly that failure.
`),
    read("identity", "Choosing which fields define equality", `
The fields in \`equals\` are your object's **identity** - the answer to "when are two of these the same thing?" Pick them deliberately:

- A booking identified by its reference: equality on \`reference\` alone, even if name and seat differ between two snapshots.
- A seat identified by row and column: equality on **both** fields, so (1, 2) and (1, 3) are different seats in the same row.
- A snapshot meant literally: equality on every field.

Whatever you choose, \`hashCode\` follows the same list, and \`records\` generate both methods from all components automatically - which is why a record makes a safe map key when literal equality is what you mean. Mutable fields are the trap in every variant: a key whose hash changes inside a HashSet becomes unreachable (Lesson 4).
`),
    code("guided-tag", "Guided: a Tag that hashes by its code", {
      prompt: "Complete Tag so two tags with the same code are interchangeable in a HashSet, whatever their sequence number. main adds Tag(\"b2\", 1), then Tag(\"b2\", 99), and prints the size and a contains check.",
      instructions: [
        "equals compares only the code field, using Objects.equals.",
        "hashCode uses Objects.hash(code) - the same single field.",
        "Leave the constructor and main unchanged."
      ],
      starterCode: `import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class TagDemo {
    static class Tag {
        private final String code;
        private final int seq;

        Tag(String code, int seq) {
            this.code = code;
            this.seq = seq;
        }

        // 1) equals(Object): same code via Objects.equals - ignore seq.
        // 2) hashCode(): Objects.hash(code).

        @Override
        public boolean equals(Object other) {
            return false; // placeholder - replace with the real comparison
        }

        @Override
        public int hashCode() {
            return 0; // placeholder - replace with the real hash
        }
    }

    public static void main(String[] args) {
        Set<Tag> tags = new HashSet<>();
        tags.add(new Tag("b2", 1));
        tags.add(new Tag("b2", 99));
        System.out.println("size=" + tags.size());
        System.out.println("has=" + tags.contains(new Tag("b2", 0)));
    }
}`,
      expectedOutput: "size=1\nhas=true",
      expectedBehaviour: "The second b2 tag collapses into the first, and a fresh Tag(\"b2\", 0) is found, because equality and hashing both read only code.",
      hints: [
        "Guard first: if (this == other) return true; if (!(other instanceof Tag that)) return false;",
        "Return Objects.equals(code, that.code); - seq never participates.",
        "hashCode returns Objects.hash(code); not Objects.hash(code, seq)."
      ],
      solution: {
        code: `import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class TagDemo {
    static class Tag {
        private final String code;
        private final int seq;

        Tag(String code, int seq) {
            this.code = code;
            this.seq = seq;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) return true;
            if (!(other instanceof Tag that)) return false;
            return Objects.equals(code, that.code);
        }

        @Override
        public int hashCode() {
            return Objects.hash(code);
        }
    }

    public static void main(String[] args) {
        Set<Tag> tags = new HashSet<>();
        tags.add(new Tag("b2", 1));
        tags.add(new Tag("b2", 99));
        System.out.println("size=" + tags.size());
        System.out.println("has=" + tags.contains(new Tag("b2", 0)));
    }
}`,
        explanation: "Identity here is the code, so both methods read only code. Equal tags hash to the same bucket, equals confirms the match, and seq - a differing accident of when the tag was made - correctly plays no part."
      },
      support: {
        simpler: "Same fields in equals and hashCode. No exceptions.",
        example: `return Objects.hash(code); // one field in, one bucket out`,
        steps: "1. Write equals with the instanceof guard and Objects.equals(code, that.code).\n2. Write hashCode as Objects.hash(code).\n3. Run: size=1 then has=true."
      },
      check: {
        exactOutput: "size=1\nhas=true",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /instanceof\s+Tag/, message: "Guard the type with instanceof Tag before comparing fields." },
          { pattern: /Objects\.equals\s*\(\s*code\s*,\s*that\.code\s*\)/, message: "Compare the code fields with Objects.equals(code, that.code)." },
          { pattern: /Objects\.hash\s*\(\s*code\s*\)/, message: "Hash the same fields equals compares: Objects.hash(code)." }
        ],
        sourceForbids: [
          { pattern: /Objects\.hash\s*\(\s*code\s*,\s*seq\s*\)/, message: "hashCode must not include seq - equals ignores it, so equal tags would hash differently." }
        ],
        failure: "Both b2 tags must collapse to one entry and the fresh lookup must hit: size=1, has=true."
      },
      explanation: "The contract in one class: equals and hashCode over exactly the same fields make HashSet membership mean 'same code', regardless of seq."
    }),
    code("independent-seat", "Independent: a seat keyed by row and column", {
      prompt: "Complete Seat so seats are equal only when row and column both match, then use it as a HashMap key. main stores (1,2)->ada and (1,3)->bo, looks up a fresh (1,2), replaces (1,2) with cy, and prints the first value, the size and the final value.",
      instructions: [
        "equals compares both row and column with == on the int fields.",
        "hashCode returns Objects.hash(row, col).",
        "Leave the constructor and main unchanged; a fresh Seat(1, 2) must find the stored ada."
      ],
      starterCode: `import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

public class SeatDemo {
    static class Seat {
        private final int row;
        private final int col;

        Seat(int row, int col) {
            this.row = row;
            this.col = col;
        }

        // 1) equals(Object): row and column via pattern matching.
        // 2) hashCode(): Objects.hash(row, col).

        @Override
        public boolean equals(Object other) {
            return false; // placeholder - replace with the real comparison
        }

        @Override
        public int hashCode() {
            return 0; // placeholder - replace with the real hash
        }
    }

    public static void main(String[] args) {
        Map<Seat, String> seats = new HashMap<>();
        seats.put(new Seat(1, 2), "ada");
        seats.put(new Seat(1, 3), "bo");
        System.out.println(seats.get(new Seat(1, 2)));
        seats.put(new Seat(1, 2), "cy");
        System.out.println(seats.size());
        System.out.println(seats.get(new Seat(1, 2)));
    }
}`,
      expectedOutput: "ada\n2\ncy",
      expectedBehaviour: "A new Seat(1, 2) finds ada because hash and equality agree; re-putting (1, 2) replaces the value instead of adding a third seat.",
      hints: [
        "return row == that.row && col == that.col; after the instanceof guard.",
        "Both fields belong in the hash: Objects.hash(row, col).",
        "One field alone would still be correct-but-slow (more collisions); both fields is the honest identity."
      ],
      solution: {
        code: `import java.util.HashMap;
import java.util.Map;
import java.util.Objects;

public class SeatDemo {
    static class Seat {
        private final int row;
        private final int col;

        Seat(int row, int col) {
            this.row = row;
            this.col = col;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) return true;
            if (!(other instanceof Seat that)) return false;
            return row == that.row && col == that.col;
        }

        @Override
        public int hashCode() {
            return Objects.hash(row, col);
        }
    }

    public static void main(String[] args) {
        Map<Seat, String> seats = new HashMap<>();
        seats.put(new Seat(1, 2), "ada");
        seats.put(new Seat(1, 3), "bo");
        System.out.println(seats.get(new Seat(1, 2)));
        seats.put(new Seat(1, 2), "cy");
        System.out.println(seats.size());
        System.out.println(seats.get(new Seat(1, 2)));
    }
}`,
        explanation: "Row and column together are the seat's identity, so both participate in equals and in the hash. A freshly constructed equal key lands in the same bucket and matches, which is the entire mechanism of HashMap lookup."
      },
      support: {
        simpler: "Identity = row + col. Equals and hash both read row and col.",
        example: `if (!(other instanceof Seat that)) return false;
return row == that.row && col == that.col;`,
        steps: "1. Write equals comparing row and col.\n2. Write hashCode as Objects.hash(row, col).\n3. Run: ada, 2, cy."
      },
      check: {
        exactOutput: "ada\n2\ncy",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /row\s*==\s*that\.row/, message: "equals must compare the row fields." },
          { pattern: /col\s*==\s*that\.col/, message: "equals must compare the column fields." },
          { pattern: /Objects\.hash\s*\(\s*row\s*,\s*col\s*\)/, message: "hashCode must be Objects.hash(row, col) - the same fields as equals." }
        ],
        sourceForbids: [],
        failure: "The fresh (1, 2) lookup must return ada, the size must stay 2, and the replacement cy must win."
      },
      explanation: "A map key works only when a new, equal instance hashes to the same bucket and equals the stored key - both methods over row and col deliver exactly that."
    }),
    debug("debug-student", "Fix the hash that split equal students", {
      prompt: "Students are identified by id alone: Student(\"ada\", 7) and Student(\"Ada\", 7) are the same student with a differently typed name. The set nevertheless holds 2 entries after both are added. Find which method breaks the contract and fix only that method.",
      instructions: [
        "equals is correct as written: same id means same student. Do not change it.",
        "Ask what bucket each student hashes to, using the fields in hashCode.",
        "Make hashCode read exactly the fields equals reads."
      ],
      starterCode: `import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class StudentBug {
    static class Student {
        private final String name;
        private final int id;

        Student(String name, int id) {
            this.name = name;
            this.id = id;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) return true;
            if (!(other instanceof Student that)) return false;
            return id == that.id; // identity is the id alone - this is intended
        }

        @Override
        public int hashCode() {
            return Objects.hash(name, id); // bug: name is hashed but never compared
        }
    }

    public static void main(String[] args) {
        Set<Student> students = new HashSet<>();
        students.add(new Student("ada", 7));
        students.add(new Student("Ada", 7));
        System.out.println("size=" + students.size());
    }
}`,
      expectedOutput: "size=1",
      expectedBehaviour: "Both students hash by id, land in the same bucket, compare equal, and collapse to one entry.",
      hints: [
        "Equal objects must have equal hash codes - check whether equal students here get the same hash.",
        "\"ada\" and \"Ada\" hash differently, so the second student never reaches the bucket where its equal twin sits.",
        "hashCode should be Objects.hash(id); - mirror equals field for field."
      ],
      solution: {
        code: `import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class StudentBug {
    static class Student {
        private final String name;
        private final int id;

        Student(String name, int id) {
            this.name = name;
            this.id = id;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) return true;
            if (!(other instanceof Student that)) return false;
            return id == that.id;
        }

        @Override
        public int hashCode() {
            return Objects.hash(id);
        }
    }

    public static void main(String[] args) {
        Set<Student> students = new HashSet<>();
        students.add(new Student("ada", 7));
        students.add(new Student("Ada", 7));
        System.out.println("size=" + students.size());
    }
}`,
        explanation: "The bug violated 'equal objects, equal hashes': equals ignored name but hashCode included it, so two equal students hashed to different buckets and the set never compared them. Hashing only the id - equals' own field - restores the contract."
      },
      support: {
        simpler: "hashCode fields must be a subset of (in practice, exactly) the equals fields.",
        example: `return Objects.hash(id); // id is the only field equals reads`,
        steps: "1. Leave equals alone.\n2. Change hashCode to Objects.hash(id).\n3. Run: size=1."
      },
      check: {
        exactOutput: "size=1",
        sourceRequires: [
          { pattern: /Objects\.hash\s*\(\s*id\s*\)/, message: "hashCode must read only id: Objects.hash(id)." }
        ],
        sourceForbids: [
          { pattern: /Objects\.hash\s*\(\s*name/, message: "name must not be hashed - equals ignores it, so equal students would land in different buckets." }
        ],
        failure: "The two equal students must collapse to one entry: size=1."
      },
      explanation: "Duplicate entries in a set of 'equal' objects almost always mean the hashCode/equals field lists disagree. Align them and the duplicates disappear."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Overriding \`equals\` without \`hashCode\` (or with different fields) - equal objects in different buckets, duplicates in the set.
- Including a display field such as name in the hash when identity is the id.
- Hand-rolling \`field.hashCode()\` and throwing NullPointerException on null fields instead of using \`Objects.hash\`.
- Mutating a field that participates in \`hashCode\` while the object is inside a HashSet or HashMap.

**Summary**

- \`equals\` defines identity; \`hashCode\` only picks the bucket. Equal objects must hash equally; unequal objects may collide harmlessly.
- Both methods read the same fields: \`Objects.equals\` for comparison, \`Objects.hash\` for hashing.
- Records generate both methods from all components - safe literal equality for free.
- A set holding duplicates of equal objects is the signature of a broken contract.
`),
    choice("review", "Lesson review", {
      prompt: "Two objects compare equal with equals. What must also be true for a HashSet to treat them as one entry?",
      options: [
        { value: "samehash", label: "They must return the same hashCode value", feedback: "Correct - hashing picks the bucket first; equal objects in different buckets are never compared." },
        { value: "sameclass", label: "They must be created by the same constructor call", feedback: "How an object was created is irrelevant; only its equals-fields and hash matter." },
        { value: "nohash", label: "hashCode must be overridden to return 0 for every object", feedback: "A constant hash is legal but collapses every lookup into one bucket - correct yet useless, and not required." },
        { value: "mutate", label: "They must share one mutable field so the set can update them", feedback: "Sharing mutable state makes things worse; the contract needs equal hashes, not shared fields." }
      ],
      correct: "samehash",
      explanation: "The set hashes first and compares second, inside one bucket. Equal objects are found only if their hashes agree, which is the one hard rule linking the two methods."
    })
  ],
  commonMistakes: [
    { mistake: "equals and hashCode over different fields", fix: "List the identity fields once and use that exact list in both methods." },
    { mistake: "Hashing display data equals ignores", fix: "Hash only the identity fields; a name typed differently must not split one student into two entries." },
    { mistake: "NullPointerException from field.hashCode()", fix: "Use Objects.hash(...) and Objects.equals(...) which are null-safe." },
    { mistake: "Mutating a key inside a hash structure", fix: "Keep key fields final, or remove and re-add the object around any change." }
  ],
  summary: [
    "equals defines identity and hashCode picks the bucket; equal objects must hash equally.",
    "Both methods must read exactly the same fields, via Objects.equals and Objects.hash.",
    "Unequal objects may share a hash - a collision, not a bug.",
    "Duplicate equal objects in a set point at a broken hashCode/equals field list."
  ]
};