// Python Intermediate - Module 5, Lesson 1: Choosing the Right Structure
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Choosing the Right Structure",
  minutes: 30,
  objectives: [
    "Choose between list, tuple, dict and set by the operations the problem needs.",
    "Count frequencies with a dict instead of repeated list scans.",
    "Remove duplicates while preserving order using a set for membership.",
    "Explain why dict lookup by key beats scanning a list of pairs."
  ],
  prerequisites: [
    "Python Basics: lists, dictionaries, loops.",
    "Module 1: functions, sorted and key functions."
  ],
  steps: [
    read("hook", "The container is an algorithm decision", `
Two programs can solve the same task with the same loops and differ a hundredfold in speed - purely because one stored records in a list and the other in a dict.

Data structures are not neutral shelves. A list answers "what is at position 3?" instantly and "does this value exist?" slowly. A dict answers the second question instantly and the first not at all. A set exists almost entirely to answer membership. Choosing the structure **is** choosing which questions are cheap.

This lesson turns that slogan into practice: frequency counting, order-preserving dedupe, and key-based lookup.
`),
    read("four-structures", "Four containers, four strengths", `
- **List** - ordered, indexable, mutable. Best when position matters or you iterate everything anyway. \`items[3]\`, \`append\`, slicing.
- **Tuple** - ordered and immutable. Best for fixed records that should not change: coordinates, return pairs. Hashable, so tuples can be dict keys and set members.
- **Dict** - key to value mapping. Best when you look things up by identity: \`scores["Ada"]\`. Insertion order is preserved (Python 3.7+).
- **Set** - unordered unique values. Best for membership and uniqueness questions: \`if name in seen\` is effectively instant regardless of size.

\`\`\`python
scores = {"Ada": 9, "Bo": 7}     # lookup by name: dict
tags = ["red", "blue", "red"]    # ordered collection: list
unique = set(tags)               # membership/uniqueness: set
point = (3, 4)                   # fixed pair: tuple
\`\`\`

The wrong-choice cost shows up in patterns like counting frequencies by scanning a list for every word - quadratic in the input - versus one dict increment per word.
`),
    read("patterns", "Three patterns worth memorizing", `
**Frequency counting** with a dict:

\`\`\`python
counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1
\`\`\`

One pass, one increment per word. \`dict.get(key, 0)\` supplies the starting value for first sightings.

**Order-preserving dedupe** with a seen set:

\`\`\`python
seen = set()
unique = []
for item in items:
    if item not in seen:
        seen.add(item)
        unique.append(item)
\`\`\`

The set answers membership in constant time; the list preserves first-seen order. Using \`item not in unique\` (a list) makes the same loop quadratic.

**Lookup by inverting carefully:** building \`{score: name}\` to find a name by score silently overwrites duplicates - two students with score 9 collapse into one entry. The debug exercise is exactly that collision.
`),
    code("guided-frequency", "Count word frequencies with a dict", {
      prompt: "Count how often each word appears in the given list using a dict with counts.get(word, 0) + 1. Print the counts dict, then print the most frequent word (first word wins ties by scanning in list order).",
      instructions: [
        "Start with counts = {} and loop over words.",
        "Each step: counts[word] = counts.get(word, 0) + 1.",
        "Print counts.",
        "Scan words in order tracking the best count with > (strict), then print the best word."
      ],
      starterCode: `words = ["kiwi", "fig", "kiwi", "plum", "fig", "kiwi"]

counts = {}
# Count frequencies with counts.get(word, 0) + 1.

print(counts)

# Find the most frequent word, first one wins ties.
pass
`,
      expectedOutput: "{'kiwi': 3, 'fig': 2, 'plum': 1}\nkiwi",
      expectedBehaviour: "The counts dict prints in first-seen key order, then kiwi as the most frequent word.",
      hints: [
        "counts[word] = counts.get(word, 0) + 1 inside the loop.",
        "Track best_word and best_count; update only when counts[word] > best_count.",
        "Dicts preserve insertion order, so the printout follows first sightings."
      ],
      solution: {
        code: `words = ["kiwi", "fig", "kiwi", "plum", "fig", "kiwi"]

counts = {}
for word in words:
    counts[word] = counts.get(word, 0) + 1

print(counts)

best_word = words[0]
best_count = counts[words[0]]
for word in words:
    if counts[word] > best_count:
        best_count = counts[word]
        best_word = word
print(best_word)
`,
        explanation: "One dict pass counts everything; a strict-> scan keeps the first word among ties."
      },
      support: {
        simpler: "get(word, 0) means: current count, or 0 if this word is new. Add one either way.",
        example: "counts = {}\nfor w in [\"a\", \"b\", \"a\"]:\n    counts[w] = counts.get(w, 0) + 1\nprint(counts)   # {'a': 2, 'b': 1}",
        steps: "1. Loop: counts[word] = counts.get(word, 0) + 1.\n2. Print counts.\n3. Scan with > to find the winner."
      },
      check: {
        exactOutput: "{'kiwi': 3, 'fig': 2, 'plum': 1}\nkiwi",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /\.get\s*\(\s*word\s*,\s*0\s*\)/, message: "Count with counts.get(word, 0) + 1." }
        ],
        sourceForbids: [],
        failure: "Expected the counts dict, then kiwi."
      },
      explanation: "Dict increment counting is one pass; dict print order follows first insertions."
    }),
    code("independent-dedupe-order", "Unique names, first-seen order", {
      prompt: "Remove duplicates from [\"Ada\", \"Bo\", \"Ada\", \"Cy\", \"Bo\", \"Ada\"] preserving first-seen order, using a seen set for membership. Print the resulting list.",
      instructions: [
        "Create seen = set() and unique = [].",
        "For each name: if name not in seen, add to seen and append to unique.",
        "Print unique."
      ],
      starterCode: `names = ["Ada", "Bo", "Ada", "Cy", "Bo", "Ada"]

seen = set()
unique = []

# Keep first sightings only, using the seen set.

print(unique)
`,
      expectedOutput: "['Ada', 'Bo', 'Cy']",
      expectedBehaviour: "Duplicates are removed; first-seen order Ada, Bo, Cy is preserved.",
      hints: [
        "if name not in seen: seen.add(name); unique.append(name)",
        "The set only answers membership; the list keeps the order.",
        "Checking the growing list instead of a set makes this quadratic."
      ],
      solution: {
        code: `names = ["Ada", "Bo", "Ada", "Cy", "Bo", "Ada"]

seen = set()
unique = []

for name in names:
    if name not in seen:
        seen.add(name)
        unique.append(name)

print(unique)
`,
        explanation: "Set membership keeps the loop linear while the list preserves first-seen order."
      },
      support: {
        simpler: "seen remembers who already appeared. New names join unique; repeats are skipped.",
        example: "seen = set()\nfor x in [1, 1, 2]:\n    if x not in seen:\n        seen.add(x)\n        print(x)\n# 1 then 2",
        steps: "1. seen = set(), unique = [].\n2. if name not in seen: add + append.\n3. Print unique."
      },
      check: {
        exactOutput: "['Ada', 'Bo', 'Cy']",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /seen\s*=\s*set\s*\(/, message: "Track membership with a set named seen." },
          { pattern: /\.add\s*\(/, message: "Add first sightings to the seen set." }
        ],
        sourceForbids: [],
        failure: "Expected ['Ada', 'Bo', 'Cy']."
      },
      explanation: "Set for membership, list for order: each structure answers the question it is shaped for."
    }),
    debug("debug-inverted-dict", "The inverted dict loses a student", {
      prompt: "Building {score: name} overwrites Ada because Bo also scored 9, so looking up score 9 prints the wrong name. Rebuild the mapping the correct way and print the name for score 9 by scanning, or by keying the dict by name. The expected print is Ada (first with that score).",
      instructions: [
        "Two names share score 9; a score-keyed dict can hold only one of them.",
        "Key the dict by name instead: scores = {\"Ada\": 9, \"Bo\": 9, \"Cy\": 7}.",
        "Find the first name (in list order Ada, Bo, Cy) whose score equals 9 by scanning the names list, and print it."
      ],
      starterCode: `names = ["Ada", "Bo", "Cy"]
scores = {"Ada": 9, "Bo": 9, "Cy": 7}

by_score = {}
for name in names:
    by_score[scores[name]] = name

print(by_score[9])
`,
      expectedOutput: "Ada",
      expectedBehaviour: "Scanning in list order finds Ada first with score 9.",
      hints: [
        "by_score[9] is Bo: the later write overwrote Ada.",
        "Loop over names in order; the first with scores[name] == 9 wins.",
        "Print that name and stop (break) or guard with a found flag."
      ],
      solution: {
        code: `names = ["Ada", "Bo", "Cy"]
scores = {"Ada": 9, "Bo": 9, "Cy": 7}

for name in names:
    if scores[name] == 9:
        print(name)
        break
`,
        explanation: "Keying by name loses nothing; scanning in order returns the first match instead of the last overwrite."
      },
      support: {
        simpler: "A dict key can appear once. Two 9s cannot both be keys - one name gets overwritten.",
        steps: "1. Delete the by_score build.\n2. Loop names in order; print first with score 9; break."
      },
      check: {
        exactOutput: "Ada",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /scores\[name\]\s*==\s*9/, message: "Scan names comparing scores[name] to 9." }
        ],
        sourceForbids: [
          { pattern: /by_score\[scores\[name\]\]/, message: "Inverting to score keys overwrites duplicates." }
        ],
        failure: "Expected Ada."
      },
      explanation: "Inverted dicts silently drop duplicates; scanning in order preserves the first match."
    }),
    choice("check", "Quick check", {
      prompt: "Which structure answers \"is this exact name already present?\" fastest as the collection grows?",
      options: [
        { value: "set", label: "A set of names - membership stays near-constant time.", feedback: "Correct - hash membership does not degrade with size like list scans." },
        { value: "list", label: "A list, scanned with in.", feedback: "List membership scans from the start every time: linear per check." },
        { value: "tuple", label: "A tuple of names.", feedback: "Tuples scan linearly too, and cannot grow." },
        { value: "string", label: "One long string joined by commas.", feedback: "Substring search scans the whole string and matches partial names too." }
      ],
      correct: "set",
      explanation: "Sets (and dict keys) hash membership; lists and tuples scan."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Counting frequencies by scanning a list for every word (quadratic).
- Inverting a dict and silently overwriting duplicate keys.
- Membership checks against a growing list inside the dedupe loop.
- Choosing structures by habit instead of by the operations needed.
- Assuming set iteration order means anything: sets are for membership, not order.
`),
    choice("review", "Lesson review", {
      prompt: "Records arrive as (name, score) pairs and you repeatedly need the score for a given name. Best structure?",
      options: [
        { value: "dict", label: "A dict keyed by name: scores[name].", feedback: "Correct - direct lookup by identity is the dict's strength." },
        { value: "listpairs", label: "A list of pairs scanned for the name each time.", feedback: "Works for tiny data, degrades linearly per lookup." },
        { value: "set", label: "A set of names plus a parallel list of scores.", feedback: "Two structures to keep in sync for what one dict does." },
        { value: "tuples", label: "A list of tuples indexed by position.", feedback: "Position must be searched anyway; tuples add nothing here." }
      ],
      correct: "dict",
      explanation: "Lookup by key is the dict's one-job excellence; use it directly."
    })
  ],
  commonMistakes: [
    { mistake: "Frequency counting with nested list scans.", fix: "One dict pass with get(key, 0) + 1." },
    { mistake: "Inverted dicts overwriting duplicate keys.", fix: "Key by the unique field; scan in order for first matches." },
    { mistake: "Dedupe membership tested against the result list.", fix: "Keep a seen set alongside the ordered list." },
    { mistake: "Treating sets as ordered.", fix: "Sets answer membership; lists preserve order." }
  ],
  summary: [
    "Structure choice decides which operations are cheap.",
    "Dicts count and look up by key in one pass/one step.",
    "Sets answer membership; lists preserve order - pair them for dedupe.",
    "Inverting mappings loses duplicates silently."
  ]
};