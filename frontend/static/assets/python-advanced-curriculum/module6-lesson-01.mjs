// Python Advanced - Module 6, Lesson 1: Regex in Practice
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Regex in Practice",
  minutes: 30,
  objectives: [
    "Use regular expressions to parse structured text patterns.",
    "Choose between search, match, fullmatch and finditer.",
    "Extract named groups safely from a matched string.",
    "Avoid greedy patterns when parsing delimited fields."
  ],
  prerequisites: [
    "Python Intermediate: strings, loops and dictionaries.",
    "Module 5: thinking about real workloads and edge cases."
  ],
  steps: [
    read("hook", "Regex is a sharp tool for structured text", `
Regular expressions describe text patterns. They are useful when data has a stable shape but is not already split into clean fields: log lines, timestamps, IDs, simple markup, or filenames.

The goal is not to use regex everywhere. If a string has a fixed delimiter, \`split()\` may be clearer. If the format is a full parser problem like HTML or a programming language, a real parser is safer.

Regex shines in the middle: patterns that are too irregular for split, but too small to justify a full parser.
`),
    read("api", "The core re API", `
The \`re\` module gives several entry points:

\`\`\`python
import re

re.search(pattern, text)     # find first match anywhere
re.match(pattern, text)      # match only at the start
re.fullmatch(pattern, text)  # whole string must match
re.finditer(pattern, text)   # iterator of match objects
\`\`\`

Named groups make extracted data readable:

\`\`\`python
m = re.search(r"(?P<level>INFO|ERROR):(?P<code>\d+)", line)
if m:
    print(m.group("level"), m.group("code"))
\`\`\`

Raw strings (\`r"..."\`) are important because backslashes have meaning in regex patterns.
`),
    read("greedy", "Greedy vs non-greedy", `
Quantifiers like \`*\` and \`+\` are greedy by default: they consume as much as they can while still allowing the whole pattern to match.

\`\`\`python
text = "<b>one</b><b>two</b>"
re.findall(r"<b>.*</b>", text)   # ['<b>one</b><b>two</b>']
re.findall(r"<b>.*?</b>", text)  # ['<b>one</b>', '<b>two</b>']
\`\`\`

The \`?\` after \`*\` makes it non-greedy. This matters when parsing repeated delimiters.

When possible, be even more specific than non-greedy: a pattern like \`[^<]+\` ("one or more non-< characters") says exactly what is allowed.
`),
    code("guided-log", "Parse a structured log line", {
      prompt: "Extract the level and request id from each log line using a named-group regex.",
      instructions: [
        "Compile or use a regex with named groups level and req.",
        "Use re.finditer to walk the lines in order.",
        "Print level=req for each match."
      ],
      starterCode: `import re

text = """INFO req=42 user=asha\\nERROR req=99 user=ravi\\nINFO req=7 user=mei"""

pattern = re.compile(r"(?P<level>INFO|ERROR)\\s+req=(?P<req>\\d+)")
# TODO: iterate matches and print f"{level}={req}"
`,
      expectedOutput: "INFO=42\nERROR=99\nINFO=7",
      expectedBehaviour: "The regex parses each line's level and request id and prints them in order.",
      hints: [
        "Use pattern.finditer(text).",
        "Read groups with m.group('level') and m.group('req').",
        "Print the formatted string for each match."
      ],
      solution: {
        code: `import re

text = """INFO req=42 user=asha\\nERROR req=99 user=ravi\\nINFO req=7 user=mei"""

pattern = re.compile(r"(?P<level>INFO|ERROR)\\s+req=(?P<req>\\d+)")
for m in pattern.finditer(text):
    print(f"{m.group('level')}={m.group('req')}")`,
        explanation: "Named groups document what each captured piece means. finditer streams matches in order without building an extra intermediate list of tuples by hand."
      },
      support: {
        simpler: "search finds one match; finditer finds each match in sequence.",
        example: `import re
for m in re.finditer(r"(?P<n>\\d+)", "a1 b2"):
    print(m.group("n"))`,
        steps: "1. Compile the pattern.\n2. Loop over finditer(text).\n3. Print level=req for each match."
      },
      check: {
        exactOutput: "INFO=42\nERROR=99\nINFO=7",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /finditer/, message: "Use finditer to iterate over matches." },
          { pattern: /group\(['"]level['"]\)/, message: "Extract the named level group." },
          { pattern: /group\(['"]req['"]\)/, message: "Extract the named req group." }
        ],
        sourceForbids: [],
        failure: "Iterate over the regex matches and print level=req for each line."
      },
      explanation: "Regex parsing works best when the pattern names the fields you need and rejects the rest by structure."
    }),
    code("independent-tags", "Extract tag values", {
      prompt: "Extract the values inside <tag>...</tag> markers and print them one per line.",
      instructions: [
        "Use a non-greedy pattern or a character-class pattern.",
        "Return/print values in order of appearance.",
        "Do not include the tags in the output."
      ],
      starterCode: `import re

text = "<tag>alpha</tag><tag>beta</tag><tag>gamma</tag>"
# TODO: print each tag value on its own line
`,
      expectedOutput: "alpha\nbeta\ngamma",
      expectedBehaviour: "The pattern captures only the inner text for each tag pair in order.",
      hints: [
        "A pattern like r'<tag>(.*?)</tag>' captures the inner text.",
        "Use finditer or findall and print each value.",
        "Non-greedy .*? prevents one match from swallowing everything."
      ],
      solution: {
        code: `import re

text = "<tag>alpha</tag><tag>beta</tag><tag>gamma</tag>"
for m in re.finditer(r"<tag>(.*?)</tag>", text):
    print(m.group(1))`,
        explanation: "The non-greedy group captures the smallest text that makes the whole pattern match, so each tag pair is parsed separately."
      },
      support: {
        simpler: "Capture the part you want in parentheses, then read group(1).",
        example: `import re
m = re.search(r"<tag>(.*?)</tag>", "<tag>x</tag>")
print(m.group(1))`,
        steps: "1. Write a pattern for <tag>...</tag>.\n2. Capture the inner value.\n3. Print each captured value."
      },
      check: {
        exactOutput: "alpha\nbeta\ngamma",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /<tag>/, message: "Match the <tag> markers." },
          { pattern: /group\(1\)|findall/, message: "Extract the captured inner value." }
        ],
        sourceForbids: [],
        failure: "Extract and print each value inside the tag markers in order."
      },
      explanation: "This is a practical parsing task, but for real nested XML/HTML you should use a parser instead of regex."
    }),
    debug("debug-greedy", "Fix a greedy regex", {
      prompt: "The pattern is too greedy and captures from the first tag to the last tag. Fix it so each tag value is printed separately.",
      instructions: [
        "Make the inner wildcard non-greedy.",
        "Keep the same input and output format."
      ],
      starterCode: `import re

text = "<tag>alpha</tag><tag>beta</tag>"
for m in re.finditer(r"<tag>(.*)</tag>", text):
    print(m.group(1))`,
      brokenCode: `import re

text = "<tag>alpha</tag><tag>beta</tag>"
for m in re.finditer(r"<tag>(.*)</tag>", text):
    print(m.group(1))`,
      brokenOutput: "alpha</tag><tag>beta",
      fixedOutput: "alpha\nbeta",
      expectedOutput: "alpha\nbeta",
      diagnosis: ".* is greedy, so it stretches as far as possible while still allowing the final </tag> to match. That merges both tags into one match.",
      fixedCode: `import re

text = "<tag>alpha</tag><tag>beta</tag>"
for m in re.finditer(r"<tag>(.*?)</tag>", text):
    print(m.group(1))`,
      hints: [
        "Add ? after * to make it non-greedy.",
        "The rest of the pattern can stay the same."
      ],
      solution: {
        code: `import re

text = "<tag>alpha</tag><tag>beta</tag>"
for m in re.finditer(r"<tag>(.*?)</tag>", text):
    print(m.group(1))`,
        explanation: "Non-greedy matching stops at the first point where the rest of the pattern can succeed, which separates repeated fields correctly."
      },
      explanation: "Greedy quantifiers are a common source of parsing bugs when the same delimiter appears more than once.",
      support: {
        simpler: ".*? means 'as little as possible'.",
        example: "r'<tag>(.*?)</tag>'"
      },
      rubric: { passed: "Uses a non-greedy capture and prints alpha/beta.", failed: "Change .* to .*?." },
      check: {
        type: "exact-output",
        exactOutput: "alpha\nbeta",
        expectedOutput: "alpha\nbeta",
        sourceRequires: [
          { pattern: /\(\.\*\?\)/, message: "Use a non-greedy capture group (.*?)." }
        ],
        sourceForbids: [
          { pattern: /\(\.\*\)<\/tag>/, message: "Do not use the greedy (.*) capture." }
        ],
        hints: ["Use .*? inside the tag."]
      }
    }),
    summary("m6l1-summary", "Regex for structured text", `
Regular expressions are a practical parsing tool when the text shape is regular enough to describe.

- Use raw strings and the right entry point: \\search\, \fullmatch\, or \finditer\\.
- Named groups make extracted fields readable.
- Greedy quantifiers can over-capture; prefer non-greedy or specific character classes.
- Use a real parser for full formats like nested XML/HTML documents.
`),
    choice("m6l1-choice", "Greedy match", {
      prompt: "You need to extract values from many repeated <tag>...</tag> segments in one line. Which pattern is safer?",
      options: [
        { value: "lazy", label: "r'<tag>(.*?)</tag>'", feedback: "Correct. The non-greedy capture stops at the nearest closing tag for each match." },
        { value: "greedy", label: "r'<tag>(.*)</tag>'", feedback: "Greedy .* can swallow multiple tags into one match." },
        { value: "start", label: "r'^<tag>'", feedback: "This only checks the beginning and does not capture the value." },
        { value: "any", label: "r'.+'", feedback: "This matches almost anything and gives no structure." }
      ],
      correct: "lazy",
      explanation: "When delimiters repeat, a non-greedy or tightly constrained pattern avoids over-matching."
    })
  ],
  commonMistakes: [
    { mistake: "Using greedy .* with repeated delimiters", fix: "Use .*? or a specific character class like [^<]+." },
    { mistake: "Using regex for a full nested document format", fix: "Use a parser such as xml.etree.ElementTree for real XML documents." },
    { mistake: "Forgetting raw strings", fix: "Write regex patterns as r'...' so backslashes are not mangled by Python strings." }
  ],
  summary: [
    "Regex is ideal for small structured-text patterns.",
    "finditer and named groups make parsing readable and ordered.",
    "Use non-greedy or specific patterns when delimiters repeat."
  ]
};
