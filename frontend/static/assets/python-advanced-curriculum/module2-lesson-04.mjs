// Python Advanced - Module 2, Lesson 4: Instance Layout
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Instance Layout",
  minutes: 25,
  objectives: [
    "Declare __slots__ and explain which per-instance storage disappears and what still lives on the class.",
    "Describe attribute lookup order, including why data descriptors beat the instance dict.",
    "Diagnose the two classic slots traps: subclasses regaining __dict__, and missing '__weakref__'."
  ],
  prerequisites: [
    "Python Advanced Module 2, Lessons 1-3 (dataclasses, dunders).",
    "Python Intermediate: classes, instance attributes, inheritance."
  ],
  steps: [
    read("slots-basics", "__slots__: a fixed layout instead of a per-instance dict", `
By default every instance carries its own \`__dict__\` - a hash table mapping attribute names to values. \`__slots__\` replaces that with a fixed, compiler-laid-out set of storage slots:

\`\`\`python
class Person:
    __slots__ = ("name", "age")

    def __init__(self, name, age):
        self.name = name
        self.age = age

p = Person("Ada", 36)
hasattr(p, "__dict__")  # False - no per-instance dict
p.city = "London"       # AttributeError: 'Person' object has no attribute 'city'
\`\`\`

What does **not** change: methods and class attributes still live on the class, shared by all instances. Only instance attribute storage gets the fixed layout. With many instances (parsers, games, data pipelines), dropping the per-instance dict is a large, reliable memory saving.
`),
    read("lookup-order", "Attribute lookup: data descriptors, instance dict, then class", `
When you read \`obj.attr\`, Python searches in a precise order:

1. **Data descriptors on the type** - objects defining \`__set__\` or \`__delete__\` (a \`@property\` with a setter is one; Lesson 5 goes deep).
2. **The instance \`__dict__\`** (if the instance has one).
3. **Non-data descriptors and class attributes** found along the type's MRO - plain functions (methods) live here, since \`function.__get__\` makes them non-data descriptors.
4. \`__getattr__\`, only if defined and nothing above matched.

Why it matters: step 1 explains the classic surprise that a property wins over an instance-dict entry of the same name - the dict entry is shadowed, never consulted. It also explains why \`obj.method\` finds the class function while \`obj.value\` usually finds the instance dict.
`),
    read("slots-traps", "Slots traps: subclass dicts, weakrefs and name conflicts", `
Three failure modes account for almost every slots bug:

- **Subclasses regain a dict.** A subclass without its own \`__slots__\` gets a normal \`__dict__\` again, silently undoing the saving. Declare \`__slots__\` in every subclass that adds attributes; use \`__slots__ = ()\` when it adds none.
- **No weak references by default.** Weakrefs need storage too: add \`'__weakref__'\` to \`__slots__\` if objects must be weakly referenceable.
- **Name conflicts.** A class variable may not share a slot's name (\`ValueError\` at class creation), because both would claim the same attribute.

Also note the trade-off: slots are a closed layout. Frameworks that bolt attributes onto instances at runtime (mocks, monkeypatching in tests) will fail on slotted objects - that friction is sometimes exactly what you want, and sometimes a reason to leave a class unslotted.
`),
    code("guided-slots", "Give Point a fixed layout", {
      prompt: "Add __slots__ = (\"x\", \"y\") to Point so instances have no __dict__. The demo prints the coordinates, then tries to set an undeclared attribute z and catches the AttributeError.",
      instructions: [
        "Declare __slots__ with x and y inside Point.",
        "Keep __init__ assigning self.x and self.y.",
        "Run: coordinates print, then setting p.z raises AttributeError and the handler prints the message."
      ],
      starterCode: `class Point:
    # TODO: declare __slots__ for x and y
    def __init__(self, x, y):
        self.x = x
        self.y = y

p = Point(1, 2)
print(p.x, p.y)
try:
    p.z = 3
except AttributeError:
    print("no slot z")`,
      expectedOutput: "1 2\nno slot z",
      hints: [
        "__slots__ is a tuple of attribute-name strings on the class.",
        "Without a slot for z there is no __dict__ to fall back on."
      ],
      solution: {
        code: `class Point:
    __slots__ = ("x", "y")

    def __init__(self, x, y):
        self.x = x
        self.y = y

p = Point(1, 2)
print(p.x, p.y)
try:
    p.z = 3
except AttributeError:
    print("no slot z")`,
        explanation: "__slots__ gives Point instances fixed storage for x and y and no __dict__, so assigning z raises AttributeError."
      },
      support: {
        simpler: "One tuple line declares the whole layout.",
        example: "__slots__ = (\"x\", \"y\")",
        steps: "1. Add __slots__ to Point.\n2. Run.\n3. Compare 1 2 / no slot z."
      },
      check: {
        exactOutput: "1 2\nno slot z",
        sourceRequires: [
          { pattern: /__slots__\s*=\s*\("x",\s*"y"\)/, message: "Declare __slots__ = (\"x\", \"y\") on Point." }
        ],
        sourceForbids: [
          { pattern: /__dict__/, message: "Slotted instances should not need a manual __dict__." }
        ],
        failure: "Expected 1 2 on the first line and no slot z on the second."
      },
      explanation: "Fixed slot layout removes the per-instance dict and rejects undeclared attributes."
    }),
    code("independent-dict-check", "Prove the dict is gone", {
      prompt: "PlainBox (no slots) and SlotBox (declare __slots__ = (\"value\",)) both store a value. Print whether each instance has a __dict__, showing the slotted one does not.",
      instructions: [
        "Add __slots__ = (\"value\",) to SlotBox only.",
        "Construct both boxes with the same value.",
        "Print hasattr(plain, \"__dict__\") and hasattr(slotted, \"__dict__\") in that order."
      ],
      starterCode: `class PlainBox:
    def __init__(self, value):
        self.value = value

class SlotBox:
    # TODO: declare __slots__ = ("value",)
    def __init__(self, value):
        self.value = value

plain = PlainBox(1)
slotted = SlotBox(1)
print(hasattr(plain, "__dict__"), hasattr(slotted, "__dict__"))`,
      expectedOutput: "True False",
      hints: [
        "Only SlotBox changes; PlainBox keeps its default __dict__.",
        "hasattr(obj, \"__dict__\") is the direct test for per-instance dict storage."
      ],
      solution: {
        code: `class PlainBox:
    def __init__(self, value):
        self.value = value

class SlotBox:
    __slots__ = ("value",)

    def __init__(self, value):
        self.value = value

plain = PlainBox(1)
slotted = SlotBox(1)
print(hasattr(plain, "__dict__"), hasattr(slotted, "__dict__"))`,
        explanation: "PlainBox instances carry a __dict__; SlotBox instances store value in a slot and have no __dict__."
      },
      support: {
        simpler: "The only difference between the classes should be one __slots__ line.",
        example: "class SlotBox:\n    __slots__ = (\"value\",)",
        steps: "1. Add __slots__ to SlotBox.\n2. Run.\n3. Compare True False."
      },
      check: {
        exactOutput: "True False",
        sourceRequires: [
          { pattern: /__slots__\s*=\s*\("value",\)/, message: "Declare __slots__ = (\"value\",) on SlotBox." }
        ],
        sourceForbids: [
          { pattern: /class PlainBox:\s*\n\s+__slots__/, message: "Leave PlainBox unslotted to show the contrast." }
        ],
        failure: "Expected True False: plain has a dict, slotted does not."
      },
      explanation: "hasattr for __dict__ exposes exactly what slots remove."
    }),
    debug("debug-subclass-slots", "The subclass secretly regained a dict", {
      prompt: "Point is slotted, yet NamedPoint instances still have a __dict__ (first printed value is True). Find why and fix the subclass so its instances have no __dict__ while name still works.",
      instructions: [
        "Notice NamedPoint adds the name attribute but declares no __slots__ of its own.",
        "Add __slots__ = (\"name\",) to NamedPoint so its added attribute gets a slot.",
        "Run: hasattr(p, \"__dict__\") should be False and p.name should print home."
      ],
      starterCode: `class Point:
    __slots__ = ("x", "y")

    def __init__(self, x, y):
        self.x = x
        self.y = y

class NamedPoint(Point):
    def __init__(self, x, y, name):
        super().__init__(x, y)
        self.name = name

p = NamedPoint(1, 2, "home")
print(hasattr(p, "__dict__"), p.name)`,
      expectedOutput: "False home",
      hints: [
        "Slots are not inherited as a freeze: a subclass without __slots__ gets a fresh __dict__.",
        "NamedPoint must declare a slot for the attribute it adds: name."
      ],
      solution: {
        code: `class Point:
    __slots__ = ("x", "y")

    def __init__(self, x, y):
        self.x = x
        self.y = y

class NamedPoint(Point):
    __slots__ = ("name",)

    def __init__(self, x, y, name):
        super().__init__(x, y)
        self.name = name

p = NamedPoint(1, 2, "home")
print(hasattr(p, "__dict__"), p.name)`,
        explanation: "A subclass without __slots__ regains __dict__; declaring __slots__ = (\"name\",) gives the added attribute a slot and keeps instances dict-free."
      },
      support: {
        simpler: "Every subclass that adds attributes must declare its own slots.",
        example: "class NamedPoint(Point):\n    __slots__ = (\"name\",)",
        steps: "1. Add __slots__ = (\"name\",) to NamedPoint.\n2. Run.\n3. Compare False home."
      },
      check: {
        exactOutput: "False home",
        sourceRequires: [
          { pattern: /class NamedPoint\(Point\):\s*\n\s+__slots__\s*=\s*\("name",\)/, message: "Declare __slots__ = (\"name\",) directly on NamedPoint." }
        ],
        sourceForbids: [
          { pattern: /del\s+p\.__dict__/, message: "Fix the layout, do not delete the dict after the fact." }
        ],
        failure: "Expected False home after the subclass declares its slot."
      },
      explanation: "Slots must be re-declared per subclass; otherwise __dict__ quietly returns."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Assuming slotted parents make slotted children. A subclass without __slots__ regains __dict__.
- Sharing a name between a slot and a class variable. Python raises ValueError at class creation.
- Expecting weakrefs to work on slotted instances. Add '__weakref__' to __slots__ if needed.
- Being surprised that a data descriptor (property with a setter) beats an instance-dict entry of the same name. Lookup order is fixed: data descriptor, instance dict, class attributes.

**Summary**

- __slots__ replaces the per-instance dict with fixed storage: less memory, closed attribute set.
- Methods and class attributes stay on the class regardless.
- Redeclare __slots__ in subclasses, and add '__weakref__' only if weakrefs are required.
`),
    choice("quiz-lookup-order", "Lesson review", {
      prompt: "obj.value is read. The class defines a data descriptor (e.g. a property with a setter) named value, and the instance __dict__ also has a value entry. Which wins?",
      options: [
        { value: "descriptor", label: "The data descriptor on the class", feedback: "Correct - data descriptors are consulted before the instance dict." },
        { value: "instance-dict", label: "The instance __dict__ entry", feedback: "The dict is checked second; a data descriptor shadows it." },
        { value: "first-assigned", label: "Whichever was assigned first", feedback: "Lookup order is fixed by descriptor kind, not by assignment history." }
      ],
      correct: "descriptor",
      explanation: "Lookup order: data descriptors on the type, then the instance __dict__, then non-data descriptors/class attributes."
    })
  ],
  commonMistakes: [
    { mistake: "Subclass instances still have __dict__ despite slotted parent", fix: "Declare __slots__ in the subclass too (\"name\", or () if it adds nothing)." },
    { mistake: "Class variable shares a slot name - ValueError", fix: "Rename one of them; a slot and a class attribute cannot claim the same name." },
    { mistake: "weakref.ref() fails on slotted objects", fix: "Add '__weakref__' to __slots__ when weak references are needed." }
  ],
  summary: [
    "__slots__ = (...) gives instances fixed storage and no __dict__: smaller, closed layout.",
    "Lookup order: data descriptors, instance dict, class attributes/non-data descriptors.",
    "Subclasses must redeclare __slots__ or they silently regain __dict__."
  ]
};