// Java Basic - Module 4, Lesson 1: Program Design
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Program Design",
  minutes: 25,
  objectives: [
    "Split one long main into small named methods, each with one job.",
    "Pass data into helper methods as parameters and receive results as return values.",
    "Keep computation methods free of printing; let main (or the caller) print.",
    "Spot a helper that silently assumes a fixed input size instead of using its parameter."
  ],
  prerequisites: [
    "Java Basic Module 1 Lesson 6: Methods (parameters and returns).",
    "Java Basic Module 3 Lessons 1-2: Arrays and ArrayList passed between methods."
  ],
  steps: [
    read("hook", "One long main is where bugs hide", `
A \`main\` that declares arrays, loops, totals, compares and prints all in one block works — until something is wrong, and then you must read fifty lines to find which job broke. **Program design** is the habit of giving each job its own named method:

\`\`\`java
static int totalOf(int[] scores) {
    int total = 0;
    for (int score : scores) {
        total += score;
    }
    return total;
}
\`\`\`

The method name says the job (\`totalOf\`), the parameter says what it needs (\`scores\`), and the return type says what it hands back (\`int\`). \`main\` becomes a short conductor: call helpers, print their answers.
`),
    read("pattern", "Parameters in, answers out, printing at the edge", `
Three design rules keep helpers reusable and testable:

- **Data in as parameters.** A helper receives the array/list it works on; it never reaches into \`main\`'s variables directly. That is what lets the same \`totalOf\` serve any score set.
- **Results out as returns.** The helper returns the computed value. It does not print — printing is the caller's job, so the same helper can feed a report, a test, or another calculation.
- **One job per method.** \`totalOf\`, \`countAtLeast\`, \`describe\` — each name is a promise the body keeps. If you cannot name a method without "and", split it.

Classes (Module 2) group related fields with their methods — a \`Book\` owns its title/author/availability behaviour. Static helpers in one class are the same idea at smaller scale, and the final project combines both.
`),
    read("apply", "Design the seams before the code", `
Before writing a program, list its jobs and turn each into a method signature:

| Job | Method | Returns |
|---|---|---|
| Sum a set of scores | \`totalOf(int[] scores)\` | \`int\` |
| Count scores at/above a mark | \`countAtLeast(int[] scores, int mark)\` | \`int\` |
| Build one report line | \`describe(String name, int score)\` | \`String\` |
| Decide pass/fail | \`isPass(int score)\` | \`boolean\` |

Two traps this lesson tests. First, **printing inside a helper**: it makes the helper untestable and unreusable — return the String, let the caller print. Second, **hard-coded assumptions inside a helper**, like dividing a total by a literal \`2\` because today's array has two elements: the helper must use its parameter (\`scores.length\`, \`list.size()\`) so it stays correct for tomorrow's data. The debug step is exactly that trap.
`),
    code("guided-extract-helpers", "Guided practice: fill in the two helpers", {
      prompt: "Complete totalOf and countAtLeast so main prints Total: 247 and At least 80: 2 for scores {82, 91, 74} with mark 80.",
      instructions: [
        "totalOf returns the sum of every element of its scores parameter.",
        "countAtLeast returns how many elements are >= its mark parameter.",
        "Leave main unchanged — it already calls both helpers and prints their results."
      ],
      starterCode: `public class DesignDemo {
    public static void main(String[] args) {
        int[] scores = {82, 91, 74};
        System.out.println("Total: " + totalOf(scores));
        System.out.println("At least 80: " + countAtLeast(scores, 80));
    }

    static int totalOf(int[] scores) {
        // TODO: loop over scores, add each element, return the sum.
        return 0;
    }

    static int countAtLeast(int[] scores, int mark) {
        // TODO: count the elements that are >= mark, return the count.
        return 0;
    }
}`,
      expectedOutput: "Total: 247\nAt least 80: 2",
      expectedBehaviour: "Both helpers compute from their parameters; main prints the two returned values.",
      hints: [
        "totalOf: int total = 0; then for (int score : scores) { total += score; } return total;",
        "countAtLeast: an int count = 0; incremented when score >= mark.",
        "Neither helper prints — main's println calls already handle output."
      ],
      solution: {
        code: `public class DesignDemo {
    public static void main(String[] args) {
        int[] scores = {82, 91, 74};
        System.out.println("Total: " + totalOf(scores));
        System.out.println("At least 80: " + countAtLeast(scores, 80));
    }

    static int totalOf(int[] scores) {
        int total = 0;
        for (int score : scores) {
            total += score;
        }
        return total;
    }

    static int countAtLeast(int[] scores, int mark) {
        int count = 0;
        for (int score : scores) {
            if (score >= mark) {
                count++;
            }
        }
        return count;
    }
}`,
        explanation: "Each helper loops over its parameter, computes one value, and returns it. main stays two lines because the jobs live in named methods that can be reused and tested separately."
      },
      support: {
        simpler: "totalOf sums; countAtLeast counts matches. Two loops, two returns, no printing inside.",
        example: `static int totalOf(int[] scores) {
    int total = 0;
    for (int score : scores) {
        total += score;
    }
    return total;
}`,
        steps: "1. Fill totalOf with a sum loop and return.\n2. Fill countAtLeast with a conditional count.\n3. Run main unchanged."
      },
      check: {
        exactOutput: "Total: 247\nAt least 80: 2",
        sourceRequires: [
          { pattern: /static\s+int\s+totalOf/, message: "Keep totalOf returning int." },
          { pattern: /score\s*>=\s*mark/, message: "Count elements at or above the mark parameter." },
          { pattern: /return\s+total/, message: "Return the accumulated total from totalOf." }
        ],
        sourceForbids: [],
        failure: "Two lines are expected: Total: 247 then At least 80: 2."
      },
      explanation: "Parameters make the helpers work for any array; returns keep printing in main where it belongs."
    }),
    code("independent-describe-method", "Independent practice: build report lines with a helper", {
      prompt: "Complete describe(name, score) to return \"Ana: 82 (Pass)\" style lines, so main prints Ana: 82 (Pass) and Ben: 54 (Fail).",
      instructions: [
        "describe builds and returns one String; it must not print.",
        "Append \" (Pass)\" when score >= 60, otherwise \" (Fail)\" — build the suffix with if/else or a ternary.",
        "Leave main unchanged: it loops names/scores and prints describe(...) for each."
      ],
      starterCode: `public class DesignDemo {
    public static void main(String[] args) {
        String[] names = {"Ana", "Ben"};
        int[] scores = {82, 54};
        for (int i = 0; i < names.length; i++) {
            System.out.println(describe(names[i], scores[i]));
        }
    }

    static String describe(String name, int score) {
        // TODO: return name + ": " + score + a Pass/Fail suffix
        //       based on score >= 60.
        return "";
    }
}`,
      expectedOutput: "Ana: 82 (Pass)\nBen: 54 (Fail)",
      expectedBehaviour: "describe formats each student from its parameters; main prints both returned lines.",
      hints: [
        "String verdict = score >= 60 ? \" (Pass)\" : \" (Fail)\"; picks the suffix by the score parameter.",
        "return name + \": \" + score + verdict; assembles the whole line from parameters.",
        "The method returns text — printing happens in main's loop, not inside describe."
      ],
      solution: {
        code: `public class DesignDemo {
    public static void main(String[] args) {
        String[] names = {"Ana", "Ben"};
        int[] scores = {82, 54};
        for (int i = 0; i < names.length; i++) {
            System.out.println(describe(names[i], scores[i]));
        }
    }

    static String describe(String name, int score) {
        String verdict = score >= 60 ? " (Pass)" : " (Fail)";
        return name + ": " + score + verdict;
    }
}`,
        explanation: "describe takes the two facts it needs as parameters, chooses the verdict from the score, and returns the finished line. main owns printing, so describe can be reused anywhere a report line is needed."
      },
      support: {
        simpler: "One method, one formatted line: name, colon, score, verdict — all from parameters.",
        example: `static String describe(String name, int score) {
    String verdict = score >= 60 ? " (Pass)" : " (Fail)";
    return name + ": " + score + verdict;
}`,
        steps: "1. Choose the verdict suffix from score >= 60.\n2. Return name + \": \" + score + verdict.\n3. Leave main's printing loop alone."
      },
      check: {
        exactOutput: "Ana: 82 (Pass)\nBen: 54 (Fail)",
        sourceRequires: [
          { pattern: /static\s+String\s+describe/, message: "describe returns a String." },
          { pattern: /score\s*>=\s*60/, message: "Decide Pass/Fail from score >= 60." },
          { pattern: /return\s+name/, message: "Build and return the line from the name parameter." }
        ],
        sourceForbids: [],
        failure: "Two lines are expected: Ana: 82 (Pass) then Ben: 54 (Fail)."
      },
      explanation: "Returning a formatted String keeps formatting testable and printing in one place — main."
    }),
    debug("debug-hardcoded-divisor", "Debug: the average assumes two scores", {
      prompt: "averageOf should return the mean of whatever array it is given. For {80, 90, 100} it prints Average: 135.0 instead of Average: 90.0. The total is computed correctly — find what else the helper assumes.",
      instructions: [
        "Check totalOf's loop against 80 + 90 + 100 = 270, then follow the division.",
        "Ask what the literal in the return statement claims about the array — is it true for three elements?",
        "Divide by the parameter's own size (scores.length) instead of a typed constant."
      ],
      starterCode: `public class DesignDemo {
    public static void main(String[] args) {
        int[] scores = {80, 90, 100};
        System.out.println("Average: " + averageOf(scores));
    }

    static double averageOf(int[] scores) {
        int total = 0;
        for (int score : scores) {
            total += score;
        }
        return (double) total / 2;
    }
}`,
      expectedOutput: "Average: 90.0",
      expectedBehaviour: "The total is divided by the actual element count, giving the true mean 90.0.",
      hints: [
        "270 / 2 = 135.0 — the printed value. The total is right; the divisor is the lie.",
        "The array has 3 elements, not 2: the helper hard-coded an assumption about its caller.",
        "return (double) total / scores.length; uses the parameter the helper was given."
      ],
      solution: {
        code: `public class DesignDemo {
    public static void main(String[] args) {
        int[] scores = {80, 90, 100};
        System.out.println("Average: " + averageOf(scores));
    }

    static double averageOf(int[] scores) {
        int total = 0;
        for (int score : scores) {
            total += score;
        }
        return (double) total / scores.length;
    }
}`,
        explanation: "The loop summed correctly to 270, but dividing by the literal 2 assumed a two-element array. Dividing by scores.length makes the helper correct for the parameter it actually receives: 270 / 3 = 90.0."
      },
      support: {
        simpler: "A helper must describe its parameter, not the first caller that used it.",
        steps: "1. Verify the total (270) is correct.\n2. Spot the literal 2 in the return.\n3. Replace it with scores.length."
      },
      check: {
        exactOutput: "Average: 90.0",
        sourceRequires: [
          { pattern: /\/\s*scores\.length/, message: "Divide by scores.length, the parameter's real size." },
          { pattern: /return\s+\(double\)\s*total/, message: "Return the total as a double divided by the count." }
        ],
        sourceForbids: [
          { pattern: /\/\s*2\s*;/, message: "Remove the hard-coded divisor 2." }
        ],
        failure: "One line is expected: Average: 90.0 — divide by scores.length, not a literal."
      },
      explanation: "Hard-coded sizes inside helpers are silent assumptions about callers. Using the parameter (scores.length) removes the assumption."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Printing inside a computation helper, so the value cannot be reused or tested.
- Helpers that reach for \`main\`'s variables instead of taking parameters.
- Hard-coding today's data size inside a helper (\`/ 2\` for a two-element array).
- One method named with "and" (\`printTotalAndAverage\`) doing two jobs — split it.
- Returning nothing from a helper that computed a value the caller needed (\`void\` where a return was required).

**Summary**

- Give each job a named method: parameters in, one answer out as a return value.
- Keep computation print-free; the caller decides how results are shown.
- Classes group fields with the methods that operate on them (\`Book\` in the final project); static helpers are the same discipline at smaller scale.
- A helper must work from its parameters — \`scores.length\`, \`list.size()\` — never from assumed caller data.
`),
    choice("review", "Lesson review", {
      prompt: "Which decomposition best follows one-job-per-method for reporting class scores?",
      options: [
        { value: "helpers-return", label: "totalOf(scores) and countAtLeast(scores, 80) return ints; main prints them", feedback: "Correct. Each helper does one computation and returns it; main owns printing." },
        { value: "print-inside", label: "totalOf(scores) prints the total itself and returns void", feedback: "Printing inside makes the helper useless for tests or other callers that need the value." },
        { value: "one-big", label: "One reportAll() method loops, totals, counts and prints everything", feedback: "That is the long-main problem renamed: four jobs, one method, bugs hidden across all of them." },
        { value: "global", label: "Helpers read a static scores field instead of taking parameters", feedback: "Hidden shared state breaks reusability — a helper should receive its data as parameters." }
      ],
      correct: "helpers-return",
      explanation: "Small helpers that take parameters and return answers compose in main and can each be tested alone."
    })
  ],
  commonMistakes: [
    { mistake: "Printing inside computation helpers", fix: "Return the value; let main/the caller print." },
    { mistake: "Helper assuming a fixed size (literal divisor/count)", fix: "Use the parameter: scores.length or list.size()." },
    { mistake: "Multi-job methods (totalAndPrintAndSave)", fix: "One named job per method; compose them in main." },
    { mistake: "Helpers reading main's locals instead of parameters", fix: "Pass every needed value in as a parameter." }
  ],
  summary: [
    "Name each job as a method: parameters in, single result returned.",
    "Keep helpers free of printing; callers own output.",
    "Use parameters (length/size) instead of hard-coded assumptions about caller data.",
    "Classes extend the same idea: fields plus the methods that work on them."
  ]
};