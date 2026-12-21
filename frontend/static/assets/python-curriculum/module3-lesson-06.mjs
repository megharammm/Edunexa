import { choice, code, debug, read, summary, text } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 3,
  sortOrder: 6,
  title: "Nested Data and Safe Lookups",
  minutes: 36,
  objectives: [
    "Read a list of dictionaries and a dictionary of lists one level at a time.",
    "Chain an outer position with an inner key (or the reverse) and predict the result.",
    "Modify nested data - append to a nested list, replace a nested value - and see the change in the outer structure.",
    "Look up uncertain keys with in or get() instead of crashing with KeyError.",
    "Distinguish an IndexError (bad position) from a KeyError (missing key) inside nested data."
  ],
  prerequisites: [
    "Module 3 Lesson 3: lists, dictionaries, indexing and membership.",
    "Module 3 Lesson 4: loops over lists and dictionaries with accumulators.",
    "Module 3 Lesson 5: string methods used to clean text values."
  ],
  steps: [
    read("hook", "Real records are collections inside collections", `
A class register is a list of students, and each student is a record with a name, a score and maybe a list of marks. A student profile is a dictionary whose scores value is itself a list. Real data rarely arrives flat: it nests.

Nested data is not a new data type - it is the same lists and dictionaries you already know, stacked. The skill is reading them **one level at a time**: first get the outer item, then look inside it. This lesson practises that outside-in reading, changing inner values, and asking for uncertain keys safely so a missing field does not crash the program.
`),
    read("list-of-dicts", "A list of dictionaries", `
The most common shape in real programs is a list of records, where each record is a dictionary:

\`\`\`python
students = [
    {"name": "Asha", "score": 82},
    {"name": "Ravi", "score": 91},
]
print(students[0]["name"])
print(students[1]["score"])
for student in students:
    print(student["name"], student["score"])
\`\`\`

Expected output:

\`\`\`output
Asha
91
Asha 82
Ravi 91
\`\`\`

Read \`students[0]["name"]\` from the outside in: \`students[0]\` selects the first dictionary, and \`["name"]\` reads a key inside it. The loop makes this natural: \`student\` is already one dictionary per pass, so only the inner key remains. Mixing the levels up - \`students["name"]\` - fails with TypeError, because a list needs a position, not a key.
`),
    read("dict-of-lists", "A dictionary of lists", `
The reverse nesting stores a list under a key:

\`\`\`python
profile = {"name": "Asha", "scores": [70, 82]}
profile["scores"].append(90)
print(profile["scores"][0])
print(profile["scores"][-1])
print(len(profile["scores"]))
print(profile)
\`\`\`

Expected output:

\`\`\`output
70
90
3
{'name': 'Asha', 'scores': [70, 82, 90]}
\`\`\`

\`profile["scores"]\` returns the inner list, and append changes that list **in place** - the final print shows 90 stored inside the dictionary. Chained brackets read further: \`profile["scores"][0]\` is the first score, \`[-1]\` the last. If you need a copy rather than the stored list, slice it: \`profile["scores"][:]\`.
`),
    read("safe-lookups", "Safe lookups: check before you read", `
Square brackets assume the item exists. For data you did not create - a profile from a form, a record from a file - that assumption is risky:

\`\`\`python
student = {"name": "Asha", "score": 82}
print(student.get("email", "not set"))
if "email" in student:
    print(student["email"])
else:
    print("no email")
\`\`\`

Expected output:

\`\`\`output
not set
no email
\`\`\`

\`get(key, default)\` returns the default when the key is absent and never raises. An \`if key in student\` guard keeps [] safe when you really need the stored value. The same discipline applies to positions: check \`len(items)\` before reading \`items[i]\`, because a list read beyond its end raises **IndexError**, while a dictionary read with a missing key raises **KeyError**. For nested data, verify one level at a time - check the outer key, then the inner one - instead of chaining brackets blindly.
`),
    choice("check-nested-index", "Knowledge check: reading nested positions", {
      prompt: "students = [{\"name\": \"Asha\", \"score\": 82}, {\"name\": \"Ravi\", \"score\": 91}]. What is students[1][\"score\"]?",
      options: [
        { value: "91", label: "91", feedback: "Correct. students[1] is Ravi's dictionary, and its score is 91." },
        { value: "82", label: "82", feedback: "82 belongs to students[0]. Position 1 selects the second record." },
        { value: "ravi", label: "\"Ravi\"", feedback: "\"Ravi\" is the value of the name key. The requested key is score." },
        { value: "error", label: "A KeyError", feedback: "Both the position 1 and the key \"score\" exist, so the lookup succeeds." }
      ],
      correct: "91",
      explanation: "Read outside in: position 1 selects the second dictionary, then the score key returns 91."
    }),
    choice("predict-nested-update", "Predict: appending inside a dictionary", {
      prompt: "profile = {\"name\": \"Asha\", \"scores\": [70]}\nprofile[\"scores\"].append(80)\nprint(profile[\"scores\"])\nprint(profile[\"scores\"][1])\n\nWhat prints?",
      options: [
        { value: "list80", label: "[70, 80] then 80", feedback: "Correct. append changes the stored list, and index 1 reads the new item." },
        { value: "list70", label: "[70] then an IndexError", feedback: "append did add 80 to the stored list, so index 1 now exists." },
        { value: "none", label: "None then 80", feedback: "append returns None, but the first print shows profile[\"scores\"] - the list itself - not the return value." },
        { value: "keyerror", label: "A KeyError for scores", feedback: "scores was created in the literal, so the key exists." }
      ],
      correct: "list80",
      explanation: "The nested list is modified in place; printing it shows both items and index 1 is 80."
    }),
    text("m3-explain-nested", "Explain: why check before reading?", {
      prompt: "In two or three sentences, explain why student.get(\"email\", \"not set\") or an in check is safer than student[\"email\"], and say which error the unsafe version raises.",
      placeholder: "student[\"email\"] assumes ... If the key is missing ... get() instead ...",
      minLength: 60,
      validateAnswer(value) {
        const mentionsMissing = /\bmissing|\bnot (?:exist|stored|present)|\babsent|\bnever/.test(value);
        const mentionsError = /\bkeyerror|\bkey error/.test(value);
        const mentionsSafe = /\bget\b|\bin\b|\bdefault|\bcheck/.test(value);
        if (!mentionsMissing || !mentionsError || !mentionsSafe) {
          return { passed: false, feedback: "Cover three ideas: the key may be missing, [] raises KeyError, and get or in supplies a safe alternative." };
        }
        return true;
      },
      explanation: "Square brackets assume the key exists; a missing key raises KeyError. get(key, default) returns a fallback, and in lets you check before indexing.",
      wrongFeedback: "Name the assumption, the KeyError, and the safe alternative.",
      hints: [
        "What does student[\"email\"] do when email was never stored?",
        "The error for a missing dictionary key has a specific name.",
        "get returns a default without storing anything; in only tests."
      ],
      solution: {
        answer: "student[\"email\"] assumes the key exists, but if email is missing it raises KeyError and stops the program. get(\"email\", \"not set\") returns a default instead, and an in check lets me decide what to do without an exception.",
        explanation: "Uncertain keys need get or a membership check; [] is only safe once existence is guaranteed."
      }
    }),
    code("guided-profile", "Guided coding: edit a nested profile", {
      prompt: "Create profile = {\"name\": \"Asha\", \"scores\": [70, 82]}. Append 90 to the scores list, replace the first score with 75, then print the name, the scores list and the number of scores.",
      instructions: [
        "Write the dictionary literal with name and scores.",
        "Append 90 to profile[\"scores\"], then assign 75 to profile[\"scores\"][0].",
        "Print the name, the scores list and len(profile[\"scores\"]), one per line."
      ],
      starterCode: "# Create the profile, edit its nested list, then print it\n",
      expectedOutput: "Asha\n[75, 82, 90]\n3",
      expectedBehaviour: "Three lines appear: Asha, [75, 82, 90] and 3.",
      check: {
        exactOutput: "Asha\n[75, 82, 90]\n3",
        sourceRequires: [
          { pattern: /\{\s*"name"\s*:\s*"Asha"[\s\S]*"scores"\s*:\s*\[\s*70\s*,\s*82\s*\]/, message: "Start from the profile literal with name and scores." },
          { pattern: /\[\s*"scores"\s*\]\s*\.append\s*\(/, message: "Append through the key: profile[\"scores\"].append(90)." },
          { pattern: /\[\s*"scores"\s*\]\s*\[\s*0\s*\]\s*=/, message: "Replace the first score with profile[\"scores\"][0] = 75." },
          { pattern: /\blen\s*\(/, message: "Print the nested list length with len(profile[\"scores\"])." }
        ],
        failure: "The console should show Asha, [75, 82, 90] and 3. Check each nested bracket pair."
      },
      explanation: "The nested list ends as [75, 82, 90]: append adds 90, then index 0 is replaced by 75. Its length is 3.",
      hints: [
        "The literal is {\"name\": \"Asha\", \"scores\": [70, 82]}.",
        "profile[\"scores\"] is the inner list - call append on that expression.",
        "Assign to profile[\"scores\"][0] to change 70 into 75."
      ],
      solution: {
        code: "profile = {\"name\": \"Asha\", \"scores\": [70, 82]}\nprofile[\"scores\"].append(90)\nprofile[\"scores\"][0] = 75\nprint(profile[\"name\"])\nprint(profile[\"scores\"])\nprint(len(profile[\"scores\"]))",
        explanation: "Outer key first, then the list operation: append, index assignment and len all work on profile[\"scores\"]."
      }
    }),
    debug("debug-nested-index", "Debug: an index inside a nested list", {
      prompt: "The program should print 90, Asha's second score, but Python raises IndexError: list index out of range. The dictionary and the list are both correct - the inner index is not.",
      instructions: [
        "Print grades[\"Asha\"] alone to see the inner list.",
        "Count its items and list the valid indexes.",
        "Change the inner index so it addresses an existing score."
      ],
      starterCode: "grades = {\"Asha\": [82, 90], \"Ravi\": [70]}\nprint(grades[\"Asha\"][2])\n",
      expectedOutput: "90",
      expectedBehaviour: "The console shows 90 with no IndexError.",
      check: {
        exactOutput: "90",
        sourceRequires: [
          { pattern: /grades\s*\[\s*"Asha"\s*\]\s*\[\s*-?1\s*\]/, message: "Read the last score with grades[\"Asha\"][-1] (or index 1)." }
        ],
        failure: "The console should show 90. A two-item list has no index 2; use 1 or -1."
      },
      explanation: "Asha's list has indexes 0 and 1. Index 2 is out of range; index 1 (or -1) is 90.",
      hints: [
        "grades[\"Asha\"] is [82, 90] - two items.",
        "Two items occupy indexes 0 and 1.",
        "Use [1] for the second item or [-1] for the last, which is the same here."
      ],
      solution: {
        code: "grades = {\"Asha\": [82, 90], \"Ravi\": [70]}\nprint(grades[\"Asha\"][-1])",
        explanation: "-1 reads the last score of the inner list, 90, without assuming its exact length."
      }
    }),
    code("independent-students", "Independent practice: print each record", {
      prompt: "students is a list of two dictionaries with name and score. Loop over it and print \"name score\" for each student on its own line.",
      instructions: [
        "Write the list literal from the prompt: Asha 82, then Ravi 91.",
        "Loop with for student in students.",
        "Inside the loop, print student[\"name\"] and student[\"score\"] separated by a space."
      ],
      starterCode: "# Build the students list, loop, and print each record\n",
      expectedOutput: "Asha 82\nRavi 91",
      expectedBehaviour: "Two lines appear: Asha 82 and Ravi 91.",
      check: {
        exactOutput: "Asha 82\nRavi 91",
        sourceRequires: [
          { pattern: /\bfor\s+\w+\s+in\s+students\b/, message: "Loop over the students list." },
          { pattern: /\[\s*"name"\s*\]/, message: "Read each record's name key." },
          { pattern: /\[\s*"score"\s*\]/, message: "Read each record's score key." }
        ],
        failure: "The console should show Asha 82 then Ravi 91. Loop the list and read the two keys inside each record."
      },
      explanation: "Each pass binds one dictionary to student, so the inner keys read that record's values in order.",
      hints: [
        "students = [{\"name\": \"Asha\", \"score\": 82}, {\"name\": \"Ravi\", \"score\": 91}]",
        "In the loop, student is one dictionary - no outer index needed.",
        "print(student[\"name\"], student[\"score\"]) prints both values on one line."
      ],
      solution: {
        code: "students = [{\"name\": \"Asha\", \"score\": 82}, {\"name\": \"Ravi\", \"score\": 91}]\nfor student in students:\n    print(student[\"name\"], student[\"score\"])",
        explanation: "The loop visits each record once and prints its two fields in order."
      }
    }),
    code("update-nested", "Independent practice: keep a count in sync", {
      prompt: "club starts as {\"members\": [\"Asha\", \"Ravi\"], \"count\": 2}. Append \"Mia\" to the members list, update count to the real length, then print the members list and the count.",
      instructions: [
        "Write the club literal from the prompt.",
        "Append Mia to club[\"members\"].",
        "Set club[\"count\"] to len(club[\"members\"]) - do not hardcode 3 - then print both values."
      ],
      starterCode: "# Build the club dictionary, add a member, sync the count\n",
      expectedOutput: "['Asha', 'Ravi', 'Mia']\n3",
      expectedBehaviour: "The console shows the three-member list then 3.",
      check: {
        exactOutput: "['Asha', 'Ravi', 'Mia']\n3",
        sourceRequires: [
          { pattern: /\[\s*"members"\s*\]\s*\.append\s*\(/, message: "Append through the key: club[\"members\"].append(\"Mia\")." },
          { pattern: /\[\s*"count"\s*\]\s*=\s*len\s*\(/, message: "Set count from len(club[\"members\"]) instead of a literal." }
        ],
        failure: "The console should show the three names then 3. Append first, then derive count from the length."
      },
      explanation: "The list grows to three items and count is recomputed from it, so the two entries cannot drift apart.",
      hints: [
        "club[\"members\"] is the list - append to that expression.",
        "After appending, len(club[\"members\"]) is 3.",
        "Assign the length to club[\"count\"] so both values agree."
      ],
      solution: {
        code: "club = {\"members\": [\"Asha\", \"Ravi\"], \"count\": 2}\nclub[\"members\"].append(\"Mia\")\nclub[\"count\"] = len(club[\"members\"])\nprint(club[\"members\"])\nprint(club[\"count\"])",
        explanation: "Deriving count from the list keeps the summary honest after every change."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Read nested data one level at a time, and check uncertain keys before using brackets."),
    choice("review", "Lesson review", {
      prompt: "You receive records shaped like {\"name\": \"Asha\", \"scores\": [82, 90]} and must find Asha's average. What is the right first move?",
      options: [
        { value: "inner", label: "Read record[\"scores\"] to get the list, then loop over it for the total", feedback: "Correct. Get the inner list first, then apply the Lesson 4 accumulator to it." },
        { value: "outer", label: "Loop over the dictionary itself, treating each pass as a score", feedback: "Looping the dictionary yields its keys (strings), not scores. Read the scores value first." },
        { value: "index", label: "Use record[0] to get the first score", feedback: "A dictionary is not indexed by position; record[0] raises KeyError unless 0 is literally a key." },
        { value: "sum", label: "Call sum(record) and divide by 2", feedback: "sum() over a dictionary adds its keys, not its values, and 2 is only right for this exact list." }
      ],
      correct: "inner",
      explanation: "Nested work happens in layers: select the inner list by key, then process it with the tools from earlier lessons."
    })
  ],
  commonMistakes: [
    { mistake: "Chaining brackets and guessing which level failed.", fix: "Print or store one level at a time: outer = students[0], then outer[\"name\"]. The error line then tells you exactly which level broke." },
    { mistake: "Using [] for a key that may not exist.", fix: "Use get(key, default) or an in check for data you did not create; reserve [] for keys you have verified." },
    { mistake: "Mixing list positions with dictionary keys.", fix: "Lists take integers (students[0]), dictionaries take keys (student[\"name\"]). Read from the outside in." },
    { mistake: "Forgetting that appending to a nested list changes the outer structure.", fix: "profile[\"scores\"].append(x) modifies the list stored in the dictionary - that is usually what you want, but know it happened." },
    { mistake: "Confusing IndexError with KeyError.", fix: "IndexError means a position is out of range for a list; KeyError means a dictionary has no such key. The traceback names the collection involved." }
  ],
  summary: [
    "Nested data is lists and dictionaries stacked - read it from the outside in, one level at a time.",
    "students[0][\"name\"] selects the first record, then a key inside it.",
    "profile[\"scores\"] returns the inner list, so list methods and indexes chain after it.",
    "For uncertain keys use get(key, default) or check with in; [] assumes the key exists.",
    "A list read past its end raises IndexError; a missing dictionary key raises KeyError.",
    "When a summary value like count can be derived from a list, compute it with len() so it never drifts."
  ]
};
