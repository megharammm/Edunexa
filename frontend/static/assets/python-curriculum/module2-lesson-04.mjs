import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 2,
  sortOrder: 4,
  title: "While Loops, break and continue",
  minutes: 27,
  objectives: [
    "Write a while loop that checks its condition before every pass and updates that condition inside the block.",
    "Explain how an infinite loop happens and guarantee progress toward the stopping condition.",
    "Use break to leave a loop immediately and continue to skip the rest of one pass.",
    "Choose while when the number of repetitions is not known in advance, and for when it is.",
    "Use the % remainder operator to test whether a number is even or odd."
  ],
  prerequisites: [
    "Module 2 Lesson 3: for loops over range() and the accumulator pattern.",
    "Module 2 Lesson 1: comparison operators used as loop conditions.",
    "Module 1 Lessons 5 and 6: assignment and += updates inside indented blocks."
  ],
  steps: [
    read("hook", "When you do not know how many tries it will take", `
An ATM lets a customer try a PIN up to three times. Sometimes the first try succeeds, sometimes the third does - the programmer does not know in advance how many attempts will happen. What is known is the rule: keep trying while attempts remain, and stop the moment the PIN is correct.

That is a different shape from the register with exactly 40 names. When the count is fixed, \`for\` fits. When repetition depends on a condition that changes during the loop - attempts used, balance remaining, a countdown reaching zero - Python provides the \`while\` loop. This lesson teaches while loops carefully, because their power comes with one famous danger: a loop that never stops.
`),
    read("while-syntax", "The three parts of a while loop", `
A \`while\` loop repeats its indented block **while** its condition is True. The condition is checked before every pass, including the first:

\`\`\`python
count = 0
while count < 3:
    print(count)
    count += 1
\`\`\`

Expected output:

\`\`\`output
0
1
2
\`\`\`

Every working while loop has three parts. **Initialise** the variable before the loop (\`count = 0\`). **Test** it in the heading (\`count < 3\`). **Update** it inside the block (\`count += 1\`) so the condition moves toward False. Trace the passes: count is 0 (True, print 0, count becomes 1), then 1 (print 1, becomes 2), then 2 (print 2, becomes 3), then 3 (False - the loop ends). The loop stopped because the update changed the tested value.

If the update line is missing, or accidentally placed outside the indented block, count never changes, the condition stays True forever, and the loop is **infinite**: it prints without end until the workspace stops it. Before running any while loop, name the line that guarantees progress toward False.

One operator used in this lesson needs a clear introduction first: \`%\` gives the **remainder** after division. \`7 % 2\` is \`1\` because 2 fits into 7 three times with 1 left over; \`8 % 2\` is \`0\` because nothing is left over; \`10 % 3\` is \`1\`. That makes \`%\` the even/odd test: \`n % 2 == 0\` means n is even, and \`n % 2 == 1\` means n is odd. You will use that test in the next step.
`),
    read("break-continue", "break exits, continue skips ahead", `
Two keywords adjust a loop from inside. \`break\` leaves the loop immediately - nothing after it in the block runs, and no further condition checks happen. \`continue\` abandons the rest of the current pass and jumps straight back to the condition check for the next pass.

The program below also uses the even/odd test from the previous step: \`n % 2 == 1\` is True exactly when n is odd, so odd passes are skipped with \`continue\` after updating n.

\`\`\`python
n = 1
while n <= 6:
    if n % 2 == 1:
        n += 1
        continue
    print(n)
    n += 1
\`\`\`

Expected output:

\`\`\`output
2
4
6
\`\`\`

Trace it: n = 1 is odd, so the block updates n to 2 and \`continue\` skips the print for that pass. n = 2 is even, reaches \`print(n)\` and prints 2, then updates to 3. The pattern prints only even numbers. Notice the safety detail: before \`continue\`, the code updates \`n += 1\`. In a while loop, skipping the update with \`continue\` would leave the condition unchanged and recreate an infinite loop. Rule of thumb: **update first, then continue** (or update in every path through the loop body).
`),
    choice("check-update", "Knowledge check: what prevents an infinite loop?", {
      prompt: "In this program:\n\ncount = 0\nwhile count < 3:\n    print(count)\n\nWhich missing line must be added inside the block to make the loop finish?",
      options: [
        { value: "update", label: "count += 1 inside the indented block", feedback: "Correct. Updating count inside the block moves it toward 3, so the condition eventually becomes False." },
        { value: "printmore", label: "Another print(count) line", feedback: "Printing more does not change count at all. The condition would stay True forever and the loop would never end." },
        { value: "outside", label: "count += 1 after the loop, unindented", feedback: "An unindented update runs only after the loop ends - but the loop never ends, because count never changes inside it." },
        { value: "colon", label: "A colon after print(count)", feedback: "print(count) needs no colon; a colon there would be a syntax error. The real problem is that count is never updated." }
      ],
      correct: "update",
      explanation: "A while loop finishes only when its condition becomes False. count += 1 inside the block guarantees progress toward that moment."
    }),
    choice("predict-break", "Predict: break stops the loop", {
      prompt: "What does this program print?\n\nn = 1\nwhile n < 10:\n    if n == 3:\n        break\n    print(n)\n    n += 1",
      options: [
        { value: "12", label: "1 and 2 on separate lines", feedback: "Correct. n prints 1, then 2; when n becomes 3 the break leaves the loop before anything else prints." },
        { value: "123", label: "1, 2 and 3", feedback: "When n is 3, break runs before print(n), so 3 itself is never printed. Only 1 and 2 appear." },
        { value: "upto9", label: "Every number from 1 to 9", feedback: "The break at n == 3 exits immediately, so the loop never reaches 4 or beyond. It stops early by design." },
        { value: "nothing", label: "Nothing prints", feedback: "n starts at 1, which prints before the break is ever reached. So 1 and 2 do appear before the loop exits." }
      ],
      correct: "12",
      explanation: "Passes print 1 and 2. When n becomes 3, break exits the loop before print(n), so the output ends at 2."
    }),
    code("guided-while", "Guided coding: count down with while", {
      prompt: "count starts at 3. Write a while loop that prints count and then decreases it by 1 each pass, stopping at 0.",
      instructions: [
        "Declare count = 3 before the loop.",
        "Test count > 0 in the while heading and end the heading with a colon.",
        "Print count, then decrease it with count -= 1 inside the same block."
      ],
      starterCode: "count = 3\n",
      expectedOutput: "3\n2\n1",
      expectedBehaviour: "Three lines appear: 3, 2, 1.",
      check: {
        exactOutput: "3\n2\n1",
        sourceRequires: [
          { pattern: /\bwhile\b/, message: "Use a while loop whose condition is checked before every pass." },
          { pattern: /\w+\s*-\=/, message: "Decrease the tested variable inside the loop (for example count -= 1) so it reaches the stopping condition." }
        ],
        failure: "The console should show 3, 2, 1. Check that the update line is indented inside the loop block."
      },
      explanation: "count starts at 3 and the loop runs while it is above 0. Each pass prints the value, then -= 1 brings it closer to the stop.",
      hints: [
        "The heading tests count > 0 and ends with a colon.",
        "Print first, then update count inside the same indented block.",
        "After printing 1, the update makes count 0 and the next test ends the loop."
      ],
      solution: {
        code: "count = 3\nwhile count > 0:\n    print(count)\n    count -= 1",
        explanation: "The loop prints 3, 2 and 1. The -= 1 update guarantees progress, and at count = 0 the condition fails."
      }
    }),
    debug("debug-indent-loop", "Debug: the loop that never ends", {
      prompt: "This program should print 0, 1, 2 and stop, but instead it prints 0 forever and the workspace stops it. Find the real mistake - it is about indentation, not the numbers.",
      instructions: [
        "Ask which lines belong to the while block by looking at their indentation.",
        "Check whether count is ever changed by a line inside the block.",
        "Move the update line to the correct indentation level."
      ],
      starterCode: "count = 0\nwhile count < 3:\n    print(count)\ncount += 1\n",
      expectedOutput: "0\n1\n2",
      expectedBehaviour: "Three lines appear: 0, 1, 2, and then the program ends.",
      check: {
        exactOutput: "0\n1\n2",
        sourceRequires: [
          { pattern: /\n[ \t]+count\s*\+=\s*1/, message: "Indent count += 1 so it sits inside the while block and runs on every pass." }
        ],
        failure: "The console should show 0, 1, 2. The update must be indented inside the loop so count changes each pass."
      },
      explanation: "count += 1 is unindented, so it sits after the loop and never runs while the condition is being tested. Indented inside the block, it advances count on every pass.",
      hints: [
        "Lines inside a while block start with spaces; count += 1 currently starts at the edge.",
        "If count never changes inside the loop, the test count < 3 stays True forever.",
        "Indent count += 1 by one level so it runs after each print()."
      ],
      support: {
        simpler: "The line that changes count must run on every pass. At the left edge it belongs to the code after the loop, so count never moves and the condition stays true.",
        example: "while count < 3:\n    print(count)\n    count += 1   # indented: the loop can end",
        steps: "1. Notice the loop never ends.\n2. Find the line that changes count.\n3. Indent it to the same level as print(count).\n4. Run again; the output must stop at 2."
      },
      solution: {
        code: "count = 0\nwhile count < 3:\n    print(count)\n    count += 1",
        explanation: "Inside the block, count += 1 runs after every print(). After printing 2, count becomes 3 and the loop condition ends the loop."
      }
    }),
    code("independent-while", "Independent practice: print only the even numbers", {
      prompt: "Starting from n = 1, use a while loop up to 6. Skip odd numbers with continue (updating n before continuing) so only 2, 4 and 6 print, one per line.",
      instructions: [
        "Test n <= 6 in the while heading.",
        "If n % 2 == 1, add 1 to n and then continue to the next pass.",
        "Otherwise print n and add 1 to n at the end of the block."
      ],
      starterCode: "n = 1\n",
      expectedOutput: "2\n4\n6",
      expectedBehaviour: "Three lines appear: 2, 4, 6.",
      check: {
        exactOutput: "2\n4\n6",
        sourceRequires: [
          { pattern: /\bcontinue\b/, message: "Use continue to skip the print on odd passes." },
          { pattern: /\bwhile\b/, message: "Use a while loop with condition n <= 6." }
        ],
        failure: "The console should show 2, 4, 6. Remember to update n before continue, or the loop will not progress."
      },
      explanation: "Odd passes update n and continue past the print. Even passes print n, then update it, giving 2, 4 and 6.",
      hints: [
        "n % 2 == 1 detects the odd passes that must be skipped.",
        "Update n before continue so the condition keeps moving toward 6.",
        "Even values fall through to print(n) and then n += 1."
      ],
      solution: {
        code: "n = 1\nwhile n <= 6:\n    if n % 2 == 1:\n        n += 1\n        continue\n    print(n)\n    n += 1",
        explanation: "Odd n values are incremented and skipped with continue. Even values print, then increment, producing 2, 4 and 6."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Nearly every while-loop bug is a progress bug: some path through the body forgets to move the tested value toward its stopping condition."),
    choice("review", "Lesson review", {
      prompt: "A login screen allows retries until the PIN is correct or three attempts are used - the number of tries is unknown. Which loop shape fits best?",
      options: [
        { value: "while", label: "A while loop testing attempts and correctness", feedback: "Correct. The repetition count depends on the user's input, so a condition-driven while loop fits this job." },
        { value: "forrange", label: "A for loop over range(3) only", feedback: "range(3) fixes exactly three passes. But a correct PIN on the first try must stop early, which a plain for cannot express without extra tests." },
        { value: "ifonly", label: "A single if statement", feedback: "One if checks once and cannot retry. Retrying until a condition changes is precisely what loops are for." },
        { value: "printloop", label: "Repeating print() by hand", feedback: "Handwritten repeats cannot react to input or stop early. The decision to retry must live in a loop condition." }
      ],
      correct: "while",
      explanation: "When the number of passes depends on changing data, while is the right tool: the condition is rechecked before every pass."
    })
  ],
  commonMistakes: [
    { mistake: "Forgetting to update the tested variable inside the loop.", fix: "Every path through the body must move toward the stopping condition. Check the update line's indentation first." },
    { mistake: "continue skipping the update in a while loop.", fix: "Update the variable before continue, or update it at the top of the block so no path can skip it." },
    { mistake: "Using while True without a break.", fix: "while True only ends via break. Make sure the break condition is reachable on some pass." },
    { mistake: "Choosing while for a fixed count that range already expresses.", fix: "Exactly 30 passes with known bounds is a for loop over range(). Reserve while for condition-driven repetition." }
  ],
  summary: [
    "while repeats its block while the condition stays True, checking before every pass.",
    "Initialise before the loop and update inside it so progress toward False is guaranteed.",
    "break leaves the loop immediately; continue skips to the next condition check.",
    "In a while loop, update before continue or the loop may never progress.",
    "Use for for known counts and while for condition-driven repetition."
  ]
};