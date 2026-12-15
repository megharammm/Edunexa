import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Introduction to Python",
  minutes: 25,
  objectives: [
    "Describe Python as a high-level, general-purpose, interpreted programming language.",
    "Explain the roles of source code, the Python interpreter, and a .py file.",
    "Identify the parts of a print() statement: function name, parentheses, argument, and quotes.",
    "Predict the output of statements that mix text and numbers."
  ],
  steps: [
    read("hook", "Why Python feels readable", `
Programmers often say Python "reads like English". That is not because Python is simple in every way, but because its creators deliberately reduced visual noise. Where another language might require several lines of setup, Python often lets one clear line do the job.

That readability is one reason Python is used in classrooms, research labs, startups, and large companies. It is also a reason beginners can focus on the logic of a problem instead of fighting punctuation for hours.

But readable does not mean magic. Python still follows exact rules. In this lesson you will learn what Python is, what runs your code, and how to recognise the pieces of a Python statement.
`),
    read("what", "What Python is", `
**Python** is a high-level, general-purpose programming language created by Guido van Rossum and first released in 1991. Each of those words matters:

- **High-level** means Python hides most machine details. You write readable instructions instead of managing processor registers and memory addresses directly.
- **General-purpose** means Python is not limited to one kind of program. It is used for websites, data analysis, automation, artificial intelligence, scientific computing, education, and more.
- **Programming language** means it has grammar, vocabulary, and rules for expressing instructions.

Python is commonly described as an **interpreted language**. You write source code in a file, and the Python interpreter reads and executes it. The interpreter is a program installed on your computer. It is separate from the code editor you use to write the file.

A Python source file normally ends with **.py**, for example \`hello.py\`, \`calculator.py\`, or \`personal_introduction.py\`. The extension helps people and tools recognise the file as Python source code.

Python is popular for several practical reasons: readable syntax, a large standard library, thousands of third-party packages, cross-platform support, and a large community. Popularity is not the same as "best for every task", but it makes Python a strong first language and a useful tool for many real projects.
`),
    read("syntax", "The parts of a Python statement", `
A **statement** is one instruction in a program. This is a statement:

\`\`\`python
print("Hello, Python!")
\`\`\`

Read it from the inside out:

- \`print\` is the **function name**. It is a built-in function that displays values.
- The **parentheses** \`( )\` mark the values you are giving to the function. Programming calls these values **arguments**.
- The **quotation marks** turn the text into a **string**. A string is a sequence of characters treated as text.
- \`Hello, Python!\` is the string's content. The quotes are not displayed; they only tell Python where the text starts and ends.

Python needs both the opening and closing parenthesis, and both quotation marks must match. Single quotes also work:

\`\`\`python
print('Hello, Python!')
\`\`\`

Both statements display the same text. Choose one style and be consistent. The examples in this course mostly use double quotes.

Python is **case-sensitive**. \`print\` is not the same name as \`Print\`. The lowercase version is the built-in function. This is a common first error because capitalisation feels cosmetic in English; in Python it changes the name.
`),
    read("examples", "Three small programs, three outputs", `
Start with the smallest useful program:

\`\`\`python
print("Hello, Python!")
\`\`\`

Expected output:

\`\`\`output
Hello, Python!
\`\`\`

Now add a second statement. Python executes statements from top to bottom:

\`\`\`python
print("Hello, Python!")
print("I am learning to program.")
\`\`\`

Expected output:

\`\`\`output
Hello, Python!
I am learning to program.
\`\`\`

A third example mixes text and a number:

\`\`\`python
print("I have", 2, "questions.")
\`\`\`

Expected output:

\`\`\`output
I have 2 questions.
\`\`\`

Notice that the number \`2\` is not in quotes. It is a number value, not text. \`print()\` can display both. By default, it puts a space between multiple values and starts a new line after the output.

If you run code and nothing appears, check that you actually called \`print()\`, that the parentheses are present, and that you ran the file rather than only saving it.
`),
    choice("check-parts", "Knowledge check: name the parts", {
      prompt: "In the statement print(\"Welcome\"), what is the role of the quotation marks?",
      options: [
        { value: "text", label: "They mark Welcome as a string of text.", feedback: "Correct. The quotes delimit text; they are not printed." },
        { value: "comment", label: "They turn the line into a comment.", feedback: "Comments begin with #, not quotation marks." },
        { value: "group", label: "They group the parentheses together.", feedback: "Parentheses group arguments. Quotes identify text." },
        { value: "printed", label: "They are printed along with the words Welcome.", feedback: "The quotes are syntax, not output. Python displays only the text inside them." }
      ],
      correct: "text",
      explanation: "A string is text inside matching single or double quotes. The quotes tell Python where the text begins and ends."
    }),
    choice("predict", "Predict the output", {
      body: "**Before you predict: the `sep` separator.** When `print()` receives more than one value, it joins them with a separator placed between the values. The default separator is a single space (`sep=' '`), so `print('is', 'fun')` shows `is fun`. You can change the separator with the `sep` keyword argument: `print('Python', 'Java', sep='-')` shows `Python-Java`. Keep that in mind for the program below.",
      prompt: "What does this program display?\n\nprint(\"Python\")\nprint(\"is\", \"fun\")",
      options: [
        { value: "two-lines", label: "Python\nis fun", feedback: "Correct. Each print() call ends with a newline, and the two values share a space." },
        { value: "one-line", label: "Python is fun", feedback: "There are two separate print() calls, so the second line starts on a new line." },
        { value: "quotes", label: "\"Python\"\n\"is\", \"fun\"", feedback: "The quotes are syntax, not output. Python displays their contents." },
        { value: "reversed", label: "\"is fun\"\nPython", feedback: "Statements run top to bottom, so Python appears on the first line and is fun on the second." }
      ],
      correct: "two-lines",
      explanation: "Two print() calls produce two lines. The default separator between values is a space, and the default ending is a newline."
    }),
    code("guided", "Guided coding: your first statement", {
      prompt: "Write a program that displays exactly: Python is readable",
      instructions: [
        "Use the print() function.",
        "Put the message inside matching quotation marks.",
        "Run the code, then check your solution."
      ],
      starterCode: "# Write your first Python statement below\n",
      expectedOutput: "Python is readable",
      expectedBehaviour: "The console contains one line: Python is readable",
      check: {
        exactOutput: "Python is readable",
        sourceRequires: [
          { pattern: /\bprint\s*\(/, message: "Your program needs a call to print(). The function name is lowercase." }
        ],
        sourceForbids: [
          { pattern: /\bPrint\s*\(/, message: "Python is case-sensitive. Use print with a lowercase p." }
        ],
        failure: "The program runs, but the output is not exactly Python is readable. Check spelling and the quotation marks."
      },
      explanation: "print() displays its argument. The string is the text inside the quotes, so the output is exactly Python is readable.",
      hints: [
        "Start with the lowercase word print.",
        "Put the message inside the parentheses.",
        "The message must be inside matching quotes: \"Python is readable\"."
      ],
      solution: {
        code: 'print("Python is readable")',
        explanation: "The function name is print, the parentheses contain one string argument, and the quotes are matched."
      }
    }),
    debug("debug", "Debug: fix the capital letter", {
      prompt: "The starter code is supposed to display Python is readable but Python reports an error. Find and fix the mistake.",
      instructions: [
        "Read the error message in the console.",
        "Look carefully at the spelling and capitalisation of the function name.",
        "Run the corrected program and check the output."
      ],
      starterCode: 'Print("Python is readable")\n',
      expectedOutput: "Python is readable",
      expectedBehaviour: "The console contains Python is readable and no error.",
      check: {
        exactOutput: "Python is readable",
        sourceRequires: [
          { pattern: /\bprint\s*\(/, message: "Use the built-in function print, with a lowercase p." }
        ],
        sourceForbids: [
          { pattern: /\bPrint\s*\(/, message: "The name Print is not defined. Python is case-sensitive." }
        ],
        failure: "The output should be exactly Python is readable. Check the function name."
      },
      explanation: "Python treats print and Print as different names. Only print refers to the built-in function.",
      hints: [
        "The error mentions a name that is not defined.",
        "Python cares about uppercase and lowercase letters.",
        "Change only the capital P to a lowercase p."
      ],
      solution: {
        code: 'print("Python is readable")',
        explanation: "Changing Print to print calls the built-in function and removes the error."
      }
    }),
    code("independent", "Independent practice: one call, two values", {
      prompt: "Write one print() statement that displays exactly: Course: Python Basics\nUse two values in the call: the label \"Course:\" and the text \"Python Basics\".",
      instructions: [
        "Use a single print() statement with two values separated by a comma.",
        "Put both values in matching quotation marks.",
        "print() will place one space between the two values."
      ],
      starterCode: "# Display the course label and value\n",
      expectedOutput: "Course: Python Basics",
      expectedBehaviour: "The console contains one line: Course: Python Basics.",
      check: {
        exactOutput: "Course: Python Basics",
        minPrintCalls: 1,
        failure: "The console should contain exactly one line: Course: Python Basics. Use two values in one print() call."
      },
      explanation: "One print() call displays both values. Between two values print() uses a single space by default, giving Course: Python Basics.",
      hints: [
        "Write one print() statement.",
        "Pass two string values separated by a comma.",
        "The second value is \"Python Basics\" with a capital B."
      ],
      solution: {
        code: 'print("Course:", "Python Basics")',
        explanation: "The two string arguments are displayed in order with one space between them."
      }
    }),    summary("recap", "Common mistakes and lesson summary", "Read the common mistakes before the final review. Most early Python errors come from small punctuation or capitalisation differences, not from a lack of intelligence."),
    choice("review", "Lesson review", {
      prompt: "Which statement about Python is accurate?",
      options: [
        { value: "interpreter", label: "Python source code is read and executed by the Python interpreter.", feedback: "Correct. The interpreter runs the source code and reports errors it finds." },
        { value: "compiled", label: "Python can only run after it is converted into a .exe file.", feedback: "Python programs are commonly run directly by the interpreter; an executable is not required." },
        { value: "extension", label: "Python source files must use the .python extension.", feedback: "The common extension is .py, not .python." },
        { value: "string", label: "Python strings must be written without any quotation marks.", feedback: "Text values are written inside matching quotation marks, which make the value a string." }
      ],
      correct: "interpreter",
      explanation: "Python is commonly interpreted: the interpreter reads source code and executes it, reporting syntax or runtime errors along the way."
    })
  ],
  commonMistakes: [
    { mistake: "Writing Print with a capital P.", fix: "Use print; Python is case-sensitive." },
    { mistake: "Forgetting a closing parenthesis or quotation mark.", fix: "Check that every opening symbol has a matching closing symbol." },
    { mistake: "Putting text outside quotation marks.", fix: "Wrap text in matching single or double quotes; numbers can appear without quotes." },
    { mistake: "Saving the file without running it.", fix: "Run the file with the Python interpreter and read the console output." },
    { mistake: "Believing Python is only for AI or only for beginners.", fix: "Python is general-purpose and used across many fields and experience levels." }
  ],
  summary: [
    "Python is a high-level, general-purpose, interpreted programming language.",
    "Source files normally use the .py extension.",
    "The Python interpreter executes source code and reports errors.",
    "A statement is one instruction; print() is a built-in function that displays values.",
    "Strings are text inside matching quotes; the quotes themselves are not printed.",
    "Python executes statements from top to bottom and is case-sensitive."
  ]
};