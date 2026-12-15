import { choice, code, debug, read, summary } from "./helpers.mjs";

export const lesson = {
  sortOrder: 8,
  title: "Understanding print()",
  minutes: 32,
  objectives: [
    "Explain what a function call, argument, and string are in the context of print().",
    "Distinguish text from numbers and predict how print() displays each.",
    "Use multiple values, sep, and end to control output.",
    "Diagnose quotation, separator, and newline mistakes."
  ],
  steps: [
    read("hook", "Output is how a program speaks", `
A program can calculate the perfect answer and still be useless if nobody can see it. Output is the program's voice. In a terminal, \`print()\` is the simplest way to give the program a voice.

At first, \`print()\` looks like a single command: put text in the parentheses and it appears. Soon you will want more control. You will want a label and a value on the same line. You will want a date with hyphens instead of spaces. You will want two print calls to continue on one line. Those needs are exactly what multiple arguments, \`sep\`, and \`end\` solve.

This lesson turns \`print()\` from a magic word into a function you understand.
`),
    read("function", "A function call is a request", `
A **function** is reusable code that performs a task. \`print()\` is a built-in function: it is already available when Python starts.

When you write:

\`\`\`python
print("Hello")
\`\`\`

you are making a **function call**. The name \`print\` identifies the function. The parentheses mark the call. The value inside the parentheses is an **argument**: information the function receives.

\`\`\`diagram
print("Hello")
│     │
│     └── argument: the string "Hello"
└──────── function name
\`\`\`

A function can receive more than one argument:

\`\`\`python
print("Age:", 20)
\`\`\`

Expected output:

\`\`\`output
Age: 20
\`\`\`

The two arguments are separated by a comma inside the call. By default, \`print()\` puts a space between them in the output.

A function may also accept **keyword arguments**, which name an option:

\`\`\`python
print("A", "B", sep="-")
\`\`\`

Here \`sep\` is a keyword argument. The equals sign assigns the value \`"-"\` to that option. The function uses it to decide what goes between the printed values.
`),
    read("values", "Strings, numbers, and the quotes that matter", `
A **string** is text: a sequence of characters inside matching quotes. \`"25"\` is a string containing the characters 2 and 5. \`25\` is a number.

\`\`\`python
print(25)
print("25")
\`\`\`

Expected output:

\`\`\`output
25
25
\`\`\`

The output looks identical, but the values are different. The first is a number; the second is text. This difference matters later: a number can be used in calculations, while a string holds text. Choosing quotes deliberately decides which kind of value you have.

Quotes are syntax, not output. These two statements display the same thing:

\`\`\`python
print("Hello")
print('Hello')
\`\`\`

\`\`\`example-output
Hello
Hello
\`\`\`

Use matching quotes. A string that starts with a double quote and ends with a single quote is not closed correctly.

\`print()\` can display many kinds of values, including numbers, strings, and the results of expressions. In this module, focus on strings and numbers; later modules add collections and formatted output.
`),
    read("sep", "Multiple values and sep", `
When you pass several arguments, \`print()\` displays them in order. Its default separator is a single space.

\`\`\`python
print("Python", "Java", "C")
\`\`\`

\`\`\`example-output
Python Java C
\`\`\`

The \`sep\` keyword argument changes the separator:

\`\`\`python
print("Python", "Java", "C", sep=", ")
\`\`\`

\`\`\`example-output
Python, Java, C
\`\`\`

\`sep=":"\` produces \`A:B:C\`. \`sep="\\n"\` puts each value on its own line, because \\n is the newline character. \`sep=""\` joins the values with no space.

The separator only appears **between** values. It does not appear before the first value or after the last one. With one value, \`sep\` has no visible effect.
`),
    read("end", "end and the newline", `
By default, each \`print()\` call ends with a **newline**. That is why two calls produce two lines.

\`\`\`python
print("Hello")
print("World")
\`\`\`

\`\`\`example-output
Hello
World
\`\`\`

The \`end\` keyword argument changes what is printed after the values:

\`\`\`python
print("Hello", end=" ")
print("World")
\`\`\`

\`\`\`example-output
Hello World
\`\`\`

The first call ends with a space instead of a newline, so the second call continues on the same line. \`end=""\` ends with nothing, joining the outputs directly.

A common mistake is to set \`end\` and then forget that the next \`print()\` will continue on the same line. That is not a bug by itself; it is a design choice. Use it when you want a sentence to continue, and use the default newline when each item should stand alone.

\`sep\` controls the gaps **inside** one call. \`end\` controls what happens **after** the call. Keeping those two ideas separate prevents many confusing outputs.
`),
    choice("check-values", "Knowledge check: number or text?", {
      prompt: "What is the difference between print(50) and print(\"50\")?",
      options: [
        { value: "type", label: "The first prints a number; the second prints a string containing the characters 5 and 0.", feedback: "Correct. The output looks the same, but the values have different types." },
        { value: "output", label: "The first prints 50; the second prints the quote marks too.", feedback: "Quotes are syntax, not output. Both display 50." },
        { value: "error", label: "The second causes an error because numbers cannot be quoted.", feedback: "Quoting a number creates a string; it is valid Python." },
        { value: "neither", label: "Neither statement prints anything until str() is called.", feedback: "print() displays numbers and strings directly. No conversion call is needed for either statement." }
      ],
      correct: "type",
      explanation: "The visible output is the same, but one value is numeric and the other is text. The distinction matters for operations and validation."
    }),
    choice("predict-sep", "Predict the separator", {
      prompt: "What does print(\"A\", \"B\", \"C\", sep=\":\") display?",
      options: [
        { value: "colon", label: "A:B:C", feedback: "Correct. The colon is inserted between each pair of values." },
        { value: "spaces", label: "A B C", feedback: "That is the default separator. The sep argument replaces it with a colon." },
        { value: "trailing", label: "A:B:C:", feedback: "The separator appears between values, not after the last one." },
        { value: "double", label: "A::B::C", feedback: "The separator is inserted once between adjacent values, not twice." }
      ],
      correct: "colon",
      explanation: "sep is placed between adjacent values: A, then :, then B, then :, then C."
    }),
    choice("predict-end", "Predict the ending", {
      prompt: "What appears on the screen?\n\nprint(\"Good\", end=\" \")\nprint(\"morning\")",
      options: [
        { value: "same", label: "Good morning", feedback: "Correct. The first call ends with a space, so the second continues on the same line." },
        { value: "lines", label: "Good\\nmorning", feedback: "The first call does not end with a newline; it ends with a space." },
        { value: "comma", label: "Good, morning", feedback: "No comma was requested. The end value is a space." },
        { value: "joined", label: "Goodmorning", feedback: "That would need end to be an empty string. Here end is a space, so the words stay separated." }
      ],
      correct: "same",
      explanation: "end=\" \" replaces the default newline with a space, so the next print() continues on the same line."
    }),
    code("guided-sep", "Guided coding: control the separator", {
      prompt: "Use one print() call with three values and sep=\":\" so the output is exactly A:B:C.",
      instructions: [
        "Pass the three values A, B, and C.",
        "Use sep=\":\" as a keyword argument.",
        "Do not print the colons as part of a single string; the task is to use the separator."
      ],
      starterCode: "# Use one print call with three values and a colon separator\n",
      expectedOutput: "A:B:C",
      expectedBehaviour: "The console contains one line: A:B:C.",
      check: {
        exactOutput: "A:B:C",
        sourceRequires: [
          { pattern: /\bprint\s*\(/, message: "Use a print() call." },
          { pattern: /\bsep\s*=\s*["']:["']/, message: "Use sep=\":\" to place a colon between the values." }
        ],
        failure: "The output should be A:B:C using one print() call and sep=\":\"."
      },
      explanation: "print() places sep between each pair of values, producing A:B:C.",
      hints: [
        "Write one print() call with three string arguments.",
        "Add sep=\":\" after the values.",
        "The call looks like print(\"A\", \"B\", \"C\", sep=\":\")."
      ],
      solution: {
        code: 'print("A", "B", "C", sep=":")',
        explanation: "The three values are printed in order with a colon between each pair."
      }
    }),
    debug("debug-sep", "Debug: the separator is ignored", {
      prompt: "The program is supposed to print A-B-C, but it prints A B C. Find the mistake and fix it.",
      instructions: [
        "Look at the keyword argument after the values.",
        "The separator should be a hyphen, not the default space.",
        "Run the corrected program."
      ],
      starterCode: 'print("A", "B", "C", sep=" ")\n',
      expectedOutput: "A-B-C",
      expectedBehaviour: "The console contains A-B-C.",
      check: {
        exactOutput: "A-B-C",
        sourceRequires: [
          { pattern: /\bsep\s*=\s*["']-["']/, message: "Set sep to a hyphen: sep=\"-\"." }
        ],
        failure: "The output should be A-B-C. Check the value assigned to sep."
      },
      explanation: "The sep value determines the character between values. Changing it from a space to a hyphen fixes the output.",
      hints: [
        "The three values are already correct.",
        "Only the separator value needs to change.",
        "Replace the space inside sep with a hyphen."
      ],
      solution: {
        code: 'print("A", "B", "C", sep="-")',
        explanation: "sep=\"-\" inserts a hyphen between A, B, and C."
      }
    }),
    code("independent", "Independent practice: a mini profile", {
      prompt: "Write a program that produces exactly these two lines:\nName: Asha\nLanguages: Python, Java, C\nUse a label, the three language values, sep=\", \", and end=\" \" so the label and the language list share one line.",
      instructions: [
        "Print the name line first.",
        "Print the label \"Languages:\" with end=\" \" so the next print continues on the same line.",
        "Then print the three languages with sep=\", \".",
        "Check the exact punctuation and spacing."
      ],
      starterCode: "# Build the profile output\n# Line 1: the name\n# Line 2: the label with end, then the languages with sep\n",
      expectedOutput: "Name: Asha\nLanguages: Python, Java, C",
      expectedBehaviour: "Two lines appear with the exact labels and comma-separated languages.",
      check: {
        exactOutput: "Name: Asha\nLanguages: Python, Java, C",
        sourceRequires: [
          { pattern: /\bend\s*=\s*["'] ["']/, message: "Use end=\" \" on the label so the languages continue on the same line." },
          { pattern: /\bsep\s*=\s*["']\s*,\s*["']/, message: "Use sep=\", \" for the language list so the values are separated by a comma and a space." }
        ],
        failure: "The console should contain exactly two lines: Name: Asha and Languages: Python, Java, C."
      },
      explanation: "The label call ends with a space instead of a newline, so the language call continues on the same line and uses a comma-space separator.",
      hints: [
        "Print the name line first.",
        "Print \"Languages:\" with end=\" \" so the next print stays on the same line.",
        "Then print the three languages with sep=\", \"."
      ],
      solution: {
        code: 'print("Name: Asha")\nprint("Languages:", end=" ")\nprint("Python", "Java", "C", sep=", ")',
        explanation: "The label call ends with a space, the language call joins three values with a comma-space separator, and the final newline ends the second line."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the common print() mistakes before the final check. Most are quotation or separator problems."),
    choice("review", "Lesson review", {
      prompt: "Which statement correctly explains the difference between sep and end?",
      options: [
        { value: "inside-after", label: "sep controls what appears between values in one call; end controls what appears after the call.", feedback: "Correct. One is internal spacing; the other is the ending." },
        { value: "reverse", label: "sep controls the ending; end controls the spacing between values.", feedback: "That reverses the two options." },
        { value: "same", label: "They are two names for the same setting.", feedback: "They affect different parts of the output." },
        { value: "caps", label: "sep changes capitalisation; end changes how many values print.", feedback: "Neither option controls capitalisation or the number of values. sep spaces values apart; end finishes the line." }
      ],
      correct: "inside-after",
      explanation: "sep sits between arguments; end follows the final argument. Both have defaults: a space and a newline."
    })
  ],
  commonMistakes: [
    { mistake: "Writing print(Hello) without quotes.", fix: "Use print(\"Hello\") for text; without quotes Python looks for a variable named Hello." },
    { mistake: "Quoting a number when you need a number.", fix: "Use print(25) for a number and print(\"25\") for text; choose deliberately." },
    { mistake: "Expecting sep to add a trailing separator.", fix: "sep appears only between values, not after the last one." },
    { mistake: "Forgetting that end changes where the next print continues.", fix: "Use end=\" \" only when you want the next output on the same line." },
    { mistake: "Using mismatched quotes.", fix: "Start and end a string with the same quote character." }
  ],
  summary: [
    "print() is a built-in function that displays values.",
    "A function call uses parentheses; the values inside are arguments.",
    "Strings are text inside matching quotes; numbers are numeric values.",
    "Multiple arguments are separated by a space by default.",
    "sep changes the separator between values.",
    "end changes what is printed after the values; the default is a newline.",
    "The same visible output can come from different value types, so choose types deliberately."
  ]
};