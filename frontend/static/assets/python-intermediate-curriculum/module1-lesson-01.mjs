// Python Intermediate - Module 1, Lesson 1: Functions Are Values
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names, so this file can be wired into
// the same generator once the Intermediate course is approved.
//
// Deliberately NOT imported by the Basics index.mjs: the Intermediate course
// stays separate from Python Basics.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Functions Are Values",
  minutes: 25,
  objectives: [
    "Store a function in a variable and call it through that name.",
    "Explain what makes a function higher-order.",
    "Write a higher-order function that applies another function.",
    "Describe how a closure keeps access to the variables where it was created."
  ],
  prerequisites: [
    "Python Basics: defining and calling functions, return values, lists and dictionaries."
  ],
  steps: [
    read("hook", "A recipe you can hand to someone", `
When you pass a recipe to a friend, you are not cooking the dish - you are handing over the instructions. Python functions work the same way: \`double\` is the recipe, and \`double(21)\` is cooking it.

That distinction - between a function and the result of calling it - is small to say and big in practice. Once you see functions as ordinary values, you can store them in variables, put them in lists, pass them to other functions and return them from functions. Treating functions as values - passing them as arguments and returning them - is an important foundation of **functional programming**, though not its complete definition: functional programming also emphasises pure functions, avoiding shared mutable state, and composing functions without side effects. It is also the foundation for decorators, callbacks and the sort keys you will use for the rest of this course.
`),
    read("what", "Functions are objects, like lists and strings", `
Defining a function creates an object and binds it to a name:

\`\`\`python
def double(number):
    return number * 2

operation = double      # no brackets: the function itself
print(operation(21))    # 42
print(double(21))       # 42 - the original name still works
\`\`\`

The name \`double\` is a reference to the function object. \`operation = double\` copies the reference, not the function, and not its result. Only brackets call it.

Because functions are values, they can live anywhere other values live:

\`\`\`python
steps = [str.strip, str.lower]
text = "  Hello  "
for step in steps:
    text = step(text)
print(text)             # hello
\`\`\`

Each item in \`steps\` is a function, and the loop calls whichever function it is holding. No if/else chain needed.
`),
    read("higher-order", "Higher-order functions take or return functions", `
A function that accepts another function as an argument, or returns one as a result, is called a **higher-order function**. Many built-ins already are:

\`\`\`python
words = ["kiwi", "apple", "fig"]
print(sorted(words, key=len))            # ['fig', 'kiwi', 'apple']
print(list(map(str.capitalize, words)))  # ['Kiwi', 'Apple', 'Fig']
\`\`\`

\`key=len\` passes the function \`len\` itself. \`sorted\` then calls it once per word and sorts by the returned numbers. If you wrote \`key=len()\`, Python would call \`len\` immediately - with no argument - and crash before sorting anything.

You can write your own:

\`\`\`python
def apply_twice(function, value):
    return function(function(value))

print(apply_twice(lambda n: n + 3, 10))   # 16
\`\`\`

\`apply_twice\` does not know or care what \`function\` does. It only knows the shape of the job: call it, then call it again on the result. That is the power of passing behaviour as data.
`),
    read("closures", "Closures remember where they were made", `
A function can also be **returned**. The inner function keeps a reference to the variables of the outer function, even after the outer call has finished. That combination is called a **closure**:

\`\`\`python
def make_multiplier(factor):
    def multiply(number):
        return number * factor      # factor is remembered
    return multiply

times_three = make_multiplier(3)
print(times_three(7))                # 21
print(make_multiplier(10)(5))        # 50
\`\`\`

Each call to \`make_multiplier\` creates a fresh environment with its own \`factor\`. \`times_three\` carries \`factor = 3\` with it.

Closures can also hold state that changes, using \`nonlocal\` to say "update the outer variable, do not create a new local one":

\`\`\`python
def make_counter():
    count = 0
    def next_value():
        nonlocal count
        count += 1
        return count
    return next_value

counter = make_counter()
print(counter())                    # 1
print(counter())                    # 2
\`\`\`

Between calls the closure observes the updated \`count\`: the second call starts from the value the first call stored.

One caution: a closure reads the variable when it is called, not when it was created. If the outer variable changes later, the inner function sees the new value.
`),
    code("guided-apply-twice", "Apply a function twice", {
      prompt: "Complete apply_twice(function, value) so it calls function on value, then calls function again on the result, and returns the final result.",
      instructions: [
        "Call function once and store the result.",
        "Call function again on that stored result.",
        "Return the second result; do not print inside the function."
      ],
      starterCode: `def apply_twice(function, value):
    # Call function on value, then call it again on the result.
    pass

print(apply_twice(lambda n: n + 5, 1))`,
      expectedOutput: "11",
      expectedBehaviour: "apply_twice(lambda n: n + 5, 1) prints 11: 1 + 5 = 6, then 6 + 5 = 11.",
      hints: [
        "The first call is function(value).",
        "Store that result in a variable, then pass it to function again.",
        "The final line returns the second result - apply_twice itself should not print."
      ],
      solution: {
        code: `def apply_twice(function, value):
    once = function(value)
    return function(once)

print(apply_twice(lambda n: n + 5, 1))`,
        explanation: "once holds the first result, and the second call receives it. Because function is a parameter, the same apply_twice works for any transformation."
      },
      support: {
        simpler: "function is just a name for whatever function was passed in. You can call it like any other function: function(value).",
        example: `def shout(word):
    return word.upper() + "!"

print(shout("hi"))      # HI!`,
        steps: "1. Write once = function(value).\n2. Write return function(once).\n3. Run the program and compare the console with 11."
      },
      check: {
        exactOutput: "11",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /def\s+apply_twice/, message: "Keep the function definition apply_twice." },
          { pattern: /function\s*\(/, message: "Call the function that was passed in." }
        ],
        sourceForbids: [],
        failure: "Call function twice: once on value and once on the first result. The expected console output is 11."
      },
      explanation: "A higher-order function receives behaviour as a parameter, so the same code applies any function twice."
    }),
    code("independent-sort-key", "Sort with a key function", {
      prompt: "Sort the words by length, shortest first. For words of the same length, sort them alphabetically. Use sorted() with a key function.",
      instructions: [
        "Build the key from the word itself: its length and the word.",
        "Returning a tuple (len(word), word) works because tuples compare item by item.",
        "Print the sorted list exactly once."
      ],
      starterCode: `words = ["banana", "fig", "apple", "kiwi", "plum"]
# Sort by length first, then alphabetically for equal lengths.
ordered = sorted(words, key=...)
print(ordered)`,
      expectedOutput: "['fig', 'kiwi', 'plum', 'apple', 'banana']",
      expectedBehaviour: "The list is ordered by length (3, 4, 4, 5, 6), and kiwi comes before plum because both are length 4 and k comes before p.",
      hints: [
        "The key function receives one word and returns what to sort by.",
        "A lambda is enough: lambda word: (len(word), word).",
        "Tuples compare first by the first item, then by the next one."
      ],
      solution: {
        code: `words = ["banana", "fig", "apple", "kiwi", "plum"]
ordered = sorted(words, key=lambda word: (len(word), word))
print(ordered)`,
        explanation: "sorted calls the key function for every word. The returned tuple pairs the length with the word, so equal lengths fall back to alphabetical order."
      },
      support: {
        simpler: "key is a function sorted calls for each item. Whatever it returns is the value used for comparison.",
        example: `numbers = [31, 4, 12]
print(sorted(numbers))          # [4, 12, 31]
print(sorted(numbers, key=str)) # [12, 31, 4] - compared as text`,
        steps: "1. Write key=lambda word: (len(word), word).\n2. Print ordered.\n3. Check fig is first and banana last."
      },
      check: {
        exactOutput: "['fig', 'kiwi', 'plum', 'apple', 'banana']",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /sorted\s*\(/, message: "Use sorted() with a key." },
          { pattern: /key\s*=/, message: "Pass the key function by name: key=." }
        ],
        sourceForbids: [],
        failure: "Sort by length first; if two words have the same length, compare the words themselves."
      },
      explanation: "The key function turns each word into a sortable tuple, so one sorted() call handles both rules."
    }),
    debug("debug-key-call", "Fix the sort key", {
      prompt: "This program should print ['a', 'cc', 'bbb'], but it crashes. Fix it without changing the list.",
      instructions: [
        "Read the error in the console first.",
        "Decide whether len should be passed or called.",
        "Change as little as possible."
      ],
      starterCode: `words = ["bbb", "a", "cc"]
print(sorted(words, key=len()))`,
      expectedOutput: "['a', 'cc', 'bbb']",
      expectedBehaviour: "The list is sorted by length and no error appears.",
      hints: [
        "TypeError: len() takes exactly one argument (0 given).",
        "sorted only needs a function it can call later - give it len itself.",
        "Remove the brackets after len."
      ],
      solution: {
        code: `words = ["bbb", "a", "cc"]
print(sorted(words, key=len))`,
        explanation: "len() is called immediately with no argument, which is an error. len without brackets is the function object, and sorted calls it once per word."
      },
      support: {
        simpler: "Brackets mean call now. Without brackets you hand over the function for someone else to call.",
        steps: "1. Find key=len().\n2. Delete the ().\n3. Run again."
      },
      check: {
        exactOutput: "['a', 'cc', 'bbb']",
        sourceRequires: [
          { pattern: /key\s*=\s*len\b(?!\s*\()/, message: "Pass len itself: key=len." }
        ],
        sourceForbids: [
          { pattern: /len\s*\(\s*\)/, message: "len() with no argument is an error. Remove the brackets." }
        ],
        failure: "The output should be exactly ['a', 'cc', 'bbb'] with no TypeError."
      },
      explanation: "Functions are values: you can pass len around like a number. Adding brackets calls it."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Writing \`key=len()\` instead of \`key=len\`. Brackets call a function; pass the function itself when another function will call it.
- Forgetting to return the inner function from the outer function - the closure only survives if it is handed back.
- Expecting a closure to remember a value from when it was created. It reads the variable when called; capture the value with a default argument if you need it frozen.

**Summary**

- Functions are ordinary objects: they can be stored, passed and returned.
- A higher-order function takes a function as an argument or returns one.
- A closure is a returned function that keeps access to its enclosing variables.
- \`sorted(key=...)\`, \`map\` and \`filter\` are ready-made higher-order tools you will use constantly.
`),
    choice("review", "Lesson review", {
      prompt: "Which line passes a function instead of calling it?",
      options: [
        { value: "pass", label: "sorted(words, key=len)", feedback: "Correct - len is passed as a value and sorted calls it for each word." },
        { value: "call", label: "sorted(words, key=len())", feedback: "len() runs immediately (and fails without an argument). Remove the brackets to pass the function." },
        { value: "number", label: "len(words)", feedback: "That calls len on the list; it returns a number, not a function." },
        { value: "method", label: "words.sort()", feedback: "That calls the list's sort method; it returns None, not a function." }
      ],
      correct: "pass",
      explanation: "Functions are values: writing len (no brackets) passes the function object, while len() calls it and passes the result."
    })
  ],
  commonMistakes: [
    { mistake: "key=len() instead of key=len", fix: "Pass the function object without brackets." },
    { mistake: "The outer function never returns the inner function", fix: "Return the inner name without calling it: return multiply." },
    { mistake: "Assuming a closure captured a value at creation time", fix: "Closures read variables at call time; use a default argument to freeze a value." }
  ],
  summary: [
    "Functions are values that can be stored, passed and returned.",
    "Higher-order functions accept or return functions.",
    "Closures keep access to their enclosing variables.",
    "Pass functions by name; add brackets only to call them."
  ]
};
