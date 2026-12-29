// Java Intermediate - Module 1, Lesson 2: Constructors and this
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Constructors and this",
  minutes: 25,
  objectives: [
    "Write a constructor that initialises every field.",
    "Overload constructors and chain them with this(...).",
    "Use this to disambiguate parameters from fields.",
    "Diagnose a constructor that was accidentally turned into a method."
  ],
  prerequisites: [
    "Java Intermediate Module 1 Lesson 1: methods and overloading.",
    "Java Basic: classes, objects and fields."
  ],
  steps: [
    read("hook", "Birth with a contract", `
A constructor is the code that runs when \`new\` creates an object. Its job: make the object **valid from its first breath** - every field set to a meaningful value before anyone can touch it:

\`\`\`java
public class Book {
    private String title;
    private int pages;

    public Book(String title, int pages) {
        this.title = title;
        this.pages = pages;
    }
}
\`\`\`

The constructor is recognised by two rules: it has **exactly the class's name** and **no return type at all** - not even \`void\`. Break either rule and you have written an ordinary method that never runs on \`new\`.
`),
    read("what", "this, three jobs in one keyword", `
Inside a constructor or method, \`this\` is the current object. Its first job is disambiguation:

\`\`\`java
public Book(String title) {
    this.title = title;    // this.title = the field; title = the parameter
}
\`\`\`

Without \`this.\`, \`title = title\` assigns the parameter to itself and the field stays null - a classic silent bug.

Its second job is **constructor chaining**: one constructor calling another with \`this(...)\` so initialisation logic lives in exactly one place:

\`\`\`java
public Book(String title) {
    this(title, 0);        // delegate to the main constructor
}
public Book(String title, int pages) { ... }
\`\`\`

\`this(...)\` must be the **first statement** of the constructor. The third job you will meet later: passing the current object along, \`register(this)\`.
`),
    read("chains", "One main constructor, many conveniences", `
Overloaded constructors are the same overload resolution you saw with methods - the compiler matches argument lists. The pattern that scales:

\`\`\`java
public class Ticket {
    private final String event;
    private final int seat;

    public Ticket(String event, int seat) {   // the main constructor
        this.event = event;
        this.seat = seat;
    }
    public Ticket(String event) {            // convenience overload
        this(event, 0);
    }
}
\`\`\`

Every construction path funnels through one main constructor, so validation and defaults are written once. Constructors stay short; a constructor that computes or prints is doing someone else's job.
`),
    code("guided-book", "A constructor that initialises everything", {
      prompt: "Complete the Book constructor so both fields are assigned from the parameters. Do not change main.",
      instructions: [
        "Assign this.title from the title parameter.",
        "Assign this.pages from the pages parameter.",
        "The describe method already builds the printed line."
      ],
      starterCode: `public class Library {
    static class Book {
        private String title;
        private int pages;

        Book(String title, int pages) {
            // 1) Assign this.title.
            // 2) Assign this.pages.
        }

        String describe() {
            return title + " - " + pages;
        }
    }

    public static void main(String[] args) {
        Book book = new Book("Deep Work", 288);
        System.out.println(book.describe());
    }
}`,
      expectedOutput: "Deep Work - 288",
      expectedBehaviour: "The new Book is fully initialised and describe renders both fields.",
      hints: [
        "this.title refers to the field; bare title is the parameter.",
        "this.pages = pages; completes the pair.",
        "describe() needs no changes."
      ],
      solution: {
        code: `public class Library {
    static class Book {
        private String title;
        private int pages;

        Book(String title, int pages) {
            this.title = title;
            this.pages = pages;
        }

        String describe() {
            return title + " - " + pages;
        }
    }

    public static void main(String[] args) {
        Book book = new Book("Deep Work", 288);
        System.out.println(book.describe());
    }
}`,
        explanation: "The this. prefix is what separates field from parameter when they share a name - the most common constructor line in Java."
      },
      support: {
        simpler: "Field = this.name; parameter = name.",
        example: `class Point {
    int x; int y;
    Point(int x, int y) {
        this.x = x;
        this.y = y;
    }
}`,
        steps: "1. Add this.title = title;\n2. Add this.pages = pages;\n3. Run: Deep Work - 288."
      },
      check: {
        exactOutput: "Deep Work - 288",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /this\.title\s*=\s*title\s*;/, message: "Assign the field with this.title = title;" },
          { pattern: /this\.pages\s*=\s*pages\s*;/, message: "Assign the field with this.pages = pages;" }
        ],
        sourceForbids: [],
        failure: "Both fields must be initialised by the constructor; describe() then prints Deep Work - 288."
      },
      explanation: "A constructor's contract: no field left behind. Readers of the class never check for null fields."
    }),
    code("independent-chain", "Chain the convenience constructor", {
      prompt: "Add a one-argument constructor that delegates to the main one with seat 0. Do not change main.",
      instructions: [
        "New constructor: Ticket(String event).",
        "Its only statement: this(event, 0);",
        "The main constructor stays untouched."
      ],
      starterCode: `public class Gate {
    static class Ticket {
        private final String event;
        private final int seat;

        Ticket(String event, int seat) {
            this.event = event;
            this.seat = seat;
        }

        // 1) Add a constructor that chains with this(...).

        String describe() {
            return event + " seat=" + seat;
        }
    }

    public static void main(String[] args) {
        System.out.println(new Ticket("Concert").describe());
        System.out.println(new Ticket("Final", 12).describe());
    }
}`,
      expectedOutput: "Concert seat=0\nFinal seat=12",
      expectedBehaviour: "The one-argument constructor reuses the main one with a default seat.",
      hints: [
        "Delegation syntax: this(event, 0);",
        "this(...) must be the first statement of the constructor.",
        "describe() already formats both fields."
      ],
      solution: {
        code: `public class Gate {
    static class Ticket {
        private final String event;
        private final int seat;

        Ticket(String event, int seat) {
            this.event = event;
            this.seat = seat;
        }

        Ticket(String event) {
            this(event, 0);
        }

        String describe() {
            return event + " seat=" + seat;
        }
    }

    public static void main(String[] args) {
        System.out.println(new Ticket("Concert").describe());
        System.out.println(new Ticket("Final", 12).describe());
    }
}`,
        explanation: "The convenience constructor adds an entry point, not new logic: one main constructor remains the single place where fields are set."
      },
      support: {
        simpler: "this(...) = call another constructor of the same class, first.",
        example: `class Box {
    Box() {
        this(1);
    }
    Box(int size) { }
}`,
        steps: "1. Add Ticket(String event) { this(event, 0); }\n2. Run: Concert seat=0 then Final seat=12."
      },
      check: {
        exactOutput: "Concert seat=0\nFinal seat=12",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /this\s*\(\s*\w+\s*,\s*0\s*\)\s*;/, message: "Chain to the main constructor with this(event, 0);" }
        ],
        sourceForbids: [],
        failure: "Both construction paths must work: Concert seat=0 and Final seat=12."
      },
      explanation: "Chaining keeps defaults in one place; adding a constructor never duplicates initialisation."
    }),
    debug("debug-void-ctor", "The constructor that became a method", {
      prompt: "This program should print Deep Work, but javac stops with: constructor Book in class Book cannot be applied to given types. One word turned the constructor into a method. Remove it.",
      instructions: [
        "Read the compiler message before changing anything.",
        "Look at the line above the constructor body.",
        "Constructors have no return type - not even void."
      ],
      starterCode: `public class Shelf {
    static class Book {
        private String title;

        void Book(String title) {
            this.title = title;
        }

        String describe() {
            return title;
        }
    }

    public static void main(String[] args) {
        System.out.println(new Book("Deep Work").describe());
    }
}`,
      expectedOutput: "Deep Work",
      expectedBehaviour: "new Book(\"Deep Work\") finds a real constructor and describe returns the title.",
      hints: [
        "void Book(...) is a method that happens to share the class's name.",
        "Because it is a method, the class has only the default constructor - which takes no arguments.",
        "Delete the word void."
      ],
      solution: {
        code: `public class Shelf {
    static class Book {
        private String title;

        Book(String title) {
            this.title = title;
        }

        String describe() {
            return title;
        }
    }

    public static void main(String[] args) {
        System.out.println(new Book("Deep Work").describe());
    }
}`,
        explanation: "With void removed, the signature matches the class name with no return type: a constructor. The compiler error was the missing no-argument constructor it silently created instead."
      },
      support: {
        simpler: "Same name + no return type = constructor. Add any return type and it is just a method.",
        steps: "1. Find void Book(String title).\n2. Delete void.\n3. Rebuild: Deep Work."
      },
      check: {
        exactOutput: "Deep Work",
        sourceRequires: [
          { pattern: /\n\s*Book\s*\(\s*String\s+\w+\s*\)\s*\{/, message: "The constructor must have no return type: Book(String title) {" }
        ],
        sourceForbids: [
          { pattern: /void\s+Book\s*\(/, message: "Remove void - with it, the 'constructor' is an ordinary method that never runs." }
        ],
        failure: "The constructor must actually be a constructor; the output is Deep Work."
      },
      explanation: "cannot be applied to given types after adding a 'constructor' almost always means the compiler never saw one: a stray return type turned it into a method."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Giving the constructor a return type (usually \`void\`) - it becomes a method and \`new\` fails.
- Writing \`title = title;\` without \`this.\` - the parameter assigns to itself and the field stays null.
- Putting \`this(...)\` anywhere but the first statement - the compiler refuses.
- Duplicating initialisation across several constructors instead of chaining to one main one.

**Summary**

- Constructors share the class name and have no return type.
- \`this.field\` disambiguates parameters from fields.
- \`this(...)\` chains constructors and must come first.
- Route all construction through one main constructor.
`),
    choice("review", "Lesson review", {
      prompt: "Which line is a valid constructor for the class Ticket?",
      options: [
        { value: "ctor", label: "Ticket(String event) { this.event = event; }", feedback: "Correct - class name, no return type, fields initialised." },
        { value: "void", label: "void Ticket(String event) { this.event = event; }", feedback: "The void makes it a method; new Ticket(...) would not find it." },
        { value: "static", label: "static Ticket new(String event) { ... }", feedback: "That is a factory method - a valid pattern, but not a constructor." },
        { value: "return", label: "String Ticket(String event) { return event; }", feedback: "Any return type disqualifies it as a constructor." }
      ],
      correct: "ctor",
      explanation: "Constructor = class name + no return type. Everything else is just a method."
    })
  ],
  commonMistakes: [
    { mistake: "Return type on the constructor", fix: "Remove void (or any type); keep name and parameters only." },
    { mistake: "Assigning parameter to itself", fix: "Prefix the field with this. when names collide." },
    { mistake: "Several constructors repeating the same initialisation", fix: "Chain with this(...) into one main constructor." }
  ],
  summary: [
    "Constructors run on new and must fully initialise the object.",
    "this.field disambiguates parameters from fields.",
    "this(...) chains constructors and must be the first statement.",
    "One main constructor keeps defaults and validation in one place."
  ]
};