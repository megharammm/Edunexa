// Python Intermediate - Module 2, Lesson 1: Classes and Objects
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Classes and Objects",
  minutes: 30,
  objectives: [
    "Define a class with __init__ and create instances.",
    "Explain what self refers to inside a method.",
    "Add methods that read and update instance attributes.",
    "Show that each instance keeps its own state."
  ],
  prerequisites: [
    "Module 1 Lesson 1: functions are values and can be passed around."
  ],
  steps: [
    read("hook", "A blueprint and the houses built from it", `
A class is a blueprint. Each object made from it is a house: same plan, but its own address, its own paint, its own doorbell. Ringing the doorbell of one house does not ring the bell of another.

In Python, a **class** describes data and behaviour together, and an **object** (or **instance**) is one concrete thing created from that description. This module builds that idea one piece at a time.
`),
    read("what", "Defining a class and creating objects", `
\`\`\`python
class Student:
    def __init__(self, name, level):
        self.name = name
        self.level = level

ada = Student("Ada", 1)
print(ada.name)     # Ada
print(ada.level)    # 1
\`\`\`

- \`class Student:\` defines the blueprint.
- \`__init__\` is the **initializer**. Python calls it automatically when you write \`Student(...)\`.
- \`self\` is the object being created or used. \`self.name = name\` stores an **attribute** on that object.
- \`ada = Student("Ada", 1)\` creates an instance and binds it to \`ada\`.

A class is itself an object too - in Python every class is an instance of the metaclass \`type\` - but its job is to describe and produce instances. The blueprint analogy still holds: a blueprint is something you can hold, inspect and copy, and it is what houses are made from.
`),
    read("self", "self and the methods of an object", `
A **method** is a function defined inside a class. Its first parameter is always the instance, by convention called \`self\`:

\`\`\`python
class BankAccount:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
        return self.balance

account = BankAccount("Ada", 100)
print(account.deposit(50))   # 150
print(account.balance)      # 150
\`\`\`

\`account.deposit(50)\` is the same as \`BankAccount.deposit(account, 50)\`: Python passes the object as \`self\` automatically. That is why a method can read and change the object's own attributes.
`),
    read("state", "Every instance has its own state", `
\`\`\`python
one = BankAccount("Ada")
two = BankAccount("Linus", 500)
one.deposit(10)
print(one.balance)   # 10
print(two.balance)   # 500
\`\`\`

Attributes assigned through \`self\` live on the instance, so \`one.balance\` and \`two.balance\` are separate. This is the object-oriented replacement for passing a growing set of variables between functions: the data travels with the behaviour that belongs to it.
`),
    code("guided-rectangle", "Rectangle with an area method", {
      prompt: "Complete the Rectangle class so area() returns width times height.",
      instructions: [
        "Store both parameters on self in __init__.",
        "Read them from self inside area().",
        "Return the result - do not print inside the method."
      ],
      starterCode: `class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        # Return width times height.
        pass

print(Rectangle(3, 4).area())`,
      expectedOutput: "12",
      expectedBehaviour: "Rectangle(3, 4).area() returns 12, and another instance would return its own product.",
      hints: [
        "Inside a method, the attributes are self.width and self.height.",
        "return self.width * self.height",
        "area() takes only self - the numbers are already stored."
      ],
      solution: {
        code: `class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

print(Rectangle(3, 4).area())`,
        explanation: "The instance carries its own width and height; the method reads them through self."
      },
      support: {
        simpler: "self is the rectangle you called the method on. self.width is its width.",
        example: `class Square:
    def __init__(self, side):
        self.side = side
    def area(self):
        return self.side * self.side

print(Square(5).area())   # 25`,
        steps: "1. Keep the __init__ assignments.\n2. Return self.width * self.height from area.\n3. Run and compare with 12."
      },
      check: {
        exactOutput: "12",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /def\s+area\s*\(\s*self\s*\)/, message: "Keep area(self) as a method." },
          { pattern: /self\.width\s*\*\s*self\.height/, message: "Multiply the stored attributes." }
        ],
        sourceForbids: [],
        failure: "Expected 12 - the method should return width times height."
      },
      explanation: "Methods combine stored data (attributes) with logic."
    }),
    code("independent-temperature", "Temperature conversion", {
      prompt: "Complete to_fahrenheit() using F = C * 9/5 + 32. Print the result for 100 degrees Celsius.",
      instructions: [
        "Read the stored value from self.celsius.",
        "Return the converted value.",
        "Keep the existing print call."
      ],
      starterCode: `class Temperature:
    def __init__(self, celsius):
        self.celsius = celsius

    def to_fahrenheit(self):
        # F = C * 9/5 + 32
        pass

print(Temperature(100).to_fahrenheit())`,
      expectedOutput: "212.0",
      expectedBehaviour: "100 Celsius converts to 212.0 Fahrenheit.",
      hints: [
        "self.celsius holds the temperature.",
        "return self.celsius * 9 / 5 + 32",
        "Division with / produces a float: 212.0."
      ],
      solution: {
        code: `class Temperature:
    def __init__(self, celsius):
        self.celsius = celsius

    def to_fahrenheit(self):
        return self.celsius * 9 / 5 + 32

print(Temperature(100).to_fahrenheit())`,
        explanation: "The method is a pure calculation over the instance's own attribute, so every Temperature converts independently."
      },
      support: {
        simpler: "A method can do arithmetic with self.attribute like any other value.",
        example: `class Price:
    def __init__(self, rupees):
        self.rupees = rupees
    def with_tax(self):
        return self.rupees * 1.18

print(Price(100).with_tax())   # 118.0`,
        steps: "1. Write return self.celsius * 9 / 5 + 32.\n2. Run and check 212.0."
      },
      check: {
        exactOutput: "212.0",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /self\.celsius/, message: "Read the stored celsius value." }
        ],
        sourceForbids: [],
        failure: "Expected 212.0 for 100 Celsius."
      },
      explanation: "Data stored on the instance is available to every method."
    }),
    debug("debug-missing-self", "The __init__ that forgot self", {
      prompt: "Creating the counter crashes. Fix the class so it prints 11.",
      instructions: [
        "Read the TypeError: it mentions the number of arguments.",
        "Python passes the new object as the first argument of __init__.",
        "Change only the __init__ signature."
      ],
      starterCode: `class Counter:
    def __init__(start):
        self.value = start

    def increment(self):
        self.value += 1
        return self.value

counter = Counter(10)
print(counter.increment())`,
      expectedOutput: "11",
      expectedBehaviour: "Counter(10) stores 10, and increment returns 11.",
      hints: [
        "TypeError: __init__() takes 1 positional argument but 2 were given.",
        "The object itself is the missing first parameter.",
        "def __init__(self, start):"
      ],
      solution: {
        code: `class Counter:
    def __init__(self, start):
        self.value = start

    def increment(self):
        self.value += 1
        return self.value

counter = Counter(10)
print(counter.increment())`,
        explanation: "Every instance method, including __init__, receives the instance as its first argument."
      },
      support: {
        simpler: "When you write Counter(10), Python calls Counter.__init__(new_object, 10).",
        steps: "1. Find def __init__(start).\n2. Add self as the first parameter.\n3. Run again."
      },
      check: {
        exactOutput: "11",
        sourceRequires: [
          { pattern: /def\s+__init__\s*\(\s*self\s*,/, message: "Give __init__ self as its first parameter." }
        ],
        sourceForbids: [],
        failure: "Expected 11."
      },
      explanation: "self is not magic - it is just the first parameter Python fills in."
    }),
    choice("check", "Quick check", {
      prompt: "Inside a method, what does self refer to?",
      options: [
        { value: "instance", label: "The instance the method was called on.", feedback: "Correct - Python passes that object automatically." },
        { value: "class", label: "The class itself.", feedback: "That is the class object - self is the instance made from it." },
        { value: "copy", label: "A copy of the instance.", feedback: "It is the instance itself, not a copy." },
        { value: "module", label: "The module where the class is defined.", feedback: "The module is separate; self is the object." }
      ],
      correct: "instance",
      explanation: "account.deposit(50) calls BankAccount.deposit(account, 50): self is account."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Forgetting \`self\` as the first parameter of a method - Python still passes the object.
- Writing \`self.x\` in \`__init__\` but plain \`x\` in another method - each method only sees parameters and attributes it names.
- Expecting two instances to share attributes - \`self.x\` lives on each instance separately.
- Calling a class without the arguments its \`__init__\` needs.

**Summary**

- A class is a blueprint; an instance is one object made from it.
- \`__init__\` runs on creation and stores initial attributes on \`self\`.
- Methods receive the instance as \`self\` automatically.
- Each instance keeps its own attribute state.
`),
    choice("review", "Lesson review", {
      prompt: "What is printed?\n\nclass Box:\n    def __init__(self, value):\n        self.value = value\n    def double(self):\n        return self.value * 2\n\nprint(Box(4).double())",
      options: [
        { value: "eight", label: "8", feedback: "Correct - self.value is 4, doubled to 8." },
        { value: "four", label: "4", feedback: "double returns value * 2, not value." },
        { value: "error", label: "An error, because double needs an argument.", feedback: "double only needs self, which is passed automatically." },
        { value: "box", label: "Box(4)", feedback: "print shows the returned number, not the object." }
      ],
      correct: "eight",
      explanation: "The method reads the instance's attribute and returns the doubled value."
    })
  ],
  commonMistakes: [
    { mistake: "def __init__(start):", fix: "Include self first: def __init__(self, start):" },
    { mistake: "Using x instead of self.x in a method", fix: "Attributes are always reached through self." },
    { mistake: "Assuming instances share attributes", fix: "Each instance has its own attribute namespace." }
  ],
  summary: [
    "A class defines attributes and methods; an instance holds the data.",
    "__init__ initializes a new instance.",
    "self is the instance, passed automatically.",
    "Different instances keep independent state."
  ]
};
