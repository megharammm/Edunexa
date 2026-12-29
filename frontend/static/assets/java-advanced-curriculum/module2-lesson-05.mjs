// Java Advanced - Module 2, Lesson 5: Module 2 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// passes its security review and the owner approves exposing it.
// Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Module 2 Assessment",
  minutes: 40,
  objectives: [
    "Choose List, Set and Map implementations from invariants: uniqueness by id, lookup by key, deterministic report order.",
    "Write equals and hashCode over the identity fields so a HashSet collapses duplicate ids.",
    "Sort a copy by score descending then name, producing a deterministic report from unordered structures.",
    "Diagnose a report whose order depends on HashMap iteration instead of a sorted structure."
  ],
  prerequisites: [
    "Java Advanced Module 2 Lessons 1-4: Choosing Collections; equals and hashCode; Ordering; Big-O of everyday operations.",
    "Java Advanced Module 1: generics and records."
  ],
  steps: [
    read("brief", "The scenario: a grade book with three invariants", `
One small program holds the whole module together. A grade book must keep three promises at once:

1. **One entry per student id** - a re-registration with the same id replaces, never duplicates. That is a Set or Map keyed by an identity whose \`equals\`/\`hashCode\` read only the id (Lesson 2).
2. **Lookup by id in average O(1)** - \`get(3)\` must not scan the class list. That is a \`HashMap\` keyed by id, not parallel lists (Lessons 1 and 4).
3. **A report in a fixed order** - score descending, then name ascending, every run. Hash structures promise no order, so the report sorts a copy with a \`thenComparing\` comparator, or iterates a tree structure (Lessons 1 and 3).

Notice the tensions being managed deliberately: the hash map gives up order to buy speed, and the report buys order back by sorting a copy - paying O(n log n) once for output instead of O(log n) on every lookup all term.
`),
    read("warmup", "Warm-up: name the structure before you write it", `
For each need, say the structure and its price before touching code:

- "Is this id already enrolled?" asked thousands of times - a \`HashSet\` of ids (or the map's key set): **average O(1)** membership, no order needed.
- "Print students by id, smallest first" - a \`TreeMap\`, or a sorted copy of the keys: **O(log n)** per operation, order by construction.
- "Top scorer first, ties by name" - sort a copy: \`Comparator.comparingInt(score).reversed()\` chained with \`.thenComparing(name)\`. The reversal scopes to the score key only (Lesson 3).

And the contract underneath all of it: if the **key object** is a student rather than an id, \`equals\` and \`hashCode\` must both read only the id, or the map will happily store the same student twice under two buckets (Lesson 2's bug, now costing you in assessment).
`),
    read("setup", "How to work through the exercises", `
Each step stands alone, but they build: first the identity contract on a student type, then a full lookup-plus-report program, then a debugging job where the report's order is the bug.

Two rules carry over from every lesson in the module. First, **sort before printing** anything taken from a HashSet or HashMap - deterministic output is a design requirement, not luck. Second, **state idempotency honestly**: putting an existing key replaces the value; that single HashMap behaviour is what "one entry per id" means in code.

If a step's expected output surprises you, the surprise is the lesson: check which invariant the structure you chose actually keeps.
`),
    code("guided-enrolled", "Guided: one entry per student id", {
      prompt: "Complete Student so identity is the id alone. main adds (1,ada,90), (2,bo,80) and a second (1,ada-clone,91) to a HashSet, then prints the size and whether a fresh Student(2,\"whoever\",0) is contained.",
      instructions: [
        "equals compares only id, with the instanceof pattern guard.",
        "hashCode returns Objects.hash(id) - the same single field.",
        "Leave the constructor and main unchanged; name and score are data, not identity."
      ],
      starterCode: `import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class EnrolledDemo {
    static class Student {
        private final int id;
        private final String name;
        private final int score;

        Student(int id, String name, int score) {
            this.id = id;
            this.name = name;
            this.score = score;
        }

        // 1) equals(Object): id only.
        // 2) hashCode(): Objects.hash(id).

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
        Set<Student> enrolled = new HashSet<>();
        enrolled.add(new Student(1, "ada", 90));
        enrolled.add(new Student(2, "bo", 80));
        enrolled.add(new Student(1, "ada-clone", 91)); // same id: must collapse
        System.out.println("size=" + enrolled.size());
        System.out.println("has=" + enrolled.contains(new Student(2, "whoever", 0)));
    }
}`,
      expectedOutput: "size=2\nhas=true",
      expectedBehaviour: "The duplicate id collapses to one entry, and a lookup by a fresh object carrying only the right id still finds bo's record.",
      hints: [
        "if (!(other instanceof Student that)) return false; then return id == that.id;",
        "hashCode: Objects.hash(id); - name and score must stay out of both methods.",
        "Identity first, data second: the set stores one record per id."
      ],
      solution: {
        code: `import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class EnrolledDemo {
    static class Student {
        private final int id;
        private final String name;
        private final int score;

        Student(int id, String name, int score) {
            this.id = id;
            this.name = name;
            this.score = score;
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
        Set<Student> enrolled = new HashSet<>();
        enrolled.add(new Student(1, "ada", 90));
        enrolled.add(new Student(2, "bo", 80));
        enrolled.add(new Student(1, "ada-clone", 91)); // same id: must collapse
        System.out.println("size=" + enrolled.size());
        System.out.println("has=" + enrolled.contains(new Student(2, "whoever", 0)));
    }
}`,
        explanation: "Enrollment identity is the id, so the contract reads only id in both methods. The clone with a new name and score is equal and hashes identically, so the HashSet keeps one entry - the grade book's first invariant, enforced by the type itself."
      },
      support: {
        simpler: "Same id = same student, whatever the name or score says.",
        example: `return id == that.id;      // equals
return Objects.hash(id); // hashCode - same field`,
        steps: "1. Write equals on id alone.\n2. Write hashCode as Objects.hash(id).\n3. Run: size=2, has=true."
      },
      check: {
        exactOutput: "size=2\nhas=true",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /instanceof\s+Student/, message: "Guard equals with instanceof Student before comparing ids." },
          { pattern: /id\s*==\s*that\.id/, message: "Compare only the id field: id == that.id." },
          { pattern: /Objects\.hash\s*\(\s*id\s*\)/, message: "hashCode must be Objects.hash(id) - exactly the equals field." }
        ],
        sourceForbids: [
          { pattern: /Objects\.hash\s*\(\s*id\s*,/, message: "Name and score must not enter the hash - they are data, not identity." }
        ],
        failure: "size must be 2 (the duplicate id collapses) and the id-2 lookup must hit: has=true."
      },
      explanation: "Uniqueness by id is an equals/hashCode decision before it is a collection decision: get the identity fields right and HashSet enforces one-entry-per-id for free."
    }),
    code("independent-report", "Independent: lookup by hash, report by sort", {
      prompt: "Given four Student records, build a HashMap from id to student, print the name stored under id 3, then print every student as name:score ordered by score descending, ties by name ascending.",
      instructions: [
        "Fill the HashMap with put(s.id(), s) for each student; lookups are then average O(1).",
        "Print byId.get(3).name() first - the map's job.",
        "Copy the students to an ArrayList and sort that copy (score reversed, then name) before printing name:score lines - the sort's job."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class ReportDemo {
    record Student(int id, String name, int score) { }

    public static void main(String[] args) {
        List<Student> students = List.of(
                new Student(2, "bo", 80),
                new Student(1, "ada", 90),
                new Student(3, "cy", 90),
                new Student(4, "di", 70));
        // 1) Map<Integer, Student> byId = new HashMap<>(); put every student by id.
        // 2) Print byId.get(3).name().
        // 3) Copy students to an ArrayList, sort by score descending then
        //    name ascending, and print name:score per line.
    }
}`,
      expectedOutput: "cy\nada:90\ncy:90\nbo:80\ndi:70",
      expectedBehaviour: "Id 3 resolves to cy through the map; the report lists both 90s first (ada before cy by name), then bo and di - identical on every run.",
      hints: [
        "for (Student s : students) byId.put(s.id(), s); builds the lookup in one pass.",
        "Comparator.comparingInt(Student::score).reversed() scopes the reversal to score; chain .thenComparing(Student::name).",
        "Never iterate byId to build the report - HashMap order is unspecified; sort a copy instead."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class ReportDemo {
    record Student(int id, String name, int score) { }

    public static void main(String[] args) {
        List<Student> students = List.of(
                new Student(2, "bo", 80),
                new Student(1, "ada", 90),
                new Student(3, "cy", 90),
                new Student(4, "di", 70));
        Map<Integer, Student> byId = new HashMap<>();
        for (Student s : students) {
            byId.put(s.id(), s);
        }
        System.out.println(byId.get(3).name());
        List<Student> report = new ArrayList<>(students);
        report.sort(Comparator
                .comparingInt(Student::score).reversed()
                .thenComparing(Student::name));
        for (Student s : report) {
            System.out.println(s.name() + ":" + s.score());
        }
    }
}`,
        explanation: "Two structures, two invariants, no fighting: the HashMap owns by-id lookup at average O(1), and an explicitly sorted copy owns the report order. The comparator scopes reversed() to score and breaks the 90-point tie by name, so the output is deterministic by construction."
      },
      support: {
        simpler: "HashMap answers get(id). A sorted copy answers top-first reports.",
        example: `report.sort(Comparator
        .comparingInt(Student::score).reversed()
        .thenComparing(Student::name));`,
        steps: "1. Put every student into the HashMap by id; print get(3).name().\n2. Copy the list and sort score-desc-then-name.\n3. Print name:score lines."
      },
      check: {
        exactOutput: "cy\nada:90\ncy:90\nbo:80\ndi:70",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 5,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /new\s+HashMap<>/, message: "Build a HashMap for average O(1) lookup by id." },
          { pattern: /\.put\s*\(\s*s\.id\(\)\s*,\s*s\s*\)/, message: "Index each student by id: byId.put(s.id(), s)." },
          { pattern: /comparingInt\s*\(\s*Student::score\s*\)\s*\.reversed\s*\(\s*\)/, message: "Highest score first: comparingInt(Student::score).reversed()." },
          { pattern: /thenComparing\s*\(\s*Student::name\s*\)/, message: "Break score ties by name: .thenComparing(Student::name)." }
        ],
        sourceForbids: [
          { pattern: /for\s*\([^)]*:\s*byId\.entrySet/, message: "Do not build the report by iterating the HashMap - its order is unspecified." }
        ],
        failure: "First line cy (id 3), then ada:90, cy:90, bo:80, di:70 in exactly that order."
      },
      explanation: "The assessment in one program: hash for lookup speed, an explicit comparator chain for report order, and the record's generated equals/hashCode keeping identity honest underneath."
    }),
    debug("debug-reportorder", "Fix the report that shuffled itself", {
      prompt: "Scores by id are printed by iterating a HashMap straight into the report. The lines come out in bucket order, not id order, and change as entries are added. Fix the program so the report prints ids ascending: 1:90, 2:80, 16:70. Keep the HashMap - change how the report is produced.",
      instructions: [
        "HashMap iteration order is unspecified by design; the report needs a promise the map never made.",
        "Copy the map into a TreeMap, whose keys iterate in sorted order, then iterate the copy.",
        "Leave the puts and the print format exactly as they are."
      ],
      starterCode: `import java.util.HashMap;
import java.util.Map;

public class ReportOrderBug {
    public static void main(String[] args) {
        Map<Integer, Integer> scores = new HashMap<>();
        scores.put(16, 70);
        scores.put(1, 90);
        scores.put(2, 80);
        for (Map.Entry<Integer, Integer> e : scores.entrySet()) {
            System.out.println(e.getKey() + ":" + e.getValue());
        }
    }
}`,
      expectedOutput: "1:90\n2:80\n16:70",
      expectedBehaviour: "The report lines come from a TreeMap copy, so ids print ascending on every run regardless of hash bucket order.",
      hints: [
        "The bug is not in the puts; it is printing a structure whose order is unspecified.",
        "Map<Integer, Integer> report = new TreeMap<>(scores); sorts by key for free.",
        "Iterate report.entrySet() instead of scores.entrySet()."
      ],
      solution: {
        code: `import java.util.HashMap;
import java.util.Map;
import java.util.TreeMap;

public class ReportOrderBug {
    public static void main(String[] args) {
        Map<Integer, Integer> scores = new HashMap<>();
        scores.put(16, 70);
        scores.put(1, 90);
        scores.put(2, 80);
        Map<Integer, Integer> report = new TreeMap<>(scores);
        for (Map.Entry<Integer, Integer> e : report.entrySet()) {
            System.out.println(e.getKey() + ":" + e.getValue());
        }
    }
}`,
        explanation: "The HashMap was never wrong - it was asked for a guarantee it does not give. Copying into a TreeMap for the report buys sorted-key iteration at O(n log n) once, which is exactly the order invariant the report needed and the lookup structure did not."
      },
      support: {
        simpler: "HashMap for lookup. TreeMap copy for a sorted report.",
        example: `Map<Integer, Integer> report = new TreeMap<>(scores);`,
        steps: "1. Copy scores into a TreeMap named report.\n2. Iterate report instead of scores.\n3. Run: 1:90, 2:80, 16:70."
      },
      check: {
        exactOutput: "1:90\n2:80\n16:70",
        sourceRequires: [
          { pattern: /new\s+TreeMap<>\s*\(\s*scores\s*\)/, message: "Copy into a TreeMap so iteration is in sorted key order." }
        ],
        sourceForbids: [
          { pattern: /for\s*\([^)]*:\s*scores\.entrySet/, message: "The report must not iterate the HashMap directly - its order is unspecified." }
        ],
        failure: "Ids must print ascending every time: 1:90, 2:80, 16:70."
      },
      explanation: "Unordered output from a hash structure is the structure keeping its promise, not breaking it. When a report needs order, produce the order - with a tree copy or an explicit sort - instead of hoping buckets align."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Storing students by an id key but defining Student equality on all fields, so the same id exists twice under different objects.
- Building the report by iterating a HashMap and shipping whatever bucket order came out.
- Scanning a list for every lookup (O(n) each) when a HashMap gives average O(1) by id.
- Reversing a whole comparator chain when only the score key should run descending, flipping the name tie-breaker too.

**Summary**

- One entry per id is an equals/hashCode contract on the id field, enforced free by HashSet/HashMap.
- Lookup by key belongs to HashMap at average O(1); sorted reports belong to a TreeMap copy or a sorted list copy.
- Comparator chains scope reversed() per key; thenComparing(name) makes score ties deterministic.
- Never print from a hash structure hoping for order - produce the order explicitly.
`),
    choice("review", "Lesson review", {
      prompt: "A grade book needs lookup by id all day, plus a printed report ordered by score descending then name. Which design fits both?",
      options: [
        { value: "hashplussort", label: "HashMap by id for lookup, plus a sorted copy for the report", feedback: "Correct - each structure carries the invariant it is good at, and the sort is paid once for output." },
        { value: "listonly", label: "One ArrayList: scan it for lookups, sort it in place for the report", feedback: "Lookups become O(n) scans all day, and sorting the only copy mutates the stored order the scans relied on." },
        { value: "treemaponly", label: "TreeMap by id for everything, report by iterating it", feedback: "That orders the report by id, not by score - and every lookup pays O(log n) for order the lookups never asked for." },
        { value: "hashonly", label: "HashMap by id, report by iterating its values", feedback: "HashMap iteration order is unspecified, so the report order would change between runs." }
      ],
      correct: "hashplussort",
      explanation: "Match structure to invariant: hash for average O(1) lookup by id, an explicit sort for the report's score-then-name order - deterministic output without taxing every lookup."
    })
  ],
  commonMistakes: [
    { mistake: "Identity fields wider than the id", fix: "equals/hashCode on id alone so duplicate registrations collapse in the set or replace in the map." },
    { mistake: "Report iterated straight from a HashMap", fix: "Sort a copy (or use a TreeMap copy) so report order is promised, not hoped for." },
    { mistake: "List scans for repeated id lookups", fix: "Index by id in a HashMap once; average O(1) per lookup thereafter." },
    { mistake: "reversed() on the whole comparator chain", fix: "Reverse only the score key; keep the name tie-breaker ascending." }
  ],
  summary: [
    "Uniqueness by id comes from equals/hashCode over the id field alone.",
    "HashMap owns average O(1) lookup by key; sorted copies own deterministic reports.",
    "Comparator chains with per-key reversed() and thenComparing tie-breakers make ordering explicit.",
    "Hash iteration order is unspecified - every printed order in this module is produced on purpose."
  ]
};