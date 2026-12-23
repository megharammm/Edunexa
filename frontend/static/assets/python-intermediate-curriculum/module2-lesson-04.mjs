// Python Intermediate - Module 2, Lesson 4: Inheritance and Polymorphism
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Inheritance and Polymorphism",
  minutes: 32,
  objectives: [
    "Create a subclass that reuses a parent class.",
    "Extend a parent initializer with super().",
    "Override a method and explain polymorphism.",
    "Recognise when inheritance is the wrong relationship."
  ],
  prerequisites: [
    "Module 2 Lesson 1: classes and methods.",
    "Module 2 Lesson 3: dunder methods are looked up by syntax."
  ],
  steps: [
    read("hook", "Families of related objects", `
A dog is an animal. A guide dog is a dog with an extra responsibility. The "is-a" relationship is what inheritance models: a more specific class reuses everything from a more general one.

The benefit is not typing less - it is that code written for the parent can work with any child, which is what makes polymorphism possible.
`),
    read("inherit", "A subclass reuses and specialises", `
\`\`\`python
class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return "..."

class Dog(Animal):
    def speak(self):
        return "Woof!"

print(Dog("Rex").speak())    # Woof!
print(Dog("Rex").name)       # Rex
\`\`\`

\`Dog(Animal)\` means: a Dog is an Animal. Dog inherits \`__init__\` and can **override** \`speak\` with its own version. The parent class is unchanged.
`),
    read("super", "super(): extend the parent instead of replacing it", `
If the child needs its own \`__init__\`, it should still run the parent's setup:

\`\`\`python
class GuideDog(Dog):
    def __init__(self, name, owner):
        super().__init__(name)   # run the parent's __init__
        self.owner = owner

guide = GuideDog("Rex", "Ada")
print(guide.name, guide.owner)   # Rex Ada
\`\`\`

Without the \`super()\` call, \`self.name\` would never be set. \`super()\` means "continue with the next class in the hierarchy", so you extend behaviour rather than duplicating it.
`),
    read("polymorphism", "Polymorphism: one call, many behaviours", `
\`\`\`python
class Cat(Animal):
    def speak(self):
        return "Meow"

animals = [Dog("Rex"), Cat("Mia")]
for animal in animals:
    print(animal.speak())
# Woof!
# Meow
\`\`\`

The loop calls the same method on every object, and each object answers with its own version. That is **polymorphism**: the caller does not need to know the exact class, only the shared interface (\`speak\`). \`isinstance(obj, Animal)\` lets you check membership in the family when you truly need it.
`),
    code("guided-square", "Square is a Rectangle", {
      prompt: "Complete Square.__init__ so a square reuses Rectangle with equal sides, then names itself square. The program prints 9 and square.",
      instructions: [
        "Call the parent initializer with side as both width and height.",
        "After that, set self.name to \"square\".",
        "Do not re-implement area()."
      ],
      starterCode: `class Shape:
    def __init__(self, name):
        self.name = name

    def area(self):
        return 0

class Rectangle(Shape):
    def __init__(self, width, height):
        super().__init__("rectangle")
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

class Square(Rectangle):
    def __init__(self, side):
        # A square is a rectangle with equal sides.
        pass

square = Square(3)
print(square.area())
print(square.name)`,
      expectedOutput: "9\nsquare",
      expectedBehaviour: "Square inherits area() from Rectangle and only adjusts initialization.",
      hints: [
        "super().__init__(side, side) runs Rectangle.__init__.",
        "Rectangle.__init__ already calls Shape.__init__, so name exists afterwards.",
        "Then assign self.name = \"square\" to override it."
      ],
      solution: {
        code: `class Shape:
    def __init__(self, name):
        self.name = name

    def area(self):
        return 0

class Rectangle(Shape):
    def __init__(self, width, height):
        super().__init__("rectangle")
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

class Square(Rectangle):
    def __init__(self, side):
        super().__init__(side, side)
        self.name = "square"

square = Square(3)
print(square.area())
print(square.name)`,
        explanation: "The chain Shape -> Rectangle -> Square initializes level by level; Square only adds its own twist."
      },
      support: {
        simpler: "super() in Square refers to Rectangle, and Rectangle's super() refers to Shape.",
        example: `class Vehicle:
    def __init__(self, wheels):
        self.wheels = wheels

class Bike(Vehicle):
    def __init__(self):
        super().__init__(2)

print(Bike().wheels)   # 2`,
        steps: "1. Write super().__init__(side, side).\n2. Set self.name = \"square\".\n3. Run and check 9 then square."
      },
      check: {
        exactOutput: "9\nsquare",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /super\s*\(\s*\)\.__init__\s*\(\s*side\s*,\s*side\s*\)/, message: "Initialize the rectangle with equal sides." },
          { pattern: /self\.name\s*=\s*["']square["']/, message: "Rename the square after the parent runs." }
        ],
        sourceForbids: [],
        failure: "Expected 9 then square."
      },
      explanation: "Inheritance lets a child reuse the parent's logic and adjust only what differs."
    }),
    code("independent-cat", "A Cat joins the family", {
      prompt: "Complete the Cat class so the loop prints Rex Woof and Mia Meow.",
      instructions: [
        "Cat inherits from Animal.",
        "Override speak to return \"Meow\".",
        "Do not change the loop."
      ],
      starterCode: `class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return "..."

class Dog(Animal):
    def speak(self):
        return "Woof"

class Cat(Animal):
    # Override speak to return "Meow".
    pass

for animal in [Dog("Rex"), Cat("Mia")]:
    print(animal.name, animal.speak())`,
      expectedOutput: "Rex Woof\nMia Meow",
      expectedBehaviour: "Each object answers speak() with its own version through the same loop.",
      hints: [
        "Define def speak(self): inside Cat.",
        "Return the string Meow.",
        "No __init__ is needed - Cat inherits Animal's."
      ],
      solution: {
        code: `class Animal:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return "..."

class Dog(Animal):
    def speak(self):
        return "Woof"

class Cat(Animal):
    def speak(self):
        return "Meow"

for animal in [Dog("Rex"), Cat("Mia")]:
    print(animal.name, animal.speak())`,
        explanation: "Both children share Animal's initialization but provide their own speak - the parent's interface stays the same."
      },
      support: {
        simpler: "Override means: define a method in the child with the same name as the parent's.",
        steps: "1. Add def speak(self): to Cat.\n2. Return \"Meow\".\n3. Run and compare both lines."
      },
      check: {
        exactOutput: "Rex Woof\nMia Meow",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /class\s+Cat\s*\(\s*Animal\s*\)/, message: "Cat inherits from Animal." },
          { pattern: /return\s+["']Meow["']/, message: "Return Meow from the override." }
        ],
        sourceForbids: [],
        failure: "Expected Rex Woof then Mia Meow."
      },
      explanation: "Polymorphism works through a shared interface, not shared implementation."
    }),
    debug("debug-super-missing", "The subclass that skipped its parent", {
      prompt: "Dog('Rex').describe() crashes with AttributeError. Fix it so it prints Rex says Woof.",
      instructions: [
        "Read the error: no attribute name.",
        "Dog.__init__ never ran Animal's setup.",
        "Add one line to Dog.__init__."
      ],
      starterCode: `class Animal:
    def __init__(self, name):
        self.name = name

class Dog(Animal):
    def __init__(self, name):
        self.sound = "Woof"

    def describe(self):
        return f"{self.name} says {self.sound}"

print(Dog("Rex").describe())`,
      expectedOutput: "Rex says Woof",
      expectedBehaviour: "The parent sets name, and the child adds sound.",
      hints: [
        "AttributeError: 'Dog' object has no attribute 'name'.",
        "The parent's __init__ is where name is stored.",
        "Call super().__init__(name) before setting sound."
      ],
      solution: {
        code: `class Animal:
    def __init__(self, name):
        self.name = name

class Dog(Animal):
    def __init__(self, name):
        super().__init__(name)
        self.sound = "Woof"

    def describe(self):
        return f"{self.name} says {self.sound}"

print(Dog("Rex").describe())`,
        explanation: "A subclass that defines __init__ must run the parent's initializer itself."
      },
      support: {
        simpler: "Overriding __init__ replaces it. Without super(), the parent's part never happens.",
        steps: "1. Find Dog.__init__.\n2. Add super().__init__(name) as the first line.\n3. Run again."
      },
      check: {
        exactOutput: "Rex says Woof",
        sourceRequires: [
          { pattern: /super\s*\(\s*\)\.__init__\s*\(\s*name\s*\)/, message: "Call the parent initializer with name." }
        ],
        sourceForbids: [],
        failure: "Expected Rex says Woof."
      },
      explanation: "super() is the standard way to extend rather than replace."
    }),
    choice("check", "Quick check", {
      prompt: "What makes the animal loop polymorphic?",
      options: [
        { value: "interface", label: "Every object has a speak() method, and each answers differently.", feedback: "Correct - the caller uses the shared interface." },
        { value: "same", label: "Every object returns exactly the same text.", feedback: "That would be uniformity, not polymorphism." },
        { value: "list", label: "The objects are stored in a list.", feedback: "The list is just storage; the shared method is the key." },
        { value: "init", label: "They all use the same __init__.", feedback: "__init__ is shared, but the different speak() behaviour is what makes the loop polymorphic." }
      ],
      correct: "interface",
      explanation: "Polymorphism = one call site, many implementations behind a shared interface."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Defining \`__init__\` in a subclass and forgetting \`super().__init__(...)\` - the parent's state is missing.
- Calling \`super()\` outside a method - it needs the class context.
- Using inheritance for "has-a" relationships (a Car has an Engine, it is not an Engine) - composition fits better.
- Deep hierarchies that duplicate behaviour instead of sharing it.

**Summary**

- A subclass inherits attributes and methods from its parent.
- \`super()\` extends the parent's behaviour instead of replacing it.
- Overriding changes one behaviour while keeping the interface.
- Polymorphism lets one call work across a family of classes.
`),
    choice("review", "Lesson review", {
      prompt: "class ElectricCar(Car) - what is the relationship?",
      options: [
        { value: "isa", label: "ElectricCar is a Car: inheritance.", feedback: "Correct - every electric car is a car." },
        { value: "hasa", label: "ElectricCar has a Car: composition.", feedback: "A car does not contain another car as a part." },
        { value: "none", label: "No relationship; the brackets are only grouping.", feedback: "Brackets after a class name declare the parent." },
        { value: "same", label: "They are the same class.", feedback: "The subclass is a more specific type." }
      ],
      correct: "isa",
      explanation: "Inheritance models an is-a relationship; has-a belongs to composition."
    })
  ],
  commonMistakes: [
    { mistake: "Subclass __init__ without super()", fix: "Call super().__init__(...) first." },
    { mistake: "Re-implementing the parent's logic in the child", fix: "Extend it with super() instead." },
    { mistake: "Inheritance for has-a relationships", fix: "Store the other object as an attribute (composition)." }
  ],
  summary: [
    "class Child(Parent) inherits methods and attributes.",
    "super() runs the parent's version.",
    "Overriding keeps the interface, changes the behaviour.",
    "Polymorphism: one call, many implementations."
  ]
};
