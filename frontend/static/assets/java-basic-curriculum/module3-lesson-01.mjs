// Java Basic - Module 3, Lesson 1: Arrays
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Arrays",
  minutes: 25,
  objectives: [
    "Declare and create an array with a fixed length and initial values.",
    "Read and write elements by index, from 0 to length - 1.",
    "Loop over an array using its length property instead of a guessed count.",
    "Explain why index length is out of bounds and how ArrayIndexOutOfBoundsException reports it."
  ],
  prerequisites: [
    "Java Basic Module 1 Lessons 4-5: Making Decisions and Loops.",
    "Java Basic Module 2 Lesson 6: Strings (indexing a sequence you already iterate)."
  ],
  steps: [
    read("hook", "Fixed slots, numbered from zero", `
An array stores several values of the **same type** in fixed, numbered slots:

\`\`\`java
int[] scores = {82, 91, 74};
\`\`\`

- \`scores\` is a reference to the array object, the same idea as an object reference from Module 2.
- Each slot is reached by its **index**: \`scores[0]\` is 82, \`scores[1]\` is 91, \`scores[2]\` is 74.
- Indices start at **0**, not 1. Slot 3 does not exist in a three-element array.

The array's size never changes after creation. \`scores.length\` is 3, and the last valid index is \`scores.length - 1\`, which is 2. That single fact — valid indices run from \`0\` to \`length - 1\` — prevents most array bugs.
`),
    read("pattern", "Creating, filling and looping", `
Two ways to create an array, same result:

\`\`\`java
int[] scores = {82, 91, 74};   // values given now
int[] marks = new int[3];      // three slots, each starts as 0
marks[0] = 65;                 // fill slots by index
\`\`\`

Loops should be bounded by \`length\`, never by a number you typed by hand, so the loop still works when the array changes size:

\`\`\`java
for (int i = 0; i < scores.length; i++) {
    System.out.println(scores[i]);
}
\`\`\`

When you do not need the index, the enhanced for loop reads the values directly: \`for (int score : scores)\`. Reach for the indexed loop when the position matters — printing "Score 1", "Score 2", or writing back into a slot.
`),
    read("apply", "Totals, extremes and the bounds trap", `
Because a loop visits every slot, arrays are natural for totals and extremes:

\`\`\`java
int total = 0;
for (int score : scores) {
    total += score;
}
// start an extreme search from a real element, never from 0 by habit:
int highest = scores[0];
\`\`\`

Starting \`highest\` at \`scores[0]\` matters: if every score were negative, starting at 0 would invent a score that is not in the array.

The bounds trap: \`scores[3]\` on a length-3 array throws **ArrayIndexOutOfBoundsException** and stops the program. The loop condition \`i < scores.length\` can never produce index 3; \`i <= scores.length\` produces it on the final pass. The debug step makes you fix exactly that.
`),
    code("guided-score-total", "Guided practice: print each score and the total", {
      prompt: "Loop over the scores array, print Score 1: 82, Score 2: 91 and Score 3: 74 (numbered from 1 for a human reader), then print Total: 247.",
      instructions: [
        "The scores array is given — do not change it.",
        "Use an indexed loop bounded by scores.length and accumulate a total variable.",
        "Print the position as i + 1 so the reader sees 1, 2, 3 while the index stays 0, 1, 2."
      ],
      starterCode: `public class ArraysDemo {
    public static void main(String[] args) {
        int[] scores = {82, 91, 74};
        // TODO: loop over scores, print each "Score n: value" line,
        //       add each value to a total, then print Total: total.
    }
}`,
      expectedOutput: "Score 1: 82\nScore 2: 91\nScore 3: 74\nTotal: 247",
      expectedBehaviour: "Each score prints with its human number, then the accumulated total prints last.",
      hints: [
        "for (int i = 0; i < scores.length; i++) visits every slot exactly once.",
        "System.out.println(\"Score \" + (i + 1) + \": \" + scores[i]); prints one line.",
        "int total = 0; before the loop, total += scores[i]; inside it, then print Total: after the loop."
      ],
      solution: {
        code: `public class ArraysDemo {
    public static void main(String[] args) {
        int[] scores = {82, 91, 74};
        int total = 0;
        for (int i = 0; i < scores.length; i++) {
            System.out.println("Score " + (i + 1) + ": " + scores[i]);
            total += scores[i];
        }
        System.out.println("Total: " + total);
    }
}`,
        explanation: "The indexed loop reads scores[i] for i from 0 to length - 1, prints the human number i + 1, and accumulates the total along the way."
      },
      support: {
        simpler: "One loop does both jobs: print the element, then add it to the total.",
        example: `for (int i = 0; i < scores.length; i++) {
    System.out.println(scores[i]);
}`,
        steps: "1. Declare int total = 0; before the loop.\n2. Loop with i < scores.length, printing and adding inside.\n3. Print Total: after the loop ends."
      },
      check: {
        exactOutput: "Score 1: 82\nScore 2: 91\nScore 3: 74\nTotal: 247",
        sourceRequires: [
          { pattern: /scores\.length/, message: "Bound the loop by scores.length, not a typed count." },
          { pattern: /scores\[i\]/, message: "Read each element through scores[i]." },
          { pattern: /Total: /, message: "Print the Total: line after the loop." }
        ],
        sourceForbids: [],
        failure: "Four lines are expected: three Score lines, then Total: 247."
      },
      explanation: "length is the array's own size report; looping to length - 1 visits every slot and never steps outside."
    }),
    code("independent-highest-lowest", "Independent practice: highest and lowest reading", {
      prompt: "The temperatures array is given. Print Highest: 30 and Lowest: 18 by scanning the array once.",
      instructions: [
        "Initialise both extremes from temps[0] — you need a second statement to set lowest the same way.",
        "Loop from index 1 (or use an enhanced loop comparing every element) and update each extreme when an element beats it.",
        "Print the two result lines after the loop, highest first."
      ],
      starterCode: `public class ArraysDemo {
    public static void main(String[] args) {
        int[] temps = {18, 24, 21, 30};
        // TODO: find the highest and lowest values in temps,
        //       then print both lines.
    }
}`,
      expectedOutput: "Highest: 30\nLowest: 18",
      expectedBehaviour: "The scan compares every reading against both extremes and reports the real maximum and minimum.",
      hints: [
        "int highest = temps[0]; and int lowest = temps[0]; start both searches from a real element.",
        "Inside the loop: if (temps[i] > highest) { highest = temps[i]; } and the mirror test for lowest.",
        "Print Highest: and Lowest: only after the loop, with the final values."
      ],
      solution: {
        code: `public class ArraysDemo {
    public static void main(String[] args) {
        int[] temps = {18, 24, 21, 30};
        int highest = temps[0];
        int lowest = temps[0];
        for (int i = 1; i < temps.length; i++) {
            if (temps[i] > highest) {
                highest = temps[i];
            }
            if (temps[i] < lowest) {
                lowest = temps[i];
            }
        }
        System.out.println("Highest: " + highest);
        System.out.println("Lowest: " + lowest);
    }
}`,
        explanation: "Both extremes start at temps[0]; every later element replaces an extreme only when it actually beats it, so the results are always values that were really in the array."
      },
      support: {
        simpler: "Walk the array once holding two champions; each reading challenges both.",
        example: `int highest = temps[0];
for (int i = 1; i < temps.length; i++) {
    if (temps[i] > highest) {
        highest = temps[i];
    }
}`,
        steps: "1. Set highest and lowest from temps[0].\n2. Loop from index 1, updating each extreme.\n3. Print Highest: then Lowest:."
      },
      check: {
        exactOutput: "Highest: 30\nLowest: 18",
        sourceRequires: [
          { pattern: /temps\[0\]/, message: "Start the extremes search from temps[0]." },
          { pattern: /Highest: /, message: "Print the Highest: line." },
          { pattern: /Lowest: /, message: "Print the Lowest: line." }
        ],
        sourceForbids: [],
        failure: "Two lines are expected: Highest: 30 then Lowest: 18."
      },
      explanation: "Seeding the search from temps[0] guarantees the reported extremes are elements of the array itself."
    }),
    debug("debug-off-by-one", "Debug: the loop steps one index too far", {
      prompt: "This program should print Total: 247, but it crashes with ArrayIndexOutOfBoundsException: Index 3 out of bounds for length 3. Find the faulty condition and fix it without changing the array.",
      instructions: [
        "Read the crash message: which index was accessed, and how long is the array?",
        "Trace the loop counter on its final pass: what value does i take, and does the condition let it?",
        "Change the condition so the largest i is length - 1, then run."
      ],
      starterCode: `public class ArraysDemo {
    public static void main(String[] args) {
        int[] scores = {82, 91, 74};
        int total = 0;
        for (int i = 0; i <= scores.length; i++) {
            total += scores[i];
        }
        System.out.println("Total: " + total);
    }
}`,
      expectedOutput: "Total: 247",
      expectedBehaviour: "The loop stops at the last valid index, so the total prints and no exception is thrown.",
      hints: [
        "i <= scores.length allows i to reach 3, but valid indices for length 3 are 0, 1, 2.",
        "scores[3] is exactly the index named in the exception message.",
        "The condition should be i < scores.length — less than, not less-than-or-equal."
      ],
      solution: {
        code: `public class ArraysDemo {
    public static void main(String[] args) {
        int[] scores = {82, 91, 74};
        int total = 0;
        for (int i = 0; i < scores.length; i++) {
            total += scores[i];
        }
        System.out.println("Total: " + total);
    }
}`,
        explanation: "The <= let the counter reach 3, one past the last valid index length - 1 = 2, so scores[i] threw ArrayIndexOutOfBoundsException. < keeps every access inside 0..length-1."
      },
      support: {
        simpler: "Valid indices end at length - 1, so the condition must stop the loop at length - 1.",
        steps: "1. Note length 3 means indices 0, 1, 2 only.\n2. See that <= admits i = 3.\n3. Change <= to < and rerun."
      },
      check: {
        exactOutput: "Total: 247",
        sourceRequires: [
          { pattern: /i\s*<\s*scores\.length/, message: "Bound the loop with i < scores.length." },
          { pattern: /Total: /, message: "Print the Total: line." }
        ],
        sourceForbids: [
          { pattern: /i\s*<=\s*scores\.length/, message: "Remove the <= that admits index length." }
        ],
        failure: "The program must print Total: 247 without throwing — the loop condition is i < scores.length."
      },
      explanation: "Off-by-one on the loop bound is the classic array crash: <= reaches index length, which never exists."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Starting indices at 1: \`scores[1]\` is the *second* element (91), never the first.
- Bounding a loop with \`i <= scores.length\`: the final pass reads index \`length\`, which does not exist.
- Typing the size by hand (\`i < 3\`) instead of using \`length\`, so the loop breaks when the array changes.
- Seeding a highest/lowest search at 0 when every value could be on one side of it — seed from \`a[0]\`.
- Forgetting arrays are fixed-size: a fourth score cannot be added to a length-3 array (that is what ArrayList, next lesson, is for).

**Summary**

- An array is a fixed-size, same-type sequence addressed by index, 0 to \`length - 1\`.
- \`int[] a = {1, 2, 3};\` creates and fills; \`new int[3]\` creates zero-filled slots to fill by index.
- Loop with \`i < a.length\`; use the enhanced for loop when the index is not needed.
- Reading \`a[length]\` throws ArrayIndexOutOfBoundsException — the exception message names the index and the length.
`),
    choice("review", "Lesson review", {
      prompt: "For int[] scores = {82, 91, 74}; which index holds the last score?",
      options: [
        { value: "two", label: "2 — scores[scores.length - 1]", feedback: "Correct. Length is 3, indices run 0 to 2, and the last index is length - 1." },
        { value: "three", label: "3 — scores[3]", feedback: "Index 3 does not exist in a length-3 array; accessing it throws ArrayIndexOutOfBoundsException." },
        { value: "one", label: "1 — scores[1] is always the last slot", feedback: "Indices start at 0, so scores[1] is the middle element (91), not the last." },
        { value: "length", label: "scores.length itself", feedback: "length reports the count (3), it is not a valid index. The last index is length - 1." }
      ],
      correct: "two",
      explanation: "Indexing starts at 0, so a length-3 array uses indices 0, 1, 2 — the last one is always length - 1."
    })
  ],
  commonMistakes: [
    { mistake: "Loop bound i <= a.length stepping to index length", fix: "Use i < a.length so the largest index used is length - 1." },
    { mistake: "Assuming indices start at 1", fix: "The first element is at index 0; add 1 only for human-readable numbering." },
    { mistake: "Hard-coding the element count in the loop", fix: "Bound by a.length so the loop survives a different-sized array." },
    { mistake: "Seeding max/min searches at 0", fix: "Seed from a[0] so the result is always an element that exists." }
  ],
  summary: [
    "Arrays are fixed-size sequences; valid indices are 0 to length - 1.",
    "Create with an initializer or new Type[n], then fill/read by index.",
    "Loop with i < a.length; use enhanced for when the index is unused.",
    "Index length throws ArrayIndexOutOfBoundsException naming index and length."
  ]
};