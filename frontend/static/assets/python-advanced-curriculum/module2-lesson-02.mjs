// Python Advanced - Module 2, Lesson 2: Protocols and ABCs
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Protocols and ABCs",
  minutes: 30,
  objectives: [
    "Tell nominal typing (inheritance) apart from structural typing (matching behaviour).",
    "Use @runtime_checkable so isinstance works on a Protocol, and state what that check does not verify.",
    "Implement an ABC's abstractmethod in a subclass and explain when each mechanism fits."
  ],
  prerequisites: [
    "Python Advanced Module 2, Lesson 1 (dataclasses) and Module 1 (decorators, classes)."
  ],
  steps: [
    read("nominal-structural", "Nominal typing vs structural typing", `
**Nominal typing** asks *who are you related to?* A class satisfies the interface only by inheriting from it (or being registered):

\`\`\`python
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self):
        ...

class Square(Shape):  # nominal: Square IS-A Shape by inheritance
    def __init__(self, width):
        self.width = width
    def area(self):
        return self.width * self.width

isinstance(Square(3), Shape)  # True, because of the inheritance
\`\`\`

**Structural typing** asks *what can you do?* A \`Protocol\` describes the methods a class must have. Any class with those methods matches, with no inheritance at all:

\`\`\`python
from typing import Protocol

class Drawable(Protocol):
    def draw(self) -> str: ...

class Circle:  # does NOT inherit from Drawable
    def draw(self) -> str:
        return "circle"
\`\`\`

Type checkers accept \`Circle\` wherever a \`Drawable\` is expected, purely because the shape (the set of methods) matches.
`),
    read("runtime-checkable", "@runtime_checkable: what isinstance really checks", `
By default, calling \`isinstance\` against a Protocol raises \`TypeError\`. Adding \`@runtime_checkable\` opts in to **runtime** checking:

\`\`\`python
from typing import Protocol, runtime_checkable

@runtime_checkable
class Drawable(Protocol):
    def draw(self) -> str: ...

isinstance(Circle(), Drawable)  # True - draw exists
\`\`\`

Know the limits of that check:

- It verifies that the required members **exist** on the object.
- It does **not** verify signatures, annotations, return types, or behaviour. An object whose \`draw\` takes three extra arguments still passes \`isinstance\`.
- Full signature checking happens in static type checkers (mypy, pyright), not at runtime.

So \`runtime_checkable\` is for runtime dispatch and tests, not a substitute for type checking.
`),
    read("choose", "ABC for shared code, Protocol for a shared contract", `
Both mechanisms describe an interface; they differ in what they give you:

- **ABC** (\`abc.ABC\` + \`@abstractmethod\`): forces subclasses to implement the abstract methods - \`Shape()\` raises \`TypeError\` until a subclass provides \`area\`. In exchange you get a base class with **shared implementation**, classmethods, and \`register()\` for virtual subclasses you do not own.
- **Protocol**: states a contract unrelated classes can satisfy without inheriting anything. There is no shared implementation, and class creation is never blocked.

Rule of thumb: reach for a Protocol when several unrelated classes should be interchangeable because of behaviour (\`Drawable\`, \`closable\`, \`sized\`). Reach for an ABC when you are building one family of related classes and want to hand them working code plus a promise that key methods get implemented.
`),
    code("guided-protocol", "Satisfy a Protocol without inheriting", {
      prompt: "Define a @runtime_checkable Protocol Drawable with a draw() method. Give Circle a draw() that returns \"circle\" - without inheriting from Drawable - then print whether a Circle passes isinstance and what draw() returns.",
      instructions: [
        "Import Protocol and runtime_checkable from typing.",
        "Add @runtime_checkable above class Drawable(Protocol).",
        "Add draw(self) -> str to Circle returning \"circle\"; Circle must not inherit from Drawable.",
        "Print f\"{isinstance(Circle(), Drawable)} {Circle().draw()}\"."
      ],
      starterCode: `from typing import Protocol

class Drawable(Protocol):
    def draw(self) -> str: ...

class Circle:
    # TODO: add draw() returning "circle"
    pass

print(f"{isinstance(Circle(), Drawable)} {Circle().draw()}")`,
      expectedOutput: "True circle",
      hints: [
        "The starter fails twice: no @runtime_checkable, and no draw method.",
        "Structural typing means Circle stands alone - no inheritance needed."
      ],
      solution: {
        code: `from typing import Protocol, runtime_checkable

@runtime_checkable
class Drawable(Protocol):
    def draw(self) -> str: ...

class Circle:
    def draw(self) -> str:
        return "circle"

print(f"{isinstance(Circle(), Drawable)} {Circle().draw()}")`,
        explanation: "@runtime_checkable makes isinstance check member presence at runtime, and Circle matches Drawable structurally because it has draw() - no inheritance required."
      },
      support: {
        simpler: "The Protocol only needs the method name to exist at runtime.",
        example: "@runtime_checkable\nclass Drawable(Protocol):\n    def draw(self) -> str: ...",
        steps: "1. Import runtime_checkable and decorate Drawable.\n2. Add draw() to Circle.\n3. Run and compare True circle."
      },
      check: {
        exactOutput: "True circle",
        sourceRequires: [
          { pattern: /runtime_checkable/, message: "Add @runtime_checkable so isinstance works on the Protocol." },
          { pattern: /def draw\(self\)/, message: "Circle needs a draw method." }
        ],
        sourceForbids: [
          { pattern: /class Circle\(Drawable\)/, message: "Do not inherit: structural typing needs no inheritance." }
        ],
        failure: "Expected True circle: isinstance passes on presence, and draw() returns circle."
      },
      explanation: "A runtime-checkable Protocol checks that draw exists; inheritance is unnecessary."
    }),
    code("independent-abc", "Implement an abstract shape", {
      prompt: "Shape is an ABC with an abstract area() method. Complete Square(Shape) by implementing area(), then print Square(3).area() and whether the square is a Shape instance.",
      instructions: [
        "Implement area() in Square returning self.width * self.width.",
        "Keep Square inheriting from Shape (nominal typing).",
        "Print Square(3).area() and isinstance(Square(3), Shape)."
      ],
      starterCode: `from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self):
        pass

class Square(Shape):
    def __init__(self, width):
        self.width = width
    # TODO: implement area()

print(Square(3).area(), isinstance(Square(3), Shape))`,
      expectedOutput: "9 True",
      hints: [
        "Until area() exists, Square stays abstract and cannot be instantiated.",
        "Nominal check: isinstance is True because Square inherits Shape."
      ],
      solution: {
        code: `from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self):
        pass

class Square(Shape):
    def __init__(self, width):
        self.width = width
    def area(self):
        return self.width * self.width

print(Square(3).area(), isinstance(Square(3), Shape))`,
        explanation: "Implementing the abstract area() makes Square instantiable, and inheritance makes the nominal isinstance check pass."
      },
      support: {
        simpler: "area() is just width squared.",
        example: "def area(self):\n    return self.width * self.width",
        steps: "1. Add area() to Square.\n2. Run.\n3. Compare 9 True."
      },
      check: {
        exactOutput: "9 True",
        sourceRequires: [
          { pattern: /abstractmethod/, message: "Keep @abstractmethod on the Shape interface." },
          { pattern: /class Square\(Shape\)/, message: "Square must inherit Shape (nominal typing)." },
          { pattern: /def area\(self\)/, message: "Implement area() in Square." }
        ],
        sourceForbids: [
          { pattern: /Shape\(\)/, message: "Do not instantiate the abstract Shape directly." }
        ],
        failure: "Expected 9 True."
      },
      explanation: "An ABC blocks instantiation until subclasses implement its abstract methods."
    }),
    debug("debug-runtime-checkable", "isinstance refuses the Protocol", {
      prompt: "This program crashes with TypeError: isinstance() argument 2 cannot be a protocol without @runtime_checkable. Fix it so the check prints True, keeping Circle independent of the Protocol.",
      instructions: [
        "Import runtime_checkable from typing.",
        "Add @runtime_checkable above HasDraw.",
        "Do not make Circle inherit HasDraw - the point is structural matching."
      ],
      starterCode: `from typing import Protocol

class HasDraw(Protocol):
    def draw(self) -> str: ...

class Circle:
    def draw(self) -> str:
        return "circle"

print(isinstance(Circle(), HasDraw))`,
      expectedOutput: "True",
      hints: [
        "Read the TypeError: it names the missing decorator.",
        "runtime_checkable only checks that draw exists."
      ],
      solution: {
        code: `from typing import Protocol, runtime_checkable

@runtime_checkable
class HasDraw(Protocol):
    def draw(self) -> str: ...

class Circle:
    def draw(self) -> str:
        return "circle"

print(isinstance(Circle(), HasDraw))`,
        explanation: "Adding @runtime_checkable allows isinstance against the Protocol; it passes because Circle has a draw method, even though it does not inherit."
      },
      support: {
        simpler: "The fix is one decorator line plus the import.",
        example: "@runtime_checkable\nclass HasDraw(Protocol):",
        steps: "1. Import runtime_checkable.\n2. Decorate HasDraw.\n3. Run and compare True."
      },
      check: {
        exactOutput: "True",
        sourceRequires: [
          { pattern: /runtime_checkable/, message: "Add @runtime_checkable to the Protocol." }
        ],
        sourceForbids: [
          { pattern: /class Circle\(HasDraw\)/, message: "Fix it structurally, not by inheritance." }
        ],
        failure: "Expected True once @runtime_checkable is added."
      },
      explanation: "Plain Protocols are for type checkers; @runtime_checkable enables the runtime presence check."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Calling isinstance() on a plain Protocol and getting TypeError. Add @runtime_checkable when runtime checks are needed.
- Assuming runtime_checkable verified the signature. It only checks that members exist; wrong arguments still pass.
- Making unrelated classes inherit a Protocol. Structural typing exists so they do not have to.
- Instantiating an ABC before implementing its abstract methods.

**Summary**

- Nominal typing: membership by inheritance or registration (ABC).
- Structural typing: membership by matching methods (Protocol).
- @runtime_checkable makes isinstance test presence of methods only.
- ABCs give shared code and enforced implementation; Protocols give contracts across unrelated classes.
`),
    choice("quiz-protocol-check", "Lesson review", {
      prompt: "With a @runtime_checkable Protocol, what does isinstance(obj, P) actually verify?",
      options: [
        { value: "presence", label: "That the required methods exist on obj (not their signatures or behaviour)", feedback: "Correct - runtime checks presence only; signatures belong to static type checkers." },
        { value: "signatures", label: "That method signatures and annotations fully match the Protocol", feedback: "That is checked by mypy/pyright, never by runtime isinstance." },
        { value: "inheritance", label: "That obj's class inherits from P", feedback: "Structural typing deliberately works without inheritance." }
      ],
      correct: "presence",
      explanation: "@runtime_checkable enables a runtime test that required members exist; it cannot see signatures, types, or behaviour."
    })
  ],
  commonMistakes: [
    { mistake: "isinstance() against a plain Protocol raises TypeError", fix: "Decorate the Protocol with @runtime_checkable when you need runtime checks." },
    { mistake: "Believing runtime_checkable validated signatures", fix: "Remember it checks presence only; rely on a type checker for signatures." },
    { mistake: "Forcing unrelated classes to inherit an interface", fix: "Use a Protocol so matching behaviour is enough, no inheritance needed." }
  ],
  summary: [
    "Nominal typing needs inheritance (ABC); structural typing needs matching methods (Protocol).",
    "@runtime_checkable lets isinstance test member presence at runtime - nothing deeper.",
    "ABCs enforce abstract methods and share implementation; Protocols describe contracts for unrelated classes."
  ]
};