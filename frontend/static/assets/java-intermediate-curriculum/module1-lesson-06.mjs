// Java Intermediate - Module 1, Lesson 6: Interfaces and Abstract Classes
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Interfaces and Abstract Classes",
  minutes: 25,
  objectives: [
    "Declare an interface and implement it.",
    "Explain what an abstract class provides that an interface cannot.",
    "Choose between the two for a given design.",
    "Diagnose a missing implementation from its compiler error."
  ],
  prerequisites: [
    "Java Intermediate Module 1 Lesson 5: polymorphism and dynamic dispatch."
  ],
  steps: [
    read("hook", "A contract with no implementation", `
An interface is pure contract: method signatures with no bodies (mostly). Implementing classes promise to fill them in:

\`\`\`java
interface Notifier {
    void send(String message);
}

class ConsoleNotifier implements Notifier {
    @Override
    public void send(String message) {
        System.out.println("[console] " + message);
    }
}
\`\`\`

The payoff is the polymorphism from last lesson with a wider net: \`Notifier n = new ConsoleNotifier();\` - and any future notifier (email, sms, log) plugs into the same variable. Interfaces let you program against **what** something does, not **how**.
`),
    read("abstract", "Abstract classes: contract plus shared machinery", `
An abstract class sits between full parent and pure interface: it may mix abstract methods (no body) with real ones (shared code):

\`\`\`java
abstract class Report {
    abstract String body();                 // subclasses must supply

    void print() {                          // shared machinery
        System.out.println("=== " + title() + " ===");
        System.out.println(body());
    }

    private String title() {
        return getClass().getSimpleName();
    }
}

class SalesReport extends Report {
    @Override
    String body() {
        return "Sales are up.";
    }
}
\`\`\`

\`print()\` is written once; \`body()\` varies. You cannot instantiate an abstract class directly - only its concrete subclasses.
`),
    read("choose", "Which one, when", `
The decision rule:

- **Interface** - a capability many unrelated classes share: \`Comparable\`, \`AutoCloseable\`, your own \`Notifier\`. No state, pure contract.
- **Abstract class** - a family with shared state or shared code: the \`Report\` skeleton above. One parent, partial implementation.

A class may implement **many** interfaces but extend **one** class - inheritance is single, capabilities are multiple. That is why contracts belong in interfaces: they compose. Modern Java blurs the edge (interfaces can have default methods and static ones), but the rule of thumb survives: capability -> interface; shared skeleton + state -> abstract class.
`),
    code("guided-notify", "Two notifiers, one interface", {
      prompt: "Make SilentNotifier implement Notifier so it counts messages instead of printing. The program prints 2.",
      instructions: [
        "SilentNotifier implements Notifier.",
        "send(String) increments a private count field instead of printing.",
        "count() returns the tally - main prints it after two sends."
      ],
      starterCode: `public class Alerts {
    interface Notifier {
        void send(String message);
    }

    static class ConsoleNotifier implements Notifier {
        @Override
        public void send(String message) {
            System.out.println("[console] " + message);
        }
    }

    // 1) SilentNotifier: implements Notifier, counts instead of printing.

    public static void main(String[] args) {
        SilentNotifier notifier = new SilentNotifier();
        notifier.send("first");
        notifier.send("second");
        System.out.println(notifier.count());
    }
}`,
      expectedOutput: "2",
      expectedBehaviour: "send() is implemented silently; two calls leave the count at 2.",
      hints: [
        "static class SilentNotifier implements Notifier { ... }",
        "private int count; public void send(String message) { count++; }",
        "int count() { return count; }"
      ],
      solution: {
        code: `public class Alerts {
    interface Notifier {
        void send(String message);
    }

    static class ConsoleNotifier implements Notifier {
        @Override
        public void send(String message) {
            System.out.println("[console] " + message);
        }
    }

    static class SilentNotifier implements Notifier {
        private int count;

        @Override
        public void send(String message) {
            count++;
        }

        int count() {
            return count;
        }
    }

    public static void main(String[] args) {
        SilentNotifier notifier = new SilentNotifier();
        notifier.send("first");
        notifier.send("second");
        System.out.println(notifier.count());
    }
}`,
        explanation: "Two classes, one contract, two totally different behaviours - the interface is the only thing they share, which is exactly enough."
      },
      support: {
        simpler: "implements = promise to supply every interface method.",
        example: `class Quiet implements Notifier {
    public void send(String m) { /* no-op */ }
}`,
        steps: "1. Implement Notifier in SilentNotifier.\n2. Count in send().\n3. Run: 2."
      },
      check: {
        exactOutput: "2",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /class\s+SilentNotifier\s+implements\s+Notifier/, message: "SilentNotifier must implement Notifier." },
          { pattern: /void\s+send\s*\(\s*String/, message: "Implement send(String)." }
        ],
        sourceForbids: [],
        failure: "Two silent sends must leave the count at 2."
      },
      explanation: "Same contract, new behaviour: the interface made the swap possible without touching the caller's shape."
    }),
    code("independent-abstract", "One skeleton, many reports", {
      prompt: "Complete InventoryReport so it extends Report and supplies the body. The program prints the framed inventory text.",
      instructions: [
        "InventoryReport extends Report.",
        "Override body() to return \"47 items on 3 shelves\".",
        "The inherited print() does the framing - do not override it."
      ],
      starterCode: `public class Docs {
    abstract static class Report {
        abstract String body();

        void print() {
            System.out.println("=== " + getClass().getSimpleName() + " ===");
            System.out.println(body());
        }
    }

    // 1) InventoryReport extends Report, supplies body().

    public static void main(String[] args) {
        new InventoryReport().print();
    }
}`,
      expectedOutput: "=== InventoryReport ===\n47 items on 3 shelves",
      expectedBehaviour: "The abstract skeleton frames; the concrete subclass supplies the content.",
      hints: [
        "static class InventoryReport extends Report { ... }",
        "@Override String body() { return \"47 items on 3 shelves\"; }",
        "print() comes free from Report."
      ],
      solution: {
        code: `public class Docs {
    abstract static class Report {
        abstract String body();

        void print() {
            System.out.println("=== " + getClass().getSimpleName() + " ===");
            System.out.println(body());
        }
    }

    static class InventoryReport extends Report {
        @Override
        String body() {
            return "47 items on 3 shelves";
        }
    }

    public static void main(String[] args) {
        new InventoryReport().print();
    }
}`,
        explanation: "The abstract class owns the how (framing); the subclass owns the what (content). Adding a SalesReport later reuses print() untouched."
      },
      support: {
        simpler: "Abstract = some methods supplied, some promised.",
        example: `class Empty extends Report {
    String body() { return "..."; }
}`,
        steps: "1. Extend Report.\n2. Override body().\n3. Run: framed inventory text."
      },
      check: {
        exactOutput: "=== InventoryReport ===\n47 items on 3 shelves",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /class\s+InventoryReport\s+extends\s+Report/, message: "InventoryReport must extend Report." },
          { pattern: /String\s+body\s*\(\s*\)\s*\{/, message: "Supply the abstract body() method." }
        ],
        sourceForbids: [],
        failure: "The skeleton frames and the subclass fills: both lines print."
      },
      explanation: "Abstract classes shine exactly here: shared machinery plus per-subclass gaps."
    }),
    debug("debug-missing-impl", "The promise left unkept", {
      prompt: "This program refuses to compile: SilentNotifier is not abstract and does not override abstract method send(String) in Alerts.Notifier. The class claimed the contract but never implemented send. Add it.",
      instructions: [
        "Read the error: implements Notifier obliges you to implement send.",
        "SilentNotifier has only count() so far.",
        "Add a public void send(String message) that increments the count."
      ],
      starterCode: `public class Gap {
    interface Notifier {
        void send(String message);
    }

    static class SilentNotifier implements Notifier {
        private int count;

        int count() {
            return count;
        }
    }

    public static void main(String[] args) {
        SilentNotifier notifier = new SilentNotifier();
        notifier.send("hello");
        System.out.println(notifier.count());
    }
}`,
      expectedOutput: "1",
      expectedBehaviour: "With send() implemented, the send increments the count and the program prints 1.",
      hints: [
        "implements is a promise: every interface method needs a body.",
        "@Override public void send(String message) { count++; }",
        "public is required - interface methods are public by nature."
      ],
      solution: {
        code: `public class Gap {
    interface Notifier {
        void send(String message);
    }

    static class SilentNotifier implements Notifier {
        private int count;

        @Override
        public void send(String message) {
            count++;
        }

        int count() {
            return count;
        }
    }

    public static void main(String[] args) {
        SilentNotifier notifier = new SilentNotifier();
        notifier.send("hello");
        System.out.println(notifier.count());
    }
}`,
        explanation: "One missing method is a compile error, not a run-time surprise: the interface's whole value is that unkept promises cannot hide."
      },
      support: {
        simpler: "Every interface method must exist in the implementing class.",
        example: `@Override public void send(String m) { count++; }`,
        steps: "1. Add send(String) to SilentNotifier.\n2. Increment count inside.\n3. Run: 1."
      },
      check: {
        exactOutput: "1",
        sourceRequires: [
          { pattern: /void\s+send\s*\(\s*String/, message: "Implement send(String) to keep the promise." },
          { pattern: /count\s*\+\+|count\s*=\s*count\s*\+\s*1/, message: "The send must increment the count." }
        ],
        sourceForbids: [],
        failure: "The contract must be kept; one send means count 1."
      },
      explanation: "The compiler enforces interface contracts - the missing-method error is the design working."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- \`implements\` without implementing every method - compile error, by design.
- Reaching for an abstract class when a pure capability interface would do (or vice versa).
- Forgetting \`public\` on implemented interface methods.
- Trying to instantiate an abstract class directly.

**Summary**

- Interfaces: pure capability contracts, multiply implementable, dispatch-friendly.
- Abstract classes: one parent, shared code and state, concrete subclasses fill gaps.
- Capability -> interface; shared skeleton -> abstract class.
- Unkept contracts fail at compile time - that is the point.
`),
    choice("review", "Lesson review", {
      prompt: "Ten unrelated classes need a 'can be saved to JSON' capability. What do you reach for?",
      options: [
        { value: "interface", label: "A JsonSerializable interface they all implement", feedback: "Correct - a capability across unrelated classes is interface territory, and multiple implementation composes." },
        { value: "abstract", label: "An abstract base class they all extend", feedback: "Single inheritance would burn each class's only parent slot on a capability." },
        { value: "static", label: "A static utility method with instanceof checks", feedback: "That trades polymorphism for type-switching - the thing interfaces exist to remove." },
        { value: "record", label: "A shared record type", feedback: "Records model data, not capabilities." }
      ],
      correct: "interface",
      explanation: "Capability + many unrelated implementors + single-inheritance constraint = interface."
    })
  ],
  commonMistakes: [
    { mistake: "Partial interface implementations", fix: "Implement every method or declare the class abstract." },
    { mistake: "Abstract class for a pure capability", fix: "Interfaces compose; abstract classes spend the single parent slot." },
    { mistake: "Missing public on implementations", fix: "Interface methods are public; implementations must match." }
  ],
  summary: [
    "Interfaces are pure contracts, implemented many at a time.",
    "Abstract classes share code and state down one inheritance line.",
    "Compile-time enforcement keeps contracts honest.",
    "Choose by: capability vs shared skeleton."
  ]
};