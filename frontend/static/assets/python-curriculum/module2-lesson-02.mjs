import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 2,
  sortOrder: 2,
  title: "Decisions with if, elif and else",
  minutes: 26,
  objectives: [
    "Write if, elif and else blocks with correct indentation so exactly one branch runs.",
    "Order conditions from the most specific threshold to the most general so no branch is unreachable.",
    "Trace which branch runs for boundary values such as exactly 90, exactly 60 and just below 60.",
    "Use else for the remaining case and test every branch deliberately."
  ],
  prerequisites: [
    "Module 2 Lesson 1: comparison operators, and, or, not and truthiness.",
    "Module 1 Lesson 6: indented blocks belong to the if statement above them.",
    "Module 1 Lesson 4: print() statements inside an indented block."
  ],
  steps: [
    read("hook", "Programs choose between paths", `
A college declares results in bands: 90 and above is Excellent, 60 and above is Pass, and below 60 means Retry. A courier charges by weight bands: light parcels cost less, medium parcels more, and heavy parcels the most. In both cases the same shape repeats - test the highest band first, then the next, and let everything else fall into a final category.

That shape is exactly what \`if\`, \`elif\` and \`else\` express in Python. You test conditions from the top down, the first True condition wins, and its indented block runs. This lesson makes that structure precise: how to write it, how to order it, and how to test the exact boundary values where mistakes hide.
`),
    read("syntax", "The if / elif / else structure", `
An \`if\` statement tests a condition. If the condition is True, Python runs the indented block under it and skips everything else in the chain. \`elif\` (else-if) adds another test that is checked only when every test above it was False. \`else\` catches whatever remains and needs no condition of its own.

\`\`\`python
score = 82
if score >= 90:
    print("Excellent")
elif score >= 60:
    print("Pass")
else:
    print("Retry")
\`\`\`

Expected output:

\`\`\`output
Pass
\`\`\`

Three rules keep this structure reliable. First, only **one** branch ever runs: Python stops at the first True condition. Second, the block under each heading must be indented consistently - four spaces is the standard. Third, \`else\` takes no condition and no colon exceptions: it always ends with \`else:\` and catches the remaining case.

Without \`elif\`, the same logic would need separate \`if\` statements, and separate \`if\` statements can run several branches at once. The chain guarantees a single outcome, which is what bands and tiers need.
`),
    read("walkthrough", "Walkthrough: tracing boundary values", `
Order matters in a chain. The tests are checked from the top, so the most specific threshold must come first. Watch what happens with four different scores in the program from the previous step:

| score | First test >= 90 | Second test >= 60 | Branch that runs | Output |
| --- | --- | --- | --- | --- |
| 95 | True | not checked | first | Excellent |
| 90 | True | not checked | first | Excellent |
| 60 | False | True | second | Pass |
| 41 | False | False | else | Retry |

Two boundary lessons stand out. A score of exactly 90 is Excellent because \`>= 90\` includes 90. A score of exactly 60 is Pass for the same reason. Now imagine reversing the tests: \`if score >= 60\` first, then \`elif score >= 90\`. A score of 95 would print Pass and the Excellent branch could **never** run, because every score that reaches 90 already passed the first test. Programmers call that an unreachable branch, and testing boundary values (90, 89, 60, 59) is how you catch it before users do.
`),
    choice("check-boundary", "Knowledge check: the boundary value", {
      prompt: "In the grade program (if >= 90 Excellent, elif >= 60 Pass, else Retry), what prints when score is exactly 90?",
      options: [
        { value: "excellent", label: "Excellent", feedback: "Correct. 90 >= 90 is True, so the first branch runs and Excellent prints." },
        { value: "pass", label: "Pass", feedback: "The Pass branch is only reached when the first test fails. Exactly 90 passes the first test, so Excellent prints instead." },
        { value: "retry", label: "Retry", feedback: "Retry is the else branch for scores below 60. A score of 90 satisfies the very first test, so it never reaches else." },
        { value: "both", label: "Excellent and Pass both print", feedback: "An if/elif/else chain runs exactly one branch. Once the first test is True, the later tests are skipped." }
      ],
      correct: "excellent",
      explanation: "90 >= 90 is True. The first True branch wins, so Excellent prints and the remaining tests are not checked."
    }),
    choice("predict-first-true", "Predict: first true branch wins", {
      prompt: "What does this program print when x = 95? if x >= 60: print(\"A\") elif x >= 90: print(\"B\") else: print(\"C\").",
      options: [
        { value: "a", label: "A", feedback: "Correct. The first test is True, so branch A runs and the elif branch is never checked." },
        { value: "b", label: "B", feedback: "Branch B can never run here: any x that is >= 90 is also >= 60, so the first test always wins first." },
        { value: "c", label: "C", feedback: "The else branch runs only when every test above it is False. Here the first test is True at x = 95." },
        { value: "none", label: "Nothing prints", feedback: "The first condition is True, so its indented print() definitely runs and the letter A appears." }
      ],
      correct: "a",
      explanation: "Tests run top-down and stop at the first True. Because x >= 60 comes first, it captures x = 95 and the >= 90 branch is unreachable."
    }),
    code("guided-branch", "Guided coding: choose the grade branch", {
      prompt: "score is 82. Write the full if / elif / else chain so the program prints the grade label: Excellent at 90 or above, Pass at 60 or above, otherwise Retry.",
      instructions: [
        "Test score >= 90 first and print Excellent inside that block.",
        "Test score >= 60 with elif and print Pass inside that block.",
        "Finish with else and print Retry.",
        "Indent each print() one level under its heading."
      ],
      starterCode: "score = 82\n",
      expectedOutput: "Pass",
      expectedBehaviour: "The console shows Pass, because 82 is at least 60 but below 90.",
      check: {
        exactOutput: "Pass",
        sourceRequires: [
          { pattern: /\belif\b/, message: "Use elif for the middle band so exactly one branch runs." },
          { pattern: /\belse\s*:/, message: "End the chain with else: for scores below 60." }
        ],
        failure: "The console should show Pass. Check the order of the tests and the indentation of each block."
      },
      explanation: "82 fails the >= 90 test, passes the >= 60 test, so the elif branch prints Pass and the else branch is skipped.",
      hints: [
        "Start with if and the highest threshold, 90.",
        "The middle band belongs in an elif with threshold 60.",
        "End with else for every score below 60, and indent each print()."
      ],
      solution: {
        code: "score = 82\nif score >= 90:\n    print(\"Excellent\")\nelif score >= 60:\n    print(\"Pass\")\nelse:\n    print(\"Retry\")",
        explanation: "The first True test is >= 60, so the elif branch runs and prints Pass."
      }
    }),
    debug("debug-elif", "Debug: the chain never reaches Pass", {
      prompt: "The program should print Pass for score = 82, but Python reports an error instead. Find the mistake and repair the program.",
      instructions: [
        "Run the starter and read the first line of the error message.",
        "Check how the middle heading of the chain is spelled.",
        "Fix the spelling and run the program again."
      ],
      starterCode: "score = 82\nif score >= 90:\n    print(\"Excellent\")\nelsif score >= 60:\n    print(\"Pass\")\nelse:\n    print(\"Retry\")\n",
      expectedOutput: "Pass",
      expectedBehaviour: "The console shows Pass with no Python error.",
      check: {
        exactOutput: "Pass",
        sourceRequires: [
          { pattern: /\belif\b/, message: "The middle heading must be spelled elif, as one word." }
        ],
        failure: "The console should show Pass. Check the spelling of the middle heading in the chain."
      },
      explanation: "elsif is not a Python keyword. The chain heading must be elif, which attaches the test to the if statement above it.",
      hints: [
        "The first line of the error points near the middle heading.",
        "Python spells this heading with three letters after e: elif.",
        "Change elsif to elif and keep the thresholds unchanged."
      ],
      solution: {
        code: "score = 82\nif score >= 90:\n    print(\"Excellent\")\nelif score >= 60:\n    print(\"Pass\")\nelse:\n    print(\"Retry\")",
        explanation: "With elif spelled correctly, 82 fails the first test, passes the second, and the program prints Pass."
      }
    }),
    code("independent-branch", "Independent practice: dressing advice", {
      prompt: "Write a program with temperature = 18. Use an if / elif / else chain: at 30 or above print Stay hydrated, at 15 or above print Light jacket, otherwise print Warm coat.",
      instructions: [
        "Declare temperature as 18.",
        "Test temperature >= 30 first, then temperature >= 15 with elif.",
        "Use else for colder weather and indent every print()."
      ],
      starterCode: "# Declare the temperature, then build the advice chain\n",
      expectedOutput: "Light jacket",
      expectedBehaviour: "The console shows Light jacket, because 18 is below 30 but at least 15.",
      check: {
        exactOutput: "Light jacket",
        sourceRequires: [
          { pattern: /\belif\b/, message: "Use elif for the middle temperature band." },
          { pattern: /\belse\s*:/, message: "Use else: for temperatures below 15." }
        ],
        failure: "The console should show Light jacket. Check the order of the thresholds: 30 first, then 15."
      },
      explanation: "18 fails the >= 30 test and passes the >= 15 test, so the elif branch prints Light jacket.",
      hints: [
        "The highest threshold (30) belongs in the first if test.",
        "The 15 threshold belongs in the elif test below it.",
        "18 reaches the second branch, so Light jacket is the expected line."
      ],
      solution: {
        code: "temperature = 18\nif temperature >= 30:\n    print(\"Stay hydrated\")\nelif temperature >= 15:\n    print(\"Light jacket\")\nelse:\n    print(\"Warm coat\")",
        explanation: "The chain tests 30 first, then 15. Temperature 18 satisfies the second test, so Light jacket prints."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Boundary values and test order cause most if/elif/else bugs, so test 90, 89, 60 and 59 deliberately."),
    choice("review", "Lesson review", {
      prompt: "In the grade chain (>= 90, >= 60, else), which scores reach the else branch?",
      options: [
        { value: "below60", label: "Scores below 60 only", feedback: "Correct. else runs only when both tests fail, which means the score is below 60." },
        { value: "below90", label: "Scores below 90", feedback: "Scores from 60 to 89 fail the first test but pass the second, so they print Pass instead of reaching else." },
        { value: "exactly60", label: "A score of exactly 60", feedback: "60 >= 60 is True, so the elif branch runs and prints Pass. Exactly 60 never reaches else." },
        { value: "none", label: "No scores reach else", feedback: "else catches every remaining case. Scores below 60 fail both tests, so they do reach else." }
      ],
      correct: "below60",
      explanation: "else has no condition of its own: it runs when all tests above fail. Here that means a score below 60."
    })
  ],
  commonMistakes: [
    { mistake: "Testing the general threshold before the specific one, making a branch unreachable.", fix: "Order tests from the highest threshold down. A score of 95 must meet the >= 90 test before the >= 60 test." },
    { mistake: "Spelling the middle heading elsif or else if.", fix: "Python uses the single keyword elif. else if is two keywords and will be reported as a syntax error." },
    { mistake: "Indenting the else block at the wrong level.", fix: "Every block in the chain indents one level (four spaces) under its heading, at the same level as the other blocks." },
    { mistake: "Testing only the happy path.", fix: "Try the boundary values themselves: 90, 89, 60 and 59. Boundaries are where >= and > behave differently." }
  ],
  summary: [
    "if runs its block when the condition is True; elif adds another test; else catches the rest.",
    "Exactly one branch in the chain runs - the first whose test is True.",
    "Test from the most specific threshold to the most general.",
    ">= includes the boundary value, so exactly 90 is Excellent and exactly 60 is Pass.",
    "Test boundary values (90, 89, 60, 59) to prove each branch works."
  ]
};