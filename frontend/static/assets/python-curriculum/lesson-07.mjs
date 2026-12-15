import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  sortOrder: 7,
  title: "Writing Your First Python Program",
  minutes: 30,
  objectives: [
    "Follow the complete write, save, run, inspect, and fix workflow for a .py file.",
    "Explain how statements execute in order and how output reaches the terminal.",
    "Recognise the parts of a complete print() statement and fix common syntax errors.",
    "Write a small multi-line program independently."
  ],
  steps: [
    read("hook", "The first program is a conversation", `
The first program many people write is a greeting. It looks almost too simple:

\`\`\`python
print("Welcome to EduNexa!")
\`\`\`

But something important happens. You write text in a file, a different program reads it, a processor performs work, and characters appear in a terminal. For the first time, the machine is following **your** instructions.

The goal of this lesson is not to memorise a magic line. It is to understand the full loop: create a file, write a statement, save it, run it, read the output, and fix mistakes. Once that loop is reliable, every later program is an extension of it.
`),
    read("anatomy", "The anatomy of a Python program", `
A Python **source file** is a text file whose name ends in \`.py\`. It contains statements. A **statement** is one instruction, such as displaying text.

\`\`\`python
print("Welcome to EduNexa!")
\`\`\`

The parts:

- \`print\` is the function that displays values.
- \`("Welcome to EduNexa!")\` is the call: parentheses contain the argument.
- \`"Welcome to EduNexa!"\` is a string: text inside matching quotes.
- The newline at the end of the line separates this statement from the next one.

A program can contain several statements:

\`\`\`python
print("Welcome to EduNexa!")
print("I am learning Python.")
print("This is my first program.")
\`\`\`

Python executes them from top to bottom. The first line runs, then the second, then the third. Each \`print()\` ends with a newline by default, so each message appears on its own line.

The file name does not decide what the program does; the contents do. A file named \`hello.py\` is a convention, not a requirement. The \`.py\` extension is the important part for Python tooling.
`),
    read("workflow", "Write, save, run, read, fix", `
Here is the complete beginner workflow.

1. **Create a project folder.** For example, \`python-basics\`.
2. **Create a file** inside it, for example \`first_program.py\`.
3. **Write a statement.** Start with one line so there is less to debug.
4. **Save the file.** Editors may show a dot or an unsaved marker until you save.
5. **Open a terminal in the project folder.**
6. **Run the file.** On Windows: \`py first_program.py\` or \`python first_program.py\`. On macOS/Linux: \`python3 first_program.py\`.
7. **Read the output.** If the program printed what you intended, change one thing and run it again.
8. **If there is an error, read it.** The last line names the error type; the line number points to the area to inspect.

Example:

\`\`\`python
print("Welcome to EduNexa!")
\`\`\`

\`\`\`example-output
Welcome to EduNexa!
\`\`\`

Now add a second statement:

\`\`\`python
print("Welcome to EduNexa!")
print("Today I wrote my first program.")
\`\`\`

\`\`\`example-output
Welcome to EduNexa!
Today I wrote my first program.
\`\`\`

A **bug** is a mistake in a program. A **syntax error** is a mistake in the grammar: a missing parenthesis, an unmatched quote, or a misspelled keyword. A **logic error** is a program that runs but produces the wrong result. The first kind stops execution; the second kind can be harder to notice because the program looks healthy.

If nothing appears, check that the file was saved, that you ran the correct file, and that the terminal is in the folder containing it.
`),
    read("examples", "Three progressively larger programs", `
**Program 1: one line.**

\`\`\`python
print("Welcome to EduNexa!")
\`\`\`

\`\`\`example-output
Welcome to EduNexa!
\`\`\`

**Program 2: multiple lines.**

\`\`\`python
print("Welcome to EduNexa!")
print("I am learning Python.")
\`\`\`

\`\`\`example-output
Welcome to EduNexa!
I am learning Python.
\`\`\`

**Program 3: a tiny profile.**

\`\`\`python
print("STUDENT PROFILE")
print("Name: Asha")
print("Course: Computer Science")
print("Goal: Build something useful")
\`\`\`

\`\`\`example-output
STUDENT PROFILE
Name: Asha
Course: Computer Science
Goal: Build something useful
\`\`\`

The third program is not more complex syntactically; it simply has more statements. The order is intentional: the heading appears before the details. If you moved the heading to the bottom, the program would still run, but the output would be less readable. Correctness includes the order and clarity of the output, not only the absence of errors.

An incorrect version:

\`\`\`python
print("Welcome to EduNexa!"
\`\`\`

Python reports a \`SyntaxError\` because the opening parenthesis has no closing partner. The fix is to add \`)\` at the end. Error messages are clues, not insults; they point to the first place the interpreter could not understand.
`),
    choice("check-order", "Knowledge check: execution order", {
      prompt: "What does this program display?\n\nprint(\"First\")\nprint(\"Second\")\nprint(\"Third\")",
      options: [
        { value: "order", label: "First, then Second, then Third on separate lines.", feedback: "Correct. Statements execute from top to bottom." },
        { value: "reverse", label: "Third, then Second, then First.", feedback: "Python does not reverse statements. It starts at the top." },
        { value: "one", label: "First Second Third on one line.", feedback: "Each print() ends with a newline by default, so each appears on its own line." },
        { value: "joined", label: "FirstSecondThird on one line with no spaces.", feedback: "Separate print() calls never join directly. Each call ends its own line with a newline." }
      ],
      correct: "order",
      explanation: "Execution order is the order of the statements. Each default print() call ends with a newline."
    }),
    choice("predict", "Predict the output", {
      prompt: "What appears in the terminal after running this program?\n\nprint(\"A\")\nprint(\"B\")\nprint(\"C\")",
      options: [
        { value: "abc", label: "A\\nB\\nC", feedback: "Correct. Three calls produce three lines." },
        { value: "a-b-c", label: "A-B-C", feedback: "There is no separator between separate print() calls; each call starts a new line." },
        { value: "quotes", label: "\"A\"\\n\"B\"\\n\"C\"", feedback: "Quotes are syntax and are not displayed." },
        { value: "rev-one", label: "C B A", feedback: "Neither the order nor the line breaks match. Each call prints on its own line, top to bottom." }
      ],
      correct: "abc",
      explanation: "Each print() call displays its string and ends with a newline."
    }),
    code("guided", "Guided coding: your first file", {
      prompt: "Write a program that displays exactly these two lines:\nSTUDENT PROFILE\nName: Asha",
      instructions: [
        "Use two print() statements, one per line.",
        "The heading comes first, exactly as shown in capitals.",
        "Run the program and compare the line order with the expected output."
      ],
      starterCode: "# Write a two-line profile program\n",
      expectedOutput: "STUDENT PROFILE\nName: Asha",
      expectedBehaviour: "Two lines appear: the heading first, then the name line.",
      check: {
        exactOutput: "STUDENT PROFILE\nName: Asha",
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /\bprint\s*\(/, message: "Call print() with a lowercase p." }
        ],
        failure: "The console should contain exactly STUDENT PROFILE, then Name: Asha, in that order. Check capitals and the colon."
      },
      explanation: "The first call prints the heading and the second prints the name line. Statements run top to bottom, so the heading appears first.",
      hints: [
        "Start with the first print() statement for the heading.",
        "Put each message in matching quotes on its own line.",
        "The first string is all capitals: \"STUDENT PROFILE\"."
      ],
      solution: {
        code: 'print("STUDENT PROFILE")\nprint("Name: Asha")',
        explanation: "Two calls produce two lines in order: the heading, then the name."
      }
    }),
    debug("debug", "Debug: the missing parenthesis", {
      prompt: "This program should display Profile saved but Python stops with a SyntaxError. Find and fix the missing punctuation.",
      instructions: [
        "Read the error message in the console.",
        "Count the opening and closing parentheses.",
        "Run the fixed program and compare the output."
      ],
      starterCode: 'print("Profile saved"\n',
      expectedOutput: "Profile saved",
      expectedBehaviour: "The program runs without an error and displays Profile saved.",
      check: {
        exactOutput: "Profile saved",
        sourceRequires: [
          { pattern: /\bprint\s*\(\s*["']Profile saved["']\s*\)/, message: "The print() call needs a closing parenthesis after the string." }
        ],
        failure: "The output must be exactly Profile saved. Check that the closing parenthesis is present."
      },
      explanation: "Every opening parenthesis needs a closing parenthesis. The error points at the line where Python could not complete the call.",
      hints: [
        "The string ends with a quotation mark, but the call is not closed.",
        "Add a closing parenthesis at the end of the line.",
        "The fixed line is print(\"Profile saved\")."
      ],
      solution: {
        code: 'print("Profile saved")',
        explanation: "The closing parenthesis completes the function call."
      }
    }),    code("independent", "Independent practice: a three-line introduction", {
      prompt: "Write a program that prints three lines: your name, your course, and one thing you want to build with Python. Use a separate print() statement for each line.",
      instructions: [
        "Use three print() statements.",
        "Use sample details if you do not want to share personal information.",
        "Each line should contain a label and a value, such as Name: Asha.",
        "Check that the console has exactly three non-empty lines."
      ],
      starterCode: "# Print your introduction\n",
      expectedBehaviour: "Three non-empty lines appear, one for each detail.",
      check: {
        minOutputLines: 3,
        minPrintCalls: 3,
        outputPattern: /^(?:.*\n.*\n.*)$/s,
        exampleOutput: "Name: Asha\nCourse: Computer Science\nI want to build: a study planner",
        patternMessage: "Print three separate lines. Each print() call should produce one line.",
        failure: "The program should print three non-empty lines: a name, a course, and something you want to build."
      },
      explanation: "Separate print() calls keep each detail on its own line. Labels make the output easier to read.",
      hints: [
        "Write three print() statements.",
        "Start each message with a label and a colon: Name: ...",
        "The exact content is yours; only the three-line structure is checked."
      ],
      solution: {
        code: 'print("Name: Asha")\nprint("Course: Computer Science")\nprint("I want to build: a study planner")',
        explanation: "Each line has a label and a value, and the three calls produce three lines."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below. A program that runs is not automatically a program that communicates clearly."),
    choice("review", "Lesson review", {
      prompt: "A program runs without an error but displays the heading after the details. What kind of problem is this?",
      options: [
        { value: "logic", label: "A logic or ordering problem: the program runs, but the output is not in the intended order.", feedback: "Correct. Syntax is valid; the sequence of statements does not match the intended result." },
        { value: "syntax", label: "A syntax error, because every wrong order is a grammar error.", feedback: "Ordering is not a grammar error. Python can run the statements in the given order." },
        { value: "install", label: "An installation error, because Python cannot execute out-of-order files.", feedback: "Python executes statements in order; it does not require a particular semantic order." },
        { value: "hardware", label: "A hardware error, because the file itself is stored in the wrong order.", feedback: "The file is stored exactly as written. The problem is the order of the statements inside it." }
      ],
      correct: "logic",
      explanation: "A logic error produces a wrong or unclear result even though the program runs. Reordering the statements fixes it."
    })
  ],
  commonMistakes: [
    { mistake: "Forgetting to save before running.", fix: "Save the file and confirm the editor no longer shows an unsaved marker." },
    { mistake: "Running the wrong file or running from the wrong folder.", fix: "Check the command and the terminal prompt; use cd and list the folder if needed." },
    { mistake: "Missing a closing parenthesis or quotation mark.", fix: "Match every opening symbol with a closing symbol." },
    { mistake: "Typing a shell command inside a Python file.", fix: "Commands such as py hello.py belong in the terminal, not in the .py file." },
    { mistake: "Assuming a running program is correct.", fix: "Compare the output and order with the intended result." }
  ],
  summary: [
    "A Python source file normally ends in .py and contains statements.",
    "Python executes statements from top to bottom.",
    "print() displays its argument and ends with a newline by default.",
    "The write-save-run-read-fix loop is the basic development cycle.",
    "Syntax errors stop execution; logic errors produce a wrong or unclear result.",
    "Read the error type, message, and line number before changing code."
  ]
};