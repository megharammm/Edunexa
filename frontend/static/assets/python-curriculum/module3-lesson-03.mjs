import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 3,
  sortOrder: 3,
  title: "Lists and Dictionaries",
  minutes: 30,
  objectives: [
    "Create lists and access items by index, including negative indexes from the end.",
    "Measure a list with len(), test membership with in, and slice a range of items.",
    "Update lists with append() and item assignment without losing track of positions.",
    "Create a dictionary, look values up by key, and use get() with a default for missing keys."
  ],
  prerequisites: [
    "Module 3 Lessons 1 and 2: functions, parameters and return values used with collections.",
    "Module 2 Lesson 3: for loops and the accumulator pattern over repeated values.",
    "Module 1 Lessons 2 and 10: strings, indexing by position is introduced here for lists."
  ],
  steps: [
    read("hook", "Ordered lists and lookup dictionaries", `
A shopping list is ordered: milk before eggs matters, and the first item is special. Your phone contacts work differently: you look someone up **by name** and get their number back. Neither shape replaces the other; programs constantly need both.

Python gives you both shapes. A **list** keeps values in order, addressable by position: \`scores[0]\` is the first score. A **dictionary** maps keys to values, addressable by name: \`record["name"]\` fetches the value stored under the key \`"name"\`. Choosing between them is a design decision you will make in almost every program from now on, so this lesson makes both concrete: indexing, measuring, updating and looking up.
`),
    read("lists", "Lists: order, indexes and len()", `
A list literal stores values between square brackets, separated by commas. Items are addressed by **index**, starting at 0. Negative indexes count back from the end, so \`-1\` is the last item:

\`\`\`python
scores = [70, 82, 65]
print(scores[0])
print(scores[-1])
print(len(scores))
print(90 in scores)
print(scores)
\`\`\`

Expected output:

\`\`\`text
70
65
3
False
[70, 82, 65]
\`\`\`

\`len(scores)\` counts the items (indexes run 0 to 2 for three items). \`90 in scores\` tests membership and answers True or False. Printing the list itself shows the whole sequence in brackets. Two traps deserve attention now: index 3 does not exist in a three-item list (indexes stop at \`len - 1\`), and asking for it raises an **IndexError**; and lists keep whatever order you put them in - there is no automatic sorting unless you ask for it.
`),
    read("updating-dicts", "Updating lists and reading dictionaries", `
Lists are mutable: you can grow and edit them in place. \`append()\` adds one item at the end, and item assignment replaces the value at an index. A **slice** \`scores[:2]\` copies out a range of items - here, everything before index 2:

\`\`\`python
scores = [70, 82, 65]
scores.append(90)
scores[1] = 88
print(scores)
print(scores[:2])
\`\`\`

Expected output:

\`\`\`text
[70, 88, 65, 90]
[70, 88]
\`\`\`

Read the last line carefully: after the update the list is \`[70, 88, 65, 90]\`, and the slice \`scores[:2]\` copies everything before index 2, namely \`[70, 88]\`. Predicting slices exactly, item by item, is a skill this module keeps testing.

A dictionary maps keys to values with braces and colons. Lookup uses the key, not a position:

\`\`\`python
record = {"name": "Asha", "score": 82}
print(record["name"])
print(record.get("course", "Not set"))
\`\`\`

Expected output:

\`\`\`text
Asha
Not set
\`\`\`

Direct indexing \`record["course"]\` would raise a **KeyError** because that key does not exist. \`record.get("course", "Not set")\` returns the default instead, which is the safe way to read values that may be absent. Keys are usually strings (names, labels) or numbers; the same key stored twice keeps only the latest value.
`),
    choice("check-negative", "Knowledge check: counting from the end", {
      prompt: "scores = [70, 82, 65, 90]. Which expressions give the last and first items correctly?",
      options: [
        { value: "neg1first0", label: "scores[-1] is 90 and scores[0] is 70", feedback: "Correct. Index -1 counts back from the end to the last item (90), and index 0 is always the first item (70)." },
        { value: "neg1err", label: "scores[-1] raises an error; indexes start at 1", feedback: "Indexes start at 0, and -1 is defined as the last item. Both expressions in the correct option work as described." },
        { value: "lenfirst", label: "scores[len(scores)] is the last item", feedback: "len(scores) is 4, and index 4 does not exist in a four-item list (valid indexes are 0 to 3). That raises an IndexError." },
        { value: "firstminus", label: "scores[1] is the first item", feedback: "Index 1 is the second item (82). The first item is always index 0 in Python lists." }
      ],
      correct: "neg1first0",
      explanation: "Index 0 is the first item and index -1 is the last. For [70, 82, 65, 90] those values are 70 and 90."
    }),
    choice("predict-update", "Predict: append then slice", {
      prompt: "What does this program print? scores = [70, 82]; scores.append(65); print(scores); print(scores[:2]).",
      options: [
        { value: "full2", label: "[70, 82, 65] then [70, 82]", feedback: "Correct. append adds 65 at the end, and the slice [:2] copies the items before index 2: 70 and 82." },
        { value: "full3", label: "[70, 82, 65] then [70, 82, 65]", feedback: "The slice [:2] stops before index 2, so it contains only two items. The third item (65) is in the full list only." },
        { value: "sorted", label: "[65, 70, 82] then [65, 70]", feedback: "Lists keep insertion order. append puts 65 at the end; nothing sorts the list unless you ask for sorting." },
        { value: "firstonly", label: "[70, 82, 65] then [70]", feedback: "[:2] means everything before index 2, which is two items (indexes 0 and 1), not one. [70] would be [:1]." }
      ],
      correct: "full2",
      explanation: "After append the list is [70, 82, 65]. The slice [:2] takes indexes 0 and 1, printing [70, 82]."
    }),
    code("guided-list", "Guided coding: grow the scores list", {
      prompt: "scores starts as [70, 82, 65]. Append 90, then print the new length and the last score using a negative index.",
      instructions: [
        "Keep the starter list and add scores.append(90).",
        "Print len(scores) on the first output line.",
        "Print scores[-1] on the second output line."
      ],
      starterCode: "scores = [70, 82, 65]\n",
      expectedOutput: "4\n90",
      expectedBehaviour: "Two lines appear: 4 then 90.",
      check: {
        exactOutput: "4\n90",
        sourceRequires: [
          { pattern: /\bappend\s*\(/, message: "Use scores.append(90) to grow the list by one item." },
          { pattern: /\[\s*-1\s*\]/, message: "Use the negative index -1 to reach the last item." }
        ],
        failure: "The console should show 4 then 90. Append 90 first, then print the length and the last item."
      },
      explanation: "append grows the list to four items ending in 90. len() reports 4 and index -1 reads that final 90.",
      hints: [
        "scores.append(90) adds the new score at the end of the list.",
        "len(scores) counts items after the append, so it should be 4.",
        "scores[-1] reads the last item without hard-coding its position."
      ],
      solution: {
        code: "scores = [70, 82, 65]\nscores.append(90)\nprint(len(scores))\nprint(scores[-1])",
        explanation: "After appending, the list has four items. Its length is 4 and its last item, at index -1, is 90."
      }
    }),
    debug("debug-index", "Debug: asking for an index that does not exist", {
      prompt: "The program must print the last score, 65, but Python raises an IndexError. Repair the index without changing the list.",
      instructions: [
        "List the valid indexes for a three-item list before changing anything.",
        "The wanted item is the final one, which also has a negative-index spelling.",
        "Fix the subscript so it addresses an existing item."
      ],
      starterCode: "scores = [70, 82, 65]\nprint(scores[3])\n",
      expectedOutput: "65",
      expectedBehaviour: "The console shows 65 with no IndexError.",
      check: {
        exactOutput: "65",
        sourceRequires: [
          { pattern: /\bscores\s*\[\s*-1\s*\]/, message: "Use scores[-1] to read the last item of the list." }
        ],
        failure: "The console should show 65. Index 3 does not exist in a three-item list; use the last item's index."
      },
      explanation: "Valid indexes for three items are 0, 1 and 2 (or -3, -2, -1). Index 3 is out of range; -1 addresses the final item, 65.",
      hints: [
        "Three items occupy indexes 0, 1 and 2 - there is no index 3.",
        "The last item can be reached with index 2 or with -1.",
        "Use scores[-1] so the code keeps working if the list grows."
      ],
      solution: {
        code: "scores = [70, 82, 65]\nprint(scores[-1])",
        explanation: "Index -1 is the last item, 65. The program prints it without raising an IndexError."
      }
    }),
    code("independent-slice", "Independent practice: the first two languages", {
      prompt: "languages is [\"Python\", \"Java\", \"C\"]. Print only the first two items as a list, using a slice.",
      instructions: [
        "Declare the three-item languages list from the prompt.",
        "Print languages[:2] so indexes 0 and 1 appear as a list.",
        "Check that the output keeps the bracket and quote formatting Python uses for lists."
      ],
      starterCode: "# Declare the languages list, then print its first two items\n",
      expectedOutput: "['Python', 'Java']",
      expectedBehaviour: "The console shows ['Python', 'Java'] on one line.",
      check: {
        exactOutput: "['Python', 'Java']",
        sourceRequires: [
          { pattern: /\[:2\]/, message: "Use the slice [:2] to copy the first two items." }
        ],
        failure: "The console should show ['Python', 'Java']. Print the slice of the list, not two separate items."
      },
      explanation: "The slice [:2] copies indexes 0 and 1 into a new list, which prints with brackets and quoted strings.",
      hints: [
        "A slice starts after the colon syntax: name[:2] means up to index 2, excluded.",
        "Printing the slice shows list formatting, unlike printing items one by one.",
        "The expected line keeps the square brackets and single quotes."
      ],
      solution: {
        code: "languages = [\"Python\", \"Java\", \"C\"]\nprint(languages[:2])",
        explanation: "languages[:2] is the two-item list ['Python', 'Java'], printed with standard list formatting."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Off-by-one indexes and missing dictionary keys cause most collection errors, so double-check lengths before indexing."),
    choice("review", "Lesson review", {
      prompt: "You need to look up a student's course by student name, and names are unique. Which structure fits best?",
      options: [
        { value: "dict", label: "A dictionary mapping names to courses", feedback: "Correct. Lookup by name is exactly what dictionaries do: record[\"Asha\"] returns the stored course directly." },
        { value: "listpos", label: "A list where you remember each name's position", feedback: "Positions shift as lists change, and finding a name means scanning every item. A dictionary depends on the key itself." },
        { value: "twolists", label: "Two parallel lists searched by hand each time", feedback: "Parallel lists are fragile: insertions can misalign names and courses. One dictionary keeps each pair together." },
        { value: "string", label: "One long string joined with commas", feedback: "Splitting and searching text by hand recreates what a dictionary already does safely and directly." }
      ],
      correct: "dict",
      explanation: "Lookup by unique key is the dictionary's purpose. Ordered position-based access is what lists are for."
    })
  ],
  commonMistakes: [
    { mistake: "Indexing with len(list) instead of len(list) - 1 for the last item.", fix: "Valid indexes run 0 to len - 1. Use -1 for the last item so the code survives list changes." },
    { mistake: "Expecting the slice stop to be included.", fix: "Slice stops are excluded, like range stops: scores[:2] gives indexes 0 and 1 only." },
    { mistake: "Reading a missing dictionary key with [] and crashing with KeyError.", fix: "Use get(key, default) when a key may be absent; reserve [] for keys you have guaranteed." },
    { mistake: "Confusing dict keys with list positions.", fix: "Lists are addressed by integer position; dictionaries by their keys. record[0] and record[\"name\"] mean entirely different things." }
  ],
  summary: [
    "Lists keep order and are addressed by index, starting at 0; -1 is the last item.",
    "len() counts items, in tests membership, and slices copy ranges with an excluded stop.",
    "append() grows a list and item assignment replaces the value at an index.",
    "Dictionaries map keys to values; [] raises KeyError for missing keys while get() can supply a default.",
    "Choose lists for ordered positions and dictionaries for lookup by key."
  ]
};