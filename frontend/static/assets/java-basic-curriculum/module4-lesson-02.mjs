// Java Basic - Module 4, Lesson 2: Testing Basics
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Testing Basics",
  minutes: 25,
  objectives: [
    "Explain what a unit test checks: one call, one known input, one expected result.",
    "Write a tiny check helper that prints PASS or FAIL per expectation.",
    "Choose boundary cases worth testing: empty, ordinary and tricky inputs.",
    "Diagnose a test suite that can never fail."
  ],
  prerequisites: [
    "Java Basic Module 1 Lesson 6: Methods with parameters and return values.",
    "Java Basic Module 2 Lesson 3: Encapsulation - methods keep their promises."
  ],
  steps: [
    read("hook", "A test is a promise you can re-check", `
Every method you write is a promise: this input produces that output. A **unit test** is the smallest program that re-checks the promise - it calls the method with a known input and compares the result with the expected answer.

Java's professional ecosystem automates exactly this with JUnit: build tools run hundreds of checks and report them green or red. The idea underneath every framework is the same one you can build by hand:

- **one call**, with input you chose,
- **one comparison**, against the answer you expected,
- **one boolean** that says kept or broken.

This lesson builds the smallest honest suite by hand so the idea is visible, and points at \`assert\` and JUnit as the industrial versions of the same pattern.
`),
    read("pattern", "Arrange, act, assert - and a tiny check helper", `
A unit test has three beats: **arrange** (build the input), **act** (call the method), **assert** (compare with the expected value). Real projects write the assert with JUnit's \`assertEquals\` or the built-in \`assert\` keyword (which needs the \`-ea\` flag and throws \`AssertionError\`). A portable version that runs everywhere is a tiny helper:

\`\`\`java
static void check(String name, boolean ok) {
    if (ok) {
        System.out.println("PASS " + name);
    } else {
        System.out.println("FAIL " + name);
    }
}
\`\`\`

Each test names its case - \`empty\`, \`cat\`, \`queue\` - so a failing line tells you which promise broke. The suite is honest **only because** \`check\` branches on \`ok\`. A checker that prints PASS unconditionally is worse than no checker: it manufactures confidence, and the debug step is exactly that trap.
`),
    read("apply", "Pick cases that earn their keep", `
A good suite tests **boundaries before averages**: the empty string, a word with no vowels, a word with several, mixed upper and lower case. Boundary cases are where off-by-one and case-sensitivity bugs live.

Habits that keep a suite useful:

- **One expectation per check.** A failing line then pinpoints one broken promise.
- **Independent tests.** No shared mutable state; each check builds its own input.
- **Deterministic tests.** No randomness, no clock, no user input - the suite must fail or pass the same way every run.
- **Run them after every change.** A suite you never run is a rumor.

With those habits a ten-method program gets a twenty-line test class that pays for itself the first time it catches a regression before you do.
`),
    code("guided-check-suite", "Guided practice: make the suite honest", {
      prompt: "Implement vowelCount and check so the three tests print PASS empty, PASS cat and PASS queue.",
      instructions: [
        "vowelCount lowercases the text and counts characters found in \"aeiou\".",
        "check prints \"PASS \" + name when ok, \"FAIL \" + name otherwise.",
        "Run main: all three checks must pass."
      ],
      starterCode: `public class TestingBasicsDemo {

    static int vowelCount(String text) {
        // TODO: count the vowels a e i o u (case-insensitive)
        return 0;
    }

    static void check(String name, boolean ok) {
        // TODO: print "PASS " + name when ok, "FAIL " + name otherwise
    }

    public static void main(String[] args) {
        check("empty", vowelCount("") == 0);
        check("cat", vowelCount("cat") == 1);
        check("queue", vowelCount("queue") == 4);
    }
}`,
      expectedOutput: "PASS empty\nPASS cat\nPASS queue",
      hints: [
        "\"aeiou\".indexOf(ch) is at least 0 exactly when ch is a vowel.",
        "check must branch on ok - an if/else over the boolean.",
        "Do not print anything outside the check helper."
      ],
      solution: {
        code: `public class TestingBasicsDemo {

    static int vowelCount(String text) {
        int count = 0;
        for (char ch : text.toLowerCase().toCharArray()) {
            if ("aeiou".indexOf(ch) >= 0) {
                count++;
            }
        }
        return count;
    }

    static void check(String name, boolean ok) {
        if (ok) {
            System.out.println("PASS " + name);
        } else {
            System.out.println("FAIL " + name);
        }
    }

    public static void main(String[] args) {
        check("empty", vowelCount("") == 0);
        check("cat", vowelCount("cat") == 1);
        check("queue", vowelCount("queue") == 4);
    }
}`,
        explanation: "vowelCount lowercases the input so A and a count the same, and check branches on its boolean, so each expectation reports the truth."
      },
      support: {
        simpler: "Write vowelCount first, run it on \"cat\" by printing the count, then build check.",
        example: "if (\"aeiou\".indexOf(ch) >= 0) { count++; }",
        steps: "1. Implement vowelCount.\n2. Implement check with if/else.\n3. Run and compare the three PASS lines."
      },
      check: {
        exactOutput: "PASS empty\nPASS cat\nPASS queue",
        sourceRequires: [
          { pattern: /aeiou/, message: "Inspect vowels with \"aeiou\".indexOf(ch)." },
          { pattern: /if\s*\(ok\)/, message: "check must branch on its boolean." }
        ],
        sourceForbids: [
          { pattern: /return 0;/, message: "Remove the stub return; compute the real count." }
        ],
        failure: "The three checks must print PASS empty, PASS cat and PASS queue - in that order."
      },
      explanation: "Each check is one expectation with a name; the helper makes pass and fail equally visible."
    }),
    code("independent-new-case", "Independent practice: add a boundary case", {
      prompt: "Add one more boundary test to the suite: the mixed-case sentence \"A Cup Of Tea\" has exactly 5 vowels. Keep the existing three checks and make all four lines print PASS.",
      instructions: [
        "Add check(\"mixed\", vowelCount(\"A Cup Of Tea\") == 5); after the queue line.",
        "Do not change vowelCount or check.",
        "Run: four PASS lines, mixed last."
      ],
      starterCode: `public class TestingBasicsDemo {

    static int vowelCount(String text) {
        int count = 0;
        for (char ch : text.toLowerCase().toCharArray()) {
            if ("aeiou".indexOf(ch) >= 0) {
                count++;
            }
        }
        return count;
    }

    static void check(String name, boolean ok) {
        if (ok) {
            System.out.println("PASS " + name);
        } else {
            System.out.println("FAIL " + name);
        }
    }

    public static void main(String[] args) {
        check("empty", vowelCount("") == 0);
        check("cat", vowelCount("cat") == 1);
        check("queue", vowelCount("queue") == 4);
        // TODO: check("mixed", vowelCount("A Cup Of Tea") == ?);
    }
}`,
      expectedOutput: "PASS empty\nPASS cat\nPASS queue\nPASS mixed",
      hints: [
        "Count by hand first: A, u, O, e, a - five vowels once lowercased.",
        "The new check goes last so the output order stays predictable."
      ],
      solution: {
        code: `public class TestingBasicsDemo {

    static int vowelCount(String text) {
        int count = 0;
        for (char ch : text.toLowerCase().toCharArray()) {
            if ("aeiou".indexOf(ch) >= 0) {
                count++;
            }
        }
        return count;
    }

    static void check(String name, boolean ok) {
        if (ok) {
            System.out.println("PASS " + name);
        } else {
            System.out.println("FAIL " + name);
        }
    }

    public static void main(String[] args) {
        check("empty", vowelCount("") == 0);
        check("cat", vowelCount("cat") == 1);
        check("queue", vowelCount("queue") == 4);
        check("mixed", vowelCount("A Cup Of Tea") == 5);
    }
}`,
        explanation: "The sentence is a boundary case for case handling: A and O count only because vowelCount lowercases first, and the new check documents that promise."
      },
      support: {
        simpler: "Write the expectation you believe, run, and let the suite confirm it.",
        example: "check(\"mixed\", vowelCount(\"A Cup Of Tea\") == 5);",
        steps: "1. Add the mixed check with the count you computed.\n2. Run.\n3. All four lines must print PASS."
      },
      check: {
        exactOutput: "PASS empty\nPASS cat\nPASS queue\nPASS mixed",
        sourceRequires: [
          { pattern: /check\("mixed"/, message: "Add the mixed-case check." },
          { pattern: /==\s*5/, message: "The correct expectation for \"A Cup Of Tea\" is 5." }
        ],
        sourceForbids: [
          { pattern: /TODO/, message: "Replace the TODO line with the real check." }
        ],
        failure: "Four PASS lines are expected: empty, cat, queue, mixed."
      },
      explanation: "Adding a case is cheap because the helpers exist; that is the payoff of a testable design."
    }),
    debug("debug-silent-pass", "Fix the suite that never fails", {
      prompt: "This suite prints PASS for everything - even the test whose expectation is deliberately wrong. Fix check so a failing expectation is visible. The last test expects 5 but \"queue\" has 4 vowels; leave that wrong expectation in place so the fixed suite correctly prints FAIL queue.",
      instructions: [
        "Read check: its boolean parameter is never used.",
        "Make check print \"FAIL \" + name when ok is false.",
        "Do not touch the tests or vowelCount - the suite must become honest, not the test."
      ],
      starterCode: `public class TestingBasicsDemo {

    static int vowelCount(String text) {
        int count = 0;
        for (char ch : text.toLowerCase().toCharArray()) {
            if ("aeiou".indexOf(ch) >= 0) {
                count++;
            }
        }
        return count;
    }

    static void check(String name, boolean ok) {
        System.out.println("PASS " + name);   // BUG: ok is never used
    }

    public static void main(String[] args) {
        check("empty", vowelCount("") == 0);
        check("cat", vowelCount("cat") == 1);
        check("queue", vowelCount("queue") == 5);
    }
}`,
      expectedOutput: "PASS empty\nPASS cat\nFAIL queue",
      hints: [
        "An honest checker has two outcomes; this one has one.",
        "if (ok) ... else ... is the whole fix.",
        "After the fix the wrong expectation surfaces as a FAIL line - that is the suite working."
      ],
      solution: {
        code: `public class TestingBasicsDemo {

    static int vowelCount(String text) {
        int count = 0;
        for (char ch : text.toLowerCase().toCharArray()) {
            if ("aeiou".indexOf(ch) >= 0) {
                count++;
            }
        }
        return count;
    }

    static void check(String name, boolean ok) {
        if (ok) {
            System.out.println("PASS " + name);
        } else {
            System.out.println("FAIL " + name);
        }
    }

    public static void main(String[] args) {
        check("empty", vowelCount("") == 0);
        check("cat", vowelCount("cat") == 1);
        check("queue", vowelCount("queue") == 5);
    }
}`,
        explanation: "check now reports both outcomes, so the deliberately wrong expectation (5 instead of 4) appears as FAIL queue instead of hiding behind a guaranteed PASS."
      },
      support: {
        simpler: "A checker that cannot say FAIL cannot test anything.",
        steps: "1. Add the else branch printing FAIL.\n2. Run.\n3. Expect PASS, PASS, FAIL - the FAIL is the fix working."
      },
      check: {
        exactOutput: "PASS empty\nPASS cat\nFAIL queue",
        sourceRequires: [
          { pattern: /if\s*\(ok\)/, message: "check must branch on its boolean." },
          { pattern: /FAIL/, message: "check must be able to print FAIL." }
        ],
        sourceForbids: [],
        failure: "The honest suite prints PASS empty, PASS cat and FAIL queue - the failing line is the point."
      },
      explanation: "A suite earns trust by being able to fail; hiding failures is the worst testing bug."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**
- A checker that always prints PASS - confidence with no evidence.
- Testing only the average case; boundaries are where bugs live.
- Tests that share state, read the clock or roll dice - they fail randomly or never.

**Summary**
- A test re-checks one promise: known input, expected output, one boolean.
- Arrange, act, assert - and name every case.
- A suite that cannot fail is worse than no suite.
`),
    choice("review", "Lesson review", {
      prompt: "What makes a test suite trustworthy?",
      options: [
        { value: "can-fail", label: "A broken expectation produces a visible FAIL.", feedback: "Correct - a suite that cannot fail proves nothing." },
        { value: "always-pass", label: "It prints PASS for every check it runs.", feedback: "That is the exact bug the debug step fixed." },
        { value: "many-tests", label: "It contains more tests than the program has methods.", feedback: "Count is not quality; honest, boundary-focused checks are." }
      ],
      correct: "can-fail",
      explanation: "Trust comes from visible failures: a suite proves something only when a broken expectation cannot hide."
    })
  ],
  commonMistakes: [
    { mistake: "Writing a check that always prints PASS.", fix: "Branch on the boolean and print FAIL too." },
    { mistake: "Testing only typical inputs.", fix: "Cover the empty case and at least one boundary." }
  ],
  summary: [
    "A unit test re-checks one promise with known input and expected output.",
    "A tiny check helper prints PASS or FAIL per named expectation.",
    "Boundary cases catch the bugs averages hide.",
    "A suite that cannot fail is worthless."
  ]
};