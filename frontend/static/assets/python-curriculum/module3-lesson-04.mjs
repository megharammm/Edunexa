import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 3,
  sortOrder: 4,
  title: "Iterating Collections and Accumulating Results",
  minutes: 29,
  objectives: [
    "Iterate over a list with for and accumulate a total and an average from its items.",
    "Iterate over dictionary keys and key/value pairs with items(), unpacking each pair.",
    "Count occurrences with the counts.get(key, 0) + 1 pattern without KeyError surprises.",
    "Choose between iterating keys, values or items according to the question being answered."
  ],
  prerequisites: [
    "Module 3 Lesson 3: lists, dictionaries, len(), in and dict.get() with a default.",
    "Module 2 Lesson 3: for loops and accumulator variables.",
    "Module 3 Lesson 1: functions that return computed values."
  ],
  steps: [
    read("hook", "Counting votes and totalling stock", `
Election officials count ballots one by one, keeping a running tally per candidate. A shopkeeper totals the day's receipts item by item. Neither job is finished by looking at a single entry: the answer emerges only after every item has been visited and folded into a running result.

Loops over collections do exactly that folding. This lesson combines Module 2 loops with Module 3 collections: iterating lists to build totals and averages, iterating dictionaries by key or by pair, and the counting pattern that turns a list of words into a frequency dictionary - one of the most reusable idioms in beginner Python.
`),
    read("list-accumulator", "Accumulating over a list, then averaging", `
A \`for\` loop over a list visits each item in order. Pair it with an accumulator and you can compute totals over data whose length you did not fix in advance:

\`\`\`python
scores = [70, 82, 65, 90]
total = 0
for score in scores:
    total += score
print(total)
print(round(total / len(scores), 2))
\`\`\`

Expected output:

\`\`\`text
307
76.75
\`\`\`

Trace the passes: total becomes 70, then 152, then 217, then 307. The average divides by \`len(scores)\` (4), giving 76.75, and \`round(..., 2)\` keeps two decimal places. Two habits protect this pattern. Initialise the accumulator to the identity for the operation (0 for sums), and compute derived values such as averages **after** the loop, when total and len() are both final. The loop answers "visit every item once"; the lines after it answer the actual question.
`),
    read("dict-iteration", "Iterating dictionaries and counting with get()", `
Iterating a dictionary directly visits its **keys** in insertion order. To see each value, index with the key - or unpack pairs with \`items()\`:

\`\`\`python
counts = {}
for word in ["Python", "C", "Python"]:
    counts[word] = counts.get(word, 0) + 1
print(counts["Python"])
print(counts["C"])
for key, value in counts.items():
    print(key, value)
\`\`\`

Expected output:

\`\`\`text
2
1
Python 2
C 1
\`\`\`

The counting pattern deserves a slow trace. Start: \`counts\` is empty. Word \`"Python"\`: \`counts.get("Python", 0)\` finds no key, returns the default 0, stores 0 + 1 = 1. Word \`"C"\`: stores 1 under \`"C"\`. Word \`"Python"\` again: \`get\` finds 1, stores 2. Final: \`{"Python": 2, "C": 1}\`. Using \`counts[word]\` instead of \`get\` would crash with KeyError on the very first word, because the key does not exist yet. The \`items()\` loop then unpacks each \`(key, value)\` pair into two variables, printing them in insertion order: Python first, then C.
`),
    choice("check-get-count", "Knowledge check: why get() with a default?", {
      prompt: "In counts[word] = counts.get(word, 0) + 1, why is get() with the default 0 used instead of counts[word]?",
      options: [
        { value: "missing", label: "The key may not exist yet on the first visit, and get() supplies 0 instead of raising KeyError", feedback: "Correct. The first time a word appears there is no key to read, so get() contributes the starting count 0 safely." },
        { value: "faster", label: "get() is simply a faster spelling of the same lookup", feedback: "Speed is not the point here. counts[word] on a missing key raises KeyError, while get(word, 0) returns 0." },
        { value: "creates", label: "get() creates the key automatically when missing", feedback: "get() only reads; it never stores anything. The assignment counts[word] = ... on the left side creates the key." },
        { value: "sorts", label: "get() keeps the dictionary keys sorted", feedback: "get() performs a plain lookup and changes nothing about ordering. Dictionaries remember insertion order regardless." }
      ],
      correct: "missing",
      explanation: "First visits have no existing count. get(word, 0) turns a would-be KeyError into the correct starting value 0."
    }),
    choice("predict-average", "Predict: total and average over a list", {
      prompt: "What does this program print? values = [10, 20, 30]; total = 0; for value in values: total += value; then print(total) and print(total / len(values)).",
      options: [
        { value: "60and20", label: "60 then 20.0", feedback: "Correct. The values sum to 60, and 60 divided by the length 3 is the float average 20.0." },
        { value: "60and20int", label: "60 then 20", feedback: "Division with / always produces a float in Python, so the average prints as 20.0, not the integer 20." },
        { value: "10and20", label: "10 then 20.0", feedback: "10 is only the first value. The accumulator adds all three values, reaching 60 before the prints run." },
        { value: "each", label: "10, 30, 60 and more lines during the loop", feedback: "Both print() calls sit after the loop at the outer level, so only the final total and average appear, once each." }
      ],
      correct: "60and20",
      explanation: "The loop accumulates 10 + 20 + 30 = 60. Dividing by len(values) = 3 gives the float 20.0."
    }),
    code("guided-average", "Guided coding: total and average of scores", {
      prompt: "scores is [70, 82, 65, 90]. Loop over the list accumulating total, then print the total and the average rounded to two decimal places.",
      instructions: [
        "Start total at 0 before a for loop over scores.",
        "Add each score to total inside the loop with +=.",
        "After the loop, print total, then round(total / len(scores), 2)."
      ],
      starterCode: "scores = [70, 82, 65, 90]\n",
      expectedOutput: "307\n76.75",
      expectedBehaviour: "Two lines appear: 307 then 76.75.",
      check: {
        exactOutput: "307\n76.75",
        sourceRequires: [
          { pattern: /\bfor\s+\w+\s+in\s+scores\b/, message: "Iterate over the scores list itself with a for loop." },
          { pattern: /\btotal\s*\+=/, message: "Accumulate with total += so every score enters the total." }
        ],
        failure: "The console should show 307 then 76.75. Accumulate inside the loop and average after it ends."
      },
      explanation: "The loop folds 70, 82, 65 and 90 into total = 307. Dividing by len(scores) = 4 gives 76.75 after rounding.",
      hints: [
        "The loop visits list items directly: for score in scores:. No range() is needed.",
        "Initialise total = 0 before the loop and update it with += inside.",
        "Both prints belong after the loop; the average uses round(..., 2)."
      ],
      solution: {
        code: "scores = [70, 82, 65, 90]\ntotal = 0\nfor score in scores:\n    total += score\nprint(total)\nprint(round(total / len(scores), 2))",
        explanation: "Accumulating every score gives 307. The average 307 / 4 rounds to 76.75."
      }
    }),
    debug("debug-keyerror", "Debug: reading a key that was never stored", {
      prompt: "The program should print 0 for the Java count, but Python raises a KeyError. The counts dictionary only ever received Python entries. Repair the lookup without changing how counts were built.",
      instructions: [
        "Check which keys the counting loop can possibly have stored.",
        "Java was never in the word list, so no such key exists.",
        "Read the count in a way that supplies 0 for a missing key."
      ],
      starterCode: "counts = {}\nfor word in [\"Python\", \"C\", \"Python\"]:\n    counts[word] = counts.get(word, 0) + 1\nprint(counts[\"Java\"])\n",
      expectedOutput: "0",
      expectedBehaviour: "The console shows 0 with no KeyError.",
      check: {
        exactOutput: "0",
        sourceRequires: [
          { pattern: /\.get\s*\(/, message: "Use counts.get(\"Java\", 0) so a missing key yields the default 0 instead of KeyError." }
        ],
        failure: "The console should show 0. Direct indexing crashes for missing keys; use get() with a default."
      },
      explanation: "\"Java\" was never counted, so counts has no such key and [] raises KeyError. get(\"Java\", 0) returns the default 0.",
      hints: [
        "The counted words are Python and C only - Java has no entry.",
        "Direct indexing assumes the key exists; that assumption is false here.",
        "counts.get(\"Java\", 0) safely returns 0 for the absent key."
      ],
      solution: {
        code: "counts = {}\nfor word in [\"Python\", \"C\", \"Python\"]:\n    counts[word] = counts.get(word, 0) + 1\nprint(counts.get(\"Java\", 0))",
        explanation: "get() returns the default 0 because \"Java\" is not a key, so the program prints 0 instead of raising KeyError."
      }
    }),
    code("independent-count", "Independent practice: count the languages", {
      prompt: "Build counts from [\"Python\", \"C\", \"Python\"] using the get() pattern, then print counts[\"Python\"].",
      instructions: [
        "Start with an empty dictionary counts = {}.",
        "For each word, store counts.get(word, 0) + 1 under that word.",
        "After the loop, print counts[\"Python\"] which is now guaranteed to exist."
      ],
      starterCode: "# Count the words, then print the Python count\n",
      expectedOutput: "2",
      expectedBehaviour: "The console shows 2.",
      check: {
        exactOutput: "2",
        sourceRequires: [
          { pattern: /\.get\s*\(\s*\w+\s*,\s*0\s*\)/, message: "Use counts.get(word, 0) so first-time words start from 0 instead of raising KeyError." }
        ],
        failure: "The console should show 2. Build the counts with get(word, 0) + 1, then print the Python entry."
      },
      explanation: "Python appears twice in the list, so its count reaches 2 through the get()-based pattern, which the final print shows.",
      hints: [
        "An empty dict {} plus get(word, 0) is the standard counting start.",
        "Each visit stores the previous count plus one under the current word.",
        "\"Python\" is visited twice, so after the loop its stored count is 2."
      ],
      solution: {
        code: "counts = {}\nfor word in [\"Python\", \"C\", \"Python\"]:\n    counts[word] = counts.get(word, 0) + 1\nprint(counts[\"Python\"])",
        explanation: "The counting loop stores Python: 2 and C: 1. Printing counts[\"Python\"] shows 2."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Reaching for [] on possibly-missing keys, and averaging before the loop has finished, are the errors to watch for."),
    choice("review", "Lesson review", {
      prompt: "You must print each subject name together with its score from a results dictionary. Which iteration fits best?",
      options: [
        { value: "items", label: "for subject, score in results.items():", feedback: "Correct. items() yields (key, value) pairs, so one unpacking loop prints each subject and its score together." },
        { value: "keysloop", label: "for subject in results: print(subject) only", feedback: "Iterating the dictionary alone visits keys, so scores never appear. You would still need a second lookup per key." },
        { value: "indexloop", label: "for i in range(len(results)): print(results[i])", feedback: "Dictionary keys are names like \"Maths\", not positions 0..n-1. Indexing by i raises KeyError immediately." },
        { value: "valuesloop", label: "for score in results.values(): print(score)", feedback: "values() visits scores without their subject names. The question asks for name and score together, which items() provides." }
      ],
      correct: "items",
      explanation: "When both halves of each pair are needed, items() with pair unpacking is the direct iteration form."
    })
  ],
  commonMistakes: [
    { mistake: "Reading counts[key] during counting, before the key exists.", fix: "Use counts.get(key, 0) + 1 while building counts; direct indexing is safe only after the loop, for keys you know were stored." },
    { mistake: "Computing the average inside the loop from a partial total.", fix: "Accumulate first, divide after the loop ends, when total and len() are final." },
    { mistake: "Forgetting that iterating a dict visits keys, not values.", fix: "for k in d visits keys. Use d.values() for values and d.items() for unpacked pairs." },
    { mistake: "Mutating a list's length while iterating over it.", fix: "Appending during iteration makes the loop visit the new items too. Collect changes and apply them afterwards, or iterate over a copy." }
  ],
  summary: [
    "for over a list visits every item once; pair it with an accumulator to fold items into a result.",
    "Averages are total divided by len(), computed after the loop finishes accumulating.",
    "Iterating a dictionary visits keys; items() yields (key, value) pairs for unpacking.",
    "counts[k] = counts.get(k, 0) + 1 counts occurrences without KeyError on first visits.",
    "Choose keys, values or items iteration according to what the output needs."
  ]
};