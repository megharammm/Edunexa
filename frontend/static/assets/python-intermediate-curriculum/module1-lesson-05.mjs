// Python Intermediate - Module 1, Lesson 5: Recursion
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Recursion",
  minutes: 28,
  objectives: [
    "Identify the base case and the recursive case in a function.",
    "Trace a recursive call through the call stack.",
    "Write a recursive function over a nested structure.",
    "Recognise when recursion is the wrong tool."
  ],
  prerequisites: [
    "Module 1 Lesson 1: functions and return values."
  ],
  steps: [
    read("hook", "Dolls inside dolls", `
A Russian doll contains a smaller doll, which contains a smaller one, until the last doll is solid. To count the dolls you do one thing - open the current doll - and then repeat the same job on what is inside.

A recursive function is a function that solves a problem by calling itself on a smaller version of the problem - and it stops when the problem is small enough.
`),
    read("what", "Base case and recursive case", `
Every recursive function has two parts:

1. A **base case**: the smallest version of the problem, answered directly.
2. A **recursive case**: the same problem, one step smaller, handed to the same function.

\`\`\`python
def factorial(n):
    if n <= 1:              # base case
        return 1
    return n * factorial(n - 1)   # recursive case

print(factorial(4))        # 24
\`\`\`

\`factorial(4)\` cannot finish until \`factorial(3)\` answers, which waits for \`factorial(2)\`, and so on down to \`factorial(1)\` - the base case. Then the answers come back up: 1, 2, 6, 24.

This example assumes \`n\` is a non-negative integer.
`),
    read("stack", "The call stack and its limit", `
Each pending call waits on the stack, holding its own local variables. That is why a missing or unreachable base case produces \`RecursionError: maximum recursion depth exceeded\` instead of looping forever - Python stops at roughly 1000 nested calls.

Recursion is not always the right tool. Factorial is clearer as a loop:

\`\`\`python
def factorial_loop(n):
    result = 1
    for value in range(2, n + 1):
        result *= value
    return result
\`\`\`

Use recursion when the problem is naturally nested - trees, folders inside folders, parsing structures - and keep it shallow or memoized when the input can be deep.

The examples in this lesson assume non-negative integers. Negative values would need additional handling, which is outside the current examples.
`),
    read("nested", "Recursion shines on nested data", `
\`\`\`python
def total(items):
    result = 0
    for item in items:
        if isinstance(item, list):
            result += total(item)      # same function, smaller list
        else:
            result += item
    return result

print(total([1, [2, 3], [4, [5]]]))   # 15
\`\`\`

The function handles any nesting depth because each nested list is just the same problem again. Recursion is a natural fit for nested structures - and iteration with an explicit stack is an equally valid solution: it takes more bookkeeping, but it avoids Python's recursion-depth limit.
`),
    code("guided-power", "Recursive power", {
      prompt: "Complete power(base, exponent) recursively: exponent 0 is 1, otherwise multiply base by power(base, exponent - 1).",
      instructions: [
        "Write the base case for exponent == 0.",
        "In the recursive case, shrink the exponent by 1.",
        "Do not use the ** operator.",
        "This version assumes a non-negative integer exponent."
      ],
      starterCode: `def power(base, exponent):
    # Base case: any number to the power 0 is 1.
    # Recursive case: base * power(base, exponent - 1).
    pass

print(power(2, 5))`,
      expectedOutput: "32",
      expectedBehaviour: "power(2, 5) multiplies 2 five times: 32.",
      hints: [
        "if exponent == 0: return 1",
        "Otherwise return base * power(base, exponent - 1).",
        "Check your recursion with power(2, 1) first."
      ],
      solution: {
        code: `def power(base, exponent):
    if exponent == 0:
        return 1
    return base * power(base, exponent - 1)

print(power(2, 5))`,
        explanation: "Each call reduces exponent by one until the base case answers 1, and the multiplications unwind back up."
      },
      support: {
        simpler: "The base case answers the smallest question. The recursive case assumes the smaller call already works.",
        example: `def countdown(n):
    if n == 0:
        return
    print(n)
    countdown(n - 1)

countdown(3)   # 3 2 1`,
        steps: "1. Write if exponent == 0: return 1.\n2. Return base * power(base, exponent - 1).\n3. Run and compare with 32."
      },
      check: {
        exactOutput: "32",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /power\s*\(\s*base\s*,\s*exponent\s*-\s*1\s*\)/, message: "Call power again with exponent - 1." }
        ],
        sourceForbids: [
          { pattern: /\*\s*\*\s*exponent/, message: "Do not use the ** operator - implement the recursion." }
        ],
        failure: "Expected 32 - multiply base by the result of the smaller call."
      },
      explanation: "A recursive function assumes the smaller call is correct and combines its result."
    }),
    code("independent-digit-sum", "Sum the digits", {
      prompt: "Complete digit_sum(n) so it adds the digits of a number using recursion. The last digit is n % 10 and the rest is n // 10.",
      instructions: [
        "Base case: a single-digit number (n < 10) is its own digit sum.",
        "Recursive case: last digit plus digit_sum of the remaining digits.",
        "Do not convert the number to a string.",
        "n is a non-negative integer."
      ],
      starterCode: `def digit_sum(n):
    # Base case: n < 10.
    # Recursive case: n % 10 + digit_sum(n // 10).
    pass

print(digit_sum(4729))`,
      expectedOutput: "22",
      expectedBehaviour: "4 + 7 + 2 + 9 = 22.",
      hints: [
        "4729 % 10 is 9; 4729 // 10 is 472.",
        "if n < 10: return n",
        "Then return n % 10 + digit_sum(n // 10)."
      ],
      solution: {
        code: `def digit_sum(n):
    if n < 10:
        return n
    return n % 10 + digit_sum(n // 10)

print(digit_sum(4729))`,
        explanation: "Integer division strips the last digit, so the number shrinks on every call until one digit remains."
      },
      support: {
        simpler: "Each call removes one digit with // 10 and adds it with % 10.",
        example: `def count_digits(n):
    if n < 10:
        return 1
    return 1 + count_digits(n // 10)

print(count_digits(4729))   # 4`,
        steps: "1. Write the base case if n < 10: return n.\n2. Return n % 10 + digit_sum(n // 10).\n3. Compare with 22."
      },
      check: {
        exactOutput: "22",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /digit_sum\s*\(\s*n\s*\/\/\s*10\s*\)/, message: "Recurse on n // 10." }
        ],
        sourceForbids: [
          { pattern: /str\s*\(/, message: "Solve it with arithmetic, not string conversion." }
        ],
        failure: "Expected 22 - add the last digit and recurse on the rest."
      },
      explanation: "Recursion over a number mirrors recursion over a list: take one piece, pass the rest."
    }),
    debug("debug-no-progress", "The recursion that never shrinks", {
      prompt: "factorial(4) should print 24, but the program crashes with RecursionError. Fix it so the argument gets smaller.",
      instructions: [
        "Read the error: maximum recursion depth exceeded.",
        "Compare the recursive call with the parameter.",
        "Change only the call."
      ],
      starterCode: `def factorial(n):
    if n == 1:
        return 1
    return n * factorial(n)

print(factorial(4))`,
      expectedOutput: "24",
      expectedBehaviour: "The function reaches the base case after n decreases to 1.",
      hints: [
        "factorial(4) calls factorial(4) again - the same problem, forever.",
        "Each call must move toward the base case.",
        "Pass n - 1."
      ],
      solution: {
        code: `def factorial(n):
    if n == 1:
        return 1
    return n * factorial(n - 1)

print(factorial(4))`,
        explanation: "The base case is only reached when n decreases, so the recursive call must use n - 1."
      },
      support: {
        simpler: "A recursive call must be a smaller problem. The same argument means the same problem.",
        steps: "1. Find factorial(n) inside the function.\n2. Change it to factorial(n - 1).\n3. Run again."
      },
      check: {
        exactOutput: "24",
        sourceRequires: [
          { pattern: /factorial\s*\(\s*n\s*-\s*1\s*\)/, message: "Recurse with n - 1." }
        ],
        sourceForbids: [],
        failure: "Expected 24 without RecursionError."
      },
      explanation: "Progress toward the base case is the contract of every recursive function."
    }),
    choice("check", "Quick check", {
      prompt: "What does every recursive function need?",
      options: [
        { value: "base", label: "A base case that stops the recursion.", feedback: "Correct - without it the calls never end." },
        { value: "loop", label: "A for loop inside it.", feedback: "Recursion replaces the loop, it does not need one." },
        { value: "global", label: "A global variable to count calls.", feedback: "No - each call has its own local state on the stack." },
        { value: "print", label: "At least one print().", feedback: "Printing is optional; returning the answer is the point." }
      ],
      correct: "base",
      explanation: "The base case answers directly; the recursive case must always move toward it."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- No base case, or a base case the recursive call can never reach - \`RecursionError\`.
- Forgetting to return the recursive result (\`factorial(n - 1)\` instead of \`return n * factorial(n - 1)\`).
- Using recursion for simple loops where a \`for\` is clearer.
- Going one step too deep on large inputs - Python's stack is limited.

**Summary**

- A recursive function solves a smaller copy of the same problem.
- The base case stops it; the recursive case must shrink the problem.
- Pending calls wait on the call stack.
- Recursion is strongest for naturally nested data.
`),
    choice("review", "Lesson review", {
      prompt: "Why does factorial(n) with return n * factorial(n) crash?",
      options: [
        { value: "same", label: "Every call has the same argument, so the base case is never reached.", feedback: "Correct - the problem never gets smaller." },
        { value: "return", label: "Recursive calls cannot be multiplied.", feedback: "They can - the result comes back as a number." },
        { value: "stack", label: "Python cannot store more than two calls.", feedback: "It stores many - but only a finite number." },
        { value: "int", label: "Integers are not allowed in recursion.", feedback: "Any value can be passed." }
      ],
      correct: "same",
      explanation: "Each call must move toward the base case; passing the same n repeats the same problem forever."
    })
  ],
  commonMistakes: [
    { mistake: "Missing base case", fix: "Answer the smallest input directly before recursing." },
    { mistake: "Calling with the same argument", fix: "Shrink the problem: n - 1, n // 10, item[1:] ..." },
    { mistake: "Dropping the recursive result", fix: "Return the combination: return n * factorial(n - 1)." }
  ],
  summary: [
    "Recursion = base case + smaller recursive case.",
    "The call stack holds pending calls.",
    "Nested data is the natural home of recursion.",
    "Prefer a loop for simple repetition."
  ]
};
