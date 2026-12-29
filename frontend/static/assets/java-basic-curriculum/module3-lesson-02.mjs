// Java Basic - Module 3, Lesson 2: ArrayList
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "ArrayList",
  minutes: 25,
  objectives: [
    "Create an ArrayList<String> and add elements with add(value).",
    "Read elements with get(index) and report the count with size().",
    "Search with contains(value) and remove by value or by index.",
    "Explain why removing inside an enhanced for loop fails and how an indexed loop avoids it."
  ],
  prerequisites: [
    "Java Basic Module 3 Lesson 1: Arrays (indices, length and bounds).",
    "Java Basic Module 2 Lesson 6: Strings (equals-based value comparison)."
  ],
  steps: [
    read("hook", "An array that can grow", `
An array's size is fixed at creation. A collection like **ArrayList** keeps the numbered slots but can grow and shrink:

\`\`\`java
import java.util.ArrayList;

ArrayList<String> books = new ArrayList<>();
books.add("Emma");
books.add("Dune");
\`\`\`

- \`ArrayList<String>\` says: list of strings. The \`<String>\` is the element type — every element must be a String.
- \`books.add("Emma")\` appends to the end. No size is given up front, and no "full" error exists.
- \`books.size()\` reports how many elements there are right now (like \`length\` for arrays, but a method call).

You need the import: \`import java.util.ArrayList;\` at the top of the file, before the class.
`),
    read("pattern", "add, get, size, contains, remove", `
The five operations this lesson uses:

| Call | Meaning |
|---|---|
| \`books.add(value)\` | append value at the end |
| \`books.get(0)\` | element at index 0 (indices still start at 0) |
| \`books.size()\` | number of elements |
| \`books.contains(value)\` | true if some element equals value |
| \`books.remove(value)\` | remove first equal element, returns true if removed |

Reading a list is looped like an array: \`for (String book : books)\` visits values, or \`for (int i = 0; i < books.size(); i++)\` with \`books.get(i)\` when you need the index.

One type note: an ArrayList holds objects, so numbers are stored boxed — \`ArrayList<Integer>\` for ints. The compiler converts \`int\` to \`Integer\` when you add, and back when you read with \`get\`.
`),
    read("apply", "Removing safely", `
Removing changes indices: after \`books.remove(0)\`, every later element shifts one slot left. Two consequences:

- Removing by **value** (\`remove("Emma")\`) is safer than remembering an index, because the list finds the element for you and uses String equality (\`equals\`).
- Removing while an **enhanced for loop** is walking the list breaks the loop: the loop's hidden iterator notices the list changed and throws **ConcurrentModificationException**. Remove in a plain indexed loop instead — ideally backwards, so earlier removals cannot shift the indices you still have to visit.

That backward indexed loop is exactly the debug fix in this lesson.
`),
    code("guided-book-list", "Guided practice: build a book list", {
      prompt: "Add Emma, Dune and Persuasion to an ArrayList<String>, print Books: 3, print each title on its own line, then print Has Dune: true.",
      instructions: [
        "Create the list with new ArrayList<String>() — the import is already at the top.",
        "Append the three titles in the given order with add(...).",
        "Print the size with size()+1 never — use books.size() directly, then loop and use contains."
      ],
      starterCode: `import java.util.ArrayList;

public class ListsDemo {
    public static void main(String[] args) {
        ArrayList<String> books = new ArrayList<>();
        // TODO: add Emma, Dune and Persuasion, print Books: size,
        //       print each title, then print Has Dune: contains result.
    }
}`,
      expectedOutput: "Books: 3\nEmma\nDune\nPersuasion\nHas Dune: true",
      expectedBehaviour: "Titles print in insertion order, and contains confirms Dune is in the list.",
      hints: [
        "books.add(\"Emma\"); appends one element — repeat for Dune and Persuasion.",
        "System.out.println(\"Books: \" + books.size()); prints the count line.",
        "for (String book : books) visits each title; books.contains(\"Dune\") answers the last line."
      ],
      solution: {
        code: `import java.util.ArrayList;

public class ListsDemo {
    public static void main(String[] args) {
        ArrayList<String> books = new ArrayList<>();
        books.add("Emma");
        books.add("Dune");
        books.add("Persuasion");
        System.out.println("Books: " + books.size());
        for (String book : books) {
            System.out.println(book);
        }
        System.out.println("Has Dune: " + books.contains("Dune"));
    }
}`,
        explanation: "add appends in order, size() counts the elements, the enhanced loop visits them in that order, and contains searches by value equality."
      },
      support: {
        simpler: "Three adds build the list; one loop prints it; contains answers the yes/no line.",
        example: `ArrayList<String> books = new ArrayList<>();
books.add("Emma");
for (String book : books) {
    System.out.println(book);
}`,
        steps: "1. Add Emma, Dune, Persuasion in order.\n2. Print Books: with size(), loop to print titles.\n3. Print Has Dune: with contains()."
      },
      check: {
        exactOutput: "Books: 3\nEmma\nDune\nPersuasion\nHas Dune: true",
        sourceRequires: [
          { pattern: /new\s+ArrayList<String>\s*\(\s*\)/, message: "Create the list with new ArrayList<String>()." },
          { pattern: /\.size\(\)/, message: "Report the count with size()." },
          { pattern: /\.contains\(/, message: "Search with contains(...)." }
        ],
        sourceForbids: [],
        failure: "Five lines are expected: Books: 3, the three titles, then Has Dune: true."
      },
      explanation: "ArrayList preserves insertion order like an array, but size() replaces length and add() grows it on demand."
    }),
    code("independent-remove-and-add", "Independent practice: swap a student", {
      prompt: "Start with Ana, Ben and Cara. Remove Ben by value, add Dana at the end, then print Students: 3 and a numbered list (1. Ana, 2. Cara, 3. Dana).",
      instructions: [
        "The three starting names are already added in the starter — keep them.",
        "Remove with names.remove(\"Ben\") (value form), then names.add(\"Dana\").",
        "Print the count with size(), then an indexed loop printing (i + 1) + \". \" + names.get(i)."
      ],
      starterCode: `import java.util.ArrayList;

public class ListsDemo {
    public static void main(String[] args) {
        ArrayList<String> names = new ArrayList<>();
        names.add("Ana");
        names.add("Ben");
        names.add("Cara");
        // TODO: remove Ben, add Dana, print Students: size and the
        //       numbered list 1. ... 2. ... 3. ...
    }
}`,
      expectedOutput: "Students: 3\n1. Ana\n2. Cara\n3. Dana",
      expectedBehaviour: "Ben is gone, Dana sits at the end, and numbering still runs 1 to 3 over size().",
      hints: [
        "names.remove(\"Ben\"); removes by value and shifts Cara left into index 1.",
        "names.add(\"Dana\"); appends after Cara, restoring size 3.",
        "Loop with i < names.size() and print (i + 1) + \". \" + names.get(i) for human numbering."
      ],
      solution: {
        code: `import java.util.ArrayList;

public class ListsDemo {
    public static void main(String[] args) {
        ArrayList<String> names = new ArrayList<>();
        names.add("Ana");
        names.add("Ben");
        names.add("Cara");
        names.remove("Ben");
        names.add("Dana");
        System.out.println("Students: " + names.size());
        for (int i = 0; i < names.size(); i++) {
            System.out.println((i + 1) + ". " + names.get(i));
        }
    }
}`,
        explanation: "remove(value) finds Ben by equality and shifts Cara left; add appends Dana. The indexed loop then reads the new order with get(i) up to size()."
      },
      support: {
        simpler: "Remove first, add second — then the list is already in its final order for printing.",
        example: `names.remove("Ben");
names.add("Dana");
System.out.println(names.get(1));`,
        steps: "1. names.remove(\"Ben\");\n2. names.add(\"Dana\");\n3. Print size, then loop i < size() printing get(i)."
      },
      check: {
        exactOutput: "Students: 3\n1. Ana\n2. Cara\n3. Dana",
        sourceRequires: [
          { pattern: /\.remove\(\s*"Ben"\s*\)/, message: "Remove Ben by value with remove(\"Ben\")." },
          { pattern: /\.add\(\s*"Dana"\s*\)/, message: "Add Dana with add(\"Dana\")." },
          { pattern: /\.get\(i\)/, message: "Read elements with get(i) in the indexed loop." }
        ],
        sourceForbids: [],
        failure: "Four lines are expected: Students: 3, then 1. Ana, 2. Cara, 3. Dana."
      },
      explanation: "Value-based removal plus append keeps the list correct without tracking indices by hand."
    }),
    debug("debug-remove-in-loop", "Debug: removing while the loop is walking", {
      prompt: "This program should print Ana, Cara and Dan (Ben removed), but it crashes with ConcurrentModificationException. Find the unsafe removal and replace the loop — do not change the names.",
      instructions: [
        "Look at where remove(name) sits: inside the very loop that is iterating the same list.",
        "An enhanced for loop uses a hidden iterator that refuses to continue after the list changes underneath it.",
        "Walk by index from the end backwards instead: removals at high indices cannot disturb indices still to visit."
      ],
      starterCode: `import java.util.ArrayList;

public class ListsDemo {
    public static void main(String[] args) {
        ArrayList<String> names = new ArrayList<>();
        names.add("Ana");
        names.add("Ben");
        names.add("Cara");
        names.add("Dan");

        for (String name : names) {
            if (name.equals("Ben")) {
                names.remove(name);
            }
        }

        for (String name : names) {
            System.out.println(name);
        }
    }
}`,
      expectedOutput: "Ana\nCara\nDan",
      expectedBehaviour: "Ben is removed without disturbing the iteration, and the remaining three names print.",
      hints: [
        "The enhanced loop's iterator detects the structural change and throws on its next step.",
        "An indexed loop has no iterator to upset: for (int i = names.size() - 1; i >= 0; i--) is safe.",
        "Going backwards, removing index i never shifts the lower indices you have not visited yet."
      ],
      solution: {
        code: `import java.util.ArrayList;

public class ListsDemo {
    public static void main(String[] args) {
        ArrayList<String> names = new ArrayList<>();
        names.add("Ana");
        names.add("Ben");
        names.add("Cara");
        names.add("Dan");

        for (int i = names.size() - 1; i >= 0; i--) {
            if (names.get(i).equals("Ben")) {
                names.remove(i);
            }
        }

        for (String name : names) {
            System.out.println(name);
        }
    }
}`,
        explanation: "The enhanced loop removes through the list while its iterator is active, so the iterator throws ConcurrentModificationException. An indexed loop walking backwards removes by index with no iterator involved, and earlier (lower) indices are unaffected by removals at higher ones."
      },
      support: {
        simpler: "Never remove from a list an enhanced loop is walking; index loops — backwards — are the safe tool.",
        steps: "1. Spot remove(name) inside the enhanced loop.\n2. Replace it with a backwards indexed loop using get(i) and remove(i).\n3. Keep the printing loop unchanged."
      },
      check: {
        exactOutput: "Ana\nCara\nDan",
        sourceRequires: [
          { pattern: /\.get\(i\)/, message: "Visit elements by index with get(i)." },
          { pattern: /names\.remove\(i\)/, message: "Remove by index inside the indexed loop." }
        ],
        sourceForbids: [
          { pattern: /names\.remove\(name\)/, message: "Do not remove(name) inside the enhanced loop." }
        ],
        failure: "Three lines are expected: Ana, Cara, Dan — removal must happen in an indexed loop, not the enhanced one."
      },
      explanation: "Enhanced loops watch for changes and throw; indexed loops tolerate removal, and backwards order keeps pending indices valid."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting the import: \`ArrayList\` without \`import java.util.ArrayList;\` does not compile.
- Using \`length\` (array syntax) on a list: lists report \`size()\`.
- Indexing a list with \`books[0]\`: lists use \`get(0)\`.
- Removing inside an enhanced for loop: the iterator throws ConcurrentModificationException.
- Removing by index in a forward loop and skipping the element that shifts into the vacated slot.

**Summary**

- \`ArrayList<T>\` is a growable, ordered collection; \`add\` appends, \`get(i)\` reads, \`size()\` counts.
- \`contains(value)\` and \`remove(value)\` search by \`equals\` equality.
- Numbers are boxed: \`ArrayList<Integer>\` stores ints as Integer objects.
- Removal during iteration needs an indexed loop, backwards when several removals are possible.
`),
    choice("review", "Lesson review", {
      prompt: "Which statement appends \"Emma\" to the end of ArrayList<String> books?",
      options: [
        { value: "add", label: "books.add(\"Emma\");", feedback: "Correct. add(value) appends at the end and grows the list." },
        { value: "set", label: "books.set(\"Emma\");", feedback: "set replaces an existing element by index; it takes two arguments and cannot append a new one." },
        { value: "get", label: "books.get(\"Emma\");", feedback: "get reads by integer index. It takes an int, never a String value." },
        { value: "index", label: "books[books.size()] = \"Emma\";", feedback: "Lists have no bracket indexing — that is array syntax. Append with add." }
      ],
      correct: "add",
      explanation: "add(value) is the append operation: the element lands after the current last one and size() grows by one."
    })
  ],
  commonMistakes: [
    { mistake: "Missing import java.util.ArrayList;", fix: "Add the import at the top of the file before the class." },
    { mistake: "Using books.length or books[0] on a list", fix: "Use books.size() and books.get(0)." },
    { mistake: "Removing inside an enhanced for loop (ConcurrentModificationException)", fix: "Remove in an indexed loop, backwards if several elements may go." },
    { mistake: "Removing by forward index and skipping shifted elements", fix: "Walk backwards, or remove by value when the target is known." }
  ],
  summary: [
    "ArrayList<T> grows on demand: add appends, get(i) reads, size() counts.",
    "contains and remove(value) compare with equals, not ==.",
    "Integers are boxed into Integer inside ArrayList<Integer>.",
    "Never structurally modify a list during an enhanced for loop."
  ]
};