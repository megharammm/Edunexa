import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 2,
  sortOrder: 3,
  title: "Loops and Repeated Work",
  minutes: 26,
  objectives: [
    "Use a for loop over range() to repeat an indented block a known number of times.",
    "Explain why the range stop value is excluded and how a step changes the sequence.",
    "Trace the loop variable through each iteration, including the first and last values.",
    "Use an accumulator variable with += to total values produced inside a loop."
  ],
  prerequisites: [
    "Module 2 Lesson 2: indented blocks under if, elif and else headings.",
    "Module 2 Lesson 1: comparisons and arithmetic inside print() expressions.",
    "Module 1 Lesson 5: assignment statements such as total = total + value."
  ],
  steps: [
    read("hook", "Why copy-pasting print lines stops working", `
Imagine a class register with 40 names. Writing 40 print() statements by hand is slow, error prone and miserable to change. A receipt printer faces the same problem in reverse: it must print the same block again and again, once per item.

Repetition is not handwriting the same line many times. It is describing the block once and telling Python how many times to run it. That instruction is a **loop**. In this lesson you will use the \`for\` loop with \`range()\` for repetition where the count is known in advance, and you will learn the accumulator pattern that turns repeated work into a total.
`),
    read("for-range", "The for loop and range()", `
A \`for\` loop repeats its indented block once for each value in a sequence. With \`range()\` you generate that sequence of whole numbers:

\`\`\`python
for value in range(1, 6):
    print(value)
\`\`\`

Expected output:

\`\`\`output
1
2
3
4
5
\`\`\`

Read the heading carefully: \`for value in range(1, 6):\` means "put each value produced by range(1, 6) into the name \`value\`, one at a time, and run the block". The name \`value\` is the **loop variable**; it changes on every pass.

\`range()\` has three useful forms:

- \`range(5)\` produces 0, 1, 2, 3, 4 - it starts at 0 and **stops before** the stop value.
- \`range(1, 6)\` produces 1, 2, 3, 4, 5 - the stop value 6 is excluded, so the last printed value is 5.
- \`range(10, 0, -1)\` produces 10, 9 down to 1 - the third argument is the **step**, and a step of -1 counts downwards.

The excluded stop is the single most common beginner surprise: \`range(1, 5)\` gives four values (1 to 4), not five. Decide the last value you want, then add one to obtain the stop.
`),
    read("accumulator", "Accumulating a total inside a loop", `
Loops rarely just print. A common job is to build up a result pass by pass. The pattern uses an **accumulator**: a variable created before the loop, updated inside it, and printed after it ends.

\`\`\`python
total = 0
for value in range(1, 5):
    total += value
print(total)
\`\`\`

Expected output:

\`\`\`output
10
\`\`\`

Trace it pass by pass:

| Pass | Loop value | total before | total after += |
| --- | --- | --- | --- |
| 1 | 1 | 0 | 1 |
| 2 | 2 | 1 | 3 |
| 3 | 3 | 3 | 6 |
| 4 | 4 | 6 | 10 |

\`total += value\` is short writing for \`total = total + value\`. Two cautions: create the accumulator **before** the loop (starting it inside would reset it on every pass), and print it **after** the loop (printing inside shows every intermediate total instead of the final answer).
`),
    choice("check-range", "Knowledge check: what range produces", {
      prompt: "Which sequence does range(3) produce?",
      options: [
        { value: "012", label: "0, 1, 2", feedback: "Correct. With one argument, range starts at 0 and stops before 3, producing exactly 0, 1 and 2." },
        { value: "123", label: "1, 2, 3", feedback: "That starts at 1 and includes 3. range(3) starts at 0, and the stop value is always excluded." },
        { value: "12", label: "1, 2", feedback: "range(3) produces three values, not two. The values are 0, 1 and 2 because the single argument acts as the stop." },
        { value: "03", label: "0 and 3 only", feedback: "range produces every whole number step by step, not just its endpoints. range(3) is 0, then 1, then 2." }
      ],
      correct: "012",
      explanation: "range(3) starts at 0 with step 1 and excludes the stop value 3, giving 0, 1, 2."
    }),
    choice("predict-sum", "Predict: an accumulator loop", {
      prompt: "What does this program print?\n\ntotal = 0\nfor value in range(1, 5):\n    total += value\nprint(total)",
      options: [
        { value: "10", label: "10", feedback: "Correct. The loop adds 1, then 2, then 3, then 4, giving 1 + 2 + 3 + 4 = 10." },
        { value: "15", label: "15", feedback: "15 would need the value 5 as well. range(1, 5) stops before 5, so 5 is never added." },
        { value: "4", label: "4", feedback: "4 is only the last loop value. The accumulator keeps every intermediate sum, ending at 10." },
        { value: "1234", label: "1, 2, 3, 4 on separate lines", feedback: "The print() is outside the loop, so it runs once after the loop and shows only the final total, 10." }
      ],
      correct: "10",
      explanation: "range(1, 5) yields 1, 2, 3, 4. Adding them into total gives 10, which prints once after the loop."
    }),
    code("guided-loop", "Guided coding: repeat with for and range", {
      prompt: "Use a for loop over range(1, 5). On each pass, print the loop value multiplied by 10.",
      instructions: [
        "Write the heading for value in range(1, 5): with a colon.",
        "Indent one print(value * 10) line under the heading.",
        "Predict the four lines before you run the program."
      ],
      starterCode: "# Repeat four times: print each value times 10\n",
      expectedOutput: "10\n20\n30\n40",
      expectedBehaviour: "Four lines appear: 10, 20, 30, 40.",
      check: {
        exactOutput: "10\n20\n30\n40",
        sourceRequires: [
          { pattern: /\bfor\s+\w+\s+in\s+range\s*\(/, message: "Use a for loop over range() so the block repeats automatically." }
        ],
        failure: "The console should show 10, 20, 30, 40 on four lines. Check the range bounds and the multiplication."
      },
      explanation: "range(1, 5) yields 1, 2, 3, 4. Each pass prints the value multiplied by 10, giving 10, 20, 30 and 40.",
      hints: [
        "The loop heading ends with a colon and the print() is indented under it.",
        "Multiply the loop variable by 10 inside the single print() call.",
        "range(1, 5) gives four passes: 1, 2, 3 and 4."
      ],
      solution: {
        code: "for value in range(1, 5):\n    print(value * 10)",
        explanation: "Each of the four values from range(1, 5) is multiplied by 10 and printed on its own line."
      }
    }),
    debug("debug-range", "Debug: the last number is missing", {
      prompt: "The program must print the numbers 1 to 5, but the console shows only 1 to 4. Repair the range call WITHOUT adding another print statement.",
      instructions: [
        "Count how many values range(1, 5) actually produces.",
        "Remember that the stop value itself is excluded.",
        "Change the stop so that 5 is included in the sequence."
      ],
      starterCode: "for number in range(1, 5):\n    print(number)\n",
      expectedOutput: "1\n2\n3\n4\n5",
      expectedBehaviour: "Five lines appear: 1, 2, 3, 4, 5.",
      check: {
        exactOutput: "1\n2\n3\n4\n5",
        sourceRequires: [
          { pattern: /range\s*\(\s*1\s*,\s*6\s*\)/, message: "Use range(1, 6) so the excluded stop still produces the final value 5." }
        ],
        failure: "The console should show 1, 2, 3, 4, 5. The stop value of range is excluded, so it must be one past the last value."
      },
      explanation: "range(1, 5) stops before 5, which is why 5 never prints. range(1, 6) includes 5 as its last value.",
      hints: [
        "range(1, 5) produces four values: 1, 2, 3 and 4.",
        "The last value you want (5) must be one less than the stop.",
        "Set the stop to 6 while keeping the single print() inside the loop."
      ],
      support: {
        simpler: "range(start, stop) stops one step before stop, so range(1, 5) counts 1, 2, 3 and 4. The value 5 is never reached.",
        example: "range(1, 4)  ->  1 2 3\nrange(1, 6)  ->  1 2 3 4 5",
        steps: "1. Read the last number that printed: 4.\n2. Decide which stop value makes 5 the last value: 6.\n3. Change only the 5 to 6.\n4. Keep the single print() inside the loop and run again."
      },
      solution: {
        code: "for number in range(1, 6):\n    print(number)",
        explanation: "range(1, 6) yields 1, 2, 3, 4 and 5 because the stop 6 is excluded, so all five numbers print."
      }
    }),
    code("independent-loop", "Independent practice: countdown to launch", {
      prompt: "Write a for loop that counts down from 3 to 1, printing each number, and then prints Go after the loop finishes.",
      instructions: [
        "Use range with start 3, stop 0 and step -1 so the count goes downwards.",
        "Print the loop variable inside the loop.",
        "Print Go once, after the loop, at the outer indentation level."
      ],
      starterCode: "# Count down from 3 to 1, then print Go\n",
      expectedOutput: "3\n2\n1\nGo",
      expectedBehaviour: "Four lines appear: 3, 2, 1, Go.",
      check: {
        exactOutput: "3\n2\n1\nGo",
        sourceRequires: [
          { pattern: /\bfor\s+\w+\s+in\s+range\s*\(/, message: "Use a for loop over range() for the countdown." },
          { pattern: /, -1\)/, message: "Use a step of -1 in range() so the numbers count downwards." }
        ],
        failure: "The console should show 3, 2, 1, Go. Check the step argument and that Go is outside the loop."
      },
      explanation: "range(3, 0, -1) yields 3, 2, 1. After the loop ends, the outer print() shows Go exactly once.",
      hints: [
        "A negative step counts downwards: start 3, stop 0, step -1.",
        "The stop 0 is excluded, so the last number printed is 1.",
        "print(\"Go\") belongs after the loop, not indented inside it."
      ],
      solution: {
        code: "for count in range(3, 0, -1):\n    print(count)\nprint(\"Go\")",
        explanation: "The loop prints 3, 2 and 1. The final print() outside the loop runs once and shows Go."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Most for-loop bugs are off-by-one range bounds or results printed at the wrong indentation level."),
    choice("review", "Lesson review", {
      prompt: "You must print a heading once for each of exactly 30 register entries. Which tool fits best?",
      options: [
        { value: "forloop", label: "A for loop over range(30)", feedback: "Correct. The count is known in advance (30), which is exactly what for loops over range are for." },
        { value: "copyprint", label: "30 separate print() statements", feedback: "That repeats the same line by hand and invites errors. A loop describes the block once and runs it 30 times." },
        { value: "ifonly", label: "A single if statement", feedback: "An if runs its block at most once. Repeating a block 30 times needs a loop, not a one-time decision." },
        { value: "onelong", label: "One print() with 30 values and sep", feedback: "sep spaces values inside one call, but it cannot run a block repeatedly or change a loop variable per entry." }
      ],
      correct: "forloop",
      explanation: "When the repetition count is known in advance, a for loop over range() is the direct tool: the block is written once and runs that many times."
    })
  ],
  commonMistakes: [
    { mistake: "Expecting range(1, 5) to include 5.", fix: "The stop value is always excluded. To print up to 5, use range(1, 6); to print up to n, use range(1, n + 1)." },
    { mistake: "Forgetting the colon or the indentation after the for heading.", fix: "The heading ends with : and the repeated block is indented one level under it, exactly like an if block." },
    { mistake: "Creating the accumulator inside the loop.", fix: "total = 0 must come before the loop. Inside the loop it would reset to 0 on every pass." },
    { mistake: "Printing the accumulator inside the loop when only the final total is wanted.", fix: "Print intermediate values inside for tracing, but print the finished total after the loop at the outer level." }
  ],
  summary: [
    "A for loop runs its indented block once per value in a sequence.",
    "range(stop) starts at 0; range(start, stop) excludes the stop; a third argument sets the step.",
    "The loop variable takes each value in turn, from first to last.",
    "Accumulate with a variable created before the loop, updated with += inside it.",
    "Print the finished accumulator after the loop ends."
  ]
};