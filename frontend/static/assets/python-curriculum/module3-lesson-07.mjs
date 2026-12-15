import { choice, code, debug, read, summary, text } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 3,
  sortOrder: 7,
  title: "Debugging Functions and Collections",
  minutes: 36,
  objectives: [
    "Read a Python traceback from the last line backwards to identify the error type and location.",
    "Recognise IndexError, KeyError, TypeError and ValueError and what each says about the data.",
    "Isolate a bug by reproducing it, inspecting values and changing one thing at a time.",
    "Fix common collection bugs: off-by-one indexes, missing keys, text-versus-number types and reset accumulators.",
    "Write a guarded function that handles an empty collection instead of crashing."
  ],
  prerequisites: [
    "Module 3 Lessons 3 to 6: lists, dictionaries, iteration, accumulators and nested lookups.",
    "Module 1 Lesson 6: reading Python error messages for syntax and indentation.",
    "Module 2 Lesson 3: loops whose output you can trace by hand."
  ],
  steps: [
    read("hook", "Errors are information, not failure", `
Every programmer meets tracebacks constantly. A traceback is not a verdict on your ability - it is a precise note from Python about where it stopped and what it could not do. Reading it calmly is a skill, and like any skill it improves with a method.

This lesson builds that method. You will learn the anatomy of a traceback, the four error types that dominate collection code, how to isolate a bug with prints and small experiments, and the recurring bugs that beginners meet again and again. Then you will fix real broken programs and write a function that survives an empty input.
`),
    read("tracebacks", "Anatomy of a traceback", `
When Python hits a problem it prints a traceback. Read it from the **bottom up**: the last line names the error type and message, the line above shows the file and line number, and the block above shows the code that was running.

\`\`\`python
scores = [70, 82]
print(scores[2])
\`\`\`

\`\`\`error
IndexError: list index out of range
\`\`\`

Four error types carry most collection bugs:

- **IndexError** - a list position is out of range. Here the valid indexes are 0 and 1; 2 does not exist.
- **KeyError** - a dictionary has no such key: \`record["name"]\` when only \`"score"\` was stored.
- **TypeError** - the value is the wrong kind for the operation: \`"total: " + 5\` mixes text and a number.
- **ValueError** - the type is right but the value is impossible: \`int("eighty")\` is a string that cannot become a number.

The error type narrows the search immediately: position problem, key problem, type problem or value problem. The message usually names the exact item involved, such as the missing key in quotes.
`),
    read("isolate", "Isolate before you change", `
Random edits sometimes make a symptom disappear and the bug stay. A reliable loop is shorter than that:

1. **Reproduce** the failure with the smallest input you can.
2. **Read the traceback** for the error type and the last line of your code it names.
3. **Inspect** the values just before that line: \`print(len(scores), scores)\` or \`print(type(total), total)\`.
4. **Hypothesise** one cause, then change **one thing** and rerun.

Comparing expected and actual output line by line is often faster than reading code. If the bug is inside a long program, bisect: comment out the second half, see whether the problem remains, and keep halving. Keep print statements labelled - \`print("total", total)\` tells you which value you are seeing, while a bare \`print(total)\` becomes anonymous once there are three of them.
`),
    read("common-bugs", "The bugs that keep returning", `
Five mistakes account for a large share of broken collection code:

**Off-by-one indexes.** \`range(len(scores) + 1)\` or \`scores[len(scores)]\` reaches one past the end. Valid indexes are 0 to len - 1.

**Missing keys.** \`counts[word]\` before the key exists raises KeyError. Use \`get(word, 0)\`.

**Text versus numbers.** \`input()\` returns a string, and a file line is a string: \`"82" + 1\` is a TypeError. Convert with \`int(...)\` or \`float(...)\` deliberately.

**Resetting an accumulator.** \`count = 0\` written *inside* the loop wipes the work of every earlier pass. Initialise before the loop, update inside it.

**Forgetting return.** A function that computes a value but does not return it hands the caller None - the classic source of \`None\` in later arithmetic.

Each bug has a different error signature or wrong output, so tracing values is more reliable than staring at the code.
`),
    choice("check-error-type", "Knowledge check: name the error", {
      prompt: "data = {\"a\": [1, 2]}\nprint(data[\"a\"][2])\n\nWhat happens?",
      options: [
        { value: "indexerror", label: "IndexError - the inner list has no index 2", feedback: "Correct. data[\"a\"] is [1, 2] with indexes 0 and 1, so [2] is out of range." },
        { value: "keyerror", label: "KeyError - the key \"a\" is missing", feedback: "The key a exists; it is the inner position 2 that does not." },
        { value: "typeerror", label: "TypeError - you cannot index a list", feedback: "Lists are indexable with integers; the failure is the out-of-range position." },
        { value: "prints2", label: "It prints 2", feedback: "Index 1 is 2. Index 2 does not exist in a two-item list." }
      ],
      correct: "indexerror",
      explanation: "Read inside out: the key \"a\" succeeds and returns [1, 2]; position 2 then fails with IndexError."
    }),
    choice("predict-bug", "Predict: an accumulator that resets", {
      prompt: "total = 0\nfor n in [1, 2, 3]:\n    total = n\nprint(total)\n\nWhat prints, and why?",
      options: [
        { value: "three", label: "3, because = replaces the total on every pass", feedback: "Correct. The last assignment stores 3; nothing adds the earlier values." },
        { value: "six", label: "6, because the values are added", feedback: "6 would require total += n. Plain = overwrites the accumulator instead of adding to it." },
        { value: "one", label: "1, because the loop stops early", feedback: "The loop visits every item; the final value is simply the last one assigned, 3." },
        { value: "error", label: "An error, because total is undefined", feedback: "total is initialised to 0 before the loop, so no NameError occurs." }
      ],
      correct: "three",
      explanation: "total = n overwrites instead of accumulating; after the last pass total is 3."
    }),
    text("m3-explain-debug", "Explain: your first three debugging steps", {
      prompt: "A function raises KeyError inside a loop over records. In two or three sentences, describe your first three debugging steps - what you read, what you inspect, and what you change.",
      placeholder: "First I read ... Then I inspect ... Finally I ...",
      minLength: 70,
      validateAnswer(value) {
        const mentionsError = /\btraceback|\bkeyerror|\berror\b|\blast line/.test(value);
        const mentionsInspect = /\bprint|\binspect|\bcheck|\bkeys\b|\blen\b|\btype\b/.test(value);
        const mentionsOneChange = /\bone (?:thing|change)|\bisolat|\breproduce|\brerun|\bhypothes/.test(value);
        if (!mentionsError || !mentionsInspect || !mentionsOneChange) {
          return { passed: false, feedback: "Cover three moves: read the traceback, inspect the actual values or keys, and change one thing before rerunning." };
        }
        return true;
      },
      explanation: "Read the last traceback line for the error type and key, inspect the record and its keys just before the failing line, then change one thing and rerun.",
      wrongFeedback: "Mention the traceback, what you inspect, and the one-change-at-a-time discipline.",
      hints: [
        "What does the last line of a traceback tell you?",
        "Before the failing line, what would you print - the record, its keys, its length?",
        "Why change only one thing before rerunning?"
      ],
      solution: {
        answer: "First I read the last line of the traceback to see which key is missing and where. Then I print the record and its keys just before the failing line to compare what exists with what the code asks for. Finally I change one thing - the key or the data - and rerun to confirm the hypothesis.",
        explanation: "Reading, inspecting and one controlled change turn an error into a confirmed cause."
      }
    }),
    code("debug-average", "Debug: the average is too small", {
      prompt: "The program prints 61.4 instead of 76.75. The total is correct - the divisor is not. Repair the average without changing the loop.",
      instructions: [
        "Print total and len(scores) to see both numbers.",
        "The average of n items divides by n - the starter adds 1.",
        "Fix the divisor and print the average (76.75)."
      ],
      starterCode: "scores = [70, 82, 65, 90]\ntotal = 0\nfor score in scores:\n    total += score\navg = total / (len(scores) + 1)\nprint(avg)\n",
      expectedOutput: "76.75",
      expectedBehaviour: "The console shows 76.75.",
      check: {
        exactOutput: "76.75",
        sourceRequires: [
          { pattern: /total\s*\/\s*len\s*\(\s*scores\s*\)/, message: "Divide the total by len(scores), not by len(scores) + 1." }
        ],
        failure: "The console should show 76.75. The average of 4 scores divides by 4."
      },
      explanation: "307 divided by 4 is 76.75. The + 1 made the divisor 5, shrinking the average to 61.4.",
      hints: [
        "total is 307 and there are 4 scores.",
        "307 / 5 = 61.4 - the extra 1 in the divisor is the bug.",
        "Write avg = total / len(scores)."
      ],
      solution: {
        code: "scores = [70, 82, 65, 90]\ntotal = 0\nfor score in scores:\n    total += score\navg = total / len(scores)\nprint(avg)",
        explanation: "Dividing by the true count gives the correct mean."
      }
    }),
    debug("debug-two-bugs", "Debug: two bugs in one function", {
      prompt: "The program should print Average: 86.0 but crashes. There are two separate bugs: a wrong key and a type mismatch in the print. Fix both.",
      instructions: [
        "Read the first traceback: KeyError names the key that does not exist. Compare it with the literal.",
        "After fixing the key, rerun. The next error will be a TypeError in the print line.",
        "Concatenate with + only for strings, or pass values to print separated by commas."
      ],
      starterCode: "student = {\"name\": \"Asha\", \"scores\": [82, 90]}\ntotal = 0\nfor s in student[\"score\"]:\n    total += s\nprint(\"Average: \" + total / len(student[\"scores\"]))\n",
      expectedOutput: "Average: 86.0",
      expectedBehaviour: "The console shows Average: 86.0.",
      check: {
        exactOutput: "Average: 86.0",
        sourceRequires: [
          { pattern: /\[\s*"scores"\s*\]/, message: "Use the existing key scores, not score." },
          { pattern: /print\(\s*"Average:",|str\s*\(/, message: "Pass the number as a separate print argument or convert it with str()." }
        ],
        failure: "The console should show Average: 86.0. Fix the key first, then the text-plus-number mix."
      },
      explanation: "The literal stores scores, so the loop must read that key. Then 172 / 2 is 86.0, a float that cannot be concatenated to text with +; a comma in print handles it.",
      hints: [
        "The KeyError message quotes the exact missing key.",
        "After the key fix, \"Average: \" + 86.0 raises TypeError.",
        "print(\"Average:\", total / len(student[\"scores\"])) prints both values separated by a space."
      ],
      solution: {
        code: "student = {\"name\": \"Asha\", \"scores\": [82, 90]}\ntotal = 0\nfor s in student[\"scores\"]:\n    total += s\nprint(\"Average:\", total / len(student[\"scores\"]))",
        explanation: "The correct key supplies the list, and the comma lets print show text and the float together."
      }
    }),
    code("fix-count", "Independent practice: stop resetting the count", {
      prompt: "The program should print 3 - the number of \"go\" entries - but prints 1 because the counter resets on every pass. Move the initialisation to the right place and keep the counting logic.",
      instructions: [
        "Trace the loop: what is count at the start of each pass?",
        "Initialise the accumulator once, before the loop.",
        "Keep += 1 inside the if, then print the final count."
      ],
      starterCode: "words = [\"go\", \"stop\", \"go\", \"go\"]\ncount = 0\nfor w in words:\n    count = 0\n    if w == \"go\":\n        count += 1\nprint(count)\n",
      expectedOutput: "3",
      expectedBehaviour: "The console shows 3.",
      check: {
        exactOutput: "3",
        sourceRequires: [
          { pattern: /count\s*=\s*0[\s\S]*for\s+\w+\s+in\s+words/, message: "Initialise count = 0 before the loop starts." }
        ],
        sourceForbids: [
          { pattern: /for\s+\w+\s+in\s+words:[\s\S]{0,40}count\s*=\s*0/, message: "Do not reset count inside the loop - that discards every earlier match." }
        ],
        failure: "The console should show 3. Initialise once before the loop and only increment inside it."
      },
      explanation: "With the reset removed, count grows by one for each go: 1, then 2, then 3.",
      hints: [
        "On each pass the starter wipes count back to 0 before testing.",
        "Move count = 0 above the for line.",
        "After the loop, count holds every match: 3."
      ],
      solution: {
        code: "words = [\"go\", \"stop\", \"go\", \"go\"]\ncount = 0\nfor w in words:\n    if w == \"go\":\n        count += 1\nprint(count)",
        explanation: "Initialising once preserves the accumulated matches across passes."
      }
    }),
    code("robust-average", "Independent practice: survive an empty list", {
      prompt: "Write average(values) returning the mean, or 0 for an empty list. Use a loop and an accumulator, not sum(). Print average([10, 20, 30]) and average([]).",
      instructions: [
        "Define average(values).",
        "Guard the empty case first: if len(values) == 0 return 0.",
        "Accumulate with a for loop, then return total / len(values). Print both calls."
      ],
      starterCode: "# Define average(values), then print average([10, 20, 30]) and average([])\n",
      expectedOutput: "20.0\n0",
      expectedBehaviour: "The console shows 20.0 then 0.",
      check: {
        exactOutput: "20.0\n0",
        sourceRequires: [
          { pattern: /\bdef\s+average\s*\(/, message: "Define the function average(values)." },
          { pattern: /\breturn\s+0\b/, message: "Return 0 for the empty list instead of dividing by zero." },
          { pattern: /\bfor\s+\w+\s+in\s+values/, message: "Accumulate with a loop over values." },
          { pattern: /\btotal\s*\+=/, message: "Update the accumulator with += inside the loop." }
        ],
        sourceForbids: [
          { pattern: /\bsum\s*\(/, message: "Build the total with a loop for this exercise, not the built-in sum()." }
        ],
        failure: "The console should show 20.0 then 0. Guard the empty list, accumulate in a loop, and return the division."
      },
      explanation: "The guard returns 0 before any division, so the empty call is safe; the three-item call accumulates 60 and returns 20.0.",
      hints: [
        "Dividing by len(values) when it is 0 raises ZeroDivisionError.",
        "Handle that case first with an early return, as in Lesson 1.",
        "For [10, 20, 30] the accumulator reaches 60, and 60 / 3 is 20.0."
      ],
      solution: {
        code: "def average(values):\n    if len(values) == 0:\n        return 0\n    total = 0\n    for value in values:\n        total += value\n    return total / len(values)\n\nprint(average([10, 20, 30]))\nprint(average([]))",
        explanation: "The early guard removes the impossible division, and the loop handles any non-empty length."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. The traceback's last line and one-change-at-a-time discipline solve most collection bugs."),
    choice("review", "Lesson review", {
      prompt: "A loop prints the wrong total. What is the most reliable first step?",
      options: [
        { value: "inspect", label: "Print the running total and the item on each pass to see where it diverges", feedback: "Correct. Seeing the values pass by pass locates the divergence before you change anything." },
        { value: "rewrite", label: "Rewrite the whole loop from scratch immediately", feedback: "That may hide the bug rather than explain it, and you lose the working parts. Inspect first." },
        { value: "guess", label: "Add + 1 somewhere and rerun", feedback: "Random edits can mask a symptom. One hypothesis and one change, guided by the values, is faster." },
        { value: "ignore", label: "Ignore it if the program does not crash", feedback: "Wrong output is still a bug. No error message does not mean correct behaviour." }
      ],
      correct: "inspect",
      explanation: "Observable values before and during the loop turn a guess into a confirmed cause."
    })
  ],
  commonMistakes: [
    { mistake: "Changing several lines at once and losing track of what fixed it.", fix: "One hypothesis, one change, rerun. If the result changes unexpectedly, revert and rethink." },
    { mistake: "Reading only the top of the traceback.", fix: "The last line has the error type and message; the line above names the failing file and line. Start there." },
    { mistake: "Assuming the bug is on the line the traceback names.", fix: "The named line is where Python stopped. The bad value often came from earlier code - inspect what arrived there." },
    { mistake: "Unlabelled print statements.", fix: "print(\"total\", total, \"score\", score) tells you which value is which; bare prints blur together." },
    { mistake: "Not rerunning after a fix, or assuming a silent run means success.", fix: "Rerun and compare the output with the expected result every time - a crash removed is not yet a bug fixed." }
  ],
  summary: [
    "A traceback is read bottom-up: error type and message first, then the failing location.",
    "IndexError means a bad position, KeyError a missing key, TypeError a wrong kind of value, ValueError an impossible value.",
    "Reproduce, inspect the actual values, hypothesise, change one thing, rerun.",
    "Off-by-one indexes, missing keys, text-versus-number types, reset accumulators and missing return cover most collection bugs.",
    "Guard edge cases such as an empty list with an early return instead of letting the division crash.",
    "Wrong output without a crash is still a bug - compare against the expected result, not just the absence of errors."
  ]
};
