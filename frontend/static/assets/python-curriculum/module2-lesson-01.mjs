import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 2,
  sortOrder: 1,
  title: "Conditions and Truth Values",
  minutes: 24,
  objectives: [
    "Compare two values with ==, !=, <, <=, > and >= and predict whether each comparison is True or False.",
    "Combine comparisons with and, or and not, and predict the result of a combined condition.",
    "Explain truthiness: which values Python treats as False in a condition and which it treats as True.",
    "Choose an explicit comparison instead of relying on truthiness when the rule has a clear threshold."
  ],
  prerequisites: [
    "Module 1 Lessons 5 and 6: variables, assignment, the Boolean values True and False, and indented blocks.",
    "Module 1 Lesson 4: print() with numbers and strings, and the sep argument.",
    "School arithmetic with +, -, * and % written inside print() calls."
  ],
  steps: [
    read("hook", "Decisions are made from comparisons", `
Every app you use makes decisions from comparisons. A library app refuses a checkout when fines are unpaid. A bank warns you when the balance falls below a minimum. A game unlocks the next level only when your score reaches a threshold.

Notice the pattern: a value is compared with a rule. Is the fine amount greater than zero? Is the balance at least the minimum? Is the score greater than or equal to the level target? When you write programs, most interesting behaviour starts exactly here - comparing a value with a limit and acting on the answer.

In this lesson you will learn the six comparison operators, how to combine them with \`and\`, \`or\` and \`not\`, and how Python decides whether a single value counts as True or False when it is used in a condition.
`),
    choice("recall-module-one", "Quick recall: store or compare?", {
      prompt: "Before you start, retrieve one idea from Module 1. Which line stores the number 82 in a variable named score?",
      options: [
        { value: "assign", label: "score = 82", feedback: "Correct. A single = assigns a value to a name." },
        { value: "compare", label: "score == 82", feedback: "== compares two values and produces True or False; it stores nothing." },
        { value: "quoted", label: "\"score = 82\"", feedback: "Quotes turn the line into text, so nothing is assigned." },
        { value: "colon", label: "score: 82", feedback: "That is not Python assignment. Python uses = to store a value." }
      ],
      correct: "assign",
      explanation: "Module 1 Lesson 5: = assigns a value, while == compares two values. This module uses both, so keep them separate."
    }),
    read("comparisons", "Comparing values with six operators", `
A **comparison** asks a yes-or-no question about two values and produces a Boolean answer: \`True\` or \`False\`.

| Operator | Meaning | Example with score = 82 |
| --- | --- | --- |
| \`==\` | equal to | \`score == 82\` is \`True\` |
| \`!=\` | not equal to | \`score != 60\` is \`True\` |
| \`<\` | less than | \`score < 60\` is \`False\` |
| \`<=\` | less than or equal to | \`score <= 82\` is \`True\` |
| \`>\` | greater than | \`score > 60\` is \`True\` |
| \`>=\` | greater than or equal to | \`score >= 60\` is \`True\` |

\`\`\`python
score = 82
print(score >= 60)
print(score == 100)
print(score < 60)
\`\`\`

Expected output:

\`\`\`output
True
False
False
\`\`\`

Two warnings matter immediately. First, \`=\` assigns a value to a name, while \`==\` compares two values; they are different operators. Second, \`>\` excludes the boundary value but \`>=\` includes it, so \`score >= 60\` passes a student whose score is exactly 60 while \`score > 60\` does not. Pass marks, age limits and discount thresholds usually include the boundary, which is why \`>=\` and \`<=\` appear so often.
`),
    read("combined", "and, or, not and truthiness", `
Single comparisons answer single questions. Real rules usually ask two questions at once, so Python provides three Boolean operators:

- \`and\` is True only when **both** sides are True. Example: \`score >= 60 and attendance >= 75\` - a student passes only with enough marks **and** enough attendance.
- \`or\` is True when **at least one** side is True. Example: \`is_member or balance >= 500\` - free delivery applies to members **or** large orders.
- \`not\` flips a value: \`not True\` is \`False\` and \`not False\` is \`True\`. Example: \`not is_member\` asks whether the user is **not** a member.

\`\`\`python
score = 82
attendance = 80
print(score >= 60 and attendance >= 75)
print(score >= 90 or attendance >= 95)
print(not score >= 90)
\`\`\`

Expected output:

\`\`\`output
True
False
True
\`\`\`

Python also assigns every value a truth value for use in a condition. \`False\`, \`None\`, \`0\`, \`0.0\` and the empty string \`""\` count as False. Everything else - including \`True\`, any non-zero number and any non-empty string - counts as True. This is called **truthiness**. Truthiness is handy for "is there anything here?" questions, but when a rule names a real threshold, an explicit comparison such as \`score >= 60\` communicates the rule far better than \`if score:\`.
`),
    choice("check-operators", "Knowledge check: choose the true comparison", {
      prompt: "score is 82 and the pass mark is 60. Which expression evaluates to True?",
      options: [
        { value: "ge", label: "score >= 60", feedback: "Correct. 82 is greater than or equal to the pass mark of 60, so the comparison is True." },
        { value: "le", label: "score <= 60", feedback: "That asks whether 82 is at most 60, which is False because 82 is above the pass mark." },
        { value: "eq", label: "score == 60", feedback: "That asks whether the score is exactly 60. It is 82, so the comparison is False." },
        { value: "assign", label: "score = 60", feedback: "A single = assigns a new value instead of comparing. Comparisons need ==, not =." }
      ],
      correct: "ge",
      explanation: "82 >= 60 is True because 82 is greater than the pass mark. The boundary is included by >=, which matters when the score is exactly 60."
    }),
    choice("predict-combined", "Predict: combining conditions", {
      prompt: "What does this program print? x = 4 followed by print(x > 3 or x == 9).",
      options: [
        { value: "true", label: "True", feedback: "Correct. x > 3 is True, and or only needs one True side, so the whole expression is True." },
        { value: "false", label: "False", feedback: "That would be right for and, because x == 9 is False. With or, one True side is enough." },
        { value: "error", label: "It raises an error", feedback: "Both comparisons are valid, so Python evaluates them and prints a Boolean. No error occurs." },
        { value: "none", label: "None", feedback: "Comparisons produce True or False, and or returns one of its Boolean operands here. None would not be printed." }
      ],
      correct: "true",
      explanation: "x > 3 is True. Because the operator is or, a single True side makes the combined condition True, even though x == 9 is False."
    }),
    code("guided-compare", "Guided coding: three comparisons", {
      prompt: "The variables score and attendance are already written. Print three lines: whether the score reaches 60, whether the score is exactly 100, and whether the student passes with score at least 60 and attendance at least 75.",
      instructions: [
        "Keep the two starter variables unchanged.",
        "Print score >= 60 on the first line.",
        "Print score == 100 on the second line.",
        "Combine the pass tests with and on the third line."
      ],
      starterCode: "score = 82\nattendance = 80\n",
      expectedOutput: "True\nFalse\nTrue",
      expectedBehaviour: "Three lines appear: True, False, True.",
      check: {
        exactOutput: "True\nFalse\nTrue",
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /\band\b/, message: "Combine the pass tests with and so both the score and attendance conditions are checked." }
        ],
        failure: "The console should show True, then False, then True. Check each comparison and the combined and condition."
      },
      explanation: "82 >= 60 is True, 82 == 100 is False, and both pass tests hold, so the combined and condition is also True.",
      hints: [
        "Print one Boolean per line with three separate print() calls.",
        "The second line compares the score with exactly 100 using ==.",
        "Join the two pass tests with and on the third line."
      ],
      solution: {
        code: "score = 82\nattendance = 80\nprint(score >= 60)\nprint(score == 100)\nprint(score >= 60 and attendance >= 75)",
        explanation: "Each print() shows one comparison. The final line uses and because the rule needs both conditions to be True."
      }
    }),
    debug("debug-compare", "Debug: the boundary student fails", {
      prompt: "A score of exactly 60 must pass, but the program prints nothing for score = 60. Repair the comparison WITHOUT changing the score value.",
      instructions: [
        "Run the starter mentally: is 60 greater than 60?",
        "The pass rule includes the boundary value 60.",
        "Change the comparison so that 60 passes, then run the program."
      ],
      starterCode: "score = 60\nif score > 60:\n    print(\"Pass\")\n",
      expectedOutput: "Pass",
      expectedBehaviour: "The console shows Pass because a score of exactly 60 meets the pass mark.",
      check: {
        exactOutput: "Pass",
        sourceRequires: [
          { pattern: />=/, message: "Use >= so that the boundary value 60 is included in the pass rule." }
        ],
        failure: "The console should show Pass. The comparison must include the boundary value 60."
      },
      explanation: "> excludes the boundary, so 60 > 60 is False and nothing prints. >= includes the boundary, so a score of exactly 60 passes.",
      hints: [
        "Compare 60 with 60 carefully: greater than is False when the values are equal.",
        "The rule is at least 60, which includes 60 itself.",
        "Change > to >= and leave the score assignment unchanged."
      ],
      solution: {
        code: "score = 60\nif score >= 60:\n    print(\"Pass\")",
        explanation: "score >= 60 is True when score is exactly 60, so the indented print() runs."
      }
    }),
    code("independent-conditions", "Independent practice: membership discount", {
      prompt: "Write a program using is_member = True and balance = 120. Print three lines: whether the customer qualifies with balance at least 100 and membership, whether the customer qualifies with balance over 200 or membership, and NOT membership.",
      instructions: [
        "Declare is_member as True and balance as 120.",
        "Print balance >= 100 and is_member on the first line.",
        "Print balance > 200 or is_member on the second line.",
        "Print not is_member on the third line."
      ],
      starterCode: "# Declare the two variables, then print the three answers\n",
      expectedOutput: "True\nTrue\nFalse",
      expectedBehaviour: "Three lines appear: True, True, False.",
      check: {
        exactOutput: "True\nTrue\nFalse",
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /\bor\b/, message: "Use or on the second line so either condition can qualify the customer." },
          { pattern: /\bnot\b/, message: "Use not on the third line to flip the membership value." }
        ],
        failure: "The console should show True, True, False. Check the and, or and not expressions line by line."
      },
      explanation: "Both discount tests hold (membership alone satisfies the or), and not True flips the membership value to False.",
      hints: [
        "The first line needs both the balance test and membership.",
        "The second line needs at least one of its two tests to be True.",
        "The third line simply negates is_member with not."
      ],
      solution: {
        code: "is_member = True\nbalance = 120\nprint(balance >= 100 and is_member)\nprint(balance > 200 or is_member)\nprint(not is_member)",
        explanation: "The and line is True because both tests hold, the or line is True because membership holds, and not flips True to False."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Most beginner errors here are about boundaries (= vs ==, > vs >=) and about expecting and to behave like or."),
    choice("review", "Lesson review", {
      prompt: "A discount applies when the total is at least 50, and the total is exactly 50. Which condition correctly gives the discount?",
      options: [
        { value: "ge", label: "total >= 50", feedback: "Correct. >= includes the boundary, so a total of exactly 50 receives the discount." },
        { value: "gt", label: "total > 50", feedback: "That excludes the boundary: exactly 50 is not greater than 50, so no discount would be given." },
        { value: "lt", label: "total < 50", feedback: "That is the opposite rule: it would discount only totals below 50, which is not the stated rule." },
        { value: "assign", label: "total = 50", feedback: "A single = assigns 50 to total instead of testing it. Testing needs ==, >= or another comparison." }
      ],
      correct: "ge",
      explanation: "At least 50 includes 50 itself. >= is the operator that includes the boundary value."
    })
  ],
  commonMistakes: [
    { mistake: "Using = where == is needed.", fix: "One equals sign assigns a value; two equals signs compare values. Testing a condition always uses a comparison operator." },
    { mistake: "Forgetting that > excludes the boundary.", fix: "When the rule says at least, use >=. Test the exact boundary value (60, 50, 18) before trusting a condition." },
    { mistake: "Expecting one True side to satisfy and.", fix: "and needs every side to be True. or needs only one True side. Say the rule in words first, then choose the operator." },
    { mistake: "Relying on truthiness instead of the stated threshold.", fix: "if score: is True for any non-zero score, including 1. Write score >= 60 when 60 is the real rule." }
  ],
  summary: [
    "Comparisons (==, !=, <, <=, >, >=) produce True or False.",
    ">= and <= include the boundary value; > and < exclude it.",
    "and needs both sides True, or needs one True side, and not flips the value.",
    "0, 0.0, \"\", None and False are falsy; most other values are truthy.",
    "Explicit comparisons communicate thresholds better than bare truthiness checks."
  ]
};