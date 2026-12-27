// Java Advanced - Module 2, Lesson 3: Ordering
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// passes its security review and the owner approves exposing it.
// Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Ordering",
  minutes: 30,
  objectives: [
    "Implement Comparable.compareTo with primary and tie-breaker fields, returning only the sign correctly.",
    "Build Comparator chains with comparing, thenComparing and reversed for multi-key sorts.",
    "Explain why TreeSet and TreeMap treat compare==0 as duplicate, even when equals disagrees.",
    "Diagnose a comparator that silently drops tied elements from a TreeSet."
  ],
  prerequisites: [
    "Java Advanced Module 2 Lessons 1-2: Choosing Collections; equals and hashCode contracts.",
    "Java Intermediate: interfaces and lambdas."
  ],
  steps: [
    read("hook", "Natural order: Comparable", `
Some types carry an obvious order: numbers, strings, dates. Java expresses that as \`Comparable<T>\`, one method:

\`\`\`java
public int compareTo(Player other) {
    int byScore = Integer.compare(score, other.score);
    if (byScore != 0) return byScore;
    return Integer.compare(secs, other.secs);   // tie-breaker
}
\`\`\`

The return value's **sign** is the whole answer: negative means "this comes first", zero means "tied", positive means "this comes after". Collections.sort, TreeSet and TreeMap all rely on that sign - and on zero meaning tied, which is the subtle part Lesson 3 keeps returning to.

Two habits prevent most ordering bugs. Use \`Integer.compare(a, b)\` instead of \`a - b\`: subtraction overflows for distant values (1_000_000_000 - (-1_000_000_000) wraps negative) and quietly inverts the order. And always add a tie-breaker field until zero really means "indistinguishable for this collection's purpose".
`),
    read("comparator", "External order: Comparator and thenComparing chains", `
When the order is not the type's own - sort books by author, then by year descending, then by title - the order lives outside the class as a \`Comparator\`:

\`\`\`java
books.sort(Comparator
        .comparing(Book::author)
        .thenComparing(Comparator.comparingInt(Book::year).reversed())
        .thenComparing(Book::title));
\`\`\`

Read the chain left to right: the first comparator decides; only exact ties fall through to the next. \`Comparator.comparingInt\` avoids boxing for int keys, method references (\`Book::author\`) name the accessor, and \`.reversed()\` flips just that one key - wrapping the whole chain in \`reversed()\` would flip every key, ties included, which is rarely what you meant.

Lambdas work too - \`(a, b) -> Integer.compare(a.score(), b.score())\` - but a chain of named keys reads like the specification it implements, and it makes the tie-breakers impossible to forget. Sorting a List is also **stable**: elements that compare equal keep their input order, so a second sort by a secondary key preserves the first sort's work.
`),
    read("treeset", "Zero means duplicate in tree collections", `
Here is the trap that connects all of Lesson 3. \`TreeSet\` and \`TreeMap\` do not call \`equals\` to detect duplicates. They ask the comparator (or \`compareTo\`) whether two elements are tied:

\`\`\`java
Set<Player> byScore = new TreeSet<>(Comparator.comparingInt(Player::score));
byScore.add(new Player("ada", 90));
byScore.add(new Player("bo", 90));   // compare == 0: bo is rejected as a "duplicate"
\`\`\`

The set holds one player, and nothing threw an error. The comparator and \`equals\` are **inconsistent** whenever cmp==0 does not line up with equals - legal, but dangerous: the tree keeps a silent, lossy view of your data. The fix is mechanical and always the same: extend the comparator with \`thenComparing\` until cmp==0 really means "the same element for this collection", usually by ending the chain with a unique field such as a name or an id.
`),
    code("guided-compareto", "Guided: Comparable with tie-breakers", {
      prompt: "Complete Player.compareTo so players order by score ascending, then seconds ascending, then name. main sorts ada(90,12), bo(90,9), cy(80,5), di(90,9) and prints name:score:secs per line.",
      instructions: [
        "Compare score with Integer.compare; on a tie compare secs the same way.",
        "Finish with name.compareTo(other.name) so bo and di (same score, same secs) still order deterministically.",
        "Leave the constructor and main unchanged."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class ScoreSort {
    static class Player implements Comparable<Player> {
        private final String name;
        private final int score;
        private final int secs;

        Player(String name, int score, int secs) {
            this.name = name;
            this.score = score;
            this.secs = secs;
        }

        // 1) compareTo: score, then secs, then name - Integer.compare for the ints.

        @Override
        public int compareTo(Player other) {
            return 0; // placeholder
        }
    }

    public static void main(String[] args) {
        List<Player> players = new ArrayList<>(List.of(
                new Player("ada", 90, 12),
                new Player("bo", 90, 9),
                new Player("cy", 80, 5),
                new Player("di", 90, 9)));
        Collections.sort(players);
        for (Player p : players) {
            System.out.println(p.name + ":" + p.score + ":" + p.secs);
        }
    }
}`,
      expectedOutput: "cy:80:5\nbo:90:9\ndi:90:9\nada:90:12",
      expectedBehaviour: "cy wins on score; among the 90s bo and di tie on secs and split by name; ada's 12 seconds put her last.",
      hints: [
        "int byScore = Integer.compare(score, other.score); if (byScore != 0) return byScore;",
        "Then int bySecs = Integer.compare(secs, other.secs); with the same guard.",
        "Return name.compareTo(other.name); as the final tie-breaker."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public class ScoreSort {
    static class Player implements Comparable<Player> {
        private final String name;
        private final int score;
        private final int secs;

        Player(String name, int score, int secs) {
            this.name = name;
            this.score = score;
            this.secs = secs;
        }

        @Override
        public int compareTo(Player other) {
            int byScore = Integer.compare(score, other.score);
            if (byScore != 0) return byScore;
            int bySecs = Integer.compare(secs, other.secs);
            if (bySecs != 0) return bySecs;
            return name.compareTo(other.name);
        }
    }

    public static void main(String[] args) {
        List<Player> players = new ArrayList<>(List.of(
                new Player("ada", 90, 12),
                new Player("bo", 90, 9),
                new Player("cy", 80, 5),
                new Player("di", 90, 9)));
        Collections.sort(players);
        for (Player p : players) {
            System.out.println(p.name + ":" + p.score + ":" + p.secs);
        }
    }
}`,
        explanation: "Each key decides only on a tie from the previous one, and Integer.compare gives the right sign without overflow. The name tie-breaker makes bo-before-di deterministic instead of input-order luck."
      },
      support: {
        simpler: "compareTo returns a sign: negative first, zero tied, positive after.",
        example: `int byScore = Integer.compare(score, other.score);
if (byScore != 0) return byScore;`,
        steps: "1. Compare score, guard on non-zero.\n2. Compare secs, guard on non-zero.\n3. Return name.compareTo(other.name).\n4. Run: cy, bo, di, ada."
      },
      check: {
        exactOutput: "cy:80:5\nbo:90:9\ndi:90:9\nada:90:12",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 4,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /Integer\.compare\s*\(\s*score\s*,\s*other\.score\s*\)/, message: "Compare scores with Integer.compare(score, other.score), not subtraction." },
          { pattern: /Integer\.compare\s*\(\s*secs\s*,\s*other\.secs\s*\)/, message: "Break score ties with Integer.compare(secs, other.secs)." },
          { pattern: /name\.compareTo\s*\(\s*other\.name\s*\)/, message: "Finish with name.compareTo(other.name) as the last tie-breaker." }
        ],
        sourceForbids: [
          { pattern: /score\s*-\s*other\.score/, message: "Subtraction overflows on distant values; use Integer.compare." }
        ],
        failure: "The sorted lines must be cy:80:5, bo:90:9, di:90:9, ada:90:12."
      },
      explanation: "A correct compareTo is a cascade of tie-breakers ending in a field that never ties in your data - sign first, overflow never, zero only for true ties."
    }),
    code("independent-books", "Independent: a Comparator chain", {
      prompt: "Sort the books by author ascending, then year descending, then title ascending, using one Comparator chain passed to books.sort. main prints each title after your sort.",
      instructions: [
        "Start the chain with Comparator.comparing(Book::author).",
        "Chain .thenComparing(Comparator.comparingInt(Book::year).reversed()) so newer Austen comes first.",
        "Finish with .thenComparing(Book::title) and leave main unchanged."
      ],
      starterCode: `import java.util.Comparator;
import java.util.List;

public class BookSort {
    record Book(String title, String author, int year) { }

    public static void main(String[] args) {
        List<Book> books = List.of(
                new Book("Dune", "Herbert", 1965),
                new Book("Emma", "Austen", 1815),
                new Book("Persuasion", "Austen", 1817),
                new Book("Foundation", "Asimov", 1951));
        // books is immutable (List.of) - copy it first:
        // 1) List<Book> shelf = new java.util.ArrayList<>(books);
        // 2) shelf.sort(chain by author, year descending, title);
        // 3) print shelf titles one per line in a loop.
    }
}`,
      expectedOutput: "Foundation\nPersuasion\nEmma\nDune",
      expectedBehaviour: "Asimov precedes Austen precedes Herbert; within Austen the 1817 Persuasion precedes the 1815 Emma because year is reversed.",
      hints: [
        "List.of returns an immutable list: copy into new ArrayList<>(books) before sorting.",
        "Comparator.comparing(Book::author) is the primary key.",
        "Wrap only the year comparator in .reversed(); reversing the whole chain flips author too."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class BookSort {
    record Book(String title, String author, int year) { }

    public static void main(String[] args) {
        List<Book> books = List.of(
                new Book("Dune", "Herbert", 1965),
                new Book("Emma", "Austen", 1815),
                new Book("Persuasion", "Austen", 1817),
                new Book("Foundation", "Asimov", 1951));
        List<Book> shelf = new ArrayList<>(books);
        shelf.sort(Comparator
                .comparing(Book::author)
                .thenComparing(Comparator.comparingInt(Book::year).reversed())
                .thenComparing(Book::title));
        for (Book b : shelf) {
            System.out.println(b.title());
        }
    }
}`,
        explanation: "The chain reads as the spec: author decides, year descending breaks author ties, title breaks what remains. Reversing only the year comparator keeps the other keys ascending."
      },
      support: {
        simpler: "comparing = first key. thenComparing = tie-breaker. reversed() flips one key.",
        example: `Comparator.comparing(Book::author)
        .thenComparing(Comparator.comparingInt(Book::year).reversed())`,
        steps: "1. Copy books into an ArrayList.\n2. Sort with the three-key chain.\n3. Print titles: Foundation, Persuasion, Emma, Dune."
      },
      check: {
        exactOutput: "Foundation\nPersuasion\nEmma\nDune",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 4,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /new\s+ArrayList<>\s*\(\s*books\s*\)/, message: "Copy the immutable List.of into an ArrayList before sorting." },
          { pattern: /comparing\s*\(\s*Book::author\s*\)/, message: "Primary key: Comparator.comparing(Book::author)." },
          { pattern: /thenComparing\s*\(/, message: "Chain tie-breakers with thenComparing." },
          { pattern: /comparingInt\s*\(\s*Book::year\s*\)\s*\)\s*\.reversed\s*\(\s*\)/, message: "Year descending: Comparator.comparingInt(Book::year).reversed() inside thenComparing." }
        ],
        sourceForbids: [],
        failure: "Titles must print Foundation, Persuasion, Emma, Dune - author ascending, year descending within an author."
      },
      explanation: "thenComparing chains turn a sorting specification into code key by key, with reversed() scoped to exactly the key that should run backwards."
    }),
    debug("debug-treeset", "Fix the TreeSet that lost a player", {
      prompt: "The TreeSet should hold cy(80), ada(90) and bo(90) - three players - ordered by score then name, and main prints the size then each name. It currently holds only 2 players. Fix the comparator so tied scores no longer look like duplicates; leave main alone.",
      instructions: [
        "TreeSet never calls equals here: it trusts the comparator's zero to mean duplicate.",
        "Two distinct players share a score, so the comparator needs a next key after score.",
        "Append .thenComparing(Player::name) to the existing comparator."
      ],
      starterCode: `import java.util.Comparator;
import java.util.Set;
import java.util.TreeSet;

public class TieBug {
    record Player(String name, int score) { }

    public static void main(String[] args) {
        Set<Player> players = new TreeSet<>(Comparator.comparingInt(Player::score));
        players.add(new Player("ada", 90));
        players.add(new Player("bo", 90)); // silently rejected: compare == 0
        players.add(new Player("cy", 80));
        System.out.println("size=" + players.size());
        for (Player p : players) {
            System.out.println(p.name());
        }
    }
}`,
      expectedOutput: "size=3\ncy\nada\nbo",
      expectedBehaviour: "All three players survive; order is by score, with ada before bo on the name tie-breaker.",
      hints: [
        "Comparator.comparingInt(Player::score) says ada and bo tie - and TreeSet reads a tie as the same element.",
        "thenComparing(Player::name) separates them: ada < bo.",
        "The chain ends only when zero can mean a genuine duplicate."
      ],
      solution: {
        code: `import java.util.Comparator;
import java.util.Set;
import java.util.TreeSet;

public class TieBug {
    record Player(String name, int score) { }

    public static void main(String[] args) {
        Set<Player> players = new TreeSet<>(Comparator
                .comparingInt(Player::score)
                .thenComparing(Player::name));
        players.add(new Player("ada", 90));
        players.add(new Player("bo", 90));
        players.add(new Player("cy", 80));
        System.out.println("size=" + players.size());
        for (Player p : players) {
            System.out.println(p.name());
        }
    }
}`,
        explanation: "The comparator was inconsistent with equals: it reported zero for two records that are not equal, and TreeSet believed it. Adding the name tie-breaker makes zero mean 'same player', so bo is admitted and the order is deterministic."
      },
      support: {
        simpler: "TreeSet duplicate = comparator says 0. Give it a tie-breaker.",
        example: `Comparator.comparingInt(Player::score).thenComparing(Player::name)`,
        steps: "1. Append .thenComparing(Player::name) to the comparator.\n2. Run: size=3, then cy, ada, bo."
      },
      check: {
        exactOutput: "size=3\ncy\nada\nbo",
        sourceRequires: [
          { pattern: /thenComparing\s*\(\s*Player::name\s*\)/, message: "Add .thenComparing(Player::name) so score ties stop looking like duplicates." }
        ],
        sourceForbids: [],
        failure: "All three players must be present: size=3, then cy, ada, bo."
      },
      explanation: "When a TreeSet quietly loses elements, suspect the comparator before the data: zero must coincide with equality or the tree will merge distinct elements."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Writing \`a - b\` in a comparator; overflow flips the sign for distant values.
- Forgetting a tie-breaker, so "equal" in the comparator covers elements that are not equal - fatal in a TreeSet, merely unpredictable in a sort.
- Calling \`.reversed()\` on the whole chain when only one key should run backwards.
- Depending on sort stability or input order to break ties instead of naming the tie-breaker.

**Summary**

- \`Comparable\` is the type's natural order; \`Comparator\` is an external, composable order.
- \`compareTo\` and comparators return a sign; use \`Integer.compare\`, never subtraction.
- \`thenComparing\` chains read as specifications: primary key, then tie-breakers, \`reversed()\` scoped per key.
- TreeSet/TreeMap treat cmp==0 as duplicate - keep the comparator consistent with equals by ending the chain with a distinguishing field.
`),
    choice("review", "Lesson review", {
      prompt: "A TreeSet built with a score-only comparator rejects the second of two different players who scored 90. Why?",
      options: [
        { value: "treezero", label: "TreeSet uses the comparator: 0 means duplicate, whether or not equals agrees", feedback: "Correct - tree collections never ask equals; a comparator tie is treated as the same element." },
        { value: "equalsbroken", label: "The players' equals method is broken and the set found a duplicate via equals", feedback: "Record equals is fine here, and TreeSet would not consult it for membership anyway." },
        { value: "hash", label: "Both players hashed to the same bucket and one overwrote the other", feedback: "Hashing belongs to HashSet/HashMap; a TreeSet stores elements in tree order, not buckets." },
        { value: "capacity", label: "The set reached a default capacity of one player per score", feedback: "There is no per-score capacity; the rejection came from the comparator returning 0." }
      ],
      correct: "treezero",
      explanation: "TreeSet and TreeMap define duplicates by the comparator: cmp==0. A score-only comparator therefore cannot hold two distinct players with the same score until a tie-breaker separates them."
    })
  ],
  commonMistakes: [
    { mistake: "Comparator subtraction overflow", fix: "Use Integer.compare(a, b) (or comparingInt) so the sign is right for every pair of values." },
    { mistake: "No tie-breaker in a TreeSet comparator", fix: "Chain thenComparing keys until cmp==0 matches equals, ending with a unique field." },
    { mistake: "reversed() applied to the whole chain", fix: "Reverse only the single key that should run descending." },
    { mistake: "Sorting an immutable List.of directly", fix: "Copy into an ArrayList first; List.of throws UnsupportedOperationException on sort." }
  ],
  summary: [
    "Comparable carries the natural order; Comparator composes external orders key by key.",
    "Return signs with Integer.compare, never subtraction; break every tie until zero means truly tied.",
    "thenComparing chains with per-key reversed() express multi-key specifications directly.",
    "Tree collections treat comparator-zero as duplicate, so comparators must stay consistent with equals."
  ]
};