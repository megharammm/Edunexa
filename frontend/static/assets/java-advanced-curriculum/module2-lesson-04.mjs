// Java Advanced - Module 2, Lesson 4: Big-O of Everyday Operations
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// passes its security review and the owner approves exposing it.
// Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Big-O of Everyday Operations",
  minutes: 25,
  objectives: [
    "State the average cost of get, add, insert, remove and contains for ArrayList, LinkedList, HashMap, TreeMap and ArrayDeque.",
    "Explain why ArrayList is O(1) at the end but O(n) in the middle, and why hash lookup is average O(1) with an O(n) worst case.",
    "Choose the structure whose dominant operation is cheap for the workload, especially queue ends and repeated membership tests.",
    "Diagnose a HashSet entry lost by mutating a field that participates in hashCode."
  ],
  prerequisites: [
    "Java Advanced Module 2 Lessons 1-3: Choosing Collections; equals/hashCode; Ordering."
  ],
  steps: [
    read("hook", "Cost follows shape: array, chain, buckets, tree", `
Big-O here is not decoration - it is the shape of the storage drawn as a growth rate. Four shapes cover every structure in this module:

- **Array** (\`ArrayList\`): elements sit side by side. Reaching index \`i\` is arithmetic, O(1). Making room in the middle means sliding everything after it one slot: O(n).
- **Chain** (\`LinkedList\`): nodes linked by references. Reaching index \`i\` means walking \`i\` links: O(n). Splicing at a known node is O(1) - but you must already be there, holding an iterator.
- **Buckets** (\`HashMap\`/\`HashSet\`): \`hashCode\` picks a bucket, so lookup, insert and delete are **average O(1)** - and O(n) in the worst case when many keys collide into one bucket. Growth doubles the table and rehashes, amortised across inserts.
- **Balanced tree** (\`TreeMap\`/\`TreeSet\`): height stays near log2(n), so every operation is O(log n), in average and worst case alike, and iteration comes out sorted.

"Average" is doing real work in that list. Hash structures promise nothing about any single slow lookup - only that typical workloads at typical load stay near constant. That trade - a rare bad case for a permanently fast common case - is why hash structures dominate everyday code.
`),
    read("table", "The everyday operations, priced", `
The operations you actually call, with costs for a structure of size n:

| Operation | ArrayList | LinkedList | HashSet/Map | TreeSet/Map | ArrayDeque |
| --- | --- | --- | --- | --- | --- |
| \`get(i)\` by index | O(1) | O(n) | - | - | - |
| append at end | amortised O(1) | O(1) with iterator at the tail | avg O(1) | O(log n) | O(1) |
| insert/remove in middle | O(n) (shifting) | O(1) at a held iterator, O(n) to get there | avg O(1) by key | O(log n) by key | - |
| front of queue: \`poll()\` | O(n) via \`remove(0)\` | O(1) | - | - | O(1) |
| \`contains\` / lookup by key | O(n) scan | O(n) scan | **avg O(1)** | O(log n) | - |
| iterate all | O(n) | O(n) | O(n) | O(n), sorted | O(n) |

Read the table by rows your program lives in. A queue that polls from the front on an ArrayList pays O(n) per poll - the array shifts on every extraction - while \`ArrayDeque.poll()\` is O(1). A membership test in a loop over a list pays O(n) per test, O(n^2) overall; the same test against a HashSet is average O(1) each. The LinkedList row is the one people misread: its O(1) splice assumes you already hold the position, which indexed code never does.
`),
    read("choosing", "Price the dominant operation, not the average one", `
Structures are chosen by the operation the workload repeats most, because that operation's cost multiplies by n:

1. **Indexed reads, appends at the end** - ArrayList. This is the default list and most programs should start here.
2. **Queue/stack at the ends** - ArrayDeque. \`remove(0)\` on a list is the classic accidental O(n^2).
3. **Repeated membership or key lookup** - HashSet/HashMap: average O(1) per lookup instead of a fresh scan. The price is unordered iteration and a worst case you accept knowingly.
4. **Sorted iteration or range queries** - TreeSet/TreeMap at O(log n) per operation, buying order continuously instead of sorting at the end.
5. **Amortised growth, honestly labelled** - ArrayList append and HashMap put are not strictly O(1) per call; an occasional doubling/rehash pays for many cheap calls. "Amortised O(1)" is the correct label and the reason they feel constant in practice.

Lesson 2's contract is the fine print on row 3: average O(1) hashing only works when \`hashCode\` is stable for the object's whole stay in the structure. The debugging step shows what happens when it is not.
`),
    code("guided-queue", "Guided: a queue priced at O(1) per poll", {
      prompt: "Use an ArrayDeque as a queue: offer ada, bo, cy, then poll twice and peek. main's offers are written; complete the four prints so the output is ada, bo, cy, 1.",
      instructions: [
        "poll() removes and returns the front, so the first two prints are queue.poll().",
        "peek() returns the front without removing it - cy stays for the size line.",
        "Print queue.size() last; do not use a List and remove(0)."
      ],
      starterCode: `import java.util.ArrayDeque;
import java.util.Deque;

public class QueueDemo {
    public static void main(String[] args) {
        Deque<String> queue = new ArrayDeque<>();
        queue.offer("ada");
        queue.offer("bo");
        queue.offer("cy");
        // 1) Print queue.poll().
        // 2) Print queue.poll() again.
        // 3) Print queue.peek() - the new front, still queued.
        // 4) Print queue.size().
    }
}`,
      expectedOutput: "ada\nbo\ncy\n1",
      expectedBehaviour: "FIFO order: ada leaves first, bo second, cy is still at the front, and one element remains.",
      hints: [
        "System.out.println(queue.poll()); twice - each poll also shrinks the queue.",
        "peek() reads the front; poll() would remove cy and break the size line.",
        "ArrayDeque keeps both ends O(1): offer at the tail, poll at the head."
      ],
      solution: {
        code: `import java.util.ArrayDeque;
import java.util.Deque;

public class QueueDemo {
    public static void main(String[] args) {
        Deque<String> queue = new ArrayDeque<>();
        queue.offer("ada");
        queue.offer("bo");
        queue.offer("cy");
        System.out.println(queue.poll());
        System.out.println(queue.poll());
        System.out.println(queue.peek());
        System.out.println(queue.size());
    }
}`,
        explanation: "ArrayDeque is a circular array whose head moves instead of shifting elements: offer and poll are both O(1). The same program on an ArrayList with remove(0) would shift the whole array on every poll - O(n) per extraction for no benefit."
      },
      support: {
        simpler: "Queue ends are cheap on ArrayDeque. poll() leaves, peek() only looks.",
        example: `System.out.println(queue.poll()); // removes the front
System.out.println(queue.peek()); // front, still queued`,
        steps: "1. Print poll() twice.\n2. Print peek().\n3. Print size().\n4. Run: ada, bo, cy, 1."
      },
      check: {
        exactOutput: "ada\nbo\ncy\n1",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 4,
        minComments: 0,
        minPrintCalls: 4,
        sourceRequires: [
          { pattern: /new\s+ArrayDeque<>/, message: "Use an ArrayDeque so both ends are O(1)." },
          { pattern: /queue\.poll\s*\(\s*\)/, message: "Remove the front with queue.poll()." },
          { pattern: /queue\.peek\s*\(\s*\)/, message: "Read the front without removing it: queue.peek()." }
        ],
        sourceForbids: [
          { pattern: /\.remove\s*\(\s*0\s*\)/, message: "remove(0) on a list is O(n) per call - that cost is the lesson." }
        ],
        failure: "FIFO output must be ada, bo, then cy still queued with size 1."
      },
      explanation: "The shape decides the price: a deque's ends are O(1) by construction, which is why queues, deques and stacks in Java code are ArrayDeque, not ArrayList minus its head."
    }),
    code("independent-lookup", "Independent: priced membership tests", {
      prompt: "Codes arrive as a list with a repeat: A1, B2, C3, B2, D4. Build a HashSet of them (average O(1) membership), print its size, test B2 and Z9, then print codes.get(2) - the ArrayList's O(1) indexed read.",
      instructions: [
        "Construct the set from the list: new HashSet<>(codes).",
        "Print unique.size(), unique.contains(\"B2\") and unique.contains(\"Z9\") on separate lines.",
        "Finish with codes.get(2); indexed access is the ArrayList's O(1) row in the table."
      ],
      starterCode: `import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class LookupDemo {
    public static void main(String[] args) {
        List<String> codes = List.of("A1", "B2", "C3", "B2", "D4");
        // 1) Set<String> unique = new HashSet<>(codes);
        // 2) Print unique.size(), unique.contains("B2"), unique.contains("Z9").
        // 3) Print codes.get(2).
    }
}`,
      expectedOutput: "4\ntrue\nfalse\nC3",
      expectedBehaviour: "Four unique codes; B2 is a member, Z9 is not; index 2 of the list is C3.",
      hints: [
        "The HashSet constructor drops the second B2, so size is 4.",
        "contains on the set is the average O(1) lookup the table promises.",
        "codes.get(2) is direct array access - O(1), no scan."
      ],
      solution: {
        code: `import java.util.HashSet;
import java.util.List;
import java.util.Set;

public class LookupDemo {
    public static void main(String[] args) {
        List<String> codes = List.of("A1", "B2", "C3", "B2", "D4");
        Set<String> unique = new HashSet<>(codes);
        System.out.println(unique.size());
        System.out.println(unique.contains("B2"));
        System.out.println(unique.contains("Z9"));
        System.out.println(codes.get(2));
    }
}`,
        explanation: "Each structure is used for its cheap row: the set answers membership in average O(1) instead of scanning five (in real code, five million) list entries per test, and the list answers index 2 in O(1) instead of walking anything."
      },
      support: {
        simpler: "Sets answer 'in or out?' fast. Lists answer 'at index i?' fast.",
        example: `Set<String> unique = new HashSet<>(codes);
System.out.println(unique.contains("B2"));`,
        steps: "1. Build the HashSet from codes.\n2. Print size and both contains results.\n3. Print codes.get(2).\n4. Run: 4, true, false, C3."
      },
      check: {
        exactOutput: "4\ntrue\nfalse\nC3",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 4,
        minComments: 0,
        minPrintCalls: 4,
        sourceRequires: [
          { pattern: /new\s+HashSet<>\s*\(\s*codes\s*\)/, message: "Build the membership set from the codes list." },
          { pattern: /unique\.contains\s*\(\s*"B2"\s*\)/, message: "Test membership of B2 on the set, the average O(1) lookup." },
          { pattern: /codes\.get\s*\(\s*2\s*\)/, message: "Use the list's O(1) indexed read: codes.get(2)." }
        ],
        sourceForbids: [
          { pattern: /codes\.contains\s*\(/, message: "codes.contains is a linear scan - the set exists to replace it." }
        ],
        failure: "Size 4, B2 present, Z9 absent, and codes.get(2) is C3."
      },
      explanation: "Pricing operations is a matching exercise: membership tests belong to hash structures, indexed reads belong to arrays - each at its cheap row of the table."
    }),
    debug("debug-mutation", "Fix the ticket lost inside its own set", {
      prompt: "A ticket for seat 1 is added to a HashSet, then moved to seat 2 by calling setSeat(2). Afterwards the set no longer contains the ticket, reports size 1, and re-adding it would create a duplicate. Fix main so the move is honest: remove the ticket, change the seat, add it back. The fixed program prints true then 1.",
      instructions: [
        "seat participates in equals and hashCode, so changing it while the ticket sits in the set strands the entry in seat 1's bucket.",
        "Take the ticket out first: tickets.remove(ticket).",
        "Then setSeat(2) and tickets.add(ticket); leave the Ticket class unchanged."
      ],
      starterCode: `import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class MutationBug {
    static class Ticket {
        private int seat;

        Ticket(int seat) {
            this.seat = seat;
        }

        void setSeat(int seat) {
            this.seat = seat;
        }

        int seat() {
            return seat;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) return true;
            if (!(other instanceof Ticket that)) return false;
            return seat == that.seat;
        }

        @Override
        public int hashCode() {
            return Objects.hash(seat);
        }
    }

    public static void main(String[] args) {
        Set<Ticket> tickets = new HashSet<>();
        Ticket ticket = new Ticket(1);
        tickets.add(ticket);
        ticket.setSeat(2); // bug: the hash changed while the ticket was inside
        System.out.println(tickets.contains(new Ticket(2)));
        System.out.println(tickets.size());
    }
}`,
      expectedOutput: "true\n1",
      expectedBehaviour: "Removing the ticket before mutating its seat keeps bucket and value in agreement: the set finds the moved ticket and still holds exactly one entry.",
      hints: [
        "contains(new Ticket(2)) looks in seat 2's bucket, but the stranded ticket sits in seat 1's bucket - unreachable.",
        "Remove first, mutate second, re-add third: the bucket the ticket lands in then matches its new hash.",
        "Making seat final would also work, but the remove/mutate/add sequence is the fix the prompt asks for."
      ],
      solution: {
        code: `import java.util.HashSet;
import java.util.Objects;
import java.util.Set;

public class MutationBug {
    static class Ticket {
        private int seat;

        Ticket(int seat) {
            this.seat = seat;
        }

        void setSeat(int seat) {
            this.seat = seat;
        }

        int seat() {
            return seat;
        }

        @Override
        public boolean equals(Object other) {
            if (this == other) return true;
            if (!(other instanceof Ticket that)) return false;
            return seat == that.seat;
        }

        @Override
        public int hashCode() {
            return Objects.hash(seat);
        }
    }

    public static void main(String[] args) {
        Set<Ticket> tickets = new HashSet<>();
        Ticket ticket = new Ticket(1);
        tickets.add(ticket);
        tickets.remove(ticket);
        ticket.setSeat(2);
        tickets.add(ticket);
        System.out.println(tickets.contains(new Ticket(2)));
        System.out.println(tickets.size());
    }
}`,
        explanation: "HashSet found the ticket by seat 1's hash bucket; mutating seat changed the hash without moving the entry, so lookups by the new hash searched the wrong bucket forever. Removing before mutating means the re-added ticket is stored under its current, correct hash."
      },
      support: {
        simpler: "Never change a key's hash while it is inside. Out, change, back in.",
        example: `tickets.remove(ticket);
ticket.setSeat(2);
tickets.add(ticket);`,
        steps: "1. Add tickets.remove(ticket) before setSeat(2).\n2. Add tickets.add(ticket) after it.\n3. Run: true, then 1."
      },
      check: {
        exactOutput: "true\n1",
        sourceRequires: [
          { pattern: /tickets\.remove\s*\(\s*ticket\s*\)/, message: "Remove the ticket from the set before mutating its seat." },
          { pattern: /tickets\.add\s*\(\s*ticket\s*\)/, message: "Re-add the ticket after the seat change so it lands in the right bucket." }
        ],
        sourceForbids: [],
        failure: "After an honest move the set must find seat 2 and still hold one ticket: true, 1."
      },
      explanation: "A hash structure trusts that a stored object's hash never changes; breaking that trust strands the entry. The remove-mutate-re-add sequence is the standard repair, and final key fields prevent it entirely."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- \`remove(0)\` on an ArrayList in a queue loop - O(n) shifting on every poll, O(n^2) overall.
- \`list.contains(...)\` inside a loop over the same list - a linear scan per test instead of one HashSet build.
- Reaching for LinkedList expecting O(1) index access; \`get(i)\` is O(n) there too.
- Mutating a field that feeds \`hashCode\` while the object is inside a HashSet/HashMap, stranding the entry.

**Summary**

- Array: index O(1), middle insert O(n). Chain: splice O(1) only at a held iterator. Buckets: average O(1), worst O(n). Tree: O(log n) always, sorted.
- ArrayList append and HashMap put are amortised O(1) - occasional resizing paid for by many cheap calls.
- Choose by the dominant operation: queue ends to ArrayDeque, membership to hash sets, sorted iteration to trees.
- Hash costs assume stable hash codes; Lesson 2's contract is a performance requirement, not just correctness.
`),
    choice("review", "Lesson review", {
      prompt: "Which everyday operation is O(n) on an ArrayList, however large the list grows?",
      options: [
        { value: "middleinsert", label: "Inserting in the middle (or remove(0)): every later element shifts", feedback: "Correct - the array must slide elements to open or close the gap, copying O(n) references." },
        { value: "getindex", label: "get(i) with a known index", feedback: "Indexing is address arithmetic on the backing array: O(1)." },
        { value: "appendend", label: "add(value) at the end", feedback: "Appending is amortised O(1); an occasional array grow is paid for across many cheap appends." },
        { value: "iterate", label: "Iterating every element once", feedback: "A single full pass is O(n) by definition - linear work for linear output, not the hidden quadratic this lesson targets." }
      ],
      correct: "middleinsert",
      explanation: "ArrayList's cheap rows are indexed get and append; anything that opens a gap in the middle - insert, remove(0), queue polls - pays a linear slide for every call."
    })
  ],
  commonMistakes: [
    { mistake: "Queue built on ArrayList.remove(0)", fix: "Use ArrayDeque: offer/poll at the ends are O(1) with no shifting." },
    { mistake: "contains() scans inside loops", fix: "Build a HashSet once for average O(1) membership tests." },
    { mistake: "Expecting LinkedList.get(i) to be fast", fix: "Indexed reads are O(n) on a chain; use ArrayList when positions matter." },
    { mistake: "Mutating hashCode fields inside a set", fix: "Keep key fields final, or remove, mutate and re-add around any change." }
  ],
  summary: [
    "ArrayList: get and append O(1), middle insert/remove O(n); hash structures average O(1), worst O(n); trees O(log n); ArrayDeque ends O(1).",
    "Amortised O(1) growth is why append and put feel constant in practice.",
    "Pick the structure by its dominant operation, not by habit.",
    "Stable hash codes are a precondition for the hash family's average-case prices."
  ]
};