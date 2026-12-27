// Java Intermediate - Module 4, Lesson 3: Small Test Habits
// Java 21 (LTS); code activities are deterministic and require no stdin.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Small Test Habits",
  minutes: 28,
  objectives: [
    "Test a small method's normal case, boundary case and invalid-input behavior.",
    "Keep test setup, action and assertion focused on one behavior.",
    "Use deterministic assertions and failure messages rather than trusting visual inspection."
  ],
  prerequisites: [
    "Module 1: methods, classes and exceptions.",
    "Module 2: try/catch and checked vs unchecked behavior."
  ],
  steps: [
read("read-1", "Test one behavior at a time", "A useful test has setup, action and assertion. Keep each case small enough that a failure points to one behavior. Test the result directly; a test that only prints a value is a demo, not a check."),
read("read-2", "Cover normal and edge behavior", "For a method that calculates remaining capacity, test a typical reservation, exactly-full boundary, and a negative input. Boundaries often reveal off-by-one errors. Invalid input should produce the documented exception rather than an accidental result."),
read("read-3", "Make failures visible and repeatable", "Assertions should state what was expected and actual. Java's `assert` keyword is disabled unless enabled with `-ea`, so a tiny training harness can use an explicit check that throws `AssertionError`. Avoid time, network, random values and stdin in small deterministic tests."),
  code(
    "guided-3",
    "Check a capacity method",
    {
      "prompt": "Write a check helper and test remaining(30, 12) equals 18 and remaining(30, 30) equals 0. Print `PASS normal` and `PASS full` only after each assertion succeeds.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "public class TestHabits {\n    static int remaining(int capacity, int registered) { return capacity - registered; }\n    static void check(String label, int expected, int actual) {\n        // TODO: throw AssertionError when expected != actual.\n    }\n    public static void main(String[] args) {\n        check(\"normal\", 18, remaining(30, 12));\n        System.out.println(\"PASS normal\");\n        check(\"full\", 0, remaining(30, 30));\n        System.out.println(\"PASS full\");\n    }\n}",
      "expectedOutput": "PASS normal\nPASS full",
      "expectedBehaviour": "PASS normal\nPASS full",
      "hints": [
        "Compare expected and actual values in check.",
        "Throw AssertionError on a mismatch.",
        "Print PASS only after the check returns."
      ],
      "solution": {
        "code": "public class TestHabits {\n    static int remaining(int capacity, int registered) { return capacity - registered; }\n    static void check(String label, int expected, int actual) {\n        if (expected != actual) throw new AssertionError(label + \" expected=\" + expected + \" actual=\" + actual);\n    }\n    public static void main(String[] args) {\n        check(\"normal\", 18, remaining(30, 12));\n        System.out.println(\"PASS normal\");\n        check(\"full\", 0, remaining(30, 30));\n        System.out.println(\"PASS full\");\n    }\n}",
        "explanation": "Each assertion checks one behavior, and PASS is printed only after the check completes."
      },
      "support": {
        "simpler": "A test fails loudly by throwing when expected and actual differ.",
        "example": "if (expected != actual) throw new AssertionError(...);",
        "steps": "1. Implement check. 2. Run normal case. 3. Run boundary case."
      },
      "check": {
        "exactOutput": "PASS normal\nPASS full",
        "sourceRequires": [
          {
            "pattern": new RegExp("static void check"),
            "message": "Solution must include static void check."
          },
          {
            "pattern": new RegExp("throw new AssertionError"),
            "message": "Solution must include throw new AssertionError."
          },
          {
            "pattern": new RegExp("remaining\\(30, 12\\)"),
            "message": "Solution must include remaining(30, 12)."
          },
          {
            "pattern": new RegExp("remaining\\(30, 30\\)"),
            "message": "Solution must include remaining(30, 30)."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 2,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nPASS normal\nPASS full"
      },
      "explanation": "Each assertion checks one behavior, and PASS is printed only after the check completes."
    }
  ),
  code(
    "independent-3",
    "Test invalid attendee counts",
    {
      "prompt": "Implement attendeeCount that rejects negative input with IllegalArgumentException. Verify input 4 returns 4 and -1 throws; print `PASS count` then `PASS invalid`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "public class InputTests {\n    static int attendeeCount(int count) {\n        // TODO: reject a negative count; otherwise return it.\n        return count;\n    }\n    public static void main(String[] args) {\n        if (attendeeCount(4) != 4) throw new AssertionError(\"count\");\n        System.out.println(\"PASS count\");\n        boolean threw = false;\n        try { attendeeCount(-1); } catch (IllegalArgumentException e) { threw = true; }\n        if (!threw) throw new AssertionError(\"negative count accepted\");\n        System.out.println(\"PASS invalid\");\n    }\n}",
      "expectedOutput": "PASS count\nPASS invalid",
      "expectedBehaviour": "PASS count\nPASS invalid",
      "hints": [
        "Check invalid input before returning it.",
        "A negative count should throw the documented exception.",
        "A test for the exception must fail if no exception occurs."
      ],
      "solution": {
        "code": "public class InputTests {\n    static int attendeeCount(int count) {\n        if (count < 0) throw new IllegalArgumentException(\"count must be non-negative\");\n        return count;\n    }\n    public static void main(String[] args) {\n        if (attendeeCount(4) != 4) throw new AssertionError(\"count\");\n        System.out.println(\"PASS count\");\n        boolean threw = false;\n        try { attendeeCount(-1); } catch (IllegalArgumentException e) { threw = true; }\n        if (!threw) throw new AssertionError(\"negative count accepted\");\n        System.out.println(\"PASS invalid\");\n    }\n}",
        "explanation": "The test verifies both accepted input and the invalid-input contract; it cannot pass silently when the exception is missing."
      },
      "support": {
        "simpler": "A negative test passes only when the expected exception is observed.",
        "example": "if (!threw) throw new AssertionError(\"negative count accepted\");",
        "steps": "1. Add guard. 2. Verify valid value. 3. Verify exception and print PASS."
      },
      "check": {
        "exactOutput": "PASS count\nPASS invalid",
        "sourceRequires": [
          {
            "pattern": new RegExp("static int attendeeCount"),
            "message": "Solution must include static int attendeeCount."
          },
          {
            "pattern": new RegExp("IllegalArgumentException"),
            "message": "Solution must include IllegalArgumentException."
          },
          {
            "pattern": new RegExp("try \\{"),
            "message": "Solution must include try {."
          },
          {
            "pattern": new RegExp("catch \\(IllegalArgumentException"),
            "message": "Solution must include catch (IllegalArgumentException."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 2,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nPASS count\nPASS invalid"
      },
      "explanation": "The test verifies both accepted input and the invalid-input contract; it cannot pass silently when the exception is missing."
    }
  ),
  debug(
    "debug-3",
    "The test prints PASS before checking",
    {
      "prompt": "The test reports PASS even when the expected and actual values differ because output happens before validation. Move the assertion before PASS; correct result is `PASS capacity`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "public class TestOrderBug {\n    static int remaining(int capacity, int registered) { return capacity - registered; }\n    public static void main(String[] args) {\n        int expected = 20;\n        int actual = remaining(30, 5);\n        System.out.println(\"PASS capacity\"); // BUG: unconditional success before check.\n        if (expected != actual) throw new AssertionError(\"capacity mismatch\");\n    }\n}",
      "expectedOutput": "PASS capacity",
      "expectedBehaviour": "PASS capacity",
      "hints": [
        "The expected value for 30 - 5 is 25.",
        "A passing label belongs after the assertion.",
        "If the values differ, throw before printing success."
      ],
      "solution": {
        "code": "public class TestOrderBug {\n    static int remaining(int capacity, int registered) { return capacity - registered; }\n    public static void main(String[] args) {\n        int expected = 25;\n        int actual = remaining(30, 5);\n        if (expected != actual) throw new AssertionError(\"capacity mismatch\");\n        System.out.println(\"PASS capacity\");\n    }\n}",
        "explanation": "The starter has both a wrong expected value and an unconditional PASS printed before checking it; fixing both restores a truthful test."
      },
      "support": {
        "simpler": "Validate first; report success only if the assertion returns.",
        "example": "if (expected != actual) throw new AssertionError(...);",
        "steps": "1. Correct expected value. 2. Move the assertion before output. 3. Run."
      },
      "check": {
        "exactOutput": "PASS capacity",
        "sourceRequires": [
          {
            "pattern": new RegExp("if \\(expected != actual\\)"),
            "message": "Solution must include if (expected != actual)."
          },
          {
            "pattern": new RegExp("throw new AssertionError"),
            "message": "Solution must include throw new AssertionError."
          },
          {
            "pattern": new RegExp("System\\.out\\.println\\(\"PASS capacity\"\\)"),
            "message": "Solution must include System.out.println(\"PASS capacity\")."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 1,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nPASS capacity"
      },
      "explanation": "The starter has both a wrong expected value and an unconditional PASS printed before checking it; fixing both restores a truthful test."
    }
  ),
  summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Printing expected output without asserting it: Compare expected and actual and fail loudly on mismatch.\n\n- Testing only the typical case: Include boundary and invalid-input cases where relevant.\n\n- Printing PASS before checking: Assert first and report success only after it passes.\n\n- Using random or external input in tiny tests: Keep inputs fixed so a failure is repeatable.\n\n**Summary**\n\n- Test one behavior with focused setup, action and assertion.\n- Include normal, boundary and invalid cases appropriate to the method contract.\n- Make test failures loud and deterministic; report PASS only after checks succeed."),
  choice("review", "Lesson review", {
      prompt: "Why should a test print PASS only after its assertion?",
      options: [
        { value: "truth", label: "A failing assertion must stop the test before it reports success.", feedback: "Correct - this choice matches the contract and requirements." },
        { value: "speed", label: "Printing earlier makes methods run faster.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "style", label: "Assertions are optional if the expected value is printed.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "random", label: "A test should choose a new expected value each run.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." }
      ],
      correct: "truth",
      explanation: "The success message is meaningful only if validation has already succeeded."
    })
  ],
  commonMistakes: [
    { mistake: "Printing expected output without asserting it", fix: "Compare expected and actual and fail loudly on mismatch." },
    { mistake: "Testing only the typical case", fix: "Include boundary and invalid-input cases where relevant." },
    { mistake: "Printing PASS before checking", fix: "Assert first and report success only after it passes." },
    { mistake: "Using random or external input in tiny tests", fix: "Keep inputs fixed so a failure is repeatable." }
  ],
  summary: [
    "Test one behavior with focused setup, action and assertion.",
    "Include normal, boundary and invalid cases appropriate to the method contract.",
    "Make test failures loud and deterministic; report PASS only after checks succeed."
  ]
};
