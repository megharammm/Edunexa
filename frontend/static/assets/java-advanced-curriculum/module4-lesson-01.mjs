// Java Advanced - Module 4, Lesson 1: Memory and GC Basics
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Memory and GC Basics",
  minutes: 30,
  objectives: [
    "Describe why allocation is cheap (bump-pointer in the young generation) and why most objects die young.",
    "Explain reachability: an object is garbage only when no live root can reach it.",
    "Show how a static collection keeps references alive forever and turns into a leak.",
    "Diagnose a 'removal' that mutates a copy while the live registry keeps the reference."
  ],
  prerequisites: [
    "Java Advanced Module 1: records and immutable modelling.",
    "Java Advanced Module 3: threads and shared state."
  ],
  steps: [
    read("hook", "Cheap to allocate, expensive to retain", `
The JVM allocates objects with a bump of a pointer inside a **thread-local allocation buffer** - roughly the cost of assigning a field. That is why idiomatic Java creates short-lived objects freely: a stream pipeline that materializes a dozen intermediate objects per element is normal, not wasteful.

Garbage collection earns its name from the observation behind the generational design: **most objects die young**. A young-generation (minor) collection walks only the handful of survivors, copies them aside, and reclaims the whole space in one stroke. Objects that survive several minor collections get promoted to the old generation, where major collections are rarer and more expensive.

The practical reading: you rarely optimize by avoiding allocation. You optimize by noticing **retention** - objects that were supposed to die but are still reachable.
`),
    read("model", "Reachability is the whole rule", `
An object becomes garbage exactly when **no live root can reach it** through a chain of references. Roots are, in practice:

- local variables on an active thread's stack,
- static fields of loaded classes,
- anything a live root references, transitively.

That second bullet is the classic leak. A static list is a root that holds every element alive for the life of the class:

\`\`\`java
static final List<Batch> REGISTRY = new ArrayList<>();

void onBatch(Batch batch) {
    REGISTRY.add(batch);      // reachable forever unless someone removes it
}
\`\`\`

The GC is not confused - it is perfectly correct to keep everything reachable. The bug is that the program promised the entries were temporary while the registry made them permanent. Caches that must not pin memory use bounded structures or \`WeakReference\`; everything else should remove entries as deliberately as it adds them.
`),
    read("apply", "The retention discipline", `
Three habits keep a program's memory honest:

- **Bound what grows.** A cache with a maximum size is a cache; an unbounded one is a leak with good intentions.
- **Remove as deliberately as you add.** Every \`add\` path should have a matching removal path that touches the *live* structure.
- **Suspect the copy.** Removing an element from a *copy* of the registry changes the copy; the registry still holds the reference, and the leak survives the "fix".

The exercises grade exactly that: retire expired entries from the registry, keep a cache bounded, and fix an unregister routine that mutates a copy while the real listener list keeps its references.
`),
    code("guided-retire", "Guided practice: retire expired registry entries", {
      prompt: "Implement retireExpired so the static REGISTRY keeps only active batches. The report must print active=2 and then A1 and C3.",
      instructions: [
        "Remove every batch whose expired flag is true - from REGISTRY itself.",
        "Print the size after removal, then each remaining id in order.",
        "Do not create a second list; removal must happen on the live registry."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;

public class RegistryRetireDemo {

    record Batch(String id, boolean expired) {}

    static final List<Batch> REGISTRY = new ArrayList<>(List.of(
        new Batch("A1", false),
        new Batch("B2", true),
        new Batch("C3", false),
        new Batch("D4", true)));

    static void retireExpired() {
        // TODO: remove every expired batch from REGISTRY
    }

    public static void main(String[] args) {
        retireExpired();
        System.out.println("active=" + REGISTRY.size());
        for (Batch batch : REGISTRY) {
            System.out.println(batch.id());
        }
    }
}`,
      expectedOutput: "active=2\nA1\nC3",
      hints: [
        "removeIf with the expired flag does the whole job on the live list.",
        "The report reads REGISTRY after removal, so the size line proves the work.",
        "Iterating while removing by hand needs an Iterator - removeIf avoids the trap."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;

public class RegistryRetireDemo {

    record Batch(String id, boolean expired) {}

    static final List<Batch> REGISTRY = new ArrayList<>(List.of(
        new Batch("A1", false),
        new Batch("B2", true),
        new Batch("C3", false),
        new Batch("D4", true)));

    static void retireExpired() {
        REGISTRY.removeIf(batch -> batch.expired());
    }

    public static void main(String[] args) {
        retireExpired();
        System.out.println("active=" + REGISTRY.size());
        for (Batch batch : REGISTRY) {
            System.out.println(batch.id());
        }
    }
}`,
        explanation: "removeIf drops the expired batches from the live registry, so the objects become unreachable and the printed size proves the references are gone."
      },
      support: {
        simpler: "Write the predicate first: batch -> batch.expired().",
        example: "REGISTRY.removeIf(batch -> batch.expired());",
        steps: "1. Implement retireExpired with removeIf.\n2. Run.\n3. Compare active=2, A1, C3."
      },
      check: {
        exactOutput: "active=2\nA1\nC3",
        sourceRequires: [
          { pattern: /removeIf|\.remove\(/, message: "Remove the expired entries from the live REGISTRY." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The report must print active=2, then A1 and C3."
      },
      explanation: "References die when the live structure drops them; removeIf is the deliberate removal path."
    }),
    code("independent-bounded-cache", "Independent practice: a bounded cache", {
      prompt: "Implement recordHit so the cache holds at most three distinct ids: when it is full, evict the oldest entry before recording the new one. After the scripted hits the report must print size=3 and then search, cart, checkout.",
      instructions: [
        "If the id is already cached, do nothing - a repeated hit is not a new entry.",
        "If the cache holds three entries, remove index 0 (the oldest) first.",
        "Then add the id; the report prints the size and the contents in order."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;

public class BoundedCacheDemo {

    static void recordHit(List<String> cache, String id) {
        // TODO: skip if present; evict index 0 when full; then add
    }

    public static void main(String[] args) {
        List<String> cache = new ArrayList<>();
        recordHit(cache, "home");
        recordHit(cache, "search");
        recordHit(cache, "cart");
        recordHit(cache, "home");
        recordHit(cache, "checkout");
        System.out.println("size=" + cache.size());
        for (String id : cache) {
            System.out.println(id);
        }
    }
}`,
      expectedOutput: "size=3\nsearch\ncart\ncheckout",
      hints: [
        "contains(id) first: a repeat hit changes nothing.",
        "size() >= 3 means full - cache.remove(0) evicts the oldest.",
        "Order of checks: already-present, then full, then add."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;

public class BoundedCacheDemo {

    static void recordHit(List<String> cache, String id) {
        if (cache.contains(id)) {
            return;
        }
        if (cache.size() >= 3) {
            cache.remove(0);
        }
        cache.add(id);
    }

    public static void main(String[] args) {
        List<String> cache = new ArrayList<>();
        recordHit(cache, "home");
        recordHit(cache, "search");
        recordHit(cache, "cart");
        recordHit(cache, "home");
        recordHit(cache, "checkout");
        System.out.println("size=" + cache.size());
        for (String id : cache) {
            System.out.println(id);
        }
    }
}`,
        explanation: "home is already cached on its second hit, checkout evicts the oldest entry home, and the cache never grows past three live references."
      },
      support: {
        simpler: "Three branches: present, full, add.",
        example: "if (cache.size() >= 3) { cache.remove(0); }",
        steps: "1. Implement the three branches.\n2. Trace the five hits by hand.\n3. Run and compare the four lines."
      },
      check: {
        exactOutput: "size=3\nsearch\ncart\ncheckout",
        sourceRequires: [
          { pattern: /remove\(0\)/, message: "Evict the oldest entry with cache.remove(0)." },
          { pattern: /contains\(/, message: "Skip ids that are already cached." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stub." }
        ],
        failure: "The report must print size=3 and then search, cart, checkout."
      },
      explanation: "A bounded cache keeps its retention promise explicitly - eviction is part of the design, not an afterthought."
    }),
    debug("debug-copy-removal", "Fix the unregister that removes from a copy", {
      prompt: "Listeners that unregister should become unreachable, but this registry keeps them forever: the unregister routine removes the name from a COPY of the listener list. After unregistering audit, the report must print listeners=2 and then mailer and metrics.",
      instructions: [
        "Read unregister: it builds a copy and removes from the copy.",
        "Remove the name from LISTENERS itself.",
        "Run: the fixed report prints the two remaining listeners."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;

public class ListenerLeakDemo {

    static final List<String> LISTENERS = new ArrayList<>(List.of("mailer", "audit", "metrics"));

    static void unregister(String name) {
        List<String> copy = new ArrayList<>(LISTENERS);
        copy.remove(name);   // BUG: the copy shrinks, the registry keeps the reference
    }

    public static void main(String[] args) {
        unregister("audit");
        System.out.println("listeners=" + LISTENERS.size());
        for (String listener : LISTENERS) {
            System.out.println(listener);
        }
    }
}`,
      expectedOutput: "listeners=2\nmailer\nmetrics",
      hints: [
        "The copy is a second list; the registry never noticed the removal.",
        "LISTENERS.remove(name) mutates the live root.",
        "The size line is the proof: 2 means the reference died."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;

public class ListenerLeakDemo {

    static final List<String> LISTENERS = new ArrayList<>(List.of("mailer", "audit", "metrics"));

    static void unregister(String name) {
        LISTENERS.remove(name);
    }

    public static void main(String[] args) {
        unregister("audit");
        System.out.println("listeners=" + LISTENERS.size());
        for (String listener : LISTENERS) {
            System.out.println(listener);
        }
    }
}`,
        explanation: "Removing from the live list drops the reference, so the unregistered listener becomes unreachable and the report shows the real membership."
      },
      support: {
        simpler: "Ask which list the program reads when it reports size.",
        example: "LISTENERS.remove(name);",
        steps: "1. Replace the copy-and-remove with LISTENERS.remove(name).\n2. Run.\n3. Compare listeners=2, mailer, metrics."
      },
      check: {
        exactOutput: "listeners=2\nmailer\nmetrics",
        sourceRequires: [
          { pattern: /LISTENERS\.remove/, message: "Remove from the live LISTENERS list." }
        ],
        sourceForbids: [
          { pattern: /copy\.remove/, message: "Removing from the copy is the bug - delete it." }
        ],
        failure: "The fixed registry must print listeners=2, mailer, metrics."
      },
      explanation: "A removal only ends retention when it happens on the structure a root can reach."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Treating a static collection as a scratchpad; it is a root that pins every element.
- Unbounded caches that only grow - a leak with good intentions.
- "Removing" from a copy and leaving the live structure untouched.

**Summary**
- Allocation is cheap; retention is what costs.
- Garbage means unreachable from any live root - static fields are roots.
- Bounded structures and deliberate removal keep memory honest.
`),
    choice("review", "Lesson review", {
      prompt: "Why can a static List cause a memory leak even though the GC runs perfectly?",
      options: [
        { value: "static-root", label: "A static field is a live root, so every element stays reachable until explicitly removed.", feedback: "Correct - the GC only collects the unreachable." },
        { value: "gc-blind", label: "The garbage collector cannot see static fields.", feedback: "It sees them perfectly; that is why it keeps them." },
        { value: "list-size", label: "Lists allocate more memory than arrays.", feedback: "Allocation cost is not the issue; reachability is." }
      ],
      correct: "static-root",
      explanation: "Leaks are reachability bugs: a static root pins everything it references until the program removes it."
    })
  ],
  commonMistakes: [
    { mistake: "Adding to a static collection with no removal path.", fix: "Remove entries as deliberately as you add them, or bound the collection." },
    { mistake: "Removing from a copy instead of the live structure.", fix: "Mutate the list the root actually references." }
  ],
  summary: [
    "Allocation is bump-pointer cheap; retention is the real cost.",
    "An object is garbage only when no live root can reach it.",
    "Static collections are roots that pin their elements.",
    "Bounded caches and deliberate removal keep memory honest."
  ]
};