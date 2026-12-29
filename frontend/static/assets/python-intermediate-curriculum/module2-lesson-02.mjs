// Python Intermediate - Module 2, Lesson 2: Methods, Class Attributes and Properties
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Methods, Class Attributes and Properties",
  minutes: 30,
  objectives: [
    "Distinguish instance attributes from class attributes.",
    "Explain the shared mutable class attribute trap.",
    "Expose computed or validated values with @property.",
    "Use a property setter to protect an attribute.",
  ],
  prerequisites: [
    "Module 2 Lesson 1: classes, __init__ and self."
  ],
  steps: [
    read("hook", "What belongs to the object, what belongs to the family", `
Every student card has a name on it - that is personal. But the school name is the same for all cards; it belongs to the school, not to one card.

Classes have the same split. **Instance attributes** belong to one object. **Class attributes** belong to the class and are shared by every instance. Knowing which is which prevents the classic shared-list bug.
`),
    read("class-attr", "Instance attributes vs class attributes", `
\`\`\`python
class Student:
    school = "EduNexa"      # class attribute: shared

    def __init__(self, name):
        self.name = name    # instance attribute: per object

ada = Student("Ada")
linus = Student("Linus")
print(ada.school, linus.school)   # EduNexa EduNexa
\`\`\`

Reading \`ada.school\` falls back to the class when the instance has no such attribute. Assigning \`ada.school = "Other"\` creates an *instance* attribute that shadows the class one for \`ada\` only - the class and \`linus\` are unchanged.
`),
    read("mutable-class", "The shared mutable class attribute", `
A mutable class attribute is shared by every instance:

\`\`\`python
class Team:
    members = []      # one list for all teams!

a = Team()
b = Team()
a.members.append("Ada")
print(b.members)      # ['Ada'] - b never added anyone
\`\`\`

The fix is the same sentinel idea as in functions: create the list per instance in \`__init__\`.

\`\`\`python
class Team:
    def __init__(self):
        self.members = []
\`\`\`
`),
    read("property", "@property: an attribute computed on access", `
Sometimes a value should always be derived from others. \`@property\` lets a method be read like an attribute - without chatty brackets:

\`\`\`python
class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    @property
    def area(self):
        return self.width * self.height

r = Rectangle(3, 4)
print(r.area)     # 12 - no parentheses
\`\`\`

A property is still a method: calling \`r.area()\` would fail, because \`r.area\` already returns the number.
`),
    read("setter", "Setters: validation on assignment", `
Pairing a getter with a setter lets you check values before they are stored:

\`\`\`python
class Account:
    def __init__(self):
        self._balance = 0

    @property
    def balance(self):
        return self._balance

    @balance.setter
    def balance(self, value):
        if value < 0:
            raise ValueError("balance cannot be negative")
        self._balance = value

account = Account()
account.balance = 100    # goes through the setter
print(account.balance)   # 100
\`\`\`

The leading underscore in \`_balance\` is a convention that marks the attribute as internal - it is not true privacy, and nothing stops code from touching \`account._balance\` directly. The setter gives you a controlled interface: it is the single place where the rule lives, so any code that assigns through \`account.balance = ...\` cannot store an invalid value.
`),
    code("guided-circle", "A Circle with a computed property", {
      prompt: "Complete the area property so Circle(2).area returns 12.56636. Use 3.14159 as pi.",
      instructions: [
        "Keep the @property decorator.",
        "Use self.radius twice.",
        "Return the value; do not print inside the property."
      ],
      starterCode: `class Circle:
    def __init__(self, radius):
        self.radius = radius

    @property
    def area(self):
        # Return pi times radius squared.
        pass

print(Circle(2).area)`,
      expectedOutput: "12.56636",
      expectedBehaviour: "The area is computed from the stored radius every time it is read.",
      hints: [
        "pi times radius squared is 3.14159 * self.radius * self.radius.",
        "Use self.radius ** 2 or multiply twice.",
        "Remember: no parentheses when reading a property."
      ],
      solution: {
        code: `class Circle:
    def __init__(self, radius):
        self.radius = radius

    @property
    def area(self):
        return 3.14159 * self.radius * self.radius

print(Circle(2).area)`,
        explanation: "The property recomputes the area from the current radius, so it can never go stale."
      },
      support: {
        simpler: "A property looks like an attribute to the caller but runs a method.",
        example: `class Square:
    def __init__(self, side):
        self.side = side
    @property
    def perimeter(self):
        return 4 * self.side

print(Square(3).perimeter)   # 12`,
        steps: "1. Return 3.14159 * self.radius * self.radius.\n2. Run and check 12.56636."
      },
      check: {
        exactOutput: "12.56636",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /@property/, message: "Keep the @property decorator." },
          { pattern: /self\.radius\s*\*\s*self\.radius|self\.radius\s*\*\*\s*2/, message: "Square the stored radius." }
        ],
        sourceForbids: [],
        failure: "Expected 12.56636 for radius 2."
      },
      explanation: "Computed properties keep derived values consistent."
    }),
    code("independent-player-score", "Clamp a value in a setter", {
      prompt: "Complete the score setter so a negative value is stored as 0. The final print should show 0.",
      instructions: [
        "The setter receives the new value as its second parameter.",
        "Store the result in self._score, never in self.score.",
        "max(0, value) keeps the larger of the two.",
      ],
      starterCode: `class Player:
    def __init__(self):
        self._score = 0

    @property
    def score(self):
        return self._score

    @score.setter
    def score(self, value):
        # Store 0 when value is negative, otherwise store value.
        pass

player = Player()
player.score = 10
player.score = -5
print(player.score)`,
      expectedOutput: "0",
      expectedBehaviour: "The second assignment is clamped to 0 and the property returns it.",
      hints: [
        "self._score = max(0, value)",
        "Assigning to self.score inside the setter would call the setter again - infinite recursion.",
        "The getter already returns self._score."
      ],
      solution: {
        code: `class Player:
    def __init__(self):
        self._score = 0

    @property
    def score(self):
        return self._score

    @score.setter
    def score(self, value):
        self._score = max(0, value)

player = Player()
player.score = 10
player.score = -5
print(player.score)`,
        explanation: "The setter is the single gate for the value; the underscore attribute is the actual storage."
      },
      support: {
        simpler: "The setter runs on every assignment: player.score = -5 calls score.setter(player, -5).",
        example: `class Tank:
    def __init__(self):
        self._fuel = 0
    @property
    def fuel(self):
        return self._fuel
    @fuel.setter
    def fuel(self, value):
        self._fuel = min(100, max(0, value))

t = Tank()
t.fuel = 250
print(t.fuel)   # 100`,
        steps: "1. Write self._score = max(0, value).\n2. Run and check the printed 0."
      },
      check: {
        exactOutput: "0",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /@score\.setter/, message: "Keep the setter registration." },
          { pattern: /self\._score\s*=\s*max\s*\(/, message: "Clamp with max(0, value) into _score." }
        ],
        sourceForbids: [
          { pattern: /self\.score\s*=/, message: "Do not assign through the property inside its own setter." }
        ],
        failure: "Expected 0 after assigning -5."
      },
      explanation: "Setters centralize validation and keep the raw storage private by convention."
    }),
    debug("debug-property-recursion", "The property that calls itself", {
      prompt: "print(account.balance) crashes with RecursionError. Fix the property so it prints 100.",
      instructions: [
        "Read the traceback: the same property appears again and again.",
        "The getter returns self.balance, which calls the getter again.",
        "Return the underscore attribute instead."
      ],
      starterCode: `class Account:
    def __init__(self, balance):
        self._balance = balance

    @property
    def balance(self):
        return self.balance

account = Account(100)
print(account.balance)`,
      expectedOutput: "100",
      expectedBehaviour: "The property returns the stored value once, without calling itself.",
      hints: [
        "self.balance inside the getter re-enters the getter.",
        "The data lives in self._balance.",
        "Change only the return line."
      ],
      solution: {
        code: `class Account:
    def __init__(self, balance):
        self._balance = balance

    @property
    def balance(self):
        return self._balance

account = Account(100)
print(account.balance)`,
        explanation: "A property must read the underlying attribute, not itself."
      },
      support: {
        simpler: "The getter is the door to balance. Returning self.balance knocks on the same door from inside.",
        steps: "1. Find return self.balance.\n2. Change it to return self._balance.\n3. Run again."
      },
      check: {
        exactOutput: "100",
        sourceRequires: [
          { pattern: /return\s+self\._balance/, message: "Return the underscore attribute." }
        ],
        sourceForbids: [
          { pattern: /return\s+self\.balance(?!\w)/, message: "Do not return the property from inside itself." }
        ],
        failure: "Expected 100 without RecursionError."
      },
      explanation: "Getter and storage must have different names - that is why the underscore convention exists."
    }),
    choice("check", "Quick check", {
      prompt: "Given team = Team() and Team.total = 10, what is team.total?",
      options: [
        { value: "ten", label: "10 - the instance falls back to the class attribute.", feedback: "Correct - class attributes are visible through instances." },
        { value: "error", label: "An AttributeError, because instances only see their own attributes.", feedback: "Attribute lookup checks the instance, then its class." },
        { value: "none", label: "None, because the instance never set it.", feedback: "Fallback finds the class value; it is not None." },
        { value: "copy", label: "A copy of 10 stored on the instance.", feedback: "Nothing is copied on read - the class attribute is found directly." }
      ],
      correct: "ten",
      explanation: "Instance lookup falls back to the class, so shared attributes are readable from every instance."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- A mutable class attribute (\`members = []\`) shared by every instance - create it in \`__init__\`.
- Calling a property: \`r.area()\` instead of \`r.area\`.
- A getter returning itself (\`return self.balance\`) - RecursionError.
- A setter assigning to the property name instead of the underscore attribute.

**Summary**

- Instance attributes belong to one object; class attributes are shared.
- Mutable class attributes are a trap - initialize per instance.
- \`@property\` exposes a method as a read-only attribute.
- A setter validates values before they are stored.
`),
    choice("review", "Lesson review", {
      prompt: "Why does the setter store the value in self._score instead of self.score?",
      options: [
        { value: "recursion", label: "Assigning to self.score would call the setter again.", feedback: "Correct - the property and the storage must have different names." },
        { value: "private", label: "Because underscore attributes are encrypted.", feedback: "The underscore is only a naming convention, not security." },
        { value: "speed", label: "Because underscore attributes are faster.", feedback: "Speed is not the reason - avoiding recursion is." },
        { value: "required", label: "Because Python forbids self.score in a class.", feedback: "It is allowed, but inside the setter it re-enters the property." }
      ],
      correct: "recursion",
      explanation: "self.score = value inside the setter would call the setter again, endlessly; self._score stores the data directly."
    })
  ],
  commonMistakes: [
    { mistake: "members = [] as a class attribute", fix: "Create self.members = [] in __init__." },
    { mistake: "r.area() for a property", fix: "Read it as r.area - no brackets." },
    { mistake: "Getter returns self.balance", fix: "Return self._balance." }
  ],
  summary: [
    "Class attributes are shared; instance attributes are per object.",
    "Mutable class attributes leak between instances.",
    "@property turns a method into an attribute-like value.",
    "Setters validate assignments in one place."
  ]
};
