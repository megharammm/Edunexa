import { choice, code, debug, read, summary, text } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 3,
  sortOrder: 3,
  title: "Lists and Dictionaries",
  minutes: 36,
  objectives: [
    "Explain what a collection is and why one name holding many values is useful.",
    "Create a list, read items by index (including negative indexes), and update an item.",
    "Add and remove list items with append() and remove(), and measure a list with len().",
    "Create a dictionary, read values by key, and add, update or delete entries.",
    "Test membership with in for both lists and dictionaries, and explain what in checks for each.",
    "Choose a list for ordered positions or a dictionary for lookup by a unique key."
  ],
  prerequisites: [
    "Module 3 Lessons 1 and 2: functions, parameters, return values and scope.",
    "Module 2 Lesson 3: for loops and the accumulator pattern over repeated values.",
    "Module 1 Lessons 4 to 6: strings, variables and indentation."
  ],
  steps: [
    read("hook", "Many values under one name", `
A shopping list, a class register and a stack of exam scores have something in common: each is a **group of related values** handled together. A **collection** stores many values under one name so a program can loop over them, count them, or look one up without inventing a variable per item.

Python's two everyday collections are the **list** and the **dictionary**. A list keeps items in order and addresses them by position - the first student, the last score. A dictionary addresses values by a **key** you choose - \`student["name"]\` - which is perfect when the thing you know is a name or label rather than a position.

This lesson builds both from the ground up: creating them, reading and changing their contents, adding and removing items, checking what they contain, and deciding which one a problem actually needs.
`),
    read("lists", "Lists: order, indexes and length", `
A list literal puts values between square brackets, separated by commas. Items are addressed by **index**, and the first item is index 0 - not 1. Think of the index as an offset from the start: the first item is zero steps away.

\`\`\`python
names = ["Asha", "Ravi", "Mia"]
print(names[0])
print(names[-1])
print(len(names))
print("Ravi" in names)
\`\`\`

Expected output:

\`\`\`output
Asha
Mia
3
True
\`\`\`

Index 0 is Asha, index 1 is Ravi and index 2 is Mia. Negative indexes count from the end: -1 is the last item, -2 the one before it. \`len(names)\` is 3, so the valid indexes are 0, 1 and 2 - asking for \`names[3]\` raises an **IndexError** because there is no fourth item. \`in\` tests whether a value appears anywhere in the list.

Lists can be changed after creation. Item assignment replaces one position, \`append()\` adds at the end, and \`remove()\` deletes the first matching value:

\`\`\`python
scores = [70, 82, 65]
scores[1] = 88
scores.append(90)
scores.remove(70)
print(scores)
print(len(scores))
\`\`\`

Expected output:

\`\`\`output
[88, 65, 90]
3
\`\`\`

After the update the list is [70, 88, 65]; append makes it [70, 88, 65, 90]; remove(70) deletes the first 70, leaving [88, 65, 90]. Notice that \`append\` and \`remove\` change the list **in place** and return None - writing \`scores = scores.append(90)\` would replace your list with None. \`remove\` also raises a ValueError if the value is absent, so check with \`in\` first when unsure.
`),
    read("dicts", "Dictionaries: values under named keys", `
A dictionary stores **key-value pairs** in braces. Instead of a position, each value is reached through a key you choose - usually a string that names the value.

\`\`\`python
student = {"name": "Asha", "course": "Python", "score": 82}
print(student["name"])
student["score"] = 90
student["city"] = "Pune"
del student["course"]
print(student)
print("score" in student)
print("course" in student)
\`\`\`

Expected output:

\`\`\`output
Asha
{'name': 'Asha', 'score': 90, 'city': 'Pune'}
True
False
\`\`\`

Reading uses the key in square brackets. Assigning to an existing key **updates** it (score became 90); assigning to a new key **adds** it (city). \`del\` removes an entry by key. Keys are unique - storing \`"score"\` twice keeps only the latest value - while different keys may hold equal values.

Asking for a key that does not exist raises a **KeyError**: \`student["email"]\` fails after the deletion above if no email key exists. \`in\` checks the **keys**, not the values: \`"score" in student\` is True, while \`90 in student\` is False even though 90 is a value. When a key may be missing, \`student.get("email", "Not set")\` returns a default instead of raising.
`),
    read("choosing", "Choosing between them, and the two missing-item errors", `
Both collections hold many values, but they answer different questions:

- Use a **list** when order matters, duplicates are allowed, or you process every item in turn: a shopping list, a class register, exam scores in the order taken.
- Use a **dictionary** when each item has a unique label and you want to look it up directly: a student profile, a price by product name, a course by course code.

A shopping list is naturally a list (\`["milk", "eggs", "bread"]\`), while the prices you pay are naturally a dictionary (\`{"milk": 45, "eggs": 30}\`) because each product name identifies one price.

The two collections also fail differently when the item is missing, and the error names tell you exactly what to fix:

\`\`\`python
scores = [70, 82]
print(scores[2])
\`\`\`

\`\`\`error
IndexError: list index out of range
\`\`\`

\`\`\`python
record = {"score": 82}
print(record["name"])
\`\`\`\`

\`\`\`error
KeyError: 'name'
\`\`\`

An **IndexError** means the position is outside 0..len-1: check the list's length first. A **KeyError** means the key was never stored: check with \`in\` or use \`get\` with a default. In both cases the fix is to know what the collection actually contains before asking for something.
`),
    choice("check-index", "Knowledge check: reading positions", {
      prompt: "scores = [72, 85, 90]. What do scores[1] and scores[-1] give?",
      options: [
        { value: "85and90", label: "85 and 90", feedback: "Correct. Index 1 is the second item (85), and -1 is the last item (90)." },
        { value: "72and90", label: "72 and 90", feedback: "72 is index 0. Index 1 is the second item, 85." },
        { value: "85and72", label: "85 and 72", feedback: "-1 counts from the end, so it is the last item 90, not 72." },
        { value: "error", label: "An IndexError for scores[1]", feedback: "A three-item list has indexes 0, 1 and 2, so scores[1] is valid and gives 85." }
      ],
      correct: "85and90",
      explanation: "Positive indexes count from 0 at the start; -1 is the last item. For [72, 85, 90] those are 85 and 90."
    }),
    choice("predict-dict", "Predict: update, add and membership", {
      prompt: "record = {\"name\": \"Asha\", \"score\": 82}\nrecord[\"score\"] = 90\nrecord[\"city\"] = \"Pune\"\nprint(record[\"score\"])\nprint(\"city\" in record)\n\nWhat prints?",
      options: [
        { value: "90true", label: "90 then True", feedback: "Correct. score is updated to 90, city is added, and in checks the keys - city now exists." },
        { value: "82true", label: "82 then True", feedback: "The assignment to the existing key score replaces 82 with 90 before the print." },
        { value: "90false", label: "90 then False", feedback: "city was added by assignment, so it is a key and in reports True." },
        { value: "error", label: "A KeyError for city", feedback: "Assigning to a missing key adds it. city exists by the time in checks it." }
      ],
      correct: "90true",
      explanation: "Assignment updates existing keys and creates new ones. in checks keys, so city is found after being added."
    }),
    text("m3-explain-collections", "Explain: when a dictionary beats a list", {
      prompt: "In two or three sentences, explain when you would choose a dictionary instead of a list, and what error appears if you read a key that was never stored.",
      placeholder: "I would use a dictionary when ... A missing key raises ...",
      minLength: 70,
      validateAnswer(value) {
        const mentionsKey = /\bkey/.test(value);
        const mentionsLookup = /\blook\s*up|\blookup|\bby name|\blabel|\bunique|\bposition|\bindex/.test(value);
        const mentionsError = /\bkeyerror|\bkey error|\berror/.test(value);
        if (!mentionsKey || !mentionsLookup || !mentionsError) {
          return { passed: false, feedback: "Cover three ideas: dictionaries are reached by key (a label), that key enables direct lookup, and a missing key raises KeyError." };
        }
        return true;
      },
      explanation: "A dictionary is the right choice when each value has a unique key you can look up directly, instead of a position you must count. Reading a key that was never stored raises KeyError, which in or get() can prevent.",
      wrongFeedback: "Say what the key is for, why lookup by key is better than counting positions here, and name the error for a missing key.",
      hints: [
        "Think about the student profile: do you know the position of the score, or just its label?",
        "A dictionary answers record[\"score\"] directly; a list needs you to remember where the score sits.",
        "The error for a missing dictionary key has a specific name - mention it, and how in or get() avoids it."
      ],
      solution: {
        answer: "I would use a dictionary when each item has a unique key I can look up directly, such as a student's name for their course, instead of remembering a position in a list. Reading a key that was never stored raises KeyError, so I check with in or use get() with a default.",
        explanation: "Keys make lookup direct and self-describing; KeyError is the failure mode for a missing key."
      }
    }),
    code("guided-list", "Guided coding: edit the shopping list", {
      prompt: "shopping starts as [\"milk\", \"eggs\"]. Append \"bread\", replace \"milk\" at index 0 with \"curd\", remove \"eggs\", then print the list and its length.",
      instructions: [
        "Keep the starter list and append \"bread\" to it.",
        "Replace the first item with \"curd\" by assigning to index 0.",
        "Remove \"eggs\", then print the list and len(shopping)."
      ],
      starterCode: "shopping = [\"milk\", \"eggs\"]\n",
      expectedOutput: "['curd', 'bread']\n2",
      expectedBehaviour: "The console shows ['curd', 'bread'] then 2.",
      check: {
        exactOutput: "['curd', 'bread']\n2",
        sourceRequires: [
          { pattern: /\bappend\s*\(/, message: "Use shopping.append(\"bread\") to add the new item." },
          { pattern: /\[\s*0\s*\]\s*=/, message: "Replace the first item by assigning to index 0." },
          { pattern: /\bremove\s*\(/, message: "Remove \"eggs\" with shopping.remove(\"eggs\")." }
        ],
        failure: "The console should show ['curd', 'bread'] then 2. Append bread, assign curd to index 0, remove eggs, and print both lines."
      },
      explanation: "After append the list is [milk, eggs, bread]; index 0 becomes curd; removing eggs leaves [curd, bread] with length 2.",
      hints: [
        "append adds one item at the end: shopping.append(\"bread\").",
        "Assign by position: shopping[0] = \"curd\" replaces milk.",
        "remove deletes by value: shopping.remove(\"eggs\"). Then print the list and len(shopping)."
      ],
      solution: {
        code: "shopping = [\"milk\", \"eggs\"]\nshopping.append(\"bread\")\nshopping[0] = \"curd\"\nshopping.remove(\"eggs\")\nprint(shopping)\nprint(len(shopping))",
        explanation: "The list shrinks to two items in the final order [curd, bread], so its length prints as 2."
      }
    }),
    debug("debug-key", "Debug: the profile key does not exist", {
      prompt: "The program should print Asha's score, 82, but it fails with KeyError: 'marks'. The dictionary is correct - the way the value is read is not. Fix the lookup.",
      instructions: [
        "Read the dictionary literal and list its keys.",
        "Compare the key used in the print with those keys.",
        "Use the real key (or get with a default) and rerun.",
        "Note why KeyError names the missing key in its message."
      ],
      starterCode: "student = {\"name\": \"Asha\", \"score\": 82}\nprint(student[\"marks\"])\n",
      expectedOutput: "82",
      expectedBehaviour: "The console shows 82 with no KeyError.",
      check: {
        exactOutput: "82",
        sourceRequires: [
          { pattern: /\[\s*\"score\"\s*\]|get\(\s*\"score\"/, message: "Read the value with the existing key \"score\", or with get(\"score\")." }
        ],
        failure: "The console should show 82. The dictionary has a score key, not a marks key; use the key that exists."
      },
      explanation: "The literal stores name and score. Asking for marks raises KeyError because no such key exists; student[\"score\"] returns 82.",
      hints: [
        "Print the dictionary first if you like: keys appear before their colons.",
        "KeyError: 'marks' means exactly that key was not found.",
        "Change [\"marks\"] to [\"score\"] - or use student.get(\"score\", 0) if a default is wanted."
      ],
      solution: {
        code: "student = {\"name\": \"Asha\", \"score\": 82}\nprint(student[\"score\"])",
        explanation: "Using the existing key score returns 82, so the program prints the intended value."
      }
    }),
    code("independent-list", "Independent practice: edit the course list", {
      prompt: "courses starts as [\"Python\", \"Java\"]. Append \"SQL\", replace \"Java\" at index 1 with \"C\", remove \"Python\", then print the list.",
      instructions: [
        "Keep the starter list and append \"SQL\".",
        "Assign \"C\" to index 1 to replace Java.",
        "Remove \"Python\" and print the final list."
      ],
      starterCode: "courses = [\"Python\", \"Java\"]\n",
      expectedOutput: "['C', 'SQL']",
      expectedBehaviour: "The console shows ['C', 'SQL'].",
      check: {
        exactOutput: "['C', 'SQL']",
        sourceRequires: [
          { pattern: /\bappend\s*\(/, message: "Append SQL to the list." },
          { pattern: /\[\s*1\s*\]\s*=/, message: "Replace the second item by assigning to index 1." },
          { pattern: /\bremove\s*\(/, message: "Remove Python with courses.remove(\"Python\")." }
        ],
        failure: "The console should show ['C', 'SQL']. Append SQL, assign C to index 1, remove Python, then print the list."
      },
      explanation: "append makes [Python, Java, SQL]; index 1 becomes C; removing Python leaves [C, SQL].",
      hints: [
        "Index 1 is the second item, currently Java.",
        "After the assignment the list is [Python, C, SQL].",
        "remove(\"Python\") leaves exactly two items - print the list itself, not its items."
      ],
      solution: {
        code: "courses = [\"Python\", \"Java\"]\ncourses.append(\"SQL\")\ncourses[1] = \"C\"\ncourses.remove(\"Python\")\nprint(courses)",
        explanation: "The operations leave [C, SQL] in that order, printed with list formatting."
      }
    }),
    code("student-dict", "Independent practice: build a student profile", {
      prompt: "Create profile with name \"Ravi\", course \"Python\" and score 70. Update score to 85, add city \"Delhi\", delete course, then print the dictionary and whether \"city\" is in it.",
      instructions: [
        "Write one dictionary literal with the three starter keys.",
        "Update score and add city by assigning to those keys.",
        "Delete course with del, then print profile and \"city\" in profile."
      ],
      starterCode: "# Create the profile dictionary, update it, then print it\n",
      expectedOutput: "{'name': 'Ravi', 'score': 85, 'city': 'Delhi'}\nTrue",
      expectedBehaviour: "The console shows the updated dictionary then True.",
      check: {
        exactOutput: "{'name': 'Ravi', 'score': 85, 'city': 'Delhi'}\nTrue",
        sourceRequires: [
          { pattern: /\{\s*"name"\s*:\s*"Ravi"[\s\S]*"course"\s*:\s*"Python"[\s\S]*"score"\s*:\s*70\s*\}/, message: "Start from the literal with name, course and score." },
          { pattern: /\[\s*"score"\s*\]\s*=/, message: "Update the score entry by assigning to its key." },
          { pattern: /\[\s*"city"\s*\]\s*=/, message: "Add the city entry by assigning to the new key." },
          { pattern: /\bdel\s+profile\s*\[\s*"course"\s*\]/, message: "Delete the course entry with del profile[\"course\"]." },
          { pattern: /"city"\s+in\s+profile/, message: "Print the membership test \"city\" in profile." }
        ],
        failure: "The console should show the updated dictionary then True. Check each key operation and print the dictionary itself."
      },
      explanation: "Updating score and adding city change the values; deleting course removes the pair. in checks keys, and city is now one, so it prints True.",
      hints: [
        "The literal is {\"name\": \"Ravi\", \"course\": \"Python\", \"score\": 70}.",
        "profile[\"score\"] = 85 updates; profile[\"city\"] = \"Delhi\" adds.",
        "del profile[\"course\"] removes the pair. The printed order follows insertion: name, score, city."
      ],
      solution: {
        code: "profile = {\"name\": \"Ravi\", \"course\": \"Python\", \"score\": 70}\nprofile[\"score\"] = 85\nprofile[\"city\"] = \"Delhi\"\ndel profile[\"course\"]\nprint(profile)\nprint(\"city\" in profile)",
        explanation: "Two assignments update and add, one del removes, and in confirms the city key exists."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Off-by-one indexes and missing dictionary keys cause most collection errors, so check what the collection actually contains before reading from it."),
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
    { mistake: "Using len(list) as the last index.", fix: "Valid indexes run 0 to len - 1. Use -1 for the last item so the code survives list changes." },
    { mistake: "Reading a missing dictionary key with [] and crashing with KeyError.", fix: "Use get(key, default) or check with in first; reserve [] for keys you have guaranteed." },
    { mistake: "Expecting in to test dictionary values.", fix: "in checks keys for a dictionary: \"score\" in student is True, 82 in student is False." },
    { mistake: "Writing scores = scores.append(90).", fix: "append changes the list in place and returns None; call it on its own line." },
    { mistake: "Calling remove() for a value that is not in the list.", fix: "remove raises ValueError when nothing matches; test with in first if the value may be absent." }
  ],
  summary: [
    "A collection stores many related values under one name, so programs can loop, count and look things up.",
    "Lists keep order and are addressed by index from 0; -1 is the last item and len() counts items.",
    "Lists are mutable: item assignment replaces, append adds at the end, and remove deletes a matching value in place.",
    "Dictionaries map unique keys to values; assignment updates existing keys or adds new ones and del removes a pair.",
    "in tests membership - values for a list, keys for a dictionary - and a missing item raises IndexError for lists but KeyError for dictionaries.",
    "Choose a list for ordered positions and a dictionary when a unique label is the natural way to find a value."
  ]
};
