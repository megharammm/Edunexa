// Python Intermediate - Module 2, Lesson 5: Composition and Dataclasses
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Composition and Dataclasses",
  minutes: 32,
  objectives: [
    "Model a has-a relationship with composition.",
    "Decide between inheritance and composition.",
    "Create a data class with @dataclass.",
    "Explain what @dataclass generates and how defaults behave."
  ],
  prerequisites: [
    "Module 2 Lesson 4: inheritance and polymorphism."
  ],
  steps: [
    read("hook", "Is-a or has-a?", `
A car has an engine. A car is not an engine. Inheritance would be wrong there - building a Car on top of Engine would give the car an engine's whole interface, which is nonsense.

**Composition** means an object is built from other objects: a Car stores an Engine as an attribute and delegates to it. It is often the simpler, more flexible choice.
`),
    read("composition", "Composition: objects inside objects", `
\`\`\`python
class Engine:
    def __init__(self, power):
        self.power = power

    def start(self):
        return f"{self.power}hp engine started"

class Car:
    def __init__(self, model, engine):
        self.model = model
        self.engine = engine      # has-a

    def start(self):
        return f"{self.model}: {self.engine.start()}"

car = Car("Pixel", Engine(120))
print(car.start())   # Pixel: 120hp engine started
\`\`\`

\`Car.start\` delegates: it asks its engine to start. The parts are replaceable - pass a different Engine instance and the car behaves differently without subclassing anything.
`),
    read("choose", "Inheritance or composition?", `
Use **inheritance** when there is a true is-a relationship and the child really can stand in for the parent (a Dog is an Animal). Use **composition** when:

- the relationship is has-a (a Phone has a Battery);
- you want to swap pieces at runtime;
- the hierarchy starts to grow deep or awkward.

A useful rule: prefer composition by default, and introduce inheritance where a shared interface genuinely simplifies the caller. Both are tools - neither is a rule of nature.
`),
    read("dataclass", "@dataclass: the boilerplate you never wanted to type", `
Many classes only store fields. Writing \`__init__\`, \`__repr__\` and \`__eq__\` by hand for them is repetitive. \`@dataclass\` generates them from annotated attributes:

\`\`\`python
from dataclasses import dataclass

@dataclass
class Point:
    x: int
    y: int

p = Point(1, 2)
q = Point(1, 2)
print(p)          # Point(x=1, y=2)
print(p == q)     # True
\`\`\`

Fields with defaults must come after fields without them:

\`\`\`python
@dataclass
class Task:
    title: str
    done: bool = False
\`\`\`

Common mutable defaults such as lists and dictionaries are rejected by dataclasses - \`members: list = []\` raises an error, the same shared-list trap as before. Use \`field(default_factory=list)\` to create a fresh list per instance. The check is really about unhashable defaults rather than every mutable object, so a custom class that defines \`__hash__\` can still be used as a default.
`),
    code("guided-phone", "A Phone with a Battery", {
      prompt: "Complete Phone.use so it drains the battery and returns Pixel: 80% left for use(20).",
      instructions: [
        "Call self.battery.drain(minutes).",
        "The drain method already clamps at 0 and returns the new level.",
        "Format the result as \"<model>: <level>% left\"."
      ],
      starterCode: `class Battery:
    def __init__(self, level):
        self.level = level

    def drain(self, amount):
        self.level = max(0, self.level - amount)
        return self.level

class Phone:
    def __init__(self, model):
        self.model = model
        self.battery = Battery(100)

    def use(self, minutes):
        # Drain the battery and describe the result.
        pass

print(Phone("Pixel").use(20))`,
      expectedOutput: "Pixel: 80% left",
      expectedBehaviour: "The phone delegates the work to its battery and formats the answer.",
      hints: [
        "remaining = self.battery.drain(minutes)",
        "return f\"{self.model}: {remaining}% left\"",
        "The battery is an object stored on the phone."
      ],
      solution: {
        code: `class Battery:
    def __init__(self, level):
        self.level = level

    def drain(self, amount):
        self.level = max(0, self.level - amount)
        return self.level

class Phone:
    def __init__(self, model):
        self.model = model
        self.battery = Battery(100)

    def use(self, minutes):
        remaining = self.battery.drain(minutes)
        return f"{self.model}: {remaining}% left"

print(Phone("Pixel").use(20))`,
        explanation: "Phone does not know how draining works - it asks its Battery and formats the result. Parts can be replaced independently."
      },
      support: {
        simpler: "self.battery is an object, so self.battery.drain(...) calls its method.",
        example: `class Wheel:
    def __init__(self, size):
        self.size = size

class Bike:
    def __init__(self):
        self.wheel = Wheel(26)
    def describe(self):
        return f"Wheel: {self.wheel.size} inch"

print(Bike().describe())`,
        steps: "1. Store the returned level.\n2. Return the formatted string.\n3. Run and check Pixel: 80% left."
      },
      check: {
        exactOutput: "Pixel: 80% left",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /self\.battery\.drain\s*\(/, message: "Delegate to the battery's drain method." },
          { pattern: /f["'].*% left/, message: "Format the level into the message." }
        ],
        sourceForbids: [],
        failure: "Expected Pixel: 80% left."
      },
      explanation: "Composition delegates behaviour to the contained object."
    }),
    code("independent-point", "Write what @dataclass would generate", {
      prompt: "Complete Point.__eq__ and Point.__repr__ to match what @dataclass generates. The prints should be True and Point(x=1, y=2).",
      instructions: [
        "__eq__ must check the type first.",
        "__repr__ returns exactly Point(x=<x>, y=<y>).",
        "Compare coordinates as a tuple."
      ],
      starterCode: `class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __eq__(self, other):
        # Same type and same coordinates.
        pass

    def __repr__(self):
        # Return "Point(x=<x>, y=<y>)".
        pass

print(Point(1, 2) == Point(1, 2))
print(Point(1, 2))`,
      expectedOutput: "True\nPoint(x=1, y=2)",
      expectedBehaviour: "Two points with the same coordinates are equal, and printing one shows its fields.",
      hints: [
        "return isinstance(other, Point) and (self.x, self.y) == (other.x, other.y)",
        "return f\"Point(x={self.x}, y={self.y})\"",
        "print uses __str__ when present, otherwise __repr__."
      ],
      solution: {
        code: `class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __eq__(self, other):
        return isinstance(other, Point) and (self.x, self.y) == (other.x, other.y)

    def __repr__(self):
        return f"Point(x={self.x}, y={self.y})"

print(Point(1, 2) == Point(1, 2))
print(Point(1, 2))`,
        explanation: "@dataclass writes exactly these methods (plus __init__) from the field annotations - this exercise shows what the decorator is doing."
      },
      support: {
        simpler: "@dataclass is a code generator: fields in, standard methods out.",
        example: `class Pair:
    def __init__(self, a, b):
        self.a = a
        self.b = b
    def __repr__(self):
        return f"Pair({self.a}, {self.b})"

print(Pair(1, 2))   # Pair(1, 2)`,
        steps: "1. Compare type and coordinates in __eq__.\n2. Build the repr string with an f-string.\n3. Check True then Point(x=1, y=2)."
      },
      check: {
        exactOutput: "True\nPoint(x=1, y=2)",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /isinstance\s*\(\s*other\s*,\s*Point\s*\)/, message: "Guard with isinstance in __eq__." },
          { pattern: /def\s+__repr__\s*\(\s*self\s*\)/, message: "Define __repr__." }
        ],
        sourceForbids: [],
        failure: "Expected True then Point(x=1, y=2)."
      },
      explanation: "Understanding the generated methods makes @dataclass predictable."
    }),
    debug("debug-shared-members", "The team list that everyone shares", {
      prompt: "Team B should print [] because nobody joined it, but it shows Ada. Fix the class so B prints [].",
      instructions: [
        "Compare with the members attribute of the other team.",
        "A list created on the class is shared by all instances.",
        "Create the list per instance in __init__."
      ],
      starterCode: `class Team:
    members = []

    def __init__(self, name):
        self.name = name

    def add(self, member):
        self.members.append(member)

a = Team("A")
b = Team("B")
a.add("Ada")
print(b.members)`,
      expectedOutput: "[]",
      expectedBehaviour: "Each team starts with its own empty list.",
      hints: [
        "members is currently a class attribute - one list for every team.",
        "Add self.members = [] in __init__.",
        "This is why @dataclass refuses a mutable default and asks for default_factory."
      ],
      solution: {
        code: `class Team:
    def __init__(self, name):
        self.name = name
        self.members = []

    def add(self, member):
        self.members.append(member)

a = Team("A")
b = Team("B")
a.add("Ada")
print(b.members)`,
        explanation: "Defining members inside __init__ creates a fresh list for each instance - the dataclass default_factory idea in plain Python."
      },
      support: {
        simpler: "A class attribute exists once. An instance attribute exists once per object.",
        steps: "1. Remove members from the class body.\n2. Add self.members = [] to __init__.\n3. Run again."
      },
      check: {
        exactOutput: "[]",
        sourceRequires: [
          { pattern: /self\.members\s*=\s*\[\s*\]/, message: "Create the list per instance." }
        ],
        sourceForbids: [],
        failure: "Expected [] for team B."
      },
      explanation: "Shared mutable state is the most common OOP bug - dataclasses guard against it by design."
    }),
    choice("check", "Quick check", {
      prompt: "Which relationship should be a subclass?",
      options: [
        { value: "isa", label: "SavingAccount is an Account.", feedback: "Correct - a true is-a relationship with a shared interface." },
        { value: "hasa", label: "Car has an Engine.", feedback: "That is has-a: compose with an attribute." },
        { value: "part", label: "Phone has a Battery.", feedback: "Composition - the phone is not a battery." },
        { value: "uses", label: "Report uses a Database.", feedback: "Collaboration, not inheritance - pass or store it." }
      ],
      correct: "isa",
      explanation: "Inheritance models is-a; composition models has-a and collaboration."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Using inheritance for has-a - compose instead.
- Reaching for a deep hierarchy when swapping parts would be enough.
- A mutable default in a dataclass - use \`field(default_factory=list)\`.
- Reordering dataclass fields so a defaulted field comes before a required one - Python rejects it.

**Summary**

- Composition builds objects from other objects and delegates work.
- Prefer composition by default; inherit for genuine is-a interfaces.
- \`@dataclass\` generates \`__init__\`, \`__repr__\` and \`__eq__\` from annotated fields.
- Mutable defaults need \`default_factory\`.
`),
    choice("review", "Lesson review", {
      prompt: "What does @dataclass NOT generate for a class with only field annotations?",
      options: [
        { value: "custom", label: "Custom methods you write yourself.", feedback: "Correct - it generates the standard ones and leaves your own methods alone." },
        { value: "eq", label: "__eq__", feedback: "It does generate __eq__ by default." },
        { value: "init", label: "__init__", feedback: "That is its main job." },
        { value: "repr", label: "__repr__", feedback: "It generates __repr__ too." }
      ],
      correct: "custom",
      explanation: "@dataclass fills in the standard methods from the fields; anything else is still yours to write."
    })
  ],
  commonMistakes: [
    { mistake: "Inheritance for has-a", fix: "Store the other object as an attribute." },
    { mistake: "members: list = [] in a dataclass", fix: "Use field(default_factory=list)." },
    { mistake: "A defaulted field before a required one", fix: "Required fields first." }
  ],
  summary: [
    "Composition = building objects from objects.",
    "Prefer composition; inherit for true is-a interfaces.",
    "@dataclass generates init, repr and eq from fields.",
    "Mutable defaults need default_factory."
  ]
};
