// Python Intermediate - Module 1, Lesson 7: Module 1 Assessment
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 7,
  title: "Module 1 Assessment",
  minutes: 35,
  objectives: [
    "Combine higher-order functions, lambdas, closures, decorators, recursion and generators.",
    "Read a traceback and repair a known pattern.",
    "Explain the choices behind working code."
  ],
  prerequisites: [
    "Module 1 Lessons 1-6: functions as values, signatures, lambdas, decorators, recursion, generators."
  ],
  steps: [
    read("intro", "What this assessment covers", `
This lesson mixes the six skills from Module 1. There is no new material: every exercise is a pattern you have already met.

1. Functions as values and higher-order functions
2. Flexible signatures
3. Lambdas and functional tools
4. Decorators
5. Recursion
6. Generators

Work without looking back at the previous lessons if you can, then compare your solution with the explanation.
`),
    code("assess-transform", "Apply any function to a list", {
      prompt: "Complete transform(values, function) so it returns a new list containing function applied to each value.",
      instructions: [
        "Do not modify values in place.",
        "A list comprehension or list(map(...)) both work.",
        "Keep the parameter order."
      ],
      starterCode: `def transform(values, function):
    # Return a new list with function applied to each value.
    pass

print(transform([1, 2, 3, 4], lambda n: n * 10))`,
      expectedOutput: "[10, 20, 30, 40]",
      expectedBehaviour: "Each value is passed to function and the results are collected in order.",
      hints: [
        "You can call function like any name: function(value).",
        "[function(v) for v in values]",
        "Or list(map(function, values))."
      ],
      solution: {
        code: `def transform(values, function):
    return [function(value) for value in values]

print(transform([1, 2, 3, 4], lambda n: n * 10))`,
        explanation: "The caller decides the behaviour; transform only knows how to apply it to every item."
      },
      check: {
        exactOutput: "[10, 20, 30, 40]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /function\s*\(/, message: "Call the function passed in." }
        ],
        sourceForbids: [],
        failure: "Expected [10, 20, 30, 40]."
      },
      explanation: "Higher-order functions separate the loop from the rule."
    }),
    code("assess-accumulator", "A closure that remembers", {
      prompt: "Complete the inner add so it updates the remembered total and returns it.",
      instructions: [
        "total belongs to the outer function.",
        "Use nonlocal to update it instead of creating a local variable.",
        "Each accumulator is independent."
      ],
      starterCode: `def make_accumulator(start):
    total = start
    def add(amount):
        # Update the remembered total and return it.
        pass
    return add

wallet = make_accumulator(100)
print(wallet(50))
print(wallet(-30))`,
      expectedOutput: "150\n120",
      expectedBehaviour: "The same total survives between calls, and a second accumulator would start fresh.",
      hints: [
        "nonlocal total tells Python to update the outer variable.",
        "total += amount",
        "Return total after the update."
      ],
      solution: {
        code: `def make_accumulator(start):
    total = start
    def add(amount):
        nonlocal total
        total += amount
        return total
    return add

wallet = make_accumulator(100)
print(wallet(50))
print(wallet(-30))`,
        explanation: "The closure keeps total alive between calls; nonlocal makes the assignment update it."
      },
      check: {
        exactOutput: "150\n120",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /nonlocal\s+total/, message: "Declare nonlocal total." },
          { pattern: /total\s*\+=/, message: "Update total with +=." }
        ],
        sourceForbids: [],
        failure: "Expected 150 then 120."
      },
      explanation: "A closure with nonlocal is a small piece of state with a private name."
    }),
    debug("assess-decorator", "The decorator that broke two arguments", {
      prompt: "add(2, 3) should print 10, but the program raises TypeError. Fix the decorator.",
      instructions: [
        "Read the error: wrapper() takes 1 positional argument but 2 were given.",
        "The wrapper must accept whatever the decorated function accepts.",
        "Forward the arguments to function."
      ],
      starterCode: `def doubled(function):
    def wrapper(n):
        return function(n) * 2
    return wrapper

@doubled
def add(a, b):
    return a + b

print(add(2, 3))`,
      expectedOutput: "10",
      expectedBehaviour: "add receives 2 and 3, and the decorator doubles the 5 to 10.",
      hints: [
        "add takes two parameters; wrapper takes one.",
        "def wrapper(*args, **kwargs):",
        "return function(*args, **kwargs) * 2"
      ],
      solution: {
        code: `def doubled(function):
    def wrapper(*args, **kwargs):
        return function(*args, **kwargs) * 2
    return wrapper

@doubled
def add(a, b):
    return a + b

print(add(2, 3))`,
        explanation: "A generic wrapper forwards every argument and keeps the decorator usable on any function."
      },
      check: {
        exactOutput: "10",
        sourceRequires: [
          { pattern: /\*args/, message: "Accept *args in the wrapper." },
          { pattern: /\*\*kwargs/, message: "Accept **kwargs in the wrapper." }
        ],
        sourceForbids: [],
        failure: "Expected 10."
      },
      explanation: "Decorators that assume a fixed signature only work for one function."
    }),
    code("assess-flatten", "Recursive flatten", {
      prompt: "Complete flatten(items) so it returns one flat list, however deeply the lists are nested.",
      instructions: [
        "Walk the items with a loop.",
        "A nested list is the same problem again: recurse.",
        "Use extend for the nested result and append for single values."
      ],
      starterCode: `def flatten(items):
    result = []
    for item in items:
        if isinstance(item, list):
            # Add the flattened nested list.
            pass
        else:
            result.append(item)
    return result

print(flatten([1, [2, [3, 4]], 5]))`,
      expectedOutput: "[1, 2, 3, 4, 5]",
      expectedBehaviour: "Any depth of nesting is handled by the same function.",
      hints: [
        "result.extend(flatten(item))",
        "extend adds every element of the returned list.",
        "append would add a nested list as one element."
      ],
      solution: {
        code: `def flatten(items):
    result = []
    for item in items:
        if isinstance(item, list):
            result.extend(flatten(item))
        else:
            result.append(item)
    return result

print(flatten([1, [2, [3, 4]], 5]))`,
        explanation: "Each nested list is flattened by the same function, and extend merges the answer into the parent result."
      },
      check: {
        exactOutput: "[1, 2, 3, 4, 5]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /flatten\s*\(\s*item\s*\)/, message: "Recurse on the nested list." },
          { pattern: /extend\s*\(/, message: "Merge the nested result with extend." }
        ],
        sourceForbids: [],
        failure: "Expected [1, 2, 3, 4, 5]."
      },
      explanation: "Recursion plus the right list method solves arbitrary nesting."
    }),
    code("assess-vowels", "A vowel generator", {
      prompt: "Complete vowels(text) so it yields each vowel in order. Print them joined into one string.",
      instructions: [
        "Loop over the characters.",
        "Yield rather than collect.",
        "Keep only a, e, i, o, u."
      ],
      starterCode: `def vowels(text):
    for character in text:
        # Yield the character when it is a vowel.
        pass

print("".join(vowels("education")))`,
      expectedOutput: "euaio",
      expectedBehaviour: "education contains e, u, a, i, o in that order.",
      hints: [
        "if character in 'aeiou':",
        "yield character",
        "join() pulls the generator into one string."
      ],
      solution: {
        code: `def vowels(text):
    for character in text:
        if character in "aeiou":
            yield character

print("".join(vowels("education")))`,
        explanation: "The generator hands out vowels one at a time; join consumes the whole stream."
      },
      check: {
        exactOutput: "euaio",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /yield\s+character/, message: "Yield each vowel." }
        ],
        sourceForbids: [],
        failure: "Expected euaio."
      },
      explanation: "Generators plug straight into built-ins like join."
    }),
    choice("assess-choice-args", "Which signature is safest?", {
      prompt: "You need an optional list parameter. Which signature avoids the shared-list bug?",
      options: [
        { value: "none", label: "def f(items=None):", feedback: "Correct - create the list inside when it is None." },
        { value: "empty", label: "def f(items=[]):", feedback: "The default list is created once and shared by every call." },
        { value: "tuple", label: "def f(items=()):", feedback: "Immutable, but callers expect a list you can append to." },
        { value: "required", label: "def f(items):", feedback: "That makes it required, not optional." }
      ],
      correct: "none",
      explanation: "None is immutable and signals 'not provided'; build the mutable value inside the function."
    }),
    choice("assess-choice-yield", "Generator behaviour", {
      prompt: "What is printed by: def g(): yield 1; yield 2 - then gen = g(); print(list(gen)); print(list(gen))?",
      options: [
        { value: "twice", label: "[1, 2] then []", feedback: "Correct - the generator is exhausted after the first list()." },
        { value: "same", label: "[1, 2] then [1, 2]", feedback: "That would need a new generator for the second call." },
        { value: "first", label: "1 then 2", feedback: "list() collects both values." },
        { value: "error", label: "An error the second time.", feedback: "An exhausted generator just stops - no error." }
      ],
      correct: "twice",
      explanation: "A generator is a one-pass iterator; list() consumes it completely."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes to watch after this assessment**

- Assuming a decorator keeps the original signature - wrappers need \`*args, **kwargs\`.
- Reusing a consumed generator.
- Forgetting the base case, or a recursive call that does not shrink the input.
- Mutable defaults.

**Summary**

- Functions are values; higher-order functions compose behaviour.
- \`*args\`/\`**kwargs\` adapt a function to any call.
- Lambdas and key functions keep sorting and filtering short.
- Decorators wrap, recursion nests, generators stream.
`),
    choice("review", "Lesson review", {
      prompt: "Which wrapper is correct for a decorator applied to add(a, b)?",
      options: [
        { value: "generic", label: "def wrapper(*args, **kwargs): return function(*args, **kwargs)", feedback: "Correct - generic forwarding keeps any signature working." },
        { value: "fixed", label: "def wrapper(a, b): return function(a)", feedback: "It drops b and only works for two arguments." },
        { value: "inner", label: "return wrapper()", feedback: "The decorator returns the wrapper itself, not its call." },
        { value: "none", label: "def wrapper(*args): function(*args)", feedback: "It forgets to return the result." }
      ],
      correct: "generic",
      explanation: "Forwarding arguments and returning the result are the two rules every wrapper must follow."
    })
  ],
  commonMistakes: [
    { mistake: "A wrapper with a fixed signature", fix: "Use *args and **kwargs and forward them." },
    { mistake: "Reusing a generator", fix: "Create a new one per pass." },
    { mistake: "Recursion without a shrinking argument", fix: "Pass a smaller input every call." }
  ],
  summary: [
    "Higher-order functions separate the loop from the rule.",
    "Closures hold state; nonlocal updates it.",
    "Decorators wrap functions generically.",
    "Recursion needs a base case and a smaller input.",
    "Generators are lazy and single-use."
  ]
};
