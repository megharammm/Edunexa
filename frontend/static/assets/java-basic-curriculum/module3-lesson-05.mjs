// Java Basic - Module 3, Lesson 5: Module 3 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Module 3 Assessment",
  minutes: 30,
  objectives: [
    "Choose between a fixed array and a growing ArrayList for a given storage job.",
    "Collect validated integers from Scanner input into an ArrayList and summarise them.",
    "Recover from out-of-bounds access with a specific catch instead of crashing.",
    "Predict exact output before running, including which lines a failure skips."
  ],
  prerequisites: [
    "Java Basic Module 3 Lessons 1-4: Arrays, ArrayList, Exceptions and Reading Input.",
    "Java Basic Module 2 Lessons 1-7: classes, Strings and equality."
  ],
  steps: [
    read("hook", "Fixed or growing? Choosing the container", `
Module 3 gave you two ordered containers. Choosing between them is a design question, not a syntax one:

- **Array** (\`int[]\`, \`String[]\`): size fixed at creation, elements accessed by \`a[i]\`, count from \`a.length\`. Right when the count is known up front — a week's temperatures, three exam scores.
- **ArrayList** (\`ArrayList<Integer>\`, \`ArrayList<String>\`): grows with \`add\`, shrinks with \`remove\`, count from \`size()\`, elements via \`get(i)\`. Right when the count is decided by input or by events — validated numbers read from a stream, books added to a catalogue.

The assessment's guided task mixes both ideas deliberately: Scanner tokens arrive in unknown quantity (so: ArrayList), and every token must be validated before it joins the collection (so: \`hasNextInt()\` peeking from Lesson 4).
`),
    read("pattern", "The Module 3 toolkit, combined", `
The four lessons compose into one recipe for "read values safely, store them, report them":

1. **Read with validation** — \`while (scanner.hasNext())\`, peek with \`hasNextInt()\`, consume each token exactly once (take it or skip it).
2. **Store growing data in ArrayList** — \`add\` accepted values; \`size()\` counts them; \`get(i)\` revisits them.
3. **Guard risky operations** — division, parsing and indexing each have a specific unchecked exception and a specific \`catch\`.
4. **Print in a fixed order** — counts and totals first, then elements, so output is exact and checkable line by line.

Printing \`list\` directly also works — \`System.out.println(list)\` shows \`[75, 88, 92]\` — but line-by-line printing via \`get(i)\` makes the position of each value explicit, which is what an assessment checks.
`),
    read("apply", "Predict before you run", `
Assessment code steps are exact-output, so run this mental checklist before executing:

- **Bounds:** every index used is between 0 and count - 1, and loop conditions are \`i < count\`, never \`i <= count\`.
- **Skipped lines:** when an exception is caught, statements after the throwing line inside \`try\` do not run — predict which prints disappear.
- **Shifting indices:** each \`remove\` shifts later elements left; forward removal loops can skip the element that slides into the vacated slot.
- **Tokens consumed:** a validation loop must consume every token exactly once, or it either stalls or double-counts.

If your predicted output differs from the expected output, the difference names the bug: a missing line points at a skipped statement, an extra line at a print outside the guarded region, a wrong total at a token handled twice.
`),
    code("guided-validated-scores", "Guided practice: collect the valid scores", {
      prompt: "Read the hardcoded input \"75 88 bad 92\" with a Scanner, collect only the integers into an ArrayList<Integer>, then print Valid: 3, Total: 255, and each score on its own line.",
      instructions: [
        "Create the ArrayList<Integer> and a total before scanning.",
        "Peek with hasNextInt(): add real integers with nextInt(), skip words with next().",
        "After the loop, print Valid: with list.size(), Total: with the accumulated total, then loop with get(i) to print each score."
      ],
      starterCode: `import java.util.ArrayList;
import java.util.Scanner;

public class AssessmentDemo {
    public static void main(String[] args) {
        String input = "75 88 bad 92";
        // TODO: scan input, collect valid ints into an ArrayList<Integer>,
        //       track the total, then print Valid:, Total: and each score.
    }
}`,
      expectedOutput: "Valid: 3\nTotal: 255\n75\n88\n92",
      expectedBehaviour: "The word token is skipped, the three integers are collected in order, and both summary lines precede the list.",
      hints: [
        "while (scanner.hasNext()) with a hasNextInt() branch consumes every token once.",
        "scoresList.add(scanner.nextInt()) grows the list; accumulate total in the same branch.",
        "Print Valid: + scoresList.size() first — size(), not a hand-typed 3."
      ],
      solution: {
        code: `import java.util.ArrayList;
import java.util.Scanner;

public class AssessmentDemo {
    public static void main(String[] args) {
        String input = "75 88 bad 92";
        Scanner scanner = new Scanner(input);
        ArrayList<Integer> scoresList = new ArrayList<>();
        int total = 0;
        while (scanner.hasNext()) {
            if (scanner.hasNextInt()) {
                int score = scanner.nextInt();
                scoresList.add(score);
                total += score;
            } else {
                scanner.next();
            }
        }
        System.out.println("Valid: " + scoresList.size());
        System.out.println("Total: " + total);
        for (int i = 0; i < scoresList.size(); i++) {
            System.out.println(scoresList.get(i));
        }
        scanner.close();
    }
}`,
        explanation: "Peeking before consuming turns unknown input into a clean collection: valid tokens are added and summed, the bad token is skipped, and size()/get(i) report and revisit the result."
      },
      support: {
        simpler: "Validate-while-reading, then read the finished list back with an indexed loop.",
        example: `if (scanner.hasNextInt()) {
    scoresList.add(scanner.nextInt());
} else {
    scanner.next();
}`,
        steps: "1. Scan with hasNextInt() peek-and-consume.\n2. add() valid ints, total them.\n3. Print Valid:, Total:, then each get(i)."
      },
      check: {
        exactOutput: "Valid: 3\nTotal: 255\n75\n88\n92",
        sourceRequires: [
          { pattern: /new\s+ArrayList<Integer>/, message: "Collect into an ArrayList<Integer>." },
          { pattern: /hasNextInt\(\)/, message: "Validate tokens with hasNextInt()." },
          { pattern: /\.size\(\)/, message: "Report the count with size()." }
        ],
        sourceForbids: [],
        failure: "Five lines are expected: Valid: 3, Total: 255, then 75, 88, 92."
      },
      explanation: "Unknown-count input belongs in an ArrayList, and peek-based validation keeps bad tokens out of it."
    }),
    code("independent-guarded-index", "Independent practice: report a missing mark safely", {
      prompt: "Print Marks: 3 and each mark in {95, 100, 55}, then try to read marks[3] inside a try block and catch ArrayIndexOutOfBoundsException to print No mark at index 3.",
      instructions: [
        "The marks array is given. Print its length with marks.length.",
        "Loop with i < marks.length to print each mark.",
        "After the loop, try printing marks[3]; catch ArrayIndexOutOfBoundsException and print the No mark at index 3 line."
      ],
      starterCode: `public class AssessmentDemo {
    public static void main(String[] args) {
        int[] marks = {95, 100, 55};
        // TODO: print Marks: length, then each mark; then try marks[3]
        //       and catch ArrayIndexOutOfBoundsException to print
        //       No mark at index 3.
    }
}`,
      expectedOutput: "Marks: 3\n95\n100\n55\nNo mark at index 3",
      expectedBehaviour: "All real marks print normally; the impossible fourth mark is reported by the catch instead of crashing.",
      hints: [
        "System.out.println(\"Marks: \" + marks.length); reports the real count.",
        "The guarded access marks[3] belongs inside try — index 3 is one past the last valid index 2.",
        "catch (ArrayIndexOutOfBoundsException e) prints No mark at index 3 and the program ends normally."
      ],
      solution: {
        code: `public class AssessmentDemo {
    public static void main(String[] args) {
        int[] marks = {95, 100, 55};
        System.out.println("Marks: " + marks.length);
        for (int i = 0; i < marks.length; i++) {
            System.out.println(marks[i]);
        }
        try {
            System.out.println(marks[3]);
        } catch (ArrayIndexOutOfBoundsException e) {
            System.out.println("No mark at index 3");
        }
    }
}`,
        explanation: "marks.length (3) and the i < length loop guarantee only valid indices print. The deliberate marks[3] access throws ArrayIndexOutOfBoundsException, which the specific catch converts into the final line instead of a crash."
      },
      support: {
        simpler: "Valid indices in the loop; the one invalid index inside try/catch.",
        example: `try {
    System.out.println(marks[3]);
} catch (ArrayIndexOutOfBoundsException e) {
    System.out.println("No mark at index 3");
}`,
        steps: "1. Print Marks: with marks.length.\n2. Loop i < marks.length printing marks[i].\n3. Guard marks[3] with the specific catch."
      },
      check: {
        exactOutput: "Marks: 3\n95\n100\n55\nNo mark at index 3",
        sourceRequires: [
          { pattern: /marks\.length/, message: "Report and bound by marks.length." },
          { pattern: /catch\s*\(\s*ArrayIndexOutOfBoundsException/, message: "Catch ArrayIndexOutOfBoundsException specifically." },
          { pattern: /No mark at index 3/, message: "Print the guarded-access fallback line." }
        ],
        sourceForbids: [],
        failure: "Five lines are expected: Marks: 3, the three marks, then No mark at index 3."
      },
      explanation: "length-bounded loops handle real elements; a specific catch handles the one access that cannot succeed."
    }),
    debug("debug-forward-removal-skip", "Debug: one removal hides the next target", {
      prompt: "This program should remove Ben and Cara and print Ana then Dan, but Cara survives. The loop looks harmless; trace the indices after the first removal.",
      instructions: [
        "Names start [Ana, Ben, Cara, Dan]. Walk the loop by hand, writing the list after each removal.",
        "After Ben (index 1) is removed, which name slides into index 1 — and which index does the loop visit next?",
        "Walk the loop backwards so removals only affect indices already visited."
      ],
      starterCode: `import java.util.ArrayList;

public class AssessmentDemo {
    public static void main(String[] args) {
        ArrayList<String> names = new ArrayList<>();
        names.add("Ana");
        names.add("Ben");
        names.add("Cara");
        names.add("Dan");

        for (int i = 0; i < names.size(); i++) {
            if (names.get(i).equals("Ben") || names.get(i).equals("Cara")) {
                names.remove(i);
            }
        }

        for (String name : names) {
            System.out.println(name);
        }
    }
}`,
      expectedOutput: "Ana\nDan",
      expectedBehaviour: "Both adjacent targets are removed; only Ana and Dan remain.",
      hints: [
        "Removing Ben at i = 1 shifts Cara into index 1, but the loop increments to i = 2 (Dan) — Cara is never examined.",
        "Backwards from the end, a removal at index i cannot change the lower indices still to visit.",
        "for (int i = names.size() - 1; i >= 0; i--) with the same if condition removes both."
      ],
      solution: {
        code: `import java.util.ArrayList;

public class AssessmentDemo {
    public static void main(String[] args) {
        ArrayList<String> names = new ArrayList<>();
        names.add("Ana");
        names.add("Ben");
        names.add("Cara");
        names.add("Dan");

        for (int i = names.size() - 1; i >= 0; i--) {
            if (names.get(i).equals("Ben") || names.get(i).equals("Cara")) {
                names.remove(i);
            }
        }

        for (String name : names) {
            System.out.println(name);
        }
    }
}`,
        explanation: "Forward removal shifts Cara into the slot the loop just passed, so she is skipped. Walking backwards, Cara (index 2) is removed before Ben (index 1) is reached, and no pending index is disturbed — both targets go."
      },
      support: {
        simpler: "Removal shifts everything left; going backwards, everything pending is to the left and untouched.",
        steps: "1. Trace [Ana, Ben, Cara, Dan] forward: Cara slides past the loop.\n2. Reverse the loop direction: size() - 1 down to 0.\n3. Rerun: Ana, Dan."
      },
      check: {
        exactOutput: "Ana\nDan",
        sourceRequires: [
          { pattern: /\.get\(i\)\.equals\(/, message: "Test elements by value with get(i).equals(...)." },
          { pattern: /names\.remove\(i\)/, message: "Remove by index i in the loop." },
          { pattern: /i--/, message: "Walk the removal loop backwards (i--)."
          }
        ],
        sourceForbids: [],
        failure: "Two lines are expected: Ana then Dan — the removal loop must walk backwards."
      },
      explanation: "Forward removal plus i++ skips the element that shifts into the vacated index; backwards removal visits every original element exactly once."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Choosing an array for input whose count is decided while reading — the fifth valid token has nowhere to go.
- A validation loop that peeks but does not consume, stalling forever on one bad token.
- Guarding an index access with a loop counter but still writing \`i <= length\`.
- Forward-loop removal skipping the element that shifts into the vacated slot.
- Catching \`Exception\` where the specific type (ArrayIndexOutOfBoundsException, NumberFormatException) was expected, masking which guard actually fired.

**Summary**

- Arrays for known counts (\`length\`, \`a[i]\`); ArrayList for counts decided by input (\`size()\`, \`get(i)\`, \`add\`).
- Peek-validate-consume is the safe Scanner pattern for untrusted tokens.
- Specific catches convert predictable failures into defined lines; statements after a throw inside \`try\` are skipped.
- Backwards indexed loops are the safe removal pattern.
- Predict output line by line before running — the diff against expected output locates the bug class.
`),
    choice("review", "Lesson review", {
      prompt: "A program must collect an unknown number of valid integers from input. Which loop condition is safe for visiting every element of int[] marks?",
      options: [
        { value: "lt-length", label: "for (int i = 0; i < marks.length; i++)", feedback: "Correct. i runs 0 to length - 1 — every element exactly once, never out of bounds." },
        { value: "le-length", label: "for (int i = 0; i <= marks.length; i++)", feedback: "On the last pass i equals length, and marks[length] throws ArrayIndexOutOfBoundsException." },
        { value: "lt-lengthminus1", label: "for (int i = 0; i < marks.length - 1; i++)", feedback: "Safe, but it stops one element early and silently skips the last mark." },
        { value: "lt-hundred", label: "for (int i = 0; i < 100; i++)", feedback: "A guessed bound unrelated to the array: it walks off the end unless the array happens to have 100 elements." }
      ],
      correct: "lt-length",
      explanation: "The array's own length is the only bound that is both complete and safe: i < length visits indices 0..length-1."
    })
  ],
  commonMistakes: [
    { mistake: "Array for unknown-count input", fix: "Collect in ArrayList and report with size(); reserve arrays for known counts." },
    { mistake: "Peek without consume stalls the validation loop", fix: "Every token is consumed exactly once: nextInt() to take, next() to skip." },
    { mistake: "Forward removal skips shifted elements", fix: "Remove in a backwards indexed loop." },
    { mistake: "Generic catch hiding the real failure type", fix: "Catch the specific exception the guarded statement throws." }
  ],
  summary: [
    "Choose arrays for fixed counts and ArrayList for input-decided counts.",
    "hasNextInt() peek-and-consume validates Scanner input without crashing.",
    "Length-bounded loops plus specific catches make bounds failures defined, not fatal.",
    "Backwards loops remove by index safely; predict output before running."
  ]
};