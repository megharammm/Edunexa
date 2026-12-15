import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 2,
  sortOrder: 5,
  title: "Module 2 Assessment",
  minutes: 30,
  objectives: [
    "Apply comparisons, if/elif/else chains and both loop types to unseen short programs.",
    "Combine conditions with and, or and not inside decisions that also use loops.",
    "Debug off-by-one range bounds and missing loop updates from the program output.",
    "Meet the readiness standard for the Module 2 project workspace that follows this assessment."
  ],
  prerequisites: [
    "Module 2 Lessons 1 to 4: comparisons, branches, for loops, while loops, break and continue.",
    "Module 1: print(), variables, comments and indentation errors."
  ],
  steps: [
    read("assessment-brief", "How this assessment works", `
This assessment checks whether you can use Module 2 ideas together on programs you have not seen before. There are no new concepts here - only comparisons, branches and loops combined, plus one debugging task.

Work through the steps in order. For each coding task, predict the output before you run it, run the program, and only then check your solution. In the debugging task, use the wrong output as evidence: work out which values the loop actually visited before changing anything.

This is a practice assessment, not a graded exam. The Module 2 project is already available in the course outline, so you can open it at any time - it does not wait for this assessment. The project builds one small program step by step and reuses every idea assessed here, so treat any mistake you make today as a rehearsal for the project.
`),
    read("worked-example", "Worked example: a grade report with a loop", `
Here is a small program that combines a branch with an accumulator loop. Read it slowly and trace each line before looking at the output:

\`\`\`python
score = 72
if score >= 90:
    print("Excellent")
elif score >= 60:
    print("Pass")
else:
    print("Retry")

passed_cells = 0
for cell in range(1, 6):
    if cell % 2 == 0:
        passed_cells += 1
print(passed_cells)
\`\`\`

Expected output:

\`\`\`output
Pass
2
\`\`\`

Walkthrough: 72 fails the >= 90 test and passes >= 60, so Pass prints and the chain ends. The loop then visits 1, 2, 3, 4, 5. The condition \`cell % 2 == 0\` is True only for 2 and 4, so \`passed_cells\` counts up to 2. The final print sits **outside** both blocks (no indentation), so it runs once, after everything else. Notice how reading indentation predicts the order of the two output lines.
`),
    choice("predict-assessment", "Predict: counting with a loop and a condition", {
      prompt: "What does this program print?\n\ncount = 0\nfor n in range(1, 8):\n    if n % 2 == 0:\n        count += 1\nprint(count)",
      options: [
        { value: "3", label: "3", feedback: "Correct. The even values in 1 to 7 are 2, 4 and 6, so count finishes at 3 and prints once." },
        { value: "4", label: "4", feedback: "Four would require counting 8 as well, but range(1, 8) excludes 8. The evens visited are only 2, 4 and 6." },
        { value: "0123", label: "0, 1, 2, 3 on four lines", feedback: "print(count) is outside the loop, so it runs once at the end. Intermediate counts are never printed." },
        { value: "7", label: "7", feedback: "7 is the last loop value, not the count. Only even values increase count, and there are three of them." }
      ],
      correct: "3",
      explanation: "range(1, 8) visits 1 to 7. The even values 2, 4 and 6 each add 1 to count, so the final print shows 3."
    }),
    code("guided-task-a", "Assessment task A: the pass rule", {
      prompt: "score is 58 and attendance is 80. Write the decision chain: print Pass when score is at least 60 AND attendance is at least 75; otherwise if the score alone is at least 60 print Improve attendance; otherwise print Study more.",
      instructions: [
        "Declare score = 58 and attendance = 80.",
        "Combine both tests with and in the first if heading.",
        "Use elif for the score-only test and else for the remaining case."
      ],
      starterCode: "# Declare the two values, then write the three-branch chain\n",
      expectedOutput: "Study more",
      expectedBehaviour: "The console shows Study more, because 58 is below the pass score.",
      check: {
        exactOutput: "Study more",
        sourceRequires: [
          { pattern: /\band\b/, message: "Combine the score and attendance tests with and in the first branch." },
          { pattern: /\belif\b/, message: "Use elif for the score-only case between the and test and else." }
        ],
        failure: "The console should show Study more. Check that the first branch combines both conditions with and."
      },
      explanation: "58 >= 60 is False, so the and branch fails; the elif test also fails, and else prints Study more.",
      hints: [
        "The first heading needs both score >= 60 and attendance >= 75 joined by and.",
        "The elif heading tests the score on its own.",
        "With score 58 both tests fail, so the else line is the expected output."
      ],
      solution: {
        code: "score = 58\nattendance = 80\nif score >= 60 and attendance >= 75:\n    print(\"Pass\")\nelif score >= 60:\n    print(\"Improve attendance\")\nelse:\n    print(\"Study more\")",
        explanation: "The score is below 60, so neither the and branch nor the elif branch runs. else prints Study more."
      }
    }),
    debug("debug-assessment", "Assessment debug: the missing 10", {
      prompt: "The program must print the sum of the whole numbers from 1 to 10 inclusive, but it prints 45. Repair the range call.",
      instructions: [
        "Work out which values the starter loop actually adds: the printed 45 is your evidence.",
        "Remember that the range stop value is excluded from the sequence.",
        "Change the stop so that 10 is included, without touching the accumulator lines."
      ],
      starterCode: "total = 0\nfor value in range(1, 10):\n    total += value\nprint(total)\n",
      expectedOutput: "55",
      expectedBehaviour: "The console shows 55, the sum of 1 to 10.",
      check: {
        exactOutput: "55",
        sourceRequires: [
          { pattern: /range\s*\(\s*1\s*,\s*11\s*\)/, message: "Use range(1, 11) so the excluded stop still includes the value 10." }
        ],
        failure: "The console should show 55. The starter stops before 10, so the range stop must move one higher."
      },
      explanation: "range(1, 10) adds 1 to 9, totalling 45. range(1, 11) also visits 10, giving the required total of 55.",
      hints: [
        "1 + 2 + ... + 9 is 45, exactly what the starter prints, so 10 was never visited.",
        "The stop value is excluded: to include 10, the stop must be 11.",
        "Leave total = 0 and total += value exactly as they are."
      ],
      solution: {
        code: "total = 0\nfor value in range(1, 11):\n    total += value\nprint(total)",
        explanation: "range(1, 11) yields 1 to 10 inclusive. The accumulator finishes at 55, which prints after the loop."
      }
    }),
    code("independent-task-b", "Assessment task B: sum the even numbers", {
      prompt: "Use a for loop over 1 to 10 with continue to skip odd numbers. Accumulate the even values and print the total after the loop.",
      instructions: [
        "Start total at 0 before a for loop over range(1, 11).",
        "Inside the loop, continue whenever value % 2 == 1.",
        "Add the remaining (even) values to total and print total after the loop."
      ],
      starterCode: "# Accumulate the even numbers from 1 to 10\n",
      expectedOutput: "30",
      expectedBehaviour: "The console shows 30, which is 2 + 4 + 6 + 8 + 10.",
      check: {
        exactOutput: "30",
        sourceRequires: [
          { pattern: /\bcontinue\b/, message: "Use continue to skip the odd values inside the loop." },
          { pattern: /\bfor\s+\w+\s+in\s+range\s*\(/, message: "Use a for loop over range(1, 11) to visit 1 to 10." }
        ],
        failure: "The console should show 30. Check the range bounds and that odd values are skipped with continue."
      },
      explanation: "Odd values continue past the accumulator line. The evens 2, 4, 6, 8 and 10 sum to 30.",
      hints: [
        "range(1, 11) visits every number from 1 to 10 inclusive.",
        "value % 2 == 1 identifies the odd values to skip with continue.",
        "Only even values reach total += value, and total prints after the loop."
      ],
      solution: {
        code: "total = 0\nfor value in range(1, 11):\n    if value % 2 == 1:\n        continue\n    total += value\nprint(total)",
        explanation: "Odd values are skipped by continue. The even values 2, 4, 6, 8 and 10 accumulate to 30."
      }
    }),
    summary("recap", "Common mistakes and module summary", "Review the mistakes below before the final check and the project. If any item still feels shaky, revisit that lesson now - the project assumes all of Module 2 together."),
    choice("review", "Module 2 review: choosing the right tool", {
      prompt: "A program must add up every even number from 1 to 500. Which structure fits this job most directly?",
      options: [
        { value: "forloop", label: "A for loop over range(1, 501) with an even test inside", feedback: "Correct. The bounds are known in advance, so for over range fits, with % 2 selecting the even values." },
        { value: "whiletrue", label: "A while True loop with no break", feedback: "while True without a break never ends. A known range of values does not need an unbounded loop at all." },
        { value: "singleif", label: "A single if statement", feedback: "An if runs once. Adding 250 even numbers requires repetition, which is the loop's job." },
        { value: "printmany", label: "500 handwritten print() statements", feedback: "Handwritten repetition invites errors and cannot accumulate a total. A loop describes the work once." }
      ],
      correct: "forloop",
      explanation: "Known bounds (1 to 500) call for a for loop over range(). The even test inside selects which values enter the accumulator."
    })
  ],
  commonMistakes: [
    { mistake: "Guessing range bounds instead of deriving them from the required last value.", fix: "The stop is excluded, so the last required value plus one is the stop: up to 10 means range(1, 11)." },
    { mistake: "Combining conditions with the wrong operator (or where and is required).", fix: "Read the rule aloud: both conditions needed means and; at least one means or." },
    { mistake: "Forgetting the update on a continue path in a while loop.", fix: "Trace every path through the body and confirm the tested variable changes on each one." },
    { mistake: "Printing intermediate accumulator values instead of the final total.", fix: "Accumulate inside the loop; print once after it, at the outer indentation level." }
  ],
  summary: [
    "Comparisons, and/or/not and truthiness express the rules a program tests.",
    "if/elif/else chains run exactly one branch, tested from the most specific threshold down.",
    "for loops over range() suit known counts; range excludes its stop value.",
    "while loops suit condition-driven repetition and must guarantee progress each pass.",
    "break exits a loop and continue skips to the next pass; accumulators turn passes into totals."
  ]
};