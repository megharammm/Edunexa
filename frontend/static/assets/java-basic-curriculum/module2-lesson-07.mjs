// Java Basic - Module 2, Lesson 7: Module 2 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 7,
  title: "Module 2 Assessment",
  minutes: 35,
  objectives: [
    "Build a Book model using classes, a this(...) constructor and private fields.",
    "Read state through getters and describe an object through its methods.",
    "Store PrintedBook and EBook objects in Book references and predict dispatch.",
    "Use String methods on getter results and diagnose an inverted availability count."
  ],
  prerequisites: [
    "Java Basic Module 2 Lessons 1-6: Classes and Objects, Constructors and this, Encapsulation, Inheritance Basics, Polymorphism Intro, Strings."
  ],
  steps: [
    read("brief", "One catalogue, six lessons", `
This assessment builds one small catalogue model — the seed of the library project — and every lesson of Module 2 has a job in it:

| Lesson | Where it shows up here |
|---|---|
| L1 Classes and Objects | \`Book\` objects created with \`new\`, used through references |
| L2 Constructors and \`this\` | \`Book(String, String, boolean)\` copying parameters into fields |
| L3 Encapsulation | \`private\` title/author/available, read via getters |
| L4 Inheritance | \`PrintedBook\` and \`EBook\` extending \`Book\`, calling \`super(...)\` |
| L5 Polymorphism | \`Book\` references holding printed and ebook objects; \`describe()\` dispatches |
| L6 Strings | \`getTitle().toUpperCase()\`, \`length()\`, \`contains()\` on returned strings |

The model is deliberately small so the ideas stay visible:

\`\`\`java
class Book {
    private String title;
    private String author;
    private boolean available;

    Book(String title, String author, boolean available) {
        this.title = title;
        this.author = author;
        this.available = available;
    }

    String describe() {
        String status;
        if (available) { status = "available"; } else { status = "on loan"; }
        return title + " by " + author + " - " + status;
    }
}
\`\`\`

Graders care about the same three habits as the lessons: fields are private and reached through methods, constructors initialise through \`this.\` / \`super(...)\`, and every String result you rely on is the returned copy.
`),
    read("warmup", "Warm-up: predict before running", `
Predict each line before you touch the exercises:

\`\`\`java
Book dune = new Book("Dune", "Frank Herbert", true);
System.out.println(dune.describe());            // Dune by Frank Herbert - available
System.out.println(dune.getTitle().toUpperCase()); // DUNE
System.out.println(dune.getTitle().length());   // 4

Book copy = new PrintedBook("Dune", "Frank Herbert", true, 412);
System.out.println(copy.describe());
// Dune by Frank Herbert - available (412 pages)
\`\`\`

Three rules explain all four predictions: the private fields are filled by the constructor (\`this.\`), \`describe()\` reads them through the object, and the last call dispatches to \`PrintedBook\`'s override because the *runtime* type is \`PrintedBook\` even though \`copy\` is declared \`Book\`. The uppercasing works because \`getTitle()\` returns a String and method results chain.

If any prediction surprises you, that lesson (L2/L3 for the first three, L4/L5 for the last) is the one to revisit after the assessment.
`),
    read("setup", "How to work through the exercises", `
The guided exercise hands you a complete \`Book\` class; your job is to *use* it from \`main\` — create the object, call \`describe()\`, and chain String methods off a getter. The independent exercise hands you \`PrintedBook\` and \`EBook\` as well; your job is to hold them in \`Book\` references and let dispatch do the formatting.

The debug exercise is a counting bug, not a compile error: the catalogue prints individual book lines correctly but reports the wrong *Available* total. Treat the printed lines as data — which books counted, and which condition decided that?

Work outside-in, as in Module 1: create objects first, compute second, print last, and verify the exact lines (including the \` - available\` / \` - on loan\` suffixes) before moving on.
`),
    code("guided-catalogue-book", "Guided practice: one catalogue entry", {
      prompt: "Create the Dune book with new Book(\"Dune\", \"Frank Herbert\", true), print describe(), then the title uppercased and the title's length.",
      instructions: [
        "The Book class is complete — private fields, this(...) constructor, getters and describe(). Do not change it.",
        "In main, create dune, print dune.describe() on the first line.",
        "Chain off the getter: print dune.getTitle().toUpperCase(), then dune.getTitle().length()."
      ],
      starterCode: `public class CatalogueDemo {
    public static void main(String[] args) {
        // TODO: Book dune = new Book("Dune", "Frank Herbert", true);
        //       print dune.describe(), dune.getTitle().toUpperCase(),
        //       and dune.getTitle().length().
    }
}

class Book {
    private String title;
    private String author;
    private boolean available;

    Book(String title, String author, boolean available) {
        this.title = title;
        this.author = author;
        this.available = available;
    }

    String getTitle() {
        return title;
    }

    String getAuthor() {
        return author;
    }

    boolean isAvailable() {
        return available;
    }

    String describe() {
        String status;
        if (available) {
            status = "available";
        } else {
            status = "on loan";
        }
        return title + " by " + author + " - " + status;
    }
}`,
      expectedOutput: "Dune by Frank Herbert - available\nDUNE\n4",
      expectedBehaviour: "describe() reports the private state; the getter's String is uppercased and measured.",
      hints: [
        "Book dune = new Book(\"Dune\", \"Frank Herbert\", true); — the boolean is the third argument.",
        "dune.describe() returns the full catalogue line; println displays it.",
        "dune.getTitle() returns a String, so .toUpperCase() and .length() chain straight off it."
      ],
      solution: {
        code: `public class CatalogueDemo {
    public static void main(String[] args) {
        Book dune = new Book("Dune", "Frank Herbert", true);
        System.out.println(dune.describe());
        System.out.println(dune.getTitle().toUpperCase());
        System.out.println(dune.getTitle().length());
    }
}

class Book {
    private String title;
    private String author;
    private boolean available;

    Book(String title, String author, boolean available) {
        this.title = title;
        this.author = author;
        this.available = available;
    }

    String getTitle() {
        return title;
    }

    String getAuthor() {
        return author;
    }

    boolean isAvailable() {
        return available;
    }

    String describe() {
        String status;
        if (available) {
            status = "available";
        } else {
            status = "on loan";
        }
        return title + " by " + author + " - " + status;
    }
}`,
        explanation: "The constructor filled the private fields via this., describe() reported them, and String methods chained off the getter's returned title."
      },
      support: {
        simpler: "Create, describe, then ask the title two questions through its getter.",
        example: `System.out.println(dune.getTitle().toUpperCase());   // DUNE`,
        steps: "1. Create dune with new Book(...).\n2. Print dune.describe().\n3. Print the uppercase title and its length via getTitle()."
      },
      check: {
        exactOutput: "Dune by Frank Herbert - available\nDUNE\n4",
        sourceRequires: [
          { pattern: /new\s+Book\s*\(\s*"Dune"/, message: "Create Dune with new Book(...)." },
          { pattern: /describe\(\)/, message: "Print the catalogue line through describe()." },
          { pattern: /getTitle\(\)\.toUpperCase\(\)/, message: "Uppercase the returned title via getTitle().toUpperCase()." },
          { pattern: /\.length\(\)/, message: "Measure the title with length()." }
        ],
        sourceForbids: [],
        failure: "Three lines are expected: the describe line, DUNE, then 4."
      },
      explanation: "Encapsulation (private fields, getters) plus Strings (chained methods on the returned copy) carry this exercise."
    }),
    code("independent-polymorphic-catalogue", "Independent practice: printed and ebook in Book references", {
      prompt: "Hold a PrintedBook for Dune (412 pages) and an EBook for Emma (2.5 MB) in Book-typed variables, then print both describe() lines.",
      instructions: [
        "Book, PrintedBook and EBook are complete — subclasses already call super(...) and override describe().",
        "Declare both variables as Book: Book first = new PrintedBook(...); Book second = new EBook(...);",
        "Print first.describe() then second.describe() — dispatch supplies each subclass's suffix."
      ],
      starterCode: `public class CatalogueDemo {
    public static void main(String[] args) {
        // TODO: Book first = new PrintedBook("Dune", "Frank Herbert", true, 412);
        //       Book second = new EBook("Emma", "Jane Austen", true, 2.5);
        //       print both describe() lines.
    }
}

class Book {
    private String title;
    private String author;
    private boolean available;

    Book(String title, String author, boolean available) {
        this.title = title;
        this.author = author;
        this.available = available;
    }

    String getTitle() {
        return title;
    }

    String getAuthor() {
        return author;
    }

    boolean isAvailable() {
        return available;
    }

    String describe() {
        String status;
        if (available) {
            status = "available";
        } else {
            status = "on loan";
        }
        return title + " by " + author + " - " + status;
    }
}

class PrintedBook extends Book {
    private int pages;

    PrintedBook(String title, String author, boolean available, int pages) {
        super(title, author, available);
        this.pages = pages;
    }

    @Override
    String describe() {
        return super.describe() + " (" + pages + " pages)";
    }
}

class EBook extends Book {
    private double fileSizeMb;

    EBook(String title, String author, boolean available, double fileSizeMb) {
        super(title, author, available);
        this.fileSizeMb = fileSizeMb;
    }

    @Override
    String describe() {
        return super.describe() + " (" + fileSizeMb + " MB)";
    }
}`,
      expectedOutput: "Dune by Frank Herbert - available (412 pages)\nEmma by Jane Austen - available (2.5 MB)",
      expectedBehaviour: "Both Book references dispatch describe() to their subclass overrides, adding each format's suffix.",
      hints: [
        "Book first = new PrintedBook(\"Dune\", \"Frank Herbert\", true, 412); — four arguments, the last is pages.",
        "Book second = new EBook(\"Emma\", \"Jane Austen\", true, 2.5); — the last argument is the file size.",
        "The describe() text is identical at both call sites; the runtime types make the lines differ."
      ],
      solution: {
        code: `public class CatalogueDemo {
    public static void main(String[] args) {
        Book first = new PrintedBook("Dune", "Frank Herbert", true, 412);
        Book second = new EBook("Emma", "Jane Austen", true, 2.5);
        System.out.println(first.describe());
        System.out.println(second.describe());
    }
}

class Book {
    private String title;
    private String author;
    private boolean available;

    Book(String title, String author, boolean available) {
        this.title = title;
        this.author = author;
        this.available = available;
    }

    String getTitle() {
        return title;
    }

    String getAuthor() {
        return author;
    }

    boolean isAvailable() {
        return available;
    }

    String describe() {
        String status;
        if (available) {
            status = "available";
        } else {
            status = "on loan";
        }
        return title + " by " + author + " - " + status;
    }
}

class PrintedBook extends Book {
    private int pages;

    PrintedBook(String title, String author, boolean available, int pages) {
        super(title, author, available);
        this.pages = pages;
    }

    @Override
    String describe() {
        return super.describe() + " (" + pages + " pages)";
    }
}

class EBook extends Book {
    private double fileSizeMb;

    EBook(String title, String author, boolean available, double fileSizeMb) {
        super(title, author, available);
        this.fileSizeMb = fileSizeMb;
    }

    @Override
    String describe() {
        return super.describe() + " (" + fileSizeMb + " MB)";
    }
}`,
        explanation: "Each Book reference holds a different runtime type, so describe() dispatches to PrintedBook's and EBook's overrides, which reuse super.describe() and add their own suffix."
      },
      support: {
        simpler: "Same declared type (Book), same call (describe()), two runtime objects, two lines.",
        example: `Book first = new PrintedBook("Dune", "Frank Herbert", true, 412);
System.out.println(first.describe());`,
        steps: "1. Declare first as Book holding a PrintedBook.\n2. Declare second as Book holding an EBook.\n3. Print both describe() lines."
      },
      check: {
        exactOutput: "Dune by Frank Herbert - available (412 pages)\nEmma by Jane Austen - available (2.5 MB)",
        sourceRequires: [
          { pattern: /Book\s+\w+\s*=\s*new\s+PrintedBook\s*\(/, message: "Hold the PrintedBook in a Book reference." },
          { pattern: /Book\s+\w+\s*=\s*new\s+EBook\s*\(/, message: "Hold the EBook in a Book reference." },
          { pattern: /describe\(\)/, message: "Print through describe() so dispatch runs the overrides." }
        ],
        sourceForbids: [],
        failure: "The two lines must show the PrintedBook and EBook suffixes, both called through Book references."
      },
      explanation: "Inheritance supplied the shared Book state via super(...); polymorphism supplied the per-format describe() lines."
    }),
    debug("debug-inverted-count", "Debug: the Available count is inverted", {
      prompt: "The three catalogue lines are correct, but the total says Available: 1 when two of the three books are available. Find the counting bug and fix it without changing the books.",
      instructions: [
        "Read the three if conditions against each book's availability: dune true, emma true, persuasion false.",
        "Ask what !isAvailable() adds to the count — and for which book it fires.",
        "Fix the conditions so available books increment the count, then run."
      ],
      starterCode: `public class CatalogueDemo {
    public static void main(String[] args) {
        Book dune = new Book("Dune", "Frank Herbert", true);
        Book emma = new Book("Emma", "Jane Austen", true);
        Book persuasion = new Book("Persuasion", "Jane Austen", false);

        System.out.println(dune.describe());
        System.out.println(emma.describe());
        System.out.println(persuasion.describe());

        int availableCount = 0;
        if (!dune.isAvailable()) {
            availableCount++;
        }
        if (!emma.isAvailable()) {
            availableCount++;
        }
        if (!persuasion.isAvailable()) {
            availableCount++;
        }
        System.out.println("Available: " + availableCount);
    }
}

class Book {
    private String title;
    private String author;
    private boolean available;

    Book(String title, String author, boolean available) {
        this.title = title;
        this.author = author;
        this.available = available;
    }

    String getTitle() {
        return title;
    }

    String getAuthor() {
        return author;
    }

    boolean isAvailable() {
        return available;
    }

    String describe() {
        String status;
        if (available) {
            status = "available";
        } else {
            status = "on loan";
        }
        return title + " by " + author + " - " + status;
    }
}`,
      expectedOutput: "Dune by Frank Herbert - available\nEmma by Jane Austen - available\nPersuasion by Jane Austen - on loan\nAvailable: 2",
      expectedBehaviour: "Only dune and emma increment the count, so the total reads Available: 2.",
      hints: [
        "!dune.isAvailable() is true only when dune is NOT available — the condition counts the wrong books.",
        "The one book that increments today is persuasion (false, on loan), which is why the total is 1.",
        "Remove each ! so the increment runs when isAvailable() is true."
      ],
      solution: {
        code: `public class CatalogueDemo {
    public static void main(String[] args) {
        Book dune = new Book("Dune", "Frank Herbert", true);
        Book emma = new Book("Emma", "Jane Austen", true);
        Book persuasion = new Book("Persuasion", "Jane Austen", false);

        System.out.println(dune.describe());
        System.out.println(emma.describe());
        System.out.println(persuasion.describe());

        int availableCount = 0;
        if (dune.isAvailable()) {
            availableCount++;
        }
        if (emma.isAvailable()) {
            availableCount++;
        }
        if (persuasion.isAvailable()) {
            availableCount++;
        }
        System.out.println("Available: " + availableCount);
    }
}

class Book {
    private String title;
    private String author;
    private boolean available;

    Book(String title, String author, boolean available) {
        this.title = title;
        this.author = author;
        this.available = available;
    }

    String getTitle() {
        return title;
    }

    String getAuthor() {
        return author;
    }

    boolean isAvailable() {
        return available;
    }

    String describe() {
        String status;
        if (available) {
            status = "available";
        } else {
            status = "on loan";
        }
        return title + " by " + author + " - " + status;
    }
}`,
        explanation: "Each condition was negated, so the counter incremented for books that are on loan instead of available. Removing ! makes isAvailable() true exactly for dune and emma, giving 2."
      },
      support: {
        simpler: "The describe lines tell you the truth; the count contradicts them. Trust the lines, fix the conditions.",
        steps: "1. List each book's availability from its describe line.\n2. See that ! flips every condition.\n3. Remove the three ! characters and rerun."
      },
      check: {
        exactOutput: "Dune by Frank Herbert - available\nEmma by Jane Austen - available\nPersuasion by Jane Austen - on loan\nAvailable: 2",
        sourceRequires: [
          { pattern: /isAvailable\(\)/, message: "Count through the isAvailable() getter." },
          { pattern: /availableCount\+\+/, message: "Increment availableCount for available books." }
        ],
        sourceForbids: [
          { pattern: /!\s*\w+\.isAvailable\(\)/, message: "Remove the inverted ! before isAvailable()." }
        ],
        failure: "The count must be Available: 2 — count books where isAvailable() is true, without negation."
      },
      explanation: "Negation flipped the meaning of every test: the counter tallied on-loan books. Reading the describe lines against the conditions exposes it immediately."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Construction without \`this.\` / \`super(...)\` — fields stay at defaults and every getter reports nonsense downstream.
- Writing to private fields from \`main\` instead of using getters and checked methods.
- Typing a variable as the subclass when the code only needs the parent behaviour (\`Book\`), losing polymorphism — or the reverse, calling subclass-only methods through a \`Book\` reference.
- Discarding a String result such as \`book.getTitle().toUpperCase();\` as a bare statement.
- Inverted conditions (\`!isAvailable()\`) that silently count the opposite set — cross-check totals against the printed lines.

**Summary**

- Module 2's six ideas compose into one model: objects with private state, constructors that initialise, subclasses that extend and override, parent references that dispatch, and Strings that chain.
- \`Book\` owns the shared state and rules; \`PrintedBook\` / \`EBook\` add only their format-specific suffix via \`super.describe()\`.
- Declare references by the parent type whose behaviour you rely on; dispatch follows the runtime type.
- Verify counts and lines against each other — a wrong total against correct lines points at the condition, not the data.
`),
    choice("review", "Lesson review", {
      prompt: "Book copy = new PrintedBook(\"Dune\", \"Frank Herbert\", true, 412); What does copy.describe() print?",
      options: [
        { value: "printed", label: "Dune by Frank Herbert - available (412 pages)", feedback: "Correct. Runtime dispatch runs PrintedBook's override, which appends the page count to super.describe()." },
        { value: "plain", label: "Dune by Frank Herbert - available", feedback: "That is Book's own describe(). The runtime type is PrintedBook, so its override runs instead." },
        { value: "error", label: "A compile error — a Book cannot hold a PrintedBook", feedback: "A subclass object can always be stored in a parent-typed reference; that is polymorphism." },
        { value: "both", label: "Both lines, Book's then PrintedBook's", feedback: "One call runs exactly one implementation: the override in the runtime class." }
      ],
      correct: "printed",
      explanation: "copy is declared Book (so the call compiles) but holds a PrintedBook, so describe() dispatches to PrintedBook's override."
    })
  ],
  commonMistakes: [
    { mistake: "Constructor that forgets this. (or super(...))", fix: "Copy parameters with this.field = parameter; subclasses call super(...) first." },
    { mistake: "Reaching into private fields from main", fix: "Read through getters (getTitle(), isAvailable()) and describe()." },
    { mistake: "Discarding a chained String result", fix: "Assign or print it: dune.getTitle().toUpperCase() inside println." },
    { mistake: "Inverted availability condition counting on-loan books", fix: "Count when isAvailable() is true; cross-check the total against the describe() lines." }
  ],
  summary: [
    "Book integrates L1-L3: object, this(...) constructor, private fields with getters.",
    "PrintedBook and EBook integrate L4-L5: super(...) and polymorphic describe().",
    "Getters return Strings that chain into L6 methods like toUpperCase() and length().",
    "Cross-check computed totals against printed object lines when debugging."
  ]
};