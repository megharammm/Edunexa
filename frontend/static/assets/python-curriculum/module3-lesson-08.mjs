import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 3,
  sortOrder: 8,
  title: "Module 3 Assessment",
  minutes: 34,
  objectives: [
    "Combine functions, lists and dictionaries in one program without mixing up their roles.",
    "Write helper functions that return computed values for the caller to display or reuse.",
    "Debug loop-and-return placement errors using a deliberately wrong early result as evidence.",
    "Meet the readiness standard for the Study Progress Tracker capstone that follows this assessment."
  ],
  prerequisites: [
    "Module 3 Lessons 1 to 7: functions, defaults, scope, lists, dictionaries, iteration, strings, nested data and debugging.",
    "Module 2: branches, loops, accumulators, break and continue.",
    "Module 1: print(), variables, comments and the Personal Introduction Generator project."
  ],
  steps: [
    read("assessment-brief", "How this assessment and final project works", `
This is the last assessment of Python Beginner. It combines everything from Module 3 - functions that return values, lists you can iterate, and dictionaries you can look up - with the decisions and loops from Module 2.

Two coding tasks probe the combination directly: a counting function over a list, and a record built as a dictionary and read back through a helper. The debugging task targets the subtlest placement bug of the module: a \`return\` indented one level too deep, inside the loop it was meant to follow.

This is a practice assessment, not a graded exam. The course outline already includes the **Study Progress Tracker** capstone, available at any time: one program, built step by step, that uses every Beginner idea together. Passing this assessment means you already command each ingredient the capstone needs.
`),
    read("worked-example", "Worked example: functions over collections", `
Read this combined program slowly. Every line uses an idea from the last four lessons:

\`\`\`python
def label(score):
    if score >= 60:
        return "Pass"
    else:
        return "Retry"

scores = [82, 45]
print(label(scores[0]))

record = {"name": "Asha", "score": scores[1]}
print(record["name"], label(record["score"]))
\`\`\`

Expected output:

\`\`\`output
Pass
Asha Retry
\`\`\`

Walkthrough: \`label\` is defined first but not run. \`scores[0]\` is 82, so \`label(82)\` takes the first branch and **returns** \`"Pass"\` to the outer print(). The dictionary stores the second score (45) under \`"score"\`. The last line reads \`record["name"]\` (\`"Asha"\`) and \`record["score"]\` (45), passes 45 through \`label\`, and prints both results with one print(): \`Asha Retry\`. Notice the division of labour - the function decides, the collections carry the data, and the prints at the outer level display results. That separation is the architecture of the final project.
`),
    choice("predict-assessment", "Predict: a counting function over a list", {
      prompt: "What does this program print?\n\ndef count_big(values):\n    total = 0\n    for value in values:\n        if value >= 60:\n            total += 1\n    return total\n\nprint(count_big([82, 45, 90]))",
      options: [
        { value: "2", label: "2", feedback: "Correct. 82 and 90 are at least 60, so the counter reaches 2 and is returned, then printed by the caller." },
        { value: "3", label: "3", feedback: "45 is below 60, so it never increments the counter. Only two of the three values qualify." },
        { value: "217", label: "217", feedback: "217 would be a sum of scores. This function counts qualifying values; it never adds the scores themselves." },
        { value: "none", label: "None", feedback: "The function returns total explicitly, so the caller receives 2 rather than None." }
      ],
      correct: "2",
      explanation: "The loop counts values >= 60: 82 and 90 qualify, 45 does not. The function returns 2."
    }),
    code("guided-task-a", "Assessment task A: count the passes", {
      prompt: "Define passed_count(values) so it counts scores at least 60 using a loop and returns the count. Print passed_count([70, 82, 45, 90]).",
      instructions: [
        "Start a local counter at 0 inside the function body.",
        "Loop over values and add 1 when a score is at least 60.",
        "Return the counter after the loop, and print the call at the outer level."
      ],
      starterCode: "# Define passed_count(values), then print the count for the sample list\n",
      expectedOutput: "3",
      expectedBehaviour: "The console shows 3.",
      check: {
        exactOutput: "3",
        sourceRequires: [
          { pattern: /\bdef\s+passed_count\s*\(/, message: "Define passed_count(values) with def so it can be reused." },
          { pattern: /\bfor\s+\w+\s+in\s+values\b/, message: "Loop over the values parameter inside the function." },
          { pattern: /\breturn\b/, message: "Return the counter to the caller after the loop." }
        ],
        failure: "The console should show 3. Count scores of at least 60 inside the function and return the count."
      },
      explanation: "70, 82 and 90 are at least 60 while 45 is not, so the counter finishes at 3 and is returned to the print().",
      hints: [
        "The counter is a local variable created inside the function body.",
        "Test each value with >= 60 and add 1 only when the test passes.",
        "return belongs after the loop, at function-body indentation - not inside it."
      ],
      solution: {
        code: "def passed_count(values):\n    count = 0\n    for value in values:\n        if value >= 60:\n            count += 1\n    return count\n\nprint(passed_count([70, 82, 45, 90]))",
        explanation: "Three of the four scores are at least 60. The function counts them locally and returns 3."
      }
    }),
    debug("debug-return-place", "Assessment debug: the total that stops early", {
      prompt: "total_score must return the sum of all values, so printing total_score([10, 20, 30]) should show 60. Instead it shows 10. Find the placement mistake.",
      instructions: [
        "Trace the function by hand for the values 10, 20, 30 and note when it returns.",
        "Check the indentation level of the return line relative to the for loop.",
        "Move the return so it runs only after the loop has added every value."
      ],
      starterCode: "def total_score(values):\n    total = 0\n    for value in values:\n        total += value\n        return total\n\nprint(total_score([10, 20, 30]))\n",
      expectedOutput: "60",
      expectedBehaviour: "The console shows 60, the sum of all three values.",
      check: {
        exactOutput: "60",
        sourceRequires: [
          { pattern: /\bdef\s+total_score\s*\(/, message: "Keep the total_score(values) definition unchanged." }
        ],
        failure: "The console should show 60. The return runs after the first loop pass at the moment; move it out of the loop body."
      },
      explanation: "return is indented inside the for block, so it fires on the first pass with total = 10. Dedented to function level, it runs after every value has been added.",
      hints: [
        "On the first pass total becomes 10 - and then return ends the function immediately.",
        "Indentation decides ownership: the return currently belongs to the loop body.",
        "Dedent return total to the same level as the for heading."
      ],
      solution: {
        code: "def total_score(values):\n    total = 0\n    for value in values:\n        total += value\n    return total\n\nprint(total_score([10, 20, 30]))",
        explanation: "With return at function level, the loop adds 10, 20 and 30 before returning 60 to the caller."
      }
    }),
    code("independent-task-b", "Assessment task B: a record and a verdict", {
      prompt: "Define verdict(score) returning Pass at 60 or above and Retry below it. Build record = {\"name\": \"Asha\", \"score\": 82}, then print the name and the verdict of the stored score on one line.",
      instructions: [
        "Define verdict with an if/else returning the two label strings.",
        "Create the record dictionary with name and score keys.",
        "Print record[\"name\"] and verdict(record[\"score\"]) in one print() call."
      ],
      starterCode: "# Define verdict, build the record, print name and verdict\n",
      expectedOutput: "Asha Pass",
      expectedBehaviour: "The console shows Asha Pass on one line.",
      check: {
        exactOutput: "Asha Pass",
        sourceRequires: [
          { pattern: /\bdef\s+verdict\s*\(/, message: "Define verdict(score) with def." },
          { pattern: /\{\s*"name"\s*:/, message: "Build the record as a dictionary containing a \"name\" key." },
          { pattern: /\breturn\b/, message: "Return the label from verdict instead of printing inside it." }
        ],
        failure: "The console should show Asha Pass. Combine the dictionary lookup and the verdict call in one print()."
      },
      explanation: "The stored score 82 passes verdict, which returns Pass. One print() shows the name from the dictionary and the returned label.",
      hints: [
        "record[\"score\"] feeds the dictionary value into your function as its argument.",
        "verdict returns \"Pass\" for 82; the outer print() displays both values.",
        "One print() with two arguments separates them with a single space."
      ],
      solution: {
        code: "def verdict(score):\n    if score >= 60:\n        return \"Pass\"\n    else:\n        return \"Retry\"\n\nrecord = {\"name\": \"Asha\", \"score\": 82}\nprint(record[\"name\"], verdict(record[\"score\"]))",
        explanation: "The record carries the data, verdict judges the stored score, and one outer print() shows: Asha Pass."
      }
    }),
    summary("recap", "Common mistakes and beginner summary", "Review the mistakes below before the final check. Misplaced returns and functions that print instead of returning are the errors the final project is designed to catch early."),
    choice("review", "Beginner review: designing with functions", {
      prompt: "A helper computes a_pass count from a list of scores, and two different screens both need that number. How should the helper share its result?",
      options: [
        { value: "returnit", label: "Return the count so each screen can print or reuse it", feedback: "Correct. Returning hands the value to every caller, so each screen decides how to display it without recomputing." },
        { value: "printinside", label: "Print the count inside the helper and return nothing", feedback: "Printing inside forces one fixed display and gives callers None. Returning keeps the computation reusable by both screens." },
        { value: "globalvar", label: "Store it in a global variable both screens read", feedback: "Globals hide dependencies and survive between calls unpredictably. An explicit return states exactly what the helper provides." },
        { value: "copycode", label: "Copy the counting loop into both screens", feedback: "Duplicated loops drift apart when one changes. One returning helper keeps a single source of truth." }
      ],
      correct: "returnit",
      explanation: "Returning values makes helpers reusable: the computation happens once, and every caller decides how to present the result."
    })
  ],
  commonMistakes: [
    { mistake: "Indenting return inside the loop, so the first pass ends the function.", fix: "Accumulating returns belong after the loop at function-body level. Trace the first pass to expose early returns." },
    { mistake: "Printing inside helpers that other code needs to reuse.", fix: "Return computed values; let each caller decide whether to print, store or compare them." },
    { mistake: "Passing the whole collection when one item was needed (or the reverse).", fix: "Helpers should receive exactly the data they judge: a list to count over, a single score to grade." },
    { mistake: "Reading dictionary values with [] for keys that may be absent.", fix: "Guarantee keys you index directly, or use get(key, default) for optional data." }
  ],
  summary: [
    "Functions package decisions; collections carry the data those decisions operate on.",
    "Helpers return values so callers can print, store or reuse them.",
    "return placement is part of correctness: inside a loop it exits on the first pass.",
    "Dictionaries organise records by key; functions judge the values those keys hold.",
    "The Study Progress Tracker capstone combines every Beginner module into one complete program."
  ]
};