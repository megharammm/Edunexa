import { choice, code, debug, read, summary, text } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 3,
  sortOrder: 5,
  title: "Strings and Text Processing",
  minutes: 34,
  objectives: [
    "Measure, index and slice strings, remembering that indexes start at 0 and slice stops are excluded.",
    "Use upper(), lower(), strip(), split(), join() and replace() to transform text.",
    "Search text with in, startswith(), endswith() and find().",
    "Explain why strings are immutable and how methods return new strings.",
    "Build readable output with f-strings and iterate over characters and words."
  ],
  prerequisites: [
    "Module 3 Lesson 3: lists, indexes, slices and membership.",
    "Module 3 Lesson 4: loops and accumulators over collections.",
    "Module 1 Lesson 4: print() with several values."
  ],
  steps: [
    read("hook", "Most real data arrives as text", `
A student's name, a chat message, one line of a CSV file, a search box query - before anything can become a number, a list or a dictionary, it is usually a string. Text is the most common shape data arrives in, and cleaning it is half of the work.

This lesson covers the string toolkit: measuring and slicing text, the methods that trim and reshape it, searching inside it, and formatting results for a human. The same zero-based indexing you learned for lists applies here, with one important difference: strings cannot be changed in place, so every transformation produces a **new** string.
`),
    read("basics", "Length, indexing, slicing - and immutability", `
A string is an ordered sequence of characters, so len(), indexing and slicing work exactly as they do for lists:

\`\`\`python
name = "Asha"
print(len(name))
print(name[0])
print(name[-1])
print(name[1:3])
\`\`\`

Expected output:

\`\`\`output
4
A
a
sh
\`\`\`

Index 0 is the first character, -1 the last, and the slice \`[1:3]\` copies characters at indexes 1 and 2 - the stop is excluded, exactly like list slices. Valid indexes run from 0 to len - 1.

The difference from lists: strings are **immutable**. You cannot assign to a character:

\`\`\`python
name = "Asha"
name[0] = "a"
\`\`\`

\`\`\`error
TypeError: 'str' object does not support item assignment
\`\`\`

Instead you build a new string: \`"a" + name[1:]\` gives \`"asha"\`, and methods such as \`lower()\` return a changed copy. Rebinding \`name = name.lower()\` replaces the variable's value with the new string; the original is discarded.
`),
    read("methods", "Reshaping text with string methods", `
String methods are functions attached to the string with a dot. Each returns a new string (or a list, for split):

\`\`\`python
raw = "  Asha Rao  "
print(raw.strip())
print(raw.strip().lower())
print("Asha Rao".split())
print("-".join(["a", "b"]))
print("banana".replace("a", "o"))
print("Hello".upper())
\`\`\`

Expected output:

\`\`\`output
Asha Rao
asha rao
['Asha', 'Rao']
a-b
bonono
HELLO
\`\`\`

Read each line as a pipeline. \`strip()\` removes whitespace from both ends - that is why the first line loses its outer spaces. \`split()\` with no argument breaks on runs of whitespace and returns a **list** of words; \`split(",")\` would break on commas instead. \`join()\` is split's inverse: it glues a list of strings with the separator in front of the dot. \`replace()\` swaps every occurrence of one substring for another. Methods chain left to right: \`raw.strip().lower()\` trims first, then lowercases the trimmed result.
`),
    read("search-format", "Searching, formatting and iterating", `
Membership and prefix tests answer most text questions without a loop:

\`\`\`python
title = "Python Basics"
print("Python" in title)
print(title.startswith("Python"))
print(title.endswith("Basics"))
print(title.find("Basics"))
print(f"Course: {title.upper()}")
for ch in "hi":
    print(ch)
\`\`\`

Expected output:

\`\`\`output
True
True
True
7
Course: PYTHON BASICS
h
i
\`\`\`

\`in\` asks whether a substring appears anywhere; \`startswith\` and \`endswith\` check the edges. \`find\` returns the index where the substring begins, or -1 when it is absent - it never raises an error, so compare with -1 rather than assuming a match. An f-string embeds expressions directly in text: \`{title.upper()}\` was evaluated before formatting. Looping over a string visits one character at a time, which is how you count letters, build initials or filter characters.
`),
    choice("check-slice", "Knowledge check: slicing text", {
      prompt: "word = \"Python\". What does word[1:4] give?",
      options: [
        { value: "yth", label: "\"yth\"", feedback: "Correct. Indexes 1, 2 and 3 are y, t and h; the stop 4 is excluded." },
        { value: "ytho", label: "\"ytho\"", feedback: "The stop index is excluded, as with list slices. [1:4] stops before index 4, so o is not included." },
        { value: "Pyt", label: "\"Pyt\"", feedback: "That would be [0:3] - starting from the beginning. [1:4] starts at index 1, the y." },
        { value: "y", label: "\"y\"", feedback: "That would be [1:2], a single character. The slice [1:4] spans three indexes." }
      ],
      correct: "yth",
      explanation: "Slices copy from the start index up to, but not including, the stop index: indexes 1, 2 and 3."
    }),
    choice("predict-method", "Predict: strip then split", {
      prompt: "text = \" a,b \". What does text.strip().split(\",\") return?",
      options: [
        { value: "ab", label: "['a', 'b']", feedback: "Correct. strip removes the outer spaces, then split on commas gives the two clean items." },
        { value: "spaceab", label: "[' a', ' b ']", feedback: "That is split without strip: the spaces stay attached to each item. strip runs first in this chain." },
        { value: "one", label: "['a,b']", feedback: "That would be split() with no separator on a string without spaces - but the separator here is the comma." },
        { value: "error", label: "An error, because split needs a list", feedback: "split works on any string and returns a list; it does not need one as input." }
      ],
      correct: "ab",
      explanation: "Methods chain left to right: strip cleans the ends, then split(\",\") divides on commas."
    }),
    text("m3-explain-strings", "Explain: immutability and cleaning", {
      prompt: "In two or three sentences, explain why raw.strip().split() is safer than raw.split() for a line like \"  Asha Rao  \", and what it means that strings are immutable.",
      placeholder: "strip() removes ... so split ... Strings are immutable, which means ...",
      minLength: 70,
      validateAnswer(value) {
        const mentionsStrip = /\bstrip/.test(value);
        const mentionsSpace = /\bspace|\bwhitespace|\bblank|\bempty/.test(value);
        const mentionsImmutable = /\bimmutable|\bcannot be changed|\bcan't be changed|\bnew string/.test(value);
        if (!mentionsStrip || !mentionsSpace || !mentionsImmutable) {
          return { passed: false, feedback: "Cover three ideas: strip removes the outer whitespace, split then yields only real words, and immutable means operations build new strings instead of changing the original." };
        }
        return true;
      },
      explanation: "strip() removes the leading and trailing spaces so split() produces only the two real words instead of empty items. Immutable means a string's characters can never be changed in place - methods return new strings and you rebind the variable if you want the change.",
      wrongFeedback: "Mention strip, the outer whitespace, and what immutable means for operations on strings.",
      hints: [
        "What does \"  Asha Rao  \".split() return? Try it item by item.",
        "strip() removes whitespace from both ends before anything else runs.",
        "Immutable: name[0] = ... fails; name.lower() returns a new value you can rebind."
      ],
      solution: {
        answer: "strip() removes the leading and trailing spaces, so split() returns only the two real words instead of empty strings. Strings are immutable: their characters cannot be changed in place, so every method returns a new string that I rebind to the variable if I want to keep it.",
        explanation: "Cleaning before splitting avoids empty items, and immutability explains why methods return new values."
      }
    }),
    code("guided-username", "Guided coding: build a username", {
      prompt: "name is \"Asha Rao\". Lowercase it, split it into parts, and build a username from the first letter of the first part plus the whole last part. Print it.",
      instructions: [
        "Start from name = \"Asha Rao\".",
        "Lowercase and split: name.lower().split().",
        "Take the first letter of the first part with parts[0][0], add the last part, and print the result."
      ],
      starterCode: "name = \"Asha Rao\"\n",
      expectedOutput: "arao",
      expectedBehaviour: "The console shows arao.",
      check: {
        exactOutput: "arao",
        sourceRequires: [
          { pattern: /\.lower\s*\(\s*\)/, message: "Lowercase the name so the username has no capitals." },
          { pattern: /\.split\s*\(\s*\)/, message: "Split the name into parts before picking letters." },
          { pattern: /\[\s*0\s*\]\s*\[\s*0\s*\]/, message: "Read the first character of the first part with parts[0][0]." }
        ],
        failure: "The console should show arao. Lowercase, split, then combine the first initial with the last name."
      },
      explanation: "\"Asha Rao\".lower() is \"asha rao\", split gives [\"asha\", \"rao\"], and \"a\" + \"rao\" is arao.",
      hints: [
        "Chain the cleaning steps: name.lower().split() gives ['asha', 'rao'].",
        "parts[0][0] is the first character of the first word: 'a'.",
        "Combine it with parts[-1] (the last word) and print the joined string."
      ],
      solution: {
        code: "name = \"Asha Rao\"\nparts = name.lower().split()\nusername = parts[0][0] + parts[-1]\nprint(username)",
        explanation: "The lowercase split yields two parts; the first initial plus the last name gives arao."
      }
    }),
    debug("debug-unpack", "Debug: too many values to unpack", {
      prompt: "The program should print Asha 82, but Python raises ValueError: too many values to unpack. The line has three comma-separated fields, but only two variables receive them. Fix the reading code.",
      instructions: [
        "Print or reason about parts = line.split(\",\") and count its items.",
        "Either unpack three names or read the fields by index.",
        "Strip the spaces around each field and convert the score to int."
      ],
      starterCode: "line = \"Asha, 82, Python\"\nname, score = line.split(\",\")\nprint(name, int(score))\n",
      expectedOutput: "Asha 82",
      expectedBehaviour: "The console shows Asha 82.",
      check: {
        exactOutput: "Asha 82",
        sourceRequires: [
          { pattern: /\.split\s*\(\s*"\s*,\s*\"\s*\)/, message: "Split the line on commas so each field is separate." },
          { pattern: /\bint\s*\(/, message: "Convert the score text to an integer before printing it." }
        ],
        failure: "The console should show Asha 82. Split the line, then read the name and score fields without assuming exactly two parts."
      },
      explanation: "split(\",\") on the line returns three items, but two variables can only receive two. Reading parts[0] and parts[1] (and stripping them) prints Asha 82.",
      hints: [
        "The error names the problem: more values arrived than variables can hold.",
        "parts = line.split(\",\") gives ['Asha', ' 82', ' Python'] - three items.",
        "Use parts[0].strip() for the name and int(parts[1]) for the score."
      ],
      solution: {
        code: "line = \"Asha, 82, Python\"\nparts = line.split(\",\")\nprint(parts[0].strip(), int(parts[1]))",
        explanation: "Splitting first and then reading fields by index handles any number of comma-separated values."
      }
    }),
    code("independent-words", "Independent practice: clean and count words", {
      prompt: "sentence is \"  python makes text easy  \". Strip it, split it into words, then print the number of words and the first word in capitals.",
      instructions: [
        "Remove the outer spaces with strip().",
        "Split the cleaned text into words.",
        "Print len(words) and words[0].upper(), one per line."
      ],
      starterCode: "sentence = \"  python makes text easy  \"\n",
      expectedOutput: "4\nPYTHON",
      expectedBehaviour: "The console shows 4 then PYTHON.",
      check: {
        exactOutput: "4\nPYTHON",
        sourceRequires: [
          { pattern: /\.strip\s*\(\s*\)/, message: "Strip the outer whitespace first." },
          { pattern: /\.split\s*\(\s*\)/, message: "Split the cleaned sentence into words." },
          { pattern: /\blen\s*\(/, message: "Print the word count with len(words)." }
        ],
        failure: "The console should show 4 then PYTHON. Clean, split, count, then uppercase the first word."
      },
      explanation: "The trimmed sentence has exactly four words, and the first is python, which upper() turns into PYTHON.",
      hints: [
        "Without strip, the leading and trailing spaces are harmless for split() - but strip makes the intent explicit and the count certain.",
        "words = sentence.strip().split() gives four items.",
        "Print len(words) first, then words[0].upper()."
      ],
      solution: {
        code: "sentence = \"  python makes text easy  \"\nwords = sentence.strip().split()\nprint(len(words))\nprint(words[0].upper())",
        explanation: "Four words remain after cleaning, and the first one upper-cased is PYTHON."
      }
    }),
    code("initials", "Independent practice: build initials", {
      prompt: "name is \"asha ravi mia\". Split it and build initials - one uppercase letter per part - using a loop and an accumulator. Print the initials.",
      instructions: [
        "Split the name into lowercase parts.",
        "Start initials as an empty string.",
        "Loop over the parts, adding part[0].upper() to initials each time, then print it."
      ],
      starterCode: "name = \"asha ravi mia\"\n",
      expectedOutput: "ARM",
      expectedBehaviour: "The console shows ARM.",
      check: {
        exactOutput: "ARM",
        sourceRequires: [
          { pattern: /\.split\s*\(\s*\)/, message: "Split the name into parts." },
          { pattern: /\bfor\s+\w+\s+in\s+/, message: "Loop over the parts." },
          { pattern: /\binitials\s*\+=/, message: "Accumulate each initial with +=." },
          { pattern: /\.upper\s*\(\s*\)/, message: "Uppercase each first letter." }
        ],
        failure: "The console should show ARM. Loop over the split parts, adding each uppercased first letter."
      },
      explanation: "Each part contributes its first letter in uppercase: A, R, M. The accumulator joins them into ARM.",
      hints: [
        "parts = name.split() is [\"asha\", \"ravi\", \"mia\"].",
        "Inside the loop, part[0] is the first letter; upper() capitalises it.",
        "initials += part[0].upper() builds the result pass by pass."
      ],
      solution: {
        code: "name = \"asha ravi mia\"\ninitials = \"\"\nfor part in name.split():\n    initials += part[0].upper()\nprint(initials)",
        explanation: "The loop adds A, then R, then M to the accumulator, printing ARM."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Immutability and slice stops cause most string surprises, so reread those two if a result looks off by one."),
    choice("review", "Lesson review", {
      prompt: "A line from a file looks like \"  Asha Rao  \". You want the two words. Which expression is the most reliable?",
      options: [
        { value: "strip-split", label: "line.strip().split()", feedback: "Correct. strip removes the outer whitespace and split() without an argument breaks on any run of whitespace." },
        { value: "split-only", label: "line.split()", feedback: "This works for this exact line because split() ignores runs of whitespace - but strip makes the cleaning explicit and protects code that later joins or compares the raw line." },
        { value: "split-comma", label: "line.split(\",\")", feedback: "There are no commas in the line, so the result is one big item with all the spaces intact." },
        { value: "index", label: "line[0] + line[1]", feedback: "Indexing returns single characters, not words: this gives ' ' and ' '." }
      ],
      correct: "strip-split",
      explanation: "Cleaning first, then splitting, keeps the intent explicit and avoids spaces leaking into the items."
    })
  ],
  commonMistakes: [
    { mistake: "Trying to change a character: name[0] = \"A\".", fix: "Strings are immutable. Build a new string - \"A\" + name[1:] - and rebind the variable." },
    { mistake: "Expecting a slice stop to be included.", fix: "Like list slices, word[1:4] gives indexes 1, 2 and 3. Use word[1:5] to include index 4." },
    { mistake: "Calling a method without parentheses: name.upper instead of name.upper().", fix: "name.upper is the method object; name.upper() calls it and returns the new string." },
    { mistake: "Assuming find() raises an error for missing text.", fix: "find() returns -1 when the substring is absent. Test for -1, or use in for a yes/no answer." },
    { mistake: "Splitting on a comma without stripping the fields.", fix: "\" a, b \".split(\",\") keeps the spaces: [' a', ' b ']. Strip each field, or use split() for whitespace-separated text." }
  ],
  summary: [
    "Strings are ordered character sequences: len(), indexing from 0 and slices with an excluded stop all apply.",
    "Strings are immutable - methods return new strings, and you rebind the variable to keep the change.",
    "strip(), lower(), upper(), replace(), split() and join() cover most text cleaning and reshaping.",
    "split() returns a list of words; join() turns a list back into one string.",
    "in, startswith(), endswith() and find() answer search questions; find() returns -1 when absent.",
    "f-strings embed expressions directly in readable output, and a for loop visits one character at a time."
  ]
};
