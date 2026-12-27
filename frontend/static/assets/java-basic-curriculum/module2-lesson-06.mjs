// Java Basic - Module 2, Lesson 6: Strings
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Strings",
  minutes: 25,
  objectives: [
    "Explain that String objects are immutable and methods return new Strings.",
    "Use length(), toUpperCase(), toLowerCase(), trim(), contains(), startsWith() and endsWith().",
    "Compare content with equals() instead of ==",
    "Diagnose the discarded-result bug word.toUpperCase(); that changes nothing."
  ],
  prerequisites: [
    "Java Basic Module 2 Lessons 1-5: Classes and Objects through Polymorphism Intro.",
    "Java Basic Module 1 Lessons 1-7: programs, variables, decisions and methods."
  ],
  steps: [
    read("hook", "Strings never change — methods build new ones", `
A \`String\` in Java is an object, and a special one: it is **immutable**. Once created, its characters can never change. Methods that look like they modify a string actually build and return a *new* string:

\`\`\`java
String word = "java";
word.toUpperCase();              // builds "JAVA"... and throws it away
System.out.println(word);        // java — unchanged!
word = word.toUpperCase();       // keep the new string
System.out.println(word);        // JAVA
\`\`\`

That discarded first call is the classic String bug: the method ran perfectly, produced exactly the right new string, and nobody kept it. Every "modifying" String method — \`toUpperCase()\`, \`toLowerCase()\`, \`trim()\`, \`substring(...)\` — follows the same rule: **the result must be assigned or used**, or nothing happens. Immutability is a safety feature (strings can be shared, cached and used as keys without anyone mutating them under you), paid for with this one habit.
`),
    read("pattern", "The String methods you will use daily", `
The workhorse methods, all returning new values (never changing the original):

\`\`\`java
String title = "java basics";
title.length();            // 11
title.toUpperCase();       // "JAVA BASICS"
title.toLowerCase();       // "java basics"
title.contains("java");    // true
title.startsWith("java");  // true
title.endsWith("sics");    // true
"  padded  ".trim();       // "padded" — leading/trailing spaces removed
\`\`\`

- \`length()\` counts characters and returns an \`int\` (note: a *method* call with \`()\`, unlike arrays later).
- \`contains\`, \`startsWith\` and \`endsWith\` return \`boolean\` — perfect inside \`if\`.
- \`trim()\` strips leading and trailing whitespace — essential for anything typed or read in.

Comparisons: use \`equals\` for content — \`title.equals("java basics")\` — not \`==\`. \`==\` asks whether two references point at the same object; identical-looking strings built differently can fail \`==\` while passing \`equals\`. Case-insensitive checks chain methods: \`title.toLowerCase().contains("java")\`.
`),
    read("apply", "Chain methods, assign results", `
Because methods return new strings, they chain naturally — each call feeds the next:

\`\`\`java
String raw = "  Book-42  ";
String clean = raw.trim().toUpperCase();
System.out.println(clean);          // BOOK-42
System.out.println(clean.length()); // 7
System.out.println(raw);            // "  Book-42  " — still untouched
\`\`\`

Read such code left to right as a pipeline: trim the copy, uppercase the copy, print the copy. The original \`raw\` is never harmed — immutability guarantees it.

Two habits for this lesson's exercises: (1) assign or print every method result — a bare \`word.toUpperCase();\` statement does nothing you can observe; (2) compare contents with \`equals\`, and normalise case with \`toLowerCase()\` before \`contains(...)\` when the input's capitalisation is not under your control.
`),
    code("guided-string-methods", "Guided practice: three facts about a title", {
      prompt: "Given String title = \"java basics\";, print its uppercase form, its length, and whether it contains \"java\" — three lines.",
      instructions: [
        "Keep the title declaration in main unchanged.",
        "Print title.toUpperCase() on the first line.",
        "Print title.length() on the second and title.contains(\"java\") on the third."
      ],
      starterCode: `public class StringsDemo {
    public static void main(String[] args) {
        String title = "java basics";
        // TODO: print title.toUpperCase(), title.length(),
        //       and title.contains("java"), each on its own line.
    }
}`,
      expectedOutput: "JAVA BASICS\n11\ntrue",
      expectedBehaviour: "A new uppercase string, the character count, and a boolean containment answer.",
      hints: [
        "toUpperCase() returns a new string — print it directly: System.out.println(title.toUpperCase());",
        "length() is a method call with parentheses and returns 11 here.",
        "contains(\"java\") returns true because the title starts with those letters."
      ],
      solution: {
        code: `public class StringsDemo {
    public static void main(String[] args) {
        String title = "java basics";
        System.out.println(title.toUpperCase());
        System.out.println(title.length());
        System.out.println(title.contains("java"));
    }
}`,
        explanation: "Each method returned a new value: the uppercase copy printed, the length 11, and boolean true. title itself was never changed by any of them."
      },
      support: {
        simpler: "One println per method — the returned value is what gets printed.",
        example: `System.out.println("java basics".toUpperCase());   // JAVA BASICS
System.out.println("java basics".length());        // 11`,
        steps: "1. Print title.toUpperCase().\n2. Print title.length().\n3. Print title.contains(\"java\")."
      },
      check: {
        exactOutput: "JAVA BASICS\n11\ntrue",
        sourceRequires: [
          { pattern: /toUpperCase\(\)/, message: "Print the new uppercase string returned by toUpperCase()." },
          { pattern: /length\(\)/, message: "Print the length() result." },
          { pattern: /contains\(/, message: "Print the contains(\"java\") result." }
        ],
        sourceForbids: [],
        failure: "Three lines are expected: JAVA BASICS, 11, true."
      },
      explanation: "String methods are pure factories: call them, use the returned value, and the original stays exactly as it was."
    }),
    code("independent-trim-chain", "Independent practice: clean a catalogue code", {
      prompt: "Given String code = \" book-42 \";, trim it into a new variable, then print the trimmed value uppercased, its length, and whether the trimmed value starts with \"book\".",
      instructions: [
        "Store code.trim() in a new variable — the original code is immutable and keeps its spaces.",
        "Print trimmed.toUpperCase() first, then trimmed.length().",
        "Print trimmed.startsWith(\"book\") last (lowercase check on the trimmed, not uppercased, value)."
      ],
      starterCode: `public class StringsDemo {
    public static void main(String[] args) {
        String code = " book-42 ";
        // TODO: String trimmed = code.trim();
        //       print trimmed.toUpperCase(), trimmed.length(),
        //       and trimmed.startsWith("book").
    }
}`,
      expectedOutput: "BOOK-42\n7\ntrue",
      expectedBehaviour: "Trimming exposes book-42; uppercasing and the prefix test read from the trimmed copy.",
      hints: [
        "String trimmed = code.trim(); — trim() returns a new string without the spaces.",
        "\"book-42\" has 7 characters: b-o-o-k, hyphen, 4, 2.",
        "startsWith(\"book\") on trimmed (lowercase) is true; on the uppercased copy it would be false."
      ],
      solution: {
        code: `public class StringsDemo {
    public static void main(String[] args) {
        String code = " book-42 ";
        String trimmed = code.trim();
        System.out.println(trimmed.toUpperCase());
        System.out.println(trimmed.length());
        System.out.println(trimmed.startsWith("book"));
    }
}`,
        explanation: "trim() returned a clean copy, which was kept in trimmed; the uppercase and length answers come from that copy while code keeps its padding."
      },
      support: {
        simpler: "Pipeline: trim first, store it, then ask all questions of the stored copy.",
        example: `String trimmed = code.trim();
System.out.println(trimmed.toUpperCase());`,
        steps: "1. Assign String trimmed = code.trim();\n2. Print trimmed.toUpperCase() and trimmed.length().\n3. Print trimmed.startsWith(\"book\")."
      },
      check: {
        exactOutput: "BOOK-42\n7\ntrue",
        sourceRequires: [
          { pattern: /trim\(\)/, message: "Trim the code into a clean copy." },
          { pattern: /toUpperCase\(\)/, message: "Print the uppercased trimmed value." },
          { pattern: /startsWith\s*\(\s*"book"\s*\)/, message: "Test the trimmed value with startsWith(\"book\")." }
        ],
        sourceForbids: [],
        failure: "The lines should be BOOK-42, 7, true — all read from the trimmed copy."
      },
      explanation: "Immutability means trim() needed a variable to land in; chaining questions off that variable keeps every answer consistent."
    }),
    debug("debug-discarded-result", "Debug: toUpperCase() that changes nothing", {
      prompt: "This program should print JAVA but prints java. The toUpperCase() call is spelled correctly — find why it has no effect and fix it.",
      instructions: [
        "What does word.toUpperCase(); produce, and where does that value go?",
        "Strings are immutable: the method cannot change word in place, however it is called.",
        "Keep the returned string, then print again."
      ],
      starterCode: `public class StringsDemo {
    public static void main(String[] args) {
        String word = "java";
        word.toUpperCase();
        System.out.println(word);
    }
}`,
      expectedOutput: "JAVA",
      expectedBehaviour: "Assigning the returned uppercase string back to word makes the print show JAVA.",
      hints: [
        "toUpperCase() builds a new String — as a bare statement, that new string is thrown away.",
        "word still references the original \"java\" object, which can never change.",
        "word = word.toUpperCase(); points word at the new \"JAVA\" string."
      ],
      solution: {
        code: `public class StringsDemo {
    public static void main(String[] args) {
        String word = "java";
        word = word.toUpperCase();
        System.out.println(word);
    }
}`,
        explanation: "The first version computed \"JAVA\" and discarded it; word pointed at the immutable original the whole time. Assigning the result repoints word at the uppercase copy."
      },
      support: {
        simpler: "A String method's result exists only if you keep it: assign it or print it.",
        steps: "1. Notice the returned value has nowhere to go.\n2. Change the call to word = word.toUpperCase();\n3. Run: JAVA."
      },
      check: {
        exactOutput: "JAVA",
        sourceRequires: [
          { pattern: /word\s*=\s*word\.toUpperCase\(\)/, message: "Keep the result: word = word.toUpperCase();" }
        ],
        sourceForbids: [
          { pattern: /^\s*word\.toUpperCase\(\);\s*$/m, message: "Remove the bare discarded call word.toUpperCase();" }
        ],
        failure: "The printed word must be JAVA — assign the toUpperCase() result back to word."
      },
      explanation: "Immutability: methods return new strings, variables must be repointed to them, and a discarded result changes nothing."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Discarding method results: \`word.toUpperCase();\` as a statement changes nothing — assign it (\`word = word.toUpperCase();\`) or print it.
- Comparing strings with \`==\` — that tests reference identity, not content. Use \`equals\` (and \`toLowerCase().equals(...)\` for case-insensitive checks).
- Forgetting \`()\` on \`length()\` — it is a method, not a field.
- Expecting \`trim()\` to clean the original variable — it returns a trimmed copy; store it.
- Testing \`startsWith("book")\` on an uppercased string — case must match; test the copy in the case you wrote.

**Summary**

- Strings are immutable: transforming methods return new strings and leave the original untouched.
- Everyday methods: \`length()\`, \`toUpperCase()\`, \`toLowerCase()\`, \`trim()\`, \`contains()\`, \`startsWith()\`, \`endsWith()\`.
- Compare content with \`equals\`, never \`==\`.
- Chain calls on the copies you keep; always use or assign the returned value.
`),
    choice("review", "Lesson review", {
      prompt: "String word = \"java\"; word.toUpperCase(); System.out.println(word); — what prints?",
      options: [
        { value: "lower", label: "java", feedback: "Correct. toUpperCase() returned a new string that nobody kept; word still points at the immutable original." },
        { value: "upper", label: "JAVA", feedback: "That would print only if the result were assigned: word = word.toUpperCase();" },
        { value: "error", label: "A compile error", feedback: "Calling a method and discarding its result is legal Java — it just has no visible effect here." },
        { value: "both", label: "java then JAVA on two lines", feedback: "There is only one println, and the discarded uppercase string never reaches it." }
      ],
      correct: "lower",
      explanation: "The returned \"JAVA\" was discarded, so word — still referencing the original immutable string — prints java."
    })
  ],
  commonMistakes: [
    { mistake: "Discarding a String method's result (word.toUpperCase();)", fix: "Assign or print the returned string: word = word.toUpperCase();" },
    { mistake: "Comparing content with == instead of equals", fix: "Use word.equals(\"java\") for content; == tests reference identity." },
    { mistake: "title.length without parentheses", fix: "length() is a method call: title.length() returns the count." },
    { mistake: "Expecting trim() to modify the variable in place", fix: "Store the copy: String trimmed = code.trim();" }
  ],
  summary: [
    "Strings are immutable; transforming methods return new Strings.",
    "Use length(), case conversion, trim(), contains(), startsWith() and endsWith().",
    "Compare content with equals(), not ==.",
    "Always assign or print a String method's returned value."
  ]
};