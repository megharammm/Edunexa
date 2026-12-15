import { choice, code, debug, read, summary, text } from "./helpers.mjs";

export const lesson = {
  moduleSortOrder: 3,
  sortOrder: 1,
  title: "Functions and Return Values",
  minutes: 32,
  objectives: [
    "Define a function with def, a parameter list and an indented body, then call it with arguments.",
    "Explain the difference between parameters and arguments and predict what a call prints.",
    "Use return to send a value back to the caller and consume that value in an expression.",
    "Recognise that a function without return produces None, and why printing inside is not returning.",
    "Trace a call through the body, including an early return, and explain why parameters are local names."
  ],
  prerequisites: [
    "Module 2: decisions with if/elif/else and loops with accumulators.",
    "Module 1 Lessons 5 and 6: variables, assignment and indented blocks.",
    "Module 1 Lesson 4: print() used to display computed values."
  ],
  steps: [
    choice("recall-accumulator", "Quick recall: how a total is built", {
      prompt: "Retrieve an idea from Module 2. What does this loop print?\n\ntotal = 0\nfor value in [2, 3, 4]:\n    total += value\nprint(total)",
      options: [
        { value: "9", label: "9", feedback: "Correct. 0 + 2 + 3 + 4 = 9, and print runs after the loop." },
        { value: "0", label: "0", feedback: "total starts at 0, but += updates it on every pass." },
        { value: "234", label: "234", feedback: "+= adds numbers; it does not join them as text." },
        { value: "5", label: "5", feedback: "That stops before the last value. The loop visits every item in the list." }
      ],
      correct: "9",
      explanation: "An accumulator is created before the loop and updated inside it; the final value is printed after the loop finishes."
    }),
    read("hook", "Write the recipe once, cook many times", `
A cook who makes the same sauce for twenty dishes does not reinvent it twenty times. The recipe is written once - ingredients in, steps, sauce out - and each dish calls it with whatever is in the kitchen that day.

Functions are recipes for code. You describe the work once under a name, list the inputs it needs (its **parameters**), and later **call** it whenever that work is required, giving fresh inputs (the **arguments**) each time. The same greeting function can greet Asha, then Ravi, then any name at all - the body is written once.

This lesson teaches the anatomy of a function definition, how calls pass values in, and the crucial difference between printing a result inside a function and **returning** it to the caller.
`),
    read("define-call", "Defining and calling a function", `
A function definition starts with \`def\`, the function name, a bracketed parameter list and a colon. The body is indented, exactly like the block under an \`if\`:

\`\`\`python
def greet(name):
    print("Hello,", name)

greet("Asha")
greet("Ravi")
\`\`\`

Expected output:

\`\`\`output
Hello, Asha
Hello, Ravi
\`\`\`

Terminology worth keeping straight: \`name\` in the definition is a **parameter** (a placeholder the function will receive). \`"Asha"\` and \`"Ravi"\` in the calls are **arguments** (the actual values supplied). When a call runs, Python jumps into the body with the parameter bound to the argument's value, executes the block, and then jumps back to the line after the call. Defining a function does not run its body - only a call does. A function with two parameters receives two arguments:

\`\`\`python
def add(a, b):
    print(a + b)

add(5, 7)
\`\`\`

This prints 12. The body is reusable because \`a\` and \`b\` are placeholders: \`add(10, 20)\` would print 30 without changing a single line of the definition.

The number of arguments must match the number of parameters. \`add(5)\` raises a TypeError because \`b\` never received a value, and \`add(1, 2, 3)\` fails because there is no third parameter to receive 3.
`),
    read("return-value", "return sends a value back to the caller", `
Printing inside a function shows a result to a human, but the caller gets nothing it can use. \`return\` is different: it hands a value back to the exact place that made the call, and the function ends at that point.

\`\`\`python
def double(value):
    return value * 2

result = double(4)
print(result)
print(double(4) + 1)
\`\`\`

Expected output:

\`\`\`output
8
9
\`\`\`

Because the returned value lands in the caller's hands, it can be stored in a variable, printed, compared in a condition, or used in further arithmetic - \`double(4) + 1\` is 9. If a function reaches its end without a \`return\`, or executes a bare \`return\`, the caller receives \`None\`. That includes functions that only print: their caller gets None even though text appeared on the screen, which is why \`print(add(5, 7))\` can surprise beginners with extra output and a printed \`None\`.
`),
    read("scope", "Parameters are local, and return ends the call", `
A parameter is a **local name**: it exists only while that call of the function is running. The argument's value is bound to it at the start of the call, and the name disappears when the call ends. Other variables created in the body are local too.

\`\`\`python
score = 100

def bump(value):
    value = value + 1
    return value

print(bump(score))
print(score)
\`\`\`

Expected output:

\`\`\`output
101
100
\`\`\`

Inside the call, \`value\` starts as 100 and is rebound to 101, and that 101 is returned. The outer \`score\` is a different name in a different scope, so it is still 100. Reassigning a parameter never changes the caller's variable. (A list passed as an argument is a separate story - Module 3 Lesson 3 covers how mutable values behave.)

\`return\` also exits immediately. The first return that runs ends the call; nothing below it in the same path executes:

\`\`\`python
def sign(number):
    if number < 0:
        return "negative"
    if number == 0:
        return "zero"
    return "positive"

print(sign(-4))
print(sign(0))
print(sign(9))
\`\`\`

Expected output:

\`\`\`output
negative
zero
positive
\`\`\`

For -4 the first branch returns and the rest is skipped. For 0 the first condition is False, the second returns, and the final line is skipped. This pattern - handle special cases early with return - keeps deeply nested if blocks out of your functions.
`),
    choice("check-def", "Knowledge check: a valid definition", {
      prompt: "Which definition correctly defines a function named shout that takes one parameter word?",
      options: [
        { value: "defcolon", label: "def shout(word): with an indented body below", feedback: "Correct. def, the name, the parameter in brackets and a colon introduce the definition; the body is indented below." },
        { value: "defnocolon", label: "def shout(word) with an indented body below, no colon", feedback: "The heading must end with a colon. Without it Python cannot tell where the heading ends and the body begins." },
        { value: "funcword", label: "func shout(word): with an indented body below", feedback: "func is not a Python keyword. Function definitions begin with the keyword def, followed by the name." },
        { value: "callfirst", label: "shout(word): with an indented body below", feedback: "Starting with the name alone is a call shape, not a definition. Definitions need the def keyword before the name." }
      ],
      correct: "defcolon",
      explanation: "def name(parameters): introduces the function, and its body follows indented. The colon and the def keyword are both required."
    }),
    choice("predict-return", "Predict: using a returned value", {
      prompt: "What does this program print? def triple(value): return value * 3, then print(triple(3) + 1).",
      options: [
        { value: "10", label: "10", feedback: "Correct. triple(3) returns 9, and 9 + 1 is 10, which the outer print() shows." },
        { value: "4", label: "4", feedback: "That treats the return as 3, but triple multiplies by 3, so it returns 9 before the + 1 happens." },
        { value: "9", label: "9", feedback: "9 is the returned value before the caller adds 1. The printed result includes that final + 1." },
        { value: "none", label: "None", feedback: "The function has an explicit return, so the caller receives 9, not None. None appears only when return never supplies a value." }
      ],
      correct: "10",
      explanation: "triple(3) returns 9 to the caller. The caller computes 9 + 1 and prints 10."
    }),
    text("m3-explain-return", "Explain: print or return?", {
      prompt: "A classmate writes a function that prints its result, then calls it inside another print(). The console shows the answer correctly and then None. In one or two sentences, explain why the caller receives None and how the function should be changed.",
      placeholder: "The caller receives ... because ...",
      minLength: 60,
      validateAnswer(value) {
        const mentionsNone = /\bnone\b/.test(value);
        const mentionsReturn = /\breturn/.test(value);
        const mentionsPrint = /\bprint/.test(value);
        if (!mentionsNone || !mentionsReturn || !mentionsPrint) {
          return { passed: false, feedback: "Name all three parts: what print does with the value, what the caller gets instead, and how return fixes it." };
        }
        return true;
      },
      explanation: "print displays the value but hands nothing back, so the caller receives None. The function should return the value and let the caller decide whether to print it.",
      wrongFeedback: "The key words are print, return and None. Say what each one does in the story.",
      hints: [
        "Ask what value the expression print(the_function(...)) evaluates to.",
        "A function that only prints never supplies a value to its caller.",
        "Replace the inner print with return so the outer print receives the real value."
      ],
      solution: {
        answer: "The function only calls print, so the caller receives None and the outer print displays it. Change the function to return the value instead, and keep a single print at the outer level.",
        explanation: "print displays; return hands a value back. Mixing both prints the value twice, once from each level."
      }
    }),
    code("guided-function", "Guided coding: a function that returns an area", {
      prompt: "Define a function area_of_square(side) that returns side * side, then print the result of calling it with 5.",
      instructions: [
        "Write the heading def area_of_square(side): and indent the body.",
        "Return side * side from the body instead of printing it there.",
        "Call the function with 5 inside a print() at the outer level."
      ],
      starterCode: "# Define area_of_square, then print the area for side 5\n",
      expectedOutput: "25",
      expectedBehaviour: "The console shows 25.",
      check: {
        exactOutput: "25",
        sourceRequires: [
          { pattern: /\bdef\s+area_of_square\s*\(/, message: "Define the function with def area_of_square(side):." },
          { pattern: /\breturn\b/, message: "Use return to hand the computed area back to the caller." }
        ],
        failure: "The console should show 25. Define the function, return the multiplication, and print the call result with 5."
      },
      explanation: "area_of_square(5) computes 5 * 5 and returns 25. The outer print() displays that returned value.",
      hints: [
        "The definition heading is def area_of_square(side): with the body indented.",
        "The body should return side * side, not print it.",
        "Print the call itself: print(area_of_square(5))."
      ],
      solution: {
        code: "def area_of_square(side):\n    return side * side\n\nprint(area_of_square(5))",
        explanation: "The function returns 25 for side 5, and the caller prints that returned value."
      }
    }),
    debug("debug-return", "Debug: the caller receives None", {
      prompt: "The program should print only 12, but it prints 12 and then None. The calculation itself is correct - the problem is how the result leaves the function.",
      instructions: [
        "Run the starter and note the two output lines and which line each came from.",
        "Ask what value the caller receives from a function that only prints.",
        "Change the body so the sum is returned instead of printed, keeping the outer print()."
      ],
      starterCode: "def add(a, b):\n    print(a + b)\n\nprint(add(5, 7))\n",
      expectedOutput: "12",
      expectedBehaviour: "The console shows only 12, with no None line.",
      check: {
        exactOutput: "12",
        sourceRequires: [
          { pattern: /\breturn\s+a\s*\+\s*b/, message: "Return a + b from the function so the caller receives the sum." }
        ],
        failure: "The console should show only 12. The function must return the sum; the outer print() already displays it."
      },
      explanation: "Printing inside the function shows 12 but hands None to the caller, which the outer print() then displays. Returning a + b fixes both lines.",
      hints: [
        "The first 12 comes from inside the function; the None comes from the caller's print().",
        "A function that never returns an explicit value gives its caller None.",
        "Replace the inner print(a + b) with return a + b."
      ],
      solution: {
        code: "def add(a, b):\n    return a + b\n\nprint(add(5, 7))",
        explanation: "The function returns 12 to the caller. The single outer print() displays it once, with no extra None."
      }
    }),
    code("independent-function", "Independent practice: a grade label function", {
      prompt: "Define grade_label(score) so it returns Excellent at 90 or above, Pass at 60 or above and Retry below 60, using return in each branch. Then print grade_label(82).",
      instructions: [
        "Define the function with one parameter, score.",
        "Use if/elif/else inside the body, returning the label text in each branch.",
        "Call grade_label(82) inside an outer print() and check the single output line."
      ],
      starterCode: "# Define grade_label(score), then print grade_label(82)\n",
      expectedOutput: "Pass",
      expectedBehaviour: "The console shows Pass.",
      check: {
        exactOutput: "Pass",
        sourceRequires: [
          { pattern: /\bdef\s+grade_label\s*\(/, message: "Define grade_label with def and one score parameter." },
          { pattern: /\breturn\b/, message: "Return the label from each branch instead of printing inside the function." },
          { pattern: /\bif\b/, message: "Test the score thresholds inside the function body." }
        ],
        failure: "The console should show Pass. Return each label from its branch, then print the call with 82."
      },
      explanation: "grade_label(82) takes the >= 60 branch and returns Pass. The caller prints that returned label.",
      hints: [
        "Each branch ends with return followed by its label string.",
        "Test 90 first, then 60, matching the if/elif/else order from Module 2.",
        "The outer level prints grade_label(82); the function itself prints nothing."
      ],
      solution: {
        code: "def grade_label(score):\n    if score >= 90:\n        return \"Excellent\"\n    elif score >= 60:\n        return \"Pass\"\n    else:\n        return \"Retry\"\n\nprint(grade_label(82))",
        explanation: "82 reaches the second branch and returns Pass. The caller prints the returned value."
      }
    }),
    code("safe-divide", "Independent practice: an early return", {
      prompt: "Define safe_divide(a, b) that returns a / b, but returns None when b is 0. Use an early return for the zero case. Print safe_divide(10, 2) and then safe_divide(10, 0).",
      instructions: [
        "Define the function with two parameters, a and b.",
        "Check b == 0 first and return None immediately in that branch.",
        "After the guard, return a / b. Then print both calls."
      ],
      starterCode: "# Define safe_divide(a, b) with a guard, then print both calls\n",
      expectedOutput: "5.0\nNone",
      expectedBehaviour: "The console shows 5.0 on the first line and None on the second.",
      check: {
        exactOutput: "5.0\nNone",
        sourceRequires: [
          { pattern: /\bdef\s+safe_divide\s*\(/, message: "Define safe_divide with two parameters." },
          { pattern: /\bif\b[\s\S]*\breturn\s+None\b/, message: "Guard the zero case with an if that returns None before dividing." },
          { pattern: /\breturn\s+a\s*\/\s*b\b|[\s\S]*return\s+[\w\s\/]*\/\s*b/, message: "Return the division a / b after the guard." }
        ],
        failure: "The console should show 5.0 then None. Guard b == 0 with an early return None, then return a / b, and print both calls."
      },
      explanation: "safe_divide(10, 2) skips the guard and returns 5.0. safe_divide(10, 0) hits the guard and returns None without dividing, so no ZeroDivisionError occurs.",
      hints: [
        "Put the guard first: if b == 0, return None.",
        "Only after the guard, return a / b.",
        "Print each call on its own line to get 5.0 and None."
      ],
      solution: {
        code: "def safe_divide(a, b):\n    if b == 0:\n        return None\n    return a / b\n\nprint(safe_divide(10, 2))\nprint(safe_divide(10, 0))",
        explanation: "The guard handles the impossible division and exits early. The normal path returns the quotient."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final check. The return-versus-print distinction causes most early function confusion, so reread it if your caller ever printed None."),
    choice("review", "Lesson review", {
      prompt: "What is the essential difference between print() inside a function and return inside a function?",
      options: [
        { value: "showsends", label: "print shows text to the user; return sends a usable value back to the caller", feedback: "Correct. Printing displays, returning hands over. Only a returned value can be stored, compared or reused." },
        { value: "same", label: "They are interchangeable ways to show the same result", feedback: "They are not interchangeable: a caller receiving a printing function gets None, while return gives it the actual value." },
        { value: "returnshows", label: "return displays faster than print", feedback: "return displays nothing by itself. It passes a value to the caller, whose code decides what to do with it." },
        { value: "printreturns", label: "print returns the value and return only displays it", feedback: "That reverses the roles. print displays; return is the mechanism that sends a value back to the caller." }
      ],
      correct: "showsends",
      explanation: "print is for the human watching the screen. return is for the calling code, which receives a value it can work with."
    })
  ],
  commonMistakes: [
    { mistake: "Expecting a definition to run its body automatically.", fix: "A def only creates the function. The body runs when the function is called with matching arguments." },
    { mistake: "Printing inside the function and also printing the call, producing a stray None.", fix: "Decide who owns the output: return the value and let the caller print it, exactly once." },
    { mistake: "Forgetting that return ends the function immediately.", fix: "Code after a return on the same path never runs. That is useful for early decisions, but keep returns deliberate." },
    { mistake: "Calling with the wrong number of arguments.", fix: "Count parameters in the definition and arguments in the call. They must match, or Python reports a TypeError." },
    { mistake: "Assuming a parameter is the caller's variable.", fix: "Parameters are local names bound to the argument's value. Reassigning one does not change the caller's variable." }
  ],
  summary: [
    "def name(parameters): defines a reusable block; the body is indented and runs only when called.",
    "Parameters are placeholders in the definition; arguments are the actual values supplied at a call.",
    "return hands a value back to the caller, where it can be stored, printed or computed with.",
    "A function with no return gives its caller None, even if it printed something.",
    "return ends the call immediately, so early returns can replace deep nesting.",
    "Parameters and body variables are local to the call; the caller's variables keep their own values."
  ]
};
