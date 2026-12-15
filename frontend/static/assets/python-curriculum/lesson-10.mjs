import { choice, code, debug, read, summary, text } from "./helpers.mjs";

function hasAny(value, pattern) {
  return pattern.test(value);
}

export const lesson = {
  sortOrder: 10,
  title: "Python Syntax and Indentation",
  minutes: 40,
  objectives: [
    "Explain what syntax means and why Python rejects some statements before running them.",
    "Store a value in a variable using assignment and read it back with print().",
    "Use the Boolean values True and False and the comparison operators >, <, >=, <=, ==, and !=.",
    "Explain how a condition is evaluated and how a basic if statement chooses whether its indented block runs.",
    "Identify the punctuation that commonly causes syntax errors: quotes, parentheses, and colons.",
    "Explain how indentation defines blocks in Python and why inconsistent indentation fails.",
    "Read and fix a SyntaxError or IndentationError using the line number and message."
  ],
  steps: [
    read("hook", "One missing character can stop everything", `
Imagine writing a bank transfer instruction that says "send 500 to account 1234" but leaving out the word "to". A human might guess what you meant. A computer will not. It checks the grammar first, and if the instruction cannot be parsed, it stops before moving any money.

Python behaves the same way. A single missing quotation mark, parenthesis, or colon can stop the whole program. That sounds strict, but it is also a safety feature: Python refuses to guess at an instruction it cannot understand.

This lesson is about the rules that make a Python statement valid — and the invisible rules of **indentation** that decide which lines belong together.
`),
    read("syntax", "Syntax is the grammar of a programming language", `
**Syntax** is the set of rules for writing valid code. It covers spelling, punctuation, and the order of parts. A statement that follows the rules is syntactically valid; a statement that breaks them produces a **SyntaxError**.

This statement is valid:

\`\`\`python
print("Hello")
\`\`\`

These statements are not valid:

\`\`\`python
print("Hello"
\`\`\`

\`\`\`python
print("Hello)
\`\`\`

\`\`\`python
Print("Hello")
\`\`\`

The first is missing a closing parenthesis. The second has mismatched quotation marks. The third uses a capital P; Python is **case-sensitive**, so \`Print\` is a different name and is not defined.

Syntax is checked before the program runs. That is why a syntax error can appear even when the statement would never have been reached in a particular run. Python parses the whole file first, then executes it.

A useful habit is to read the error from the bottom up:

1. The last line names the error type, such as \`SyntaxError\`.
2. The message explains what Python expected.
3. The line number and caret point to where parsing failed.
4. The real mistake may be on the previous line, especially for a missing closing bracket.
`),
    read("variables", "Variables and assignment: storing a value", `
A **variable** is a named place in memory that stores a value. You create a variable with an **assignment** statement. The equals sign (\`=\`) means "store the value on the right in the name on the left":

\`\`\`python
age = 20
print(age)
\`\`\`

Expected output:

\`\`\`output
20
\`\`\`

Read the assignment from left to right: the name \`age\` is created, and the number \`20\` is stored in it. The \`print(age)\` statement then displays the stored value, \`20\` — not the word \`age\`. The name is a label for the value, like a name on a labelled box.

Variables can store text as well as numbers. Text still needs quotes, exactly as in Lesson 8:

\`\`\`python
name = "Asha"
print(name)
\`\`\`

Expected output:

\`\`\`output
Asha
\`\`\`

Assigning again replaces the old value. After \`score = 75\`, a later \`score = 80\` stores \`80\` instead. Variable names are case-sensitive too: \`score\` and \`Score\` are two different names.
`),
    read("booleans", "True, False and comparisons", `
A **Boolean** value is one of two values: \`True\` or \`False\`. They are spelled with a capital first letter. \`true\` and \`false\` (all lowercase) are different names and do not mean the same thing — Python is case-sensitive here as well.

**Comparison operators** compare two values and produce a Boolean result:

| Operator | Meaning | Example |
| --- | --- | --- |
| \`>\` | greater than | \`5 > 3\` is \`True\` |
| \`<\` | less than | \`5 < 3\` is \`False\` |
| \`>=\` | greater than or equal to | \`5 >= 5\` is \`True\` |
| \`<=\` | less than or equal to | \`4 <= 5\` is \`True\` |
| \`==\` | equal to | \`5 == 5\` is \`True\` |
| \`!=\` | not equal to | \`5 != 3\` is \`True\` |

\`\`\`python
print(5 > 3)
print(3 >= 5)
\`\`\`

Expected output:

\`\`\`output
True
False
\`\`\`

The comparison \`5 > 3\` is worked out first and gives \`True\`; \`print()\` displays that Boolean value. A comparison is an expression whose result is always \`True\` or \`False\`.

An expression that Python evaluates to \`True\` or \`False\` and then acts on is called a **condition**. The next step uses conditions with \`if\` statements.
`),    read("indentation", "Indentation creates blocks", `
In many languages, curly braces or keywords mark the beginning and end of a block. Python uses **indentation**: the spaces at the start of a line.

A line that ends with a colon introduces a block. The indented lines after it belong to that block.
Python decides whether the block runs by evaluating a **condition**. An \`if\` statement writes the condition after the word \`if\`. Python evaluates it: if the result is \`True\`, the indented block runs; if the result is \`False\`, the block is skipped and execution continues with the first line after the block. In the example below, the condition is the literal value \`True\`, so the indented line runs.

\`\`\`python
if True:
    print("This line is inside the block")

print("This line is outside the block")
\`\`\`

Expected output:

\`\`\`output
This line is inside the block
This line is outside the block
\`\`\`

Both lines run here because the condition is \`True\`. The difference is structural: the indented line is controlled by the \`if\`; the unindented line is not.
If the condition were \`False\` instead of \`True\`, the indented line would be skipped completely and only the outside line would print. That is the whole decision an \`if\` statement makes: evaluate the condition, then either run the block or skip it.

The standard convention is **four spaces per indentation level**. Python 3 does not allow mixing tabs and spaces in a way that makes the indentation ambiguous. Choose spaces, configure your editor to insert four spaces when you press Tab, and stay consistent.

Correct:

\`\`\`python
if True:
    print("First line")
    print("Second line")
\`\`\`

Incorrect:

\`\`\`python
if True:
    print("First line")
  print("Second line")
\`\`\`

The second version raises \`IndentationError\` because the final line does not match the indentation of the block. It is not "slightly inside"; Python needs an exact, consistent level.

Indentation is not decoration. It changes the meaning of the program. Two lines with the same indentation are siblings in the same block. A line indented further is nested inside the block above it.
`),
    read("errors", "What happens when syntax or indentation is wrong", `
When Python reads a file, it first converts the text into a structure called a **parse tree**. If the text does not follow the grammar, parsing fails and no statements run. This is different from a **runtime error**, which happens while the program is executing.

Three common error types:

- **SyntaxError:** the grammar is broken. Examples: a missing closing parenthesis, an unclosed string, or a missing colon after \`if\`.
- **IndentationError:** the whitespace does not form valid blocks. Examples: an unexpected indent, a missing indent after a colon, or inconsistent indentation.
- **NameError:** the syntax is valid, but a name is used before it is defined. Example: \`Print("Hello")\`.

The difference matters when you debug:

| Error type | When it appears | What to inspect |
| --- | --- | --- |
| SyntaxError | Before execution | Quotes, parentheses, colons, keywords |
| IndentationError | Before execution | Spaces at the start of lines, tabs mixed with spaces |
| NameError | During execution | Spelling, capitalisation, whether a value was assigned |

A syntax error can hide later errors because Python stops parsing at the first problem. Fix one error, run again, and read the next message. Do not try to fix five errors at once.

The line number is a clue, not a verdict. For a missing closing parenthesis, Python may report the error at the end of the file because that is where it finally gave up looking. For an indentation problem, compare the reported line with the line above it.

If the error message mentions \`unexpected indent\`, the line is indented more than Python expects. If it mentions \`expected an indented block\`, the line after a colon is not indented at all. If it mentions \`unindent does not match any outer indentation level\`, the spaces do not line up with any surrounding block.
`),
    choice("check-syntax", "Knowledge check: valid or invalid?", {
      prompt: "Which statement is valid Python?",
      options: [
        { value: "valid", label: "print(\"Hello\")", feedback: "Correct. The function name is lowercase, the string is quoted, and the parentheses match." },
        { value: "capital", label: "Print(\"Hello\")", feedback: "Python is case-sensitive. Print is not the built-in function; print is." },
        { value: "quote", label: "print(\"Hello)", feedback: "The quotation marks do not match. A string must start and end with the same quote character." },
        { value: "paren", label: "print(\"Hello\"", feedback: "The opening parenthesis has no closing partner." }
      ],
      correct: "valid",
      explanation: "Valid syntax requires the exact function name, matching quotes, and balanced parentheses."
    }),
    choice("predict-indent", "Predict the output", {
      prompt: "What does this program display?\n\nscore = 75\nif score >= 50:\n    print(\"Pass\")\nprint(\"Done\")",
      options: [
        { value: "both", label: "Pass\nDone", feedback: "Correct. The condition is true, so the indented line runs; the unindented line always runs." },
        { value: "pass", label: "Pass", feedback: "Done is outside the if block, so it runs after the block regardless of the condition." },
        { value: "error", label: "An IndentationError, because print(\"Done\") is not indented.", feedback: "Unindented code after a block is valid. It simply marks the end of the block." },
        { value: "reversed", label: "Done\nPass", feedback: "Statements run top to bottom. The true if block runs before the final print, so Pass appears first." }
      ],
      correct: "both",
      explanation: "score is 75, which is greater than or equal to 50, so the block runs. The final print is outside the block and runs afterwards."
    }),
    code("guided", "Guided coding: use an indented block", {
      prompt: "Write a program that assigns 80 to a variable named score, then uses an if statement to print exactly Pass when score is at least 50.",
      instructions: [
        "Create a variable named score and assign it the number 80.",
        "Write an if statement that compares score with 50 using >=.",
        "End the if line with a colon.",
        "Indent the print(\"Pass\") line by four spaces.",
        "Run the code, then check your solution."
      ],
      starterCode: "# Assign a score, then print Pass when it is at least 50\n",
      expectedOutput: "Pass",
      expectedBehaviour: "The console shows one line: Pass.",
      check: {
        exactOutput: "Pass",
        sourceRequires: [
          { pattern: /\bscore\s*=\s*80\b/, message: "Assign 80 to a variable named score: score = 80." },
          { pattern: /\bif\s+score\s*>=\s*50\s*:/, message: "Use if score >= 50: — the colon is required." },
          { pattern: /\n[ \t]+print\s*\(\s*["']Pass["']\s*\)/, message: "Indent the print(\"Pass\") line so it belongs to the if block." }
        ],
        failure: "The program should print exactly Pass. Check the variable name, the comparison, the colon, and the indentation."
      },
      explanation: "The assignment stores 80 in score. The if condition is true, so Python executes the indented print() statement and displays Pass.",
      hints: [
        "The first line creates the variable: score = 80.",
        "The if line must end with a colon.",
        "The print statement is inside the if block, so it starts with four spaces."
      ],
      solution: {
        code: 'score = 80\nif score >= 50:\n    print("Pass")',
        explanation: "The colon opens the block, and the four-space indentation places print(\"Pass\") inside it. Because 80 >= 50 is true, the line runs."
      }
    }),
    debug("debug-indent", "Debug: repair the indentation", {
      prompt: "This program should print Yes, but Python reports an IndentationError. Fix the indentation and run it again.",
      instructions: [
        "Read the error message in the console.",
        "The print statement belongs inside the if block.",
        "Indent the print line by four spaces and keep the if line unchanged."
      ],
      starterCode: "if 5 > 3:\nprint(\"Yes\")\n",
      expectedOutput: "Yes",
      expectedBehaviour: "The program runs without an error and displays Yes.",
      check: {
        exactOutput: "Yes",
        sourceRequires: [
          { pattern: /\bif\s+[^\n]+:\s*\r?\n[ \t]+print\s*\(/, message: "The print() line must be indented after the if line." }
        ],
        failure: "The output should be Yes, and the print() line must be indented so it belongs to the if block."
      },
      explanation: "A colon introduces a block, and the block must be indented. Adding four spaces before print() fixes the IndentationError.",
      hints: [
        "The if line ends with a colon, so Python expects an indented block.",
        "The print line currently starts at the left edge, at the same level as if.",
        "Add four spaces before print(\"Yes\")."
      ],
      solution: {
        code: 'if 5 > 3:\n    print("Yes")',
        explanation: "The four-space indent makes print() part of the if block. Since 5 > 3 is true, Yes appears."
      }
    }),
    text("independent-explain", "Independent practice: explain indentation", {
      prompt: "In your own words, explain why indentation matters in Python and what can go wrong when it is inconsistent. Use at least two complete sentences.",
      placeholder: "Indentation matters because ...",
      minLength: 60,
      validateAnswer(value) {
        const block = hasAny(value, /\b(?:block|group|suite|belong|inside|body|part of)\b/i);
        const space = hasAny(value, /\b(?:indent|indentation|spaces|whitespace|tab)\b/i);
        const problem = hasAny(value, /\b(?:error|fail|invalid|inconsistent|wrong|crash|stop)\b/i);
        if (!block || !space) {
          return { passed: false, feedback: "Explain that indentation shows which lines belong together in a block. Mention spaces or whitespace explicitly." };
        }
        if (!problem) {
          return { passed: false, feedback: "Add what goes wrong when indentation is inconsistent, such as an IndentationError." };
        }
        if (String(value).length < 60) {
          return { passed: false, feedback: "Develop the explanation into at least two complete sentences." };
        }
        return true;
      },
      explanation: "Indentation is Python's block structure. Consistent spaces group statements; inconsistent or missing indentation produces an IndentationError before the program runs.",
      wrongFeedback: "Connect three ideas: indentation marks blocks, Python uses spaces for it, and inconsistent spacing causes an error.",
      hints: [
        "Start with what a block is: a group of statements that belong together.",
        "Explain that Python uses spaces at the start of a line, not braces.",
        "Finish with the consequence of inconsistent indentation."
      ],
      solution: {
        answer: "Indentation matters because Python uses spaces at the start of a line to show which statements belong to the same block. If the indentation is inconsistent or missing, Python cannot tell how the lines are grouped and raises an IndentationError before running the program.",
        explanation: "A strong answer names the purpose (grouping), the mechanism (spaces), and the failure mode (IndentationError)."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. Most syntax errors are punctuation problems; most indentation errors are spacing problems."),
    choice("review", "Lesson review", {
      prompt: "A program contains this code:\n\nif True:\n    print(\"One\")\n  print(\"Two\")\n\nWhat is the most likely result?",
      options: [
        { value: "indent", label: "An IndentationError, because the second print line does not match a valid block level.", feedback: "Correct. Two spaces do not match the four-space block, and the line is not at the outer level either." },
        { value: "runs", label: "The program runs and prints One and Two.", feedback: "The inconsistent indentation prevents Python from forming a valid block." },
        { value: "syntax", label: "A SyntaxError caused by the word True.", feedback: "True is a valid Boolean value. The problem is the indentation of the second print line." },
        { value: "two-only", label: "The program prints Two only.", feedback: "An IndentationError is found while Python reads the file, before any statement runs, so nothing is printed." }
      ],
      correct: "indent",
      explanation: "Python requires indentation that matches an existing block level. The two-space line is neither inside the four-space block nor at the outer level, so Python raises an IndentationError."
    })
  ],
  commonMistakes: [
    { mistake: "Using Print instead of print.", fix: "Python is case-sensitive; the built-in function is print, all lowercase." },
    { mistake: "Forgetting a closing parenthesis or quotation mark.", fix: "Check that every opening symbol has a matching closing symbol on the same statement." },
    { mistake: "Leaving out the colon after an if statement.", fix: "An if line ends with a colon; the indented lines that follow form its block." },
    { mistake: "Indenting the first line of a block unevenly.", fix: "Use four spaces per level and keep every line in the same block aligned." },
    { mistake: "Mixing tabs and spaces.", fix: "Configure the editor to insert spaces and use them consistently." },
    { mistake: "Changing many lines at once after one error.", fix: "Fix the first reported error, run again, and read the next message." }
  ],
  summary: [
    "Syntax is the grammar of a programming language; Python checks it before running the program.",
    "SyntaxError usually means broken punctuation or a misspelled keyword.",
    "Python is case-sensitive: print and Print are different names.",
    "Indentation defines blocks. A colon introduces a block, and the block is indented.",
    "Four spaces per level is the standard convention; do not mix tabs and spaces.",
    "IndentationError means the whitespace does not form a valid block.",
    "NameError means the syntax is valid but a name is not defined.",
    "Read the error type, message, and line number before editing; fix one problem at a time.",
    "Your next step is the separate Personal Introduction Generator project in the course outline."
  ]
};