// Java Basic - Module 4, Lesson 3: Final Project: Library Desk Console Application
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Final Project: Library Desk Console Application",
  minutes: 40,
  objectives: [
    "Model the catalogue with a Book class (private fields, constructor, accessors) and a Library class that owns an ArrayList.",
    "Implement the desk actions: add, lend, return and stock report - one focused method each.",
    "Give every action a friendly message for duplicate ids, unknown ids and an empty catalogue.",
    "Diagnose a duplicate-id check that compares the new book to itself."
  ],
  prerequisites: [
    "Java Basic Module 2 Lessons 1-3: classes, constructors and encapsulation.",
    "Java Basic Module 3 Lesson 2: ArrayList.",
    "Java Basic Module 4 Lesson 1: small, single-job methods."
  ],
  steps: [
    read("hook", "The desk, the books, the rules", `
The final project is a **menu-driven console application for a small library desk**. The brief:

- Menu loop: **add book, lend book, return book, list stock, quit**.
- A \`Book\` class with private fields (id, title, availability), a constructor and accessors.
- An \`ArrayList\`-backed catalogue; lending marks a book unavailable, returning marks it available again.
- Friendly messages for an **empty catalogue** and **duplicate ids** - never a crash, never a raw null.
- Small focused methods: no method longer than a screen.

Everything in that list is a Module 1-4 idea wearing work clothes: classes and encapsulation (Module 2), collections (Module 3), method design (Module 4 Lesson 1). The project is where they stop being topics and become a program.
`),
    read("pattern", "Two classes, one seam", `
The design splits into two classes. \`Book\` owns its data:

\`\`\`java
static class Book {
    private final String id;
    private final String title;
    private boolean available;

    Book(String id, String title) {
        this.id = id;
        this.title = title;
        this.available = true;
    }

    String getId() { return id; }
    String getTitle() { return title; }
    boolean isAvailable() { return available; }
    void setAvailable(boolean available) { this.available = available; }
}
\`\`\`

\`Library\` owns the list and one method per action: \`addBook\`, \`findBook\`, \`lend\`, \`returnBook\`, \`printStock\`. The seam is \`findBook(String id)\`: it walks the list and returns the book with that id or \`null\`. Every other action calls it, so the searching rule lives in exactly one place - the same single-job design from Lesson 1.
`),
    read("apply", "The menu loop - and a deterministic stand-in", `
The real application reads commands with a \`Scanner\` loop:

\`\`\`java
Scanner in = new Scanner(System.in);
boolean running = true;
while (running) {
    System.out.print("1 Add 2 Lend 3 Return 4 List 5 Quit > ");
    int choice = in.nextInt();
    in.nextLine();
    switch (choice) {
        case 1: library.addBook(id, title); break;
        case 2: library.lend(id); break;
        case 3: library.returnBook(id); break;
        case 4: library.printStock(); break;
        case 5: running = false; break;
    }
}
\`\`\`

The menu only **calls the action methods** - the actions never read input themselves, which is exactly what makes them testable. In the exercises below, a fixed script of action calls stands in for the menu so the output is deterministic and checkable; wiring the loop around the same methods is the milestone the brief describes. Watch the friendly messages: duplicate id, unknown id, already lent, was not lent, empty catalogue - each action answers bad input with a line of text, never a crash.
`),
    code("guided-add-and-lend", "Guided practice: the searching seam and lending", {
      prompt: "Implement findBook and lend so the scripted desk run prints the ten expected lines.",
      instructions: [
        "findBook walks the list and returns the Book whose id equals the wanted id, else null.",
        "lend answers three ways: Lent for an available book, Already lent for an unavailable one, Unknown id for a missing one.",
        "Run main and compare all ten lines."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;

public class LibraryDeskDemo {

    static class Book {
        private final String id;
        private final String title;
        private boolean available;

        Book(String id, String title) {
            this.id = id;
            this.title = title;
            this.available = true;
        }

        String getId() { return id; }
        String getTitle() { return title; }
        boolean isAvailable() { return available; }
        void setAvailable(boolean available) { this.available = available; }
    }

    static class Library {
        private final List<Book> books = new ArrayList<>();

        void addBook(String id, String title) {
            if (findBook(id) != null) {
                System.out.println("Duplicate id: " + id);
                return;
            }
            books.add(new Book(id, title));
            System.out.println("Added: " + id + " " + title);
        }

        Book findBook(String id) {
            // TODO: return the stored book with this id, else null
            return null;
        }

        void lend(String id) {
            // TODO: Lent / Already lent / Unknown id
        }

        void returnBook(String id) {
            Book book = findBook(id);
            if (book == null) {
                System.out.println("Unknown id: " + id);
            } else if (book.isAvailable()) {
                System.out.println("Was not lent: " + id);
            } else {
                book.setAvailable(true);
                System.out.println("Returned: " + id);
            }
        }

        void printStock() {
            if (books.isEmpty()) {
                System.out.println("No books yet");
                return;
            }
            for (Book book : books) {
                System.out.println(book.getId() + " " + book.getTitle() + " " + (book.isAvailable() ? "in" : "out"));
            }
        }
    }

    public static void main(String[] args) {
        Library library = new Library();
        library.addBook("B1", "A Suitable Boy");
        library.addBook("B1", "Duplicate Try");
        library.addBook("B2", "Malgudi Days");
        library.lend("B1");
        library.lend("B1");
        library.lend("B9");
        library.returnBook("B1");
        library.returnBook("B1");
        library.printStock();
    }
}`,
      expectedOutput: "Added: B1 A Suitable Boy\nDuplicate id: B1\nAdded: B2 Malgudi Days\nLent: B1\nAlready lent: B1\nUnknown id: B9\nReturned: B1\nWas not lent: B1\nB1 A Suitable Boy in\nB2 Malgudi Days in",
      hints: [
        "findBook is a plain for loop over books comparing getId().equals(id).",
        "lend must ask findBook first - one null check, one availability check.",
        "The order of the checks matters: missing book first, then availability."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;

public class LibraryDeskDemo {

    static class Book {
        private final String id;
        private final String title;
        private boolean available;

        Book(String id, String title) {
            this.id = id;
            this.title = title;
            this.available = true;
        }

        String getId() { return id; }
        String getTitle() { return title; }
        boolean isAvailable() { return available; }
        void setAvailable(boolean available) { this.available = available; }
    }

    static class Library {
        private final List<Book> books = new ArrayList<>();

        void addBook(String id, String title) {
            if (findBook(id) != null) {
                System.out.println("Duplicate id: " + id);
                return;
            }
            books.add(new Book(id, title));
            System.out.println("Added: " + id + " " + title);
        }

        Book findBook(String id) {
            for (Book book : books) {
                if (book.getId().equals(id)) {
                    return book;
                }
            }
            return null;
        }

        void lend(String id) {
            Book book = findBook(id);
            if (book == null) {
                System.out.println("Unknown id: " + id);
            } else if (!book.isAvailable()) {
                System.out.println("Already lent: " + id);
            } else {
                book.setAvailable(false);
                System.out.println("Lent: " + id);
            }
        }

        void returnBook(String id) {
            Book book = findBook(id);
            if (book == null) {
                System.out.println("Unknown id: " + id);
            } else if (book.isAvailable()) {
                System.out.println("Was not lent: " + id);
            } else {
                book.setAvailable(true);
                System.out.println("Returned: " + id);
            }
        }

        void printStock() {
            if (books.isEmpty()) {
                System.out.println("No books yet");
                return;
            }
            for (Book book : books) {
                System.out.println(book.getId() + " " + book.getTitle() + " " + (book.isAvailable() ? "in" : "out"));
            }
        }
    }

    public static void main(String[] args) {
        Library library = new Library();
        library.addBook("B1", "A Suitable Boy");
        library.addBook("B1", "Duplicate Try");
        library.addBook("B2", "Malgudi Days");
        library.lend("B1");
        library.lend("B1");
        library.lend("B9");
        library.returnBook("B1");
        library.returnBook("B1");
        library.printStock();
    }
}`,
        explanation: "findBook is the single searching seam; lend checks found-ness first, then availability, so every bad case gets its own friendly line."
      },
      support: {
        simpler: "Write findBook first and test it by lending an id you know exists.",
        example: "if (book.getId().equals(id)) { return book; }",
        steps: "1. Implement findBook.\n2. Implement lend with the two checks in order.\n3. Run and compare the ten lines."
      },
      check: {
        exactOutput: "Added: B1 A Suitable Boy\nDuplicate id: B1\nAdded: B2 Malgudi Days\nLent: B1\nAlready lent: B1\nUnknown id: B9\nReturned: B1\nWas not lent: B1\nB1 A Suitable Boy in\nB2 Malgudi Days in",
        sourceRequires: [
          { pattern: /getId\(\)\.equals\(id\)/, message: "Compare the stored book's id with the wanted id." },
          { pattern: /setAvailable\(false\)/, message: "Lending marks the book unavailable." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The scripted run must print the ten expected lines exactly."
      },
      explanation: "With the seam in place, lend is three small branches - the friendly messages come free from checking in the right order."
    }),
    code("independent-return-and-stock", "Independent practice: returning and the stock report", {
      prompt: "Implement returnBook and printStock so the same scripted run prints all ten lines. The methods you completed in the guided step are already in place.",
      instructions: [
        "returnBook answers: Returned for a lent book, Was not lent for an available one, Unknown id for a missing one.",
        "printStock prints 'No books yet' for an empty catalogue, else one line per book: id, title, then in or out.",
        "Run main and compare all ten lines."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;

public class LibraryDeskDemo {

    static class Book {
        private final String id;
        private final String title;
        private boolean available;

        Book(String id, String title) {
            this.id = id;
            this.title = title;
            this.available = true;
        }

        String getId() { return id; }
        String getTitle() { return title; }
        boolean isAvailable() { return available; }
        void setAvailable(boolean available) { this.available = available; }
    }

    static class Library {
        private final List<Book> books = new ArrayList<>();

        void addBook(String id, String title) {
            if (findBook(id) != null) {
                System.out.println("Duplicate id: " + id);
                return;
            }
            books.add(new Book(id, title));
            System.out.println("Added: " + id + " " + title);
        }

        Book findBook(String id) {
            for (Book book : books) {
                if (book.getId().equals(id)) {
                    return book;
                }
            }
            return null;
        }

        void lend(String id) {
            Book book = findBook(id);
            if (book == null) {
                System.out.println("Unknown id: " + id);
            } else if (!book.isAvailable()) {
                System.out.println("Already lent: " + id);
            } else {
                book.setAvailable(false);
                System.out.println("Lent: " + id);
            }
        }

        void returnBook(String id) {
            // TODO: Returned / Was not lent / Unknown id
        }

        void printStock() {
            // TODO: 'No books yet' for an empty catalogue, else one line per book with in/out
        }
    }

    public static void main(String[] args) {
        Library library = new Library();
        library.addBook("B1", "A Suitable Boy");
        library.addBook("B1", "Duplicate Try");
        library.addBook("B2", "Malgudi Days");
        library.lend("B1");
        library.lend("B1");
        library.lend("B9");
        library.returnBook("B1");
        library.returnBook("B1");
        library.printStock();
    }
}`,
      expectedOutput: "Added: B1 A Suitable Boy\nDuplicate id: B1\nAdded: B2 Malgudi Days\nLent: B1\nAlready lent: B1\nUnknown id: B9\nReturned: B1\nWas not lent: B1\nB1 A Suitable Boy in\nB2 Malgudi Days in",
      hints: [
        "returnBook is lend mirrored: the book must exist and be unavailable.",
        "printStock needs the empty-catalogue message first.",
        "in/out comes from isAvailable with a conditional expression."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;

public class LibraryDeskDemo {

    static class Book {
        private final String id;
        private final String title;
        private boolean available;

        Book(String id, String title) {
            this.id = id;
            this.title = title;
            this.available = true;
        }

        String getId() { return id; }
        String getTitle() { return title; }
        boolean isAvailable() { return available; }
        void setAvailable(boolean available) { this.available = available; }
    }

    static class Library {
        private final List<Book> books = new ArrayList<>();

        void addBook(String id, String title) {
            if (findBook(id) != null) {
                System.out.println("Duplicate id: " + id);
                return;
            }
            books.add(new Book(id, title));
            System.out.println("Added: " + id + " " + title);
        }

        Book findBook(String id) {
            for (Book book : books) {
                if (book.getId().equals(id)) {
                    return book;
                }
            }
            return null;
        }

        void lend(String id) {
            Book book = findBook(id);
            if (book == null) {
                System.out.println("Unknown id: " + id);
            } else if (!book.isAvailable()) {
                System.out.println("Already lent: " + id);
            } else {
                book.setAvailable(false);
                System.out.println("Lent: " + id);
            }
        }

        void returnBook(String id) {
            Book book = findBook(id);
            if (book == null) {
                System.out.println("Unknown id: " + id);
            } else if (book.isAvailable()) {
                System.out.println("Was not lent: " + id);
            } else {
                book.setAvailable(true);
                System.out.println("Returned: " + id);
            }
        }

        void printStock() {
            if (books.isEmpty()) {
                System.out.println("No books yet");
                return;
            }
            for (Book book : books) {
                System.out.println(book.getId() + " " + book.getTitle() + " " + (book.isAvailable() ? "in" : "out"));
            }
        }
    }

    public static void main(String[] args) {
        Library library = new Library();
        library.addBook("B1", "A Suitable Boy");
        library.addBook("B1", "Duplicate Try");
        library.addBook("B2", "Malgudi Days");
        library.lend("B1");
        library.lend("B1");
        library.lend("B9");
        library.returnBook("B1");
        library.returnBook("B1");
        library.printStock();
    }
}`,
        explanation: "returnBook mirrors lend across the same seam, and printStock treats the empty catalogue as a first-class case instead of printing nothing."
      },
      support: {
        simpler: "Implement returnBook by copying lend's shape and inverting the availability question.",
        example: "System.out.println(book.getId() + \" \" + book.getTitle() + \" \" + (book.isAvailable() ? \"in\" : \"out\"));",
        steps: "1. Implement returnBook.\n2. Implement printStock with the empty check first.\n3. Run and compare the ten lines."
      },
      check: {
        exactOutput: "Added: B1 A Suitable Boy\nDuplicate id: B1\nAdded: B2 Malgudi Days\nLent: B1\nAlready lent: B1\nUnknown id: B9\nReturned: B1\nWas not lent: B1\nB1 A Suitable Boy in\nB2 Malgudi Days in",
        sourceRequires: [
          { pattern: /setAvailable\(true\)/, message: "Returning marks the book available again." },
          { pattern: /isEmpty\(\)/, message: "printStock must handle the empty catalogue." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Remove the TODO stubs." }
        ],
        failure: "The scripted run must print the ten expected lines exactly."
      },
      explanation: "The report reads the same objects the actions changed, so the stock lines prove the whole state machine."
    }),
    debug("debug-self-compare", "Fix the duplicate-id check", {
      prompt: "This desk rejects every book as a duplicate - even the first one. Read addBook: the duplicate check compares the new id to itself, which is always true. Fix the check to search the stored books, then the three scripted adds must produce Added, Duplicate id, Added.",
      instructions: [
        "Read the condition in addBook: id.equals(id) compares the parameter to itself.",
        "Replace it with a search over the stored books - findBook already exists.",
        "Run: the fixed run prints Added, Duplicate id, Added, then the stock lines."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.List;

public class LibraryDeskDemo {

    static class Book {
        private final String id;
        private final String title;
        private boolean available;

        Book(String id, String title) {
            this.id = id;
            this.title = title;
            this.available = true;
        }

        String getId() { return id; }
        String getTitle() { return title; }
        boolean isAvailable() { return available; }
        void setAvailable(boolean available) { this.available = available; }
    }

    static class Library {
        private final List<Book> books = new ArrayList<>();

        void addBook(String id, String title) {
            if (id.equals(id)) {   // BUG: the new id compared to itself
                System.out.println("Duplicate id: " + id);
                return;
            }
            books.add(new Book(id, title));
            System.out.println("Added: " + id + " " + title);
        }

        Book findBook(String id) {
            for (Book book : books) {
                if (book.getId().equals(id)) {
                    return book;
                }
            }
            return null;
        }

        void printStock() {
            if (books.isEmpty()) {
                System.out.println("No books yet");
                return;
            }
            for (Book book : books) {
                System.out.println(book.getId() + " " + book.getTitle() + " " + (book.isAvailable() ? "in" : "out"));
            }
        }
    }

    public static void main(String[] args) {
        Library library = new Library();
        library.addBook("B1", "Hidden Days");
        library.addBook("B1", "Second Copy");
        library.addBook("B2", "Blue Umbrella");
        library.printStock();
    }
}`,
      expectedOutput: "Added: B1 Hidden Days\nDuplicate id: B1\nAdded: B2 Blue Umbrella\nB1 Hidden Days in\nB2 Blue Umbrella in",
      hints: [
        "id.equals(id) is a tautology - it can never be false.",
        "A duplicate is a stored book whose id equals the new id.",
        "findBook(id) != null answers exactly that."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.List;

public class LibraryDeskDemo {

    static class Book {
        private final String id;
        private final String title;
        private boolean available;

        Book(String id, String title) {
            this.id = id;
            this.title = title;
            this.available = true;
        }

        String getId() { return id; }
        String getTitle() { return title; }
        boolean isAvailable() { return available; }
        void setAvailable(boolean available) { this.available = available; }
    }

    static class Library {
        private final List<Book> books = new ArrayList<>();

        void addBook(String id, String title) {
            if (findBook(id) != null) {
                System.out.println("Duplicate id: " + id);
                return;
            }
            books.add(new Book(id, title));
            System.out.println("Added: " + id + " " + title);
        }

        Book findBook(String id) {
            for (Book book : books) {
                if (book.getId().equals(id)) {
                    return book;
                }
            }
            return null;
        }

        void printStock() {
            if (books.isEmpty()) {
                System.out.println("No books yet");
                return;
            }
            for (Book book : books) {
                System.out.println(book.getId() + " " + book.getTitle() + " " + (book.isAvailable() ? "in" : "out"));
            }
        }
    }

    public static void main(String[] args) {
        Library library = new Library();
        library.addBook("B1", "Hidden Days");
        library.addBook("B1", "Second Copy");
        library.addBook("B2", "Blue Umbrella");
        library.printStock();
    }
}`,
        explanation: "The duplicate test must ask the catalogue, not the parameter: findBook(id) != null is true exactly when a stored book already has that id."
      },
      support: {
        simpler: "A duplicate is about the books already in the list.",
        example: "if (findBook(id) != null) { ... }",
        steps: "1. Replace id.equals(id) with the catalogue search.\n2. Run.\n3. Compare the five lines."
      },
      check: {
        exactOutput: "Added: B1 Hidden Days\nDuplicate id: B1\nAdded: B2 Blue Umbrella\nB1 Hidden Days in\nB2 Blue Umbrella in",
        sourceRequires: [
          { pattern: /findBook\(id\)\s*!=\s*null/, message: "Ask the catalogue: findBook(id) != null means duplicate." }
        ],
        sourceForbids: [
          { pattern: /id\.equals\(id\)/, message: "Delete the self-comparison - it is the bug." }
        ],
        failure: "The fixed run prints Added, Duplicate id, Added, then the two stock lines."
      },
      explanation: "Self-comparison always answers yes; membership questions must be asked of the collection."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- Comparing the new id to itself instead of the stored ids.
- Letting an action crash on a missing book instead of answering with a message.
- Printing the stock without an empty-catalogue case.

**Summary**
- Book owns its fields; Library owns the list.
- One action per method, all sharing the findBook seam.
- Every bad case gets a friendly line, never a crash.
- The menu loop only calls the actions - that is what keeps them testable.
`),
    choice("review", "Lesson review", {
      prompt: "Why does addBook call findBook before adding a book?",
      options: [
        { value: "reject-duplicate", label: "To reject a duplicate id before it enters the catalogue.", feedback: "Correct - membership is checked against the stored books." },
        { value: "sort-list", label: "To keep the ArrayList sorted by id.", feedback: "findBook searches; it does not sort anything." },
        { value: "print-stock", label: "To print the stock report after adding.", feedback: "That is printStock's job, and it is called by the menu." }
      ],
      correct: "reject-duplicate",
      explanation: "addBook asks the catalogue whether the id already exists; a duplicate never enters the list."
    })
  ],
  commonMistakes: [
    { mistake: "Accepting or rejecting ids with a self-comparison.", fix: "Search the stored books with findBook instead." },
    { mistake: "Forgetting the empty-catalogue message in the report.", fix: "Check isEmpty() first and print a friendly line." }
  ],
  summary: [
    "Book owns its fields; Library owns the ArrayList and one method per action.",
    "findBook is the shared seam every action calls.",
    "Friendly messages cover duplicate, unknown, already lent and empty states.",
    "The menu loop drives the actions; actions never read input themselves."
  ]
};