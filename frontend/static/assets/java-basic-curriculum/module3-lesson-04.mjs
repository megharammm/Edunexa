// Java Basic - Module 4, Lesson 4: Reading Input
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Reading Input",
  minutes: 25,
  objectives: [
    "Create a Scanner over System.in for real keyboard input and over a String for deterministic practice.",
    "Read tokens with next()/nextInt() and whole lines with nextLine(), and explain the difference.",
    "Consume the leftover newline after nextInt() before calling nextLine().",
    "Validate input with hasNextInt() loops that skip bad tokens instead of crashing."
  ],
  prerequisites: [
    "Java Basic Module 3 Lesson 3: Exceptions (recovering from bad values).",
    "Java Basic Module 2 Lesson 6: Strings (split-style token thinking and line boundaries)."
  ],
  steps: [
    read("hook", "Programs that ask questions", `
A console program talks back and forth through **standard input** and output. The usual Java reader is \`java.util.Scanner\`:

\`\`\`java
import java.util.Scanner;

Scanner scanner = new Scanner(System.in);
String name = scanner.nextLine();
int age = scanner.nextInt();
\`\`\`

\`new Scanner(System.in)\` reads from the keyboard. Two reading styles matter:

- **Token methods** — \`next()\` (one word) and \`nextInt()\` (one integer) skip leading whitespace and read up to the next whitespace. Input \`Ana 82\` gives name \`"Ana"\`, age \`82\`.
- **Line method** — \`nextLine()\` reads everything up to the next newline, including spaces inside the line.

In this course's exercises there is no keyboard: the same Scanner is pointed at a hardcoded **String** instead (\`new Scanner("Ana 82")\`), so every run reads exactly the same tokens and the output is deterministic.
`),
    read("pattern", "The newline trap and the validation loop", `
Token methods stop *before* the newline; \`nextLine()\` then finds only the rest of that same line — usually the empty string. The classic trap:

\`\`\`java
int age = scanner.nextInt();
String name = scanner.nextLine();   // reads "" — the leftover newline, NOT the next line
\`\`\`

Fix: consume the rest of the line once, then read the real line:

\`\`\`java
int age = scanner.nextInt();
scanner.nextLine();                 // swallow the leftover newline
String name = scanner.nextLine();   // now reads the intended line
\`\`\`

For untrusted tokens, validate before consuming. \`hasNextInt()\` peeks without consuming:

\`\`\`java
while (scanner.hasNext()) {
    if (scanner.hasNextInt()) {
        total += scanner.nextInt();
    } else {
        scanner.next();             // skip the bad token instead of crashing
    }
}
\`\`\`

Always consume something in the else branch — checking without consuming loops forever on the same bad token.
`),
    read("apply", "From one prompt to a menu loop", `
Real console apps wrap reading in a loop. The menu pattern you will use in the final project is:

\`\`\`java
Scanner scanner = new Scanner(System.in);
String choice;
do {
    System.out.println("1. Add book  2. Lend book  3. Return book  4. List books  5. Quit");
    choice = scanner.nextLine();
    switch (choice) {
        case "1": /* addBook(...) */ break;
        case "5": break;
        default: System.out.println("Please choose 1-5.");
    }
} while (!choice.equals("5"));
scanner.close();
\`\`\`

Reading the menu choice with \`nextLine()\` (as text) sidesteps the newline trap and simple validation — bad choices hit \`default\` instead of throwing. If a branch uses \`nextInt()\` for a follow-up prompt, consume its leftover newline before the next \`nextLine()\`.

Closed-over-a-String scanners need no real input source, but closing is still good hygiene.
`),
    code("guided-read-name-score", "Guided practice: read a name and a score", {
      prompt: "Point a Scanner at the hardcoded input \"Maya 91\", read the name token and the score int, then print Maya: 91 and Passed: true (score at least 60).",
      instructions: [
        "The input string is given as the variable input — pass it to new Scanner(input).",
        "Read the name with next() and the score with nextInt(), in that order.",
        "Print the two lines, using score >= 60 for the Passed: value."
      ],
      starterCode: `import java.util.Scanner;

public class InputDemo {
    public static void main(String[] args) {
        String input = "Maya 91";
        // TODO: create a Scanner over input, read name and score,
        //       print "name: score" and "Passed: ...".
    }
}`,
      expectedOutput: "Maya: 91\nPassed: true",
      expectedBehaviour: "The two tokens are read in order and reported with the pass verdict.",
      hints: [
        "Scanner scanner = new Scanner(input); points the reader at the String.",
        "String name = scanner.next(); reads the word Maya; int score = scanner.nextInt(); reads 91.",
        "System.out.println(name + \": \" + score); then Passed: with score >= 60."
      ],
      solution: {
        code: `import java.util.Scanner;

public class InputDemo {
    public static void main(String[] args) {
        String input = "Maya 91";
        Scanner scanner = new Scanner(input);
        String name = scanner.next();
        int score = scanner.nextInt();
        System.out.println(name + ": " + score);
        System.out.println("Passed: " + (score >= 60));
        scanner.close();
    }
}`,
        explanation: "Scanner over a String uses the identical token methods as over System.in: next() takes the word token, nextInt() takes the integer token, skipping the separating space automatically."
      },
      support: {
        simpler: "Same read calls you would use on a keyboard — only the Scanner's source (the String) differs.",
        example: `Scanner scanner = new Scanner(input);
String name = scanner.next();
int score = scanner.nextInt();`,
        steps: "1. new Scanner(input).\n2. next() for the name, nextInt() for the score.\n3. Print both lines."
      },
      check: {
        exactOutput: "Maya: 91\nPassed: true",
        sourceRequires: [
          { pattern: /new\s+Scanner\(/, message: "Create a Scanner over the input string." },
          { pattern: /\.nextInt\(\)/, message: "Read the score with nextInt()." },
          { pattern: /\.next\(\)/, message: "Read the name token with next()." }
        ],
        sourceForbids: [],
        failure: "Two lines are expected: Maya: 91 then Passed: true."
      },
      explanation: "Token reading skips whitespace between tokens, so \"Maya 91\" splits cleanly into a word and an int."
    }),
    code("independent-sum-valid-ints", "Independent practice: sum only the real integers", {
      prompt: "The input \"12 abc 30 xyz 8\" mixes integers and words. Using hasNextInt(), sum only the integers and print Total: 50 and Valid: 3.",
      instructions: [
        "Loop while scanner.hasNext() so every token is considered exactly once.",
        "If hasNextInt() is true, add nextInt() to the total and count it; otherwise call next() to skip the bad token.",
        "Print Total: and Valid: after the loop."
      ],
      starterCode: `import java.util.Scanner;

public class InputDemo {
    public static void main(String[] args) {
        String input = "12 abc 30 xyz 8";
        // TODO: scan every token; add the integer tokens to a total,
        //       count them, skip the rest; print Total: and Valid:.
    }
}`,
      expectedOutput: "Total: 50\nValid: 3",
      expectedBehaviour: "Non-integer tokens are skipped without crashing; the three integers sum to 50.",
      hints: [
        "while (scanner.hasNext()) { ... } visits each token once.",
        "hasNextInt() peeks: true only when the next token is an integer.",
        "In the else branch, scanner.next(); consumes the bad token so the loop advances."
      ],
      solution: {
        code: `import java.util.Scanner;

public class InputDemo {
    public static void main(String[] args) {
        String input = "12 abc 30 xyz 8";
        Scanner scanner = new Scanner(input);
        int total = 0;
        int valid = 0;
        while (scanner.hasNext()) {
            if (scanner.hasNextInt()) {
                total += scanner.nextInt();
                valid++;
            } else {
                scanner.next();
            }
        }
        System.out.println("Total: " + total);
        System.out.println("Valid: " + valid);
        scanner.close();
    }
}`,
        explanation: "hasNextInt() lets the loop decide before consuming: integers are added and counted, words are consumed and skipped, and the same code shape validates real keyboard input."
      },
      support: {
        simpler: "Peek first (hasNextInt), then either take the int or throw the token away — never let a word reach nextInt().",
        example: `if (scanner.hasNextInt()) {
    total += scanner.nextInt();
} else {
    scanner.next();
}`,
        steps: "1. while (scanner.hasNext()) around the peek-and-consume choice.\n2. Add and count real ints; skip other tokens with next().\n3. Print Total: 50 and Valid: 3."
      },
      check: {
        exactOutput: "Total: 50\nValid: 3",
        sourceRequires: [
          { pattern: /hasNextInt\(\)/, message: "Peek with hasNextInt() before reading an int." },
          { pattern: /nextInt\(\)/, message: "Read accepted integers with nextInt()." },
          { pattern: /Valid: /, message: "Print the Valid: count line." }
        ],
        sourceForbids: [],
        failure: "Two lines are expected: Total: 50 then Valid: 3."
      },
      explanation: "Validation-by-peeking is what separates reading input from crashing on it: bad tokens are consumed and skipped, never parsed."
    }),
    debug("debug-leftover-newline", "Debug: the name comes back empty", {
      prompt: "This program should print Ana: 82 but prints \": 82\" — the name is empty. The input is \"82\\nAna\": a score line, then a name line. Find why nextLine() returns nothing.",
      instructions: [
        "Follow the scanner: after nextInt() reads 82, where exactly is the scanner positioned?",
        "nextInt() stops before the newline, so the next nextLine() reads the rest of that line — empty text.",
        "Consume the leftover newline with one extra nextLine() call before reading the name."
      ],
      starterCode: `import java.util.Scanner;

public class InputDemo {
    public static void main(String[] args) {
        String input = "82\\nAna";
        Scanner scanner = new Scanner(input);
        int score = scanner.nextInt();
        String name = scanner.nextLine();
        System.out.println(name + ": " + score);
        scanner.close();
    }
}`,
      expectedOutput: "Ana: 82",
      expectedBehaviour: "The leftover newline is consumed, so nextLine() reads the real name line.",
      hints: [
        "After nextInt(), the scanner sits on the newline that follows 82.",
        "nextLine() happily returns \"\" for that rest-of-line — no error, just empty text.",
        "One throwaway scanner.nextLine(); between nextInt() and the name read fixes it."
      ],
      solution: {
        code: `import java.util.Scanner;

public class InputDemo {
    public static void main(String[] args) {
        String input = "82\\nAna";
        Scanner scanner = new Scanner(input);
        int score = scanner.nextInt();
        scanner.nextLine();
        String name = scanner.nextLine();
        System.out.println(name + ": " + score);
        scanner.close();
    }
}`,
        explanation: "nextInt() leaves the newline unconsumed, so the first nextLine() returns the empty rest of the score line. The extra nextLine() swallows that newline, and the following nextLine() reads Ana as intended."
      },
      support: {
        simpler: "Mixing nextInt() with nextLine() needs one throwaway nextLine() to clear the leftover newline.",
        example: `int score = scanner.nextInt();
scanner.nextLine();
String name = scanner.nextLine();`,
        steps: "1. Note nextInt() stops before the newline.\n2. Add scanner.nextLine(); to consume it.\n3. Read the name line after that."
      },
      check: {
        exactOutput: "Ana: 82",
        sourceRequires: [
          { pattern: /nextInt\(\)[\s\S]*?nextLine\(\)[\s\S]*?String\s+name\s*=\s*scanner\.nextLine\(\)/, message: "Consume the leftover newline between nextInt() and reading the name." },
          { pattern: /String\s+name/, message: "Read the name with nextLine()." }
        ],
        sourceForbids: [],
        failure: "One line is expected: Ana: 82 — consume the leftover newline before reading the name."
      },
      explanation: "Token methods stop before line boundaries; line methods start there. The throwaway nextLine() bridges the two styles."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Calling \`nextLine()\` right after \`nextInt()\` and getting \"\": consume the leftover newline first.
- Calling \`nextInt()\` on a word token without peeking: InputMismatchException crashes the program.
- Validating with \`hasNextInt()\` but forgetting to consume the bad token in the else branch — infinite loop.
- Forgetting that \`next()\` reads one word only: a two-word name needs \`nextLine()\`.
- Leaving a real-input Scanner pointed at \`System.in\` in course exercises, making output depend on a keyboard nobody is typing on.

**Summary**

- \`new Scanner(System.in)\` reads a keyboard; \`new Scanner(someString)\` reads that string with the same methods — the deterministic course form.
- \`next()\` / \`nextInt()\` read tokens and skip whitespace; \`nextLine()\` reads to end of line.
- After a token read, one throwaway \`nextLine()\` clears the leftover newline before further line reads.
- \`hasNextInt()\` peeking plus consume-or-skip is the standard validation loop.
- Menu apps read the choice as a line with \`nextLine()\` and dispatch with \`switch\`.
`),
    choice("review", "Lesson review", {
      prompt: "Scanner input is 82 then a newline then Ana. After int score = scanner.nextInt(); what does the very next scanner.nextLine() return?",
      options: [
        { value: "empty", label: "An empty string — the rest of the score line", feedback: "Correct. nextInt() stops before the newline, so nextLine() reads that leftover (empty) rest-of-line." },
        { value: "ana", label: "\"Ana\" — the next line", feedback: "nextLine() is not that lucky: it reads up to the first newline, which is the one right after 82." },
        { value: "score", label: "\"82\" — the number as text", feedback: "nextInt() already consumed the 82 token; only the newline remains for nextLine()." },
        { value: "error", label: "It throws an exception", feedback: "No exception: the empty string is a perfectly valid (if unwanted) line." }
      ],
      correct: "empty",
      explanation: "Token reads stop before the line boundary, so an immediate nextLine() returns the empty remainder — consume it explicitly first."
    })
  ],
  commonMistakes: [
    { mistake: "nextLine() immediately after nextInt() returns empty", fix: "Insert one throwaway nextLine(); to consume the leftover newline." },
    { mistake: "nextInt() on a non-numeric token crashes", fix: "Peek with hasNextInt() and skip bad tokens with next()." },
    { mistake: "Validation loop never consumes the bad token", fix: "Always consume in the else branch (next()) so the loop advances." },
    { mistake: "Expecting next() to read a whole multi-word line", fix: "Use nextLine() for lines with spaces; next() is one token." }
  ],
  summary: [
    "Scanner reads System.in for real apps and a String in deterministic exercises — same methods.",
    "next()/nextInt() read tokens; nextLine() reads to the newline and exposes the leftover-newline trap.",
    "hasNextInt() validation loops skip bad tokens instead of throwing InputMismatchException.",
    "Menu loops read a line choice, switch on it, and loop until quit."
  ]
};