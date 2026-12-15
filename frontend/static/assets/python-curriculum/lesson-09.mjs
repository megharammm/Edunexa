import { choice, code, debug, read, summary } from "./helpers.mjs";

function meaningfulCommentCount(source) {
  return String(source || "")
    .split(/\r?\n/)
    .filter((line) => {
      const match = line.match(/^\s*#\s*(.+)$/);
      return match && match[1].trim().split(/\s+/).filter(Boolean).length >= 3;
    }).length;
}

function requireMeaningfulComments(source, minimum) {
  if (meaningfulCommentCount(source) >= minimum) return false;
  return {
    passed: false,
    feedback: minimum === 1
      ? "Write at least one meaningful comment in your own words: a short phrase that explains why this part of the program exists. A comment that only repeats the code, or a single word, does not count."
      : "Write at least " + minimum + " meaningful comments in your own words. Each comment should explain the purpose of a section in a short phrase, not simply repeat what the print statement says."
  };
}

export const lesson = {
  sortOrder: 9,
  title: "Comments in Python",
  minutes: 26,
  objectives: [
    "Write single-line and inline comments using #.",
    "Explain why Python ignores comments during execution.",
    "Distinguish useful purpose comments from comments that merely repeat code.",
    "Use comments to document and temporarily disable code without changing output."
  ],
  steps: [
    read("hook", "Code is read more often than it is written", `
You will read your own code again in a week, a month, or a year. You will also read code written by classmates, teachers, and colleagues. In those moments, the computer is not the main audience. A person is.

A **comment** is a note for the human reader. Python ignores it when the program runs. That sounds small, but comments are one of the main ways programmers leave context: why a value was chosen, why a workaround exists, what a section is responsible for, or what should be changed later.

Comments are not decoration, and more is not automatically better. A comment that repeats the code wastes attention. A comment that explains a decision saves it.
`),
    read("syntax", "The syntax of a comment", `
A single-line comment begins with the hash symbol \`#\`. Everything after \`#\` on that line is ignored by Python.

\`\`\`python
# Display a welcome message
print("Welcome to Python!")
\`\`\`

\`\`\`example-output
Welcome to Python!
\`\`\`

The comment does not appear in the output. It is part of the source file, not part of the program's result.

A comment can also appear after a statement. This is called an **inline comment**:

\`\`\`python
print("Hello")  # Display a greeting
\`\`\`

\`\`\`example-output
Hello
\`\`\`

The two spaces before \`#\` are a readability convention, not a requirement. Python accepts \`print("Hello")#Display a greeting\`, but the space makes the code easier to scan.

A comment can explain a group of statements:

\`\`\`python
# Student information
print("Name: Ravi")
print("Course: CSE")
\`\`\`

\`\`\`example-output
Name: Ravi
Course: CSE
\`\`\`

Comments can also be used to temporarily disable a line while testing:

\`\`\`python
# print("This line is paused")
print("This line still runs")
\`\`\`

\`\`\`example-output
This line still runs
\`\`\`

Python has no block-comment syntax like some other languages. To comment several lines, put \`#\` at the start of each line. Editors usually have a shortcut for this.
`),
    read("quality", "Good comments explain purpose, not repetition", `
Compare these two comments:

\`\`\`python
# Print STUDENT PROFILE
print("STUDENT PROFILE")
\`\`\`

\`\`\`python
# The heading comes first so the reader sees the section before the details
print("STUDENT PROFILE")
\`\`\`

The first comment repeats what the code already says. The second explains a decision that is not obvious from the statement alone.

A useful comment might explain:

- **Why** a value or approach was chosen.
- **What** a non-obvious section is responsible for.
- **Which** assumption or limitation applies.
- **What** should be changed when a temporary workaround is removed.

A comment should not:

- narrate every line;
- contradict the code;
- contain old, disabled code without explanation;
- include passwords, API keys, or private student data;
- pretend the code is better than it is.

**Docstrings** are different. A triple-quoted string at the start of a module, function, or class can serve as documentation:

\`\`\`python
def greet():
    """Display a greeting."""
    print("Hello")
\`\`\`

A docstring is a string object, not a comment. Python can store and inspect it. For Module 1, focus on \`#\` comments; you will meet docstrings again when you learn functions.
`),
    read("examples", "Comments in a small program", `
Here is a program with a section comment, an inline comment, and a disabled line:

\`\`\`python
# Display a learner profile
print("STUDENT PROFILE")

# The name is sample data, not a real student record
print("Name: Meera")

print("Course: CSE")  # Short label for the course

# print("Phone: private")  # Disabled until we have consent
print("Goal: Learn Python")
\`\`\`

\`\`\`example-output
STUDENT PROFILE
Name: Meera
Course: CSE
Goal: Learn Python
\`\`\`

The output contains only the active \`print()\` statements. The comments explain context and show that a line is intentionally paused.

A debugging use:

\`\`\`python
print("Step 1")
# print("Step 2")  # Temporarily disabled to isolate a problem
print("Step 3")
\`\`\`

\`\`\`example-output
Step 1
Step 3
\`\`\`

Commenting out code is useful for a short experiment, but do not leave a graveyard of disabled lines in a finished program. Either restore the line, delete it, or explain why it is intentionally disabled.

A comment can also mark a section:

\`\`\`python
# --- Profile details ---
print("Name: Ravi")
print("Course: CSE")

# --- Learning goal ---
print("Goal: Build a study planner")
\`\`\`

Separators made of \`-\` or \`=\` are still comments. They help human readers scan a longer file.
`),
    choice("check-symbol", "Knowledge check: the comment symbol", {
      prompt: "Which symbol begins a single-line comment in Python?",
      options: [
        { value: "hash", label: "#", feedback: "Correct. Everything after # on that line is ignored." },
        { value: "slashes", label: "//", feedback: "That is a comment marker in some other languages, not Python." },
        { value: "dash", label: "--", feedback: "That is used in SQL and some other languages, not Python." },
        { value: "block", label: "/* */", feedback: "That is a block-comment style in some other languages. Python has no block comments; each commented line starts with #." }
      ],
      correct: "hash",
      explanation: "Python uses # for single-line comments. There is no separate // comment syntax."
    }),
    choice("predict-output", "Predict the output", {
      prompt: "What appears when this program runs?\n\n# print(\"Hidden\")\nprint(\"Visible\")",
      options: [
        { value: "visible", label: "Visible", feedback: "Correct. The commented line is ignored; only the active print() runs." },
        { value: "both", label: "Hidden\\nVisible", feedback: "The first print() is inside a comment, so it does not execute." },
        { value: "comment", label: "# print(\"Hidden\")\\nVisible", feedback: "Comments are not displayed. Python ignores the comment text." },
        { value: "same-line", label: "Hidden Visible", feedback: "The commented-out print never runs, so Hidden cannot appear anywhere in the output." }
      ],
      correct: "visible",
      explanation: "A comment is source-code text for humans. Python does not print it or execute it."
    }),
    code("guided", "Guided coding: comment and print", {
      prompt: "Write a comment that explains the greeting, then print exactly: Welcome to Python!",
      instructions: [
        "Start the first line with # and write a meaningful explanation.",
        "Put the print() statement on a separate line.",
        "Run the code and confirm the comment does not appear in the output."
      ],
      starterCode: "",
      expectedOutput: "Welcome to Python!",
      expectedBehaviour: "The console shows only Welcome to Python!, with no comment text.",
      check: {
        exactOutput: "Welcome to Python!",
        minComments: 1,
        custom: (source) => requireMeaningfulComments(source, 1),
        failure: "Add a non-empty # comment and make the output exactly Welcome to Python!."
      },
      explanation: "The comment documents the greeting for a human reader; print() produces the visible output. A meaningful comment explains why the code exists in your own words, which makes the program faster to understand and safer to change later.",
      hints: [
        "The first line should begin with #.",
        "The comment should explain the purpose of the greeting, not just repeat the words.",
        "The print() call goes on its own line."
      ],
      solution: {
        code: '# Display a friendly welcome for the learner\nprint("Welcome to Python!")',
        explanation: "The comment explains the purpose; the print() call produces the output."
      }
    }),
    debug("debug-comment", "Debug: the comment marker is wrong", {
      prompt: "This program is supposed to print only Learning Python, but it produces a SyntaxError. Fix the comment marker.",
      instructions: [
        "Read the error message.",
        "The first line uses a comment style from another language.",
        "Use Python's comment symbol and run the program."
      ],
      starterCode: '// This line should be a comment\nprint("Learning Python")\n',
      expectedOutput: "Learning Python",
      expectedBehaviour: "The program runs and prints Learning Python without an error.",
      check: {
        exactOutput: "Learning Python",
        minComments: 1,
        sourceForbids: [
          { pattern: /^\s*\/\//m, message: "Python does not use // for comments. Start the line with # instead." }
        ],
        failure: "The output should be Learning Python, and the first line should be a valid Python comment."
      },
      explanation: "The // characters are not a Python comment. Replacing them with # makes the line a comment.",
      hints: [
        "The error points at the first line.",
        "Python comments begin with a hash, not two slashes.",
        "Change // to # and keep the explanation."
      ],
      solution: {
        code: '# This line should be a comment\nprint("Learning Python")',
        explanation: "The # makes the first line a comment, so only the print() statement runs."
      }
    }),
    code("independent", "Independent practice: document a profile", {
      prompt: "Write a program with at least two useful comments and three printed lines: a heading, a name line, and a goal line. The output must be exactly:\nMY PROFILE\nName: Ravi\nGoal: Learn Python",
      instructions: [
        "Use at least two comments that explain purpose or context.",
        "Print the three lines in the given order.",
        "Do not let comments appear in the console."
      ],
      starterCode: "",
      expectedOutput: "MY PROFILE\nName: Ravi\nGoal: Learn Python",
      expectedBehaviour: "Three lines appear, with comments present in the source but absent from the output.",
      check: {
        exactOutput: "MY PROFILE\nName: Ravi\nGoal: Learn Python",
        minComments: 2,
        minPrintCalls: 3,
        custom: (source) => requireMeaningfulComments(source, 2),
        failure: "The console should contain MY PROFILE, Name: Ravi, and Goal: Learn Python. The source needs at least two meaningful comments written by you."
      },
      explanation: "Comments explain the source without changing the output. Separate print() calls produce the three visible lines.",
      hints: [
        "Comment the profile section and the goal section separately.",
        "Each print() call should display one line.",
        "Check the exact capitalisation: MY PROFILE, Name, Goal."
      ],
      solution: {
        code: '# Display the profile heading\nprint("MY PROFILE")\n\n# Sample learner details\nprint("Name: Ravi")\nprint("Goal: Learn Python")',
        explanation: "The comments document two sections; the three print() calls produce the visible profile."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the comment mistakes below. The most common is using another language's comment syntax or expecting comments to appear in output."),
    choice("review", "Lesson review", {
      prompt: "Which comment is most useful?",
      options: [
        { value: "why", label: "# Heading first, so the reader sees it in context", feedback: "Correct. It explains a decision that is not obvious from the code alone." },
        { value: "repeat", label: "# Print the heading onto the screen now", feedback: "That repeats what the print statement already says. It adds little for a reader." },
        { value: "secret", label: "# Password for the lab portal is raghav2026", feedback: "Never put secrets in source comments. They can be shared, committed, or leaked." },
        { value: "narrate", label: "# This statement prints the heading line", feedback: "That narrates the statement word for word. A useful comment explains purpose, not repetition." }
      ],
      correct: "why",
      explanation: "Good comments explain purpose, assumptions, or decisions. They do not repeat obvious code or expose private data."
    })
  ],
  commonMistakes: [
    { mistake: "Using // or -- for a Python comment.", fix: "Python single-line comments begin with #." },
    { mistake: "Expecting comments to appear in the output.", fix: "Comments are ignored during execution; only print() output appears." },
    { mistake: "Writing comments that repeat the code word for word.", fix: "Explain why the code exists or what assumption it makes." },
    { mistake: "Leaving commented-out code without an explanation.", fix: "Restore, delete, or explain why the code is intentionally disabled." },
    { mistake: "Treating a triple-quoted docstring as identical to a comment.", fix: "A docstring is a string used for documentation; # is the ordinary comment syntax." },
    { mistake: "Putting private data in comments.", fix: "Never store passwords, keys, or personal information in source files." }
  ],
  summary: [
    "A comment is text for human readers; Python ignores it during execution.",
    "Single-line comments begin with #; inline comments follow a statement.",
    "Good comments explain purpose, decisions, or assumptions.",
    "Comments can temporarily disable code during debugging.",
    "Docstrings are strings used for documentation, not the same as # comments.",
    "Never put secrets or private data in comments."
  ]
};