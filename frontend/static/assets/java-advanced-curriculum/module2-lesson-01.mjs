// Java Advanced - Module 2, Lesson 1: Choosing Collections
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// passes its security review and the owner approves exposing it.
// Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Choosing Collections",
  minutes: 30,
  objectives: [
    "Choose List, Set or Map from the invariant a program must keep: order, uniqueness or key lookup.",
    "Distinguish ArrayList from LinkedList, and HashSet from TreeSet and LinkedHashSet, by the cost and order each guarantees.",
    "Use HashMap for counting and lookup, and TreeMap when keys must iterate in sorted order.",
    "Diagnose a collection that keeps duplicates or loses arrival order."
  ],
  prerequisites: [
    "Java Advanced Module 1: generics, lambdas and the Stream API.",
    "Java Intermediate: List, Set and Map basics."
  ],
  steps: [
    read("hook", "Start from the invariant, not the class name", `
Every collection you reach for in real code answers one question well. Name the question first, and the class mostly chooses itself:

- **Order matters, duplicates allowed** - arrivals, playlist positions, undo history: a \`List\`.
- **No duplicates, membership matters** - seen badges, tags, visited ids: a \`Set\`.
- **Look values up by a key** - counts per name, scores per id: a \`Map\`.

\`\`\`java
List<String> arrivals = new ArrayList<>(List.of("ada", "bo", "ada"));
Set<String> unique = new HashSet<>(arrivals);              // ada appears once
Map<String, Integer> counts = new HashMap<>();
for (String name : arrivals) {
    counts.merge(name, 1, Integer::sum);                    // ada -> 2, bo -> 1
}
\`\`\`

The mistake this lesson removes is picking a familiar class and then fighting it: a \`List\` that must be scanned to find duplicates, or a \`HashSet\` whose iteration order you secretly needed to be arrival order. State the invariant, then pick.
`),
    read("implementations", "Implementations: same interface, different guarantees", `
The interface promises the operations; the implementation decides what they cost and what order you get back:

| Need | Reach for | Guarantee |
| --- | --- | --- |
| Indexed list, appends at the end | \`ArrayList\` | backed by an array; \`get(i)\` is O(1) |
| Insert/remove mostly at the ends, via an iterator | \`LinkedList\` | linked nodes; no cheap \`get(i)\` |
| Fast membership, no duplicates | \`HashSet\` | average O(1) lookup; iteration order unspecified |
| Unique values, arrival order kept | \`LinkedHashSet\` | a set that also remembers insertion order |
| Unique values, sorted order | \`TreeSet\` | a balanced tree; O(log n) operations, sorted iteration |
| Fast key lookup | \`HashMap\` | average O(1) \`get\`/\`put\`; iteration order unspecified |
| Keys iterated in sorted order | \`TreeMap\` | O(log n) operations; sorted keys |
| Keys in insertion order | \`LinkedHashMap\` | lookup plus a predictable iteration order |

Two warnings belong in this table. First, **unspecified order is a real answer**: HashMap and HashSet iteration order is allowed to change between runs and JVMs, so anything printed or compared must be sorted first if a human or a test will read it. Second, \`LinkedList\` rarely wins: reaching element \`i\` walks from the head, O(n), and modern code that needs front insertion usually wants \`ArrayDeque\` instead.
`),
    read("decide", "Four questions that decide for you", `
Ask these in order before writing a declaration:

1. **Do duplicates carry meaning?** If a second "ada" is a second arrival, keep a List. If it must collapse, keep a Set.
2. **Do I look up by a key?** Then a Map from key to value, not parallel lists kept in sync by hand.
3. **Must iteration be sorted or in arrival order?** Sorted points to TreeSet/TreeMap (or sorting a copy); arrival order points to LinkedHashSet/LinkedHashMap/ArrayList.
4. **Which operation dominates?** Constant indexed reads favour ArrayList; constant membership tests favour a hash set; inserting in the middle of a list is O(n) and says so in the design, not by accident.

Sorting a copy for output is often the honest move: keep the fast hash structure for the work, sort a list derived from it for the report. That is the pattern the next step practises.
`),
    code("guided-roster", "Guided: arrivals, uniques and counts", {
      prompt: "List arrivals may repeat names. Print the arrivals as-is, the unique names sorted, then how often ada and bo arrived. Do not change the arrivals line.",
      instructions: [
        "Build a HashSet from arrivals, copy it to an ArrayList, and sort that copy with Collections.sort before printing.",
        "Count arrivals per name in a HashMap using merge(name, 1, Integer::sum).",
        "Print arrivals=..., unique=..., adaCount=... and boCount=... exactly as the expected output shows."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class RosterDemo {
    public static void main(String[] args) {
        List<String> arrivals = new ArrayList<>(List.of("ada", "bo", "ada", "cy"));
        // 1) Build a HashSet of arrivals, copy it to a list, sort the copy.
        // 2) Count arrivals per name in a HashMap with merge.
        // 3) Print arrivals, unique, adaCount and boCount.
    }
}`,
      expectedOutput: "arrivals=[ada, bo, ada, cy]\nunique=[ada, bo, cy]\nadaCount=2\nboCount=1",
      expectedBehaviour: "The List keeps arrival order and duplicates; the sorted copy of the HashSet shows each name once; the HashMap counts both arrivals.",
      hints: [
        "Set<String> seen = new HashSet<>(arrivals); then sort a copy: List<String> unique = new ArrayList<>(seen); Collections.sort(unique);",
        "counts.merge(name, 1, Integer::sum) inserts 1 or adds 1 to the existing count.",
        "Print with counts.get(\"ada\") rather than iterating the HashMap, whose order is unspecified."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class RosterDemo {
    public static void main(String[] args) {
        List<String> arrivals = new ArrayList<>(List.of("ada", "bo", "ada", "cy"));
        Set<String> seen = new HashSet<>(arrivals);
        List<String> unique = new ArrayList<>(seen);
        Collections.sort(unique);
        Map<String, Integer> counts = new HashMap<>();
        for (String name : arrivals) {
            counts.merge(name, 1, Integer::sum);
        }
        System.out.println("arrivals=" + arrivals);
        System.out.println("unique=" + unique);
        System.out.println("adaCount=" + counts.get("ada"));
        System.out.println("boCount=" + counts.get("bo"));
    }
}`,
        explanation: "Three structures, three invariants: the List records arrivals, the HashSet collapses duplicates for membership, and the HashMap answers counts by key. The sorted copy makes the report deterministic because HashSet order is unspecified."
      },
      support: {
        simpler: "List = order with duplicates. Set = unique. Map = key to value.",
        example: `Map<String, Integer> counts = new HashMap<>();
for (String name : arrivals) {
    counts.merge(name, 1, Integer::sum);
}`,
        steps: "1. Copy arrivals into a HashSet, then into a sorted ArrayList.\n2. Merge-count every arrival into a HashMap.\n3. Print the four lines; do not iterate the HashMap or HashSet directly."
      },
      check: {
        exactOutput: "arrivals=[ada, bo, ada, cy]\nunique=[ada, bo, cy]\nadaCount=2\nboCount=1",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 4,
        minComments: 0,
        minPrintCalls: 4,
        sourceRequires: [
          { pattern: /new\s+HashSet<>\s*\(\s*arrivals\s*\)/, message: "Build the set of unique names from arrivals with new HashSet<>(arrivals)." },
          { pattern: /merge\s*\(\s*name\s*,\s*1\s*,\s*Integer::sum\s*\)/, message: "Count with counts.merge(name, 1, Integer::sum)." },
          { pattern: /(Collections\.)?sort\s*\(/, message: "Sort the unique copy before printing so the order is deterministic." }
        ],
        sourceForbids: [],
        failure: "Arrivals, sorted uniques and the two counts must print exactly as shown."
      },
      explanation: "Choosing by invariant: List for arrival order, HashSet for uniqueness, HashMap for counts - and sort before printing anything whose order a hash structure does not promise."
    }),
    code("independent-registry", "Independent: sorted codes and a sorted map", {
      prompt: "Build a TreeSet of codes B2, A1, B2, C3 and a TreeMap from s2->bo, s1->ada, s3->cy. Print the set, the map and the value stored under s2.",
      instructions: [
        "Add all four codes to the TreeSet; the duplicate B2 collapses and iteration comes out sorted.",
        "Put the three entries into the TreeMap in any order; printing the map shows keys sorted.",
        "Print codes, byId and byId.get(\"s2\") on three lines, in that order."
      ],
      starterCode: `import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

public class RegistryDemo {
    public static void main(String[] args) {
        // 1) TreeSet<String> codes from "B2", "A1", "B2", "C3".
        // 2) TreeMap<String, String> byId: s2->bo, s1->ada, s3->cy.
        // 3) Print codes, byId, then byId.get("s2").
    }
}`,
      expectedOutput: "[A1, B2, C3]\n{s1=ada, s2=bo, s3=cy}\nbo",
      expectedBehaviour: "The TreeSet drops the second B2 and iterates A1, B2, C3; the TreeMap prints its entries in key order s1, s2, s3.",
      hints: [
        "Set<String> codes = new TreeSet<>(List.of(\"B2\", \"A1\", \"B2\", \"C3\"));",
        "Map<String, String> byId = new TreeMap<>(); then three put calls.",
        "Tree structures iterate sorted because every operation keeps the tree ordered."
      ],
      solution: {
        code: `import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

public class RegistryDemo {
    public static void main(String[] args) {
        Set<String> codes = new TreeSet<>(List.of("B2", "A1", "B2", "C3"));
        Map<String, String> byId = new TreeMap<>();
        byId.put("s2", "bo");
        byId.put("s1", "ada");
        byId.put("s3", "cy");
        System.out.println(codes);
        System.out.println(byId);
        System.out.println(byId.get("s2"));
    }
}`,
        explanation: "Uniqueness plus sorted iteration is exactly TreeSet; key order on iteration is exactly TreeMap. Neither needs an explicit sort because the tree maintains order on every insertion."
      },
      support: {
        simpler: "Hash structures are fast but unordered; tree structures pay O(log n) to stay sorted.",
        example: `Set<String> codes = new TreeSet<>(List.of("B2", "A1", "B2")); // [A1, B2]`,
        steps: "1. Create the TreeSet from the four codes.\n2. Create the TreeMap and put the three entries.\n3. Print set, map, then the s2 lookup."
      },
      check: {
        exactOutput: "[A1, B2, C3]\n{s1=ada, s2=bo, s3=cy}\nbo",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /new\s+TreeSet<>/, message: "Use a TreeSet so duplicates collapse and iteration is sorted." },
          { pattern: /new\s+TreeMap<>/, message: "Use a TreeMap so the printed entries are in key order." },
          { pattern: /byId\.put\s*\(/, message: "Fill the map with put calls." }
        ],
        sourceForbids: [],
        failure: "The sorted set, sorted map and the s2 value bo must print exactly as shown."
      },
      explanation: "When sorted iteration is the invariant, tree implementations buy it on every operation - no separate sort step, deterministic output by construction."
    }),
    debug("debug-roster", "Fix the roster that kept duplicates", {
      prompt: "Sign-ins ada, bo, ada, cy, bo should produce a roster with each name once, in first-seen order: [ada, bo, cy]. The current program keeps every sign-in, duplicates included. Fix the structure, not the data.",
      instructions: [
        "The output must drop repeats but keep first-seen order - that pairing is the clue to the right Set implementation.",
        "Declare the roster as a LinkedHashSet built from the sign-ins.",
        "Print the roster set directly; LinkedHashSet iterates in insertion order."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;

public class SignInBug {
    public static void main(String[] args) {
        List<String> signIns = List.of("ada", "bo", "ada", "cy", "bo");
        List<String> roster = new ArrayList<>();
        for (String name : signIns) {
            roster.add(name); // bug: every sign-in is added, duplicates included
        }
        System.out.println(roster);
    }
}`,
      expectedOutput: "[ada, bo, cy]",
      expectedBehaviour: "Each name appears once, in the order it first signed in.",
      hints: [
        "A plain ArrayList add never checks for duplicates.",
        "LinkedHashSet keeps one copy of each element and iterates in insertion order.",
        "new LinkedHashSet<>(signIns) does the whole fix in the declaration."
      ],
      solution: {
        code: `import java.util.List;
import java.util.Set;
import java.util.LinkedHashSet;

public class SignInBug {
    public static void main(String[] args) {
        List<String> signIns = List.of("ada", "bo", "ada", "cy", "bo");
        Set<String> roster = new LinkedHashSet<>(signIns);
        System.out.println(roster);
    }
}`,
        explanation: "The bug was a structure mismatch: an ArrayList cannot express 'once, in first-seen order'. LinkedHashSet expresses exactly that invariant, so the fix is replacing the collection, not adding a contains check by hand."
      },
      support: {
        simpler: "Need unique plus insertion order? LinkedHashSet.",
        example: `Set<String> roster = new LinkedHashSet<>(signIns);`,
        steps: "1. Replace the ArrayList roster and its loop with a LinkedHashSet built from signIns.\n2. Print the set.\n3. Run: [ada, bo, cy]."
      },
      check: {
        exactOutput: "[ada, bo, cy]",
        sourceRequires: [
          { pattern: /new\s+LinkedHashSet<>/, message: "Use LinkedHashSet for uniqueness in first-seen order." }
        ],
        sourceForbids: [
          { pattern: /new\s+ArrayList<>/, message: "The ArrayList roster is the bug - replace the structure." }
        ],
        failure: "The roster must show each name once in first-seen order: [ada, bo, cy]."
      },
      explanation: "Most collection bugs are invariant bugs: the code needed a second occurrence to be a no-op and the first occurrence to fix the position. State that, and LinkedHashSet is the only honest choice."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Reaching for \`ArrayList\` when the invariant is uniqueness, then hand-scanning with \`contains\` on every insert.
- Printing a \`HashSet\` or \`HashMap\` directly and depending on an iteration order Java never promised.
- Choosing \`LinkedList\` for indexed access; \`get(i)\` walks the chain and costs O(n).
- Keeping parallel lists for keys and values instead of one \`Map\`.

**Summary**

- List keeps order and duplicates; Set enforces uniqueness; Map answers by key.
- Hash implementations trade order for average O(1) operations; tree implementations pay O(log n) to stay sorted; linked variants preserve insertion order.
- Sort a copy before printing anything derived from a hash structure.
- Name the invariant first - duplicates, lookup, order - and the implementation follows.
`),
    choice("review", "Lesson review", {
      prompt: "You need every name once, in the order it first arrived, with fast membership tests. Which structure fits?",
      options: [
        { value: "arraylist", label: "ArrayList: add every arrival, check contains by hand when needed", feedback: "Not quite - contains is a linear scan and duplicates need manual filtering on every add." },
        { value: "hashset", label: "HashSet: fast membership, unique values", feedback: "Close, but HashSet does not promise arrival order, so the roster order would be unspecified." },
        { value: "linkedhashset", label: "LinkedHashSet: unique values iterated in insertion order", feedback: "Correct - uniqueness, first-seen order and average O(1) membership in one structure." },
        { value: "treeset", label: "TreeSet: unique values in sorted order", feedback: "That gives alphabetical order, not arrival order - a different invariant than the one asked for." }
      ],
      correct: "linkedhashset",
      explanation: "LinkedHashSet is the implementation whose guarantees match all three requirements: no duplicates, insertion-order iteration and hash-fast membership."
    })
  ],
  commonMistakes: [
    { mistake: "Using a List where uniqueness is required", fix: "Use a Set so duplicates collapse by construction instead of by manual contains checks." },
    { mistake: "Depending on HashSet/HashMap iteration order", fix: "Sort a copy before printing, or choose a linked/tree implementation that promises the order." },
    { mistake: "LinkedList for indexed access", fix: "Use ArrayList for get(i); reserve linked structures for iterator-driven ends." },
    { mistake: "Parallel lists for key-value data", fix: "Store one Map from key to value so the pairing cannot drift apart." }
  ],
  summary: [
    "List, Set and Map answer order, uniqueness and key lookup respectively.",
    "Hash implementations are average O(1) and unordered; tree implementations are O(log n) and sorted; linked implementations keep insertion order.",
    "Sort before printing anything taken from a hash structure.",
    "State the invariant first and let it choose the implementation."
  ]
};