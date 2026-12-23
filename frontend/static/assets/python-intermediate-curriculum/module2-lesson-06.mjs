// Python Intermediate - Module 2, Lesson 6: Module 2 Assessment
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 2 Assessment",
  minutes: 35,
  objectives: [
    "Combine classes, properties, dunder methods, inheritance and composition.",
    "Repair a common OOP bug from its traceback.",
    "Explain design choices in working object-oriented code."
  ],
  prerequisites: [
    "Module 2 Lessons 1-5: classes, attributes, properties, dunders, inheritance and composition."
  ],
  steps: [
    read("intro", "What this assessment covers", `
This lesson mixes the five skills from Module 2. There is no new material.

1. Classes, objects and methods
2. Class attributes, instance attributes and properties
3. Dunder methods
4. Inheritance and polymorphism
5. Composition and dataclass thinking

Try each exercise before reading the explanation. Your solution matters less than being able to say why it works.
`),
    code("assess-account", "A guarded withdrawal", {
      prompt: "Complete withdraw(amount) so it never makes the balance negative. It returns the balance either way. The prints should be 120 and 120.",
      instructions: [
        "Subtract only when the balance is large enough.",
        "Always return the current balance.",
        "Do not raise an exception in this exercise."
      ],
      starterCode: `class BankAccount:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
        return self.balance

    def withdraw(self, amount):
        # Keep the balance >= 0.
        pass

account = BankAccount("Ada", 100)
account.deposit(50)
print(account.withdraw(30))
print(account.withdraw(500))`,
      expectedOutput: "120\n120",
      expectedBehaviour: "The first withdrawal succeeds; the second is larger than the balance and changes nothing.",
      hints: [
        "Compare amount with self.balance first.",
        "if amount <= self.balance: self.balance -= amount",
        "Return self.balance outside the if."
      ],
      solution: {
        code: `class BankAccount:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
        return self.balance

    def withdraw(self, amount):
        if amount <= self.balance:
            self.balance -= amount
        return self.balance

account = BankAccount("Ada", 100)
account.deposit(50)
print(account.withdraw(30))
print(account.withdraw(500))`,
        explanation: "The guard keeps the object's state valid no matter what the caller asks for."
      },
      check: {
        exactOutput: "120\n120",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /if\s+amount\s*<=\s*self\.balance/, message: "Check the balance before subtracting." }
        ],
        sourceForbids: [],
        failure: "Expected 120 then 120."
      },
      explanation: "Methods are the guardians of an object's state."
    }),
    code("assess-temperature", "A clamped property", {
      prompt: "Complete the celsius setter so values below absolute zero (-273.15) are stored as -273.15. The prints should be -273.15 and 25.",
      instructions: [
        "Store into self._celsius.",
        "Clamp with max(-273.15, value).",
        "Never assign to self.celsius inside the setter."
      ],
      starterCode: `class Temperature:
    def __init__(self, celsius):
        self._celsius = celsius

    @property
    def celsius(self):
        return self._celsius

    @celsius.setter
    def celsius(self, value):
        # Clamp below absolute zero.
        pass

t = Temperature(20)
t.celsius = -300
print(t.celsius)
t.celsius = 25
print(t.celsius)`,
      expectedOutput: "-273.15\n25",
      expectedBehaviour: "Impossible values are raised to the physical minimum; valid ones pass unchanged.",
      hints: [
        "self._celsius = max(-273.15, value)",
        "The getter already returns _celsius.",
        "The setter runs on every assignment."
      ],
      solution: {
        code: `class Temperature:
    def __init__(self, celsius):
        self._celsius = celsius

    @property
    def celsius(self):
        return self._celsius

    @celsius.setter
    def celsius(self, value):
        self._celsius = max(-273.15, value)

t = Temperature(20)
t.celsius = -300
print(t.celsius)
t.celsius = 25
print(t.celsius)`,
        explanation: "The setter is the single place where the validity rule lives."
      },
      check: {
        exactOutput: "-273.15\n25",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /self\._celsius\s*=\s*max\s*\(/, message: "Clamp into the underscore attribute." }
        ],
        sourceForbids: [
          { pattern: /self\.celsius\s*=\s*max/, message: "Assign to _celsius, not to the property itself." }
        ],
        failure: "Expected -273.15 then 25."
      },
      explanation: "Properties with setters centralize invariants."
    }),
    debug("assess-eq-guard", "The equality that crashes", {
      prompt: "The second print crashes with AttributeError. Fix __eq__ so it prints True and False.",
      instructions: [
        "Read the error: 'int' object has no attribute 'number'.",
        "Other may not be a Version at all.",
        "Guard with isinstance and compare the numbers."
      ],
      starterCode: `class Version:
    def __init__(self, number):
        self.number = number

    def __eq__(self, other):
        return self.number == other.number

print(Version(1) == Version(1))
print(Version(1) == 3)`,
      expectedOutput: "True\nFalse",
      expectedBehaviour: "Comparing with a non-Version returns False instead of crashing.",
      hints: [
        "isinstance(other, Version) is False for the integer 3.",
        "Return False early when the guard fails.",
        "return isinstance(other, Version) and self.number == other.number"
      ],
      solution: {
        code: `class Version:
    def __init__(self, number):
        self.number = number

    def __eq__(self, other):
        return isinstance(other, Version) and self.number == other.number

print(Version(1) == Version(1))
print(Version(1) == 3)`,
        explanation: "Equality must handle objects of any type - the guard keeps attribute access safe."
      },
      check: {
        exactOutput: "True\nFalse",
        sourceRequires: [
          { pattern: /isinstance\s*\(\s*other\s*,\s*Version\s*\)/, message: "Guard the comparison with isinstance." }
        ],
        sourceForbids: [],
        failure: "Expected True then False without an AttributeError."
      },
      explanation: "__eq__ receives whatever is on the other side of ==."
    }),
    code("assess-shapes-loop", "One loop, many shapes", {
      prompt: "Complete the loop so it prints each shape's name and area rounded to 2 decimals: circle 12.57 and square 9.",
      instructions: [
        "Loop over the list of shapes.",
        "Both classes already have name and area().",
        "Use round(shape.area(), 2)."
      ],
      starterCode: `class Shape:
    def __init__(self, name):
        self.name = name

    def area(self):
        return 0

class Circle(Shape):
    def __init__(self, radius):
        super().__init__("circle")
        self.radius = radius

    def area(self):
        return 3.14159 * self.radius * self.radius

class Square(Shape):
    def __init__(self, side):
        super().__init__("square")
        self.side = side

    def area(self):
        return self.side * self.side

for shape in [Circle(2), Square(3)]:
    # Print "<name> <rounded area>".
    pass`,
      expectedOutput: "circle 12.57\nsquare 9",
      expectedBehaviour: "The same loop handles every shape through the shared interface.",
      hints: [
        "print(shape.name, round(shape.area(), 2))",
        "No isinstance is needed - both shapes share the interface.",
        "round(12.56636, 2) is 12.57."
      ],
      solution: {
        code: `class Shape:
    def __init__(self, name):
        self.name = name

    def area(self):
        return 0

class Circle(Shape):
    def __init__(self, radius):
        super().__init__("circle")
        self.radius = radius

    def area(self):
        return 3.14159 * self.radius * self.radius

class Square(Shape):
    def __init__(self, side):
        super().__init__("square")
        self.side = side

    def area(self):
        return self.side * self.side

for shape in [Circle(2), Square(3)]:
    print(shape.name, round(shape.area(), 2))`,
        explanation: "The loop depends on the interface (name + area), not on the concrete classes - polymorphism in one line."
      },
      check: {
        exactOutput: "circle 12.57\nsquare 9",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /shape\.area\s*\(/, message: "Call the shared area method." },
          { pattern: /round\s*\(/, message: "Round the area to 2 decimals." }
        ],
        sourceForbids: [],
        failure: "Expected circle 12.57 then square 9."
      },
      explanation: "A shared method name is the whole contract."
    }),
    choice("assess-choice-attr", "Class or instance attribute?", {
      prompt: "students = [] defined directly in the class body - what is it?",
      options: [
        { value: "class", label: "A class attribute shared by every instance.", feedback: "Correct - and being mutable, it is shared state." },
        { value: "instance", label: "An instance attribute recreated for each object.", feedback: "Only attributes set through self are per instance." },
        { value: "local", label: "A local variable of the class body only.", feedback: "It stays reachable through the class and its instances." },
        { value: "error", label: "A syntax error.", feedback: "It is legal - and dangerous because it is shared." }
      ],
      correct: "class",
      explanation: "Class-body assignments become class attributes; mutable ones are shared by all instances."
    }),
    choice("assess-choice-super", "Why call super().__init__?", {
      prompt: "A subclass defines __init__ and calls super().__init__(...). Why?",
      options: [
        { value: "parent", label: "To run the parent's initialization so inherited state exists.", feedback: "Correct - overriding replaces the parent's version unless you call it." },
        { value: "faster", label: "Because it makes the code faster.", feedback: "It is about correctness, not speed." },
        { value: "required", label: "Because Python refuses subclasses without it.", feedback: "Python allows it - but the parent's state will be missing." },
        { value: "copy", label: "To copy the parent object into the child.", feedback: "The child IS the parent object; super() just runs the next initializer." }
      ],
      correct: "parent",
      explanation: "The child's __init__ hides the parent's - super() runs the parent's part first."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes after this assessment**

- \`__eq__\` without an \`isinstance\` guard.
- Property setters assigning to the property instead of the storage attribute.
- Subclasses that override \`__init__\` without \`super()\`.
- Shared mutable class attributes.

**Summary**

- Classes bundle state and behaviour; \`self\` is the instance.
- Properties protect invariants; dunders integrate with syntax.
- Inheritance shares interfaces; composition shares parts.
- \`@dataclass\` writes the standard methods for plain data.
`),
    choice("review", "Lesson review", {
      prompt: "Which bug would cause 'maximum recursion depth exceeded'?",
      options: [
        { value: "setter", label: "A setter assigning to self.score instead of self._score.", feedback: "Correct - the assignment re-enters the same setter." },
        { value: "guard", label: "A missing isinstance in __eq__.", feedback: "That causes AttributeError, not recursion." },
        { value: "super", label: "Forgetting super().__init__.", feedback: "That leaves attributes missing - an AttributeError later." },
        { value: "list", label: "A list class attribute.", feedback: "That shares data between instances - no recursion." }
      ],
      correct: "setter",
      explanation: "A property that assigns to itself calls itself forever; the underscore attribute breaks the cycle."
    })
  ],
  commonMistakes: [
    { mistake: "__eq__ without isinstance", fix: "Guard before reading attributes." },
    { mistake: "Setter assigns to the property", fix: "Assign to the underscore attribute." },
    { mistake: "Subclass __init__ without super()", fix: "Run the parent initializer first." }
  ],
  summary: [
    "Classes pair state with behaviour.",
    "Properties enforce invariants in one place.",
    "Dunders connect classes to syntax.",
    "Inheritance is for is-a; composition for has-a."
  ]
};
