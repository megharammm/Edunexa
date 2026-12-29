// Python Advanced - Module 2, Lesson 5: Descriptors and the Property Machinery
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Descriptors and the Property Machinery",
  minutes: 30,
  objectives: [
    "Explain the descriptor protocol (__get__, __set__, __set_name__) and data vs non-data descriptors.",
    "Show how @property works: a data descriptor whose getter/setter store to a differently-named backing field.",
    "Write a reusable custom descriptor and say when it beats property."
  ],
  prerequisites: [
    "Python Advanced Module 2, Lesson 4 (instance layout and attribute lookup order).",
    "Python Intermediate: classes, properties at a basic level."
  ],
  steps: [
    read("descriptor-protocol", "The descriptor protocol: __get__, __set__, __set_name__", `
A **descriptor** is a class attribute object that controls how the attribute is accessed on instances. It implements some of:

\`\`\`python
class Logged:
    def __set_name__(self, owner, name):
        self.name = name            # learn our attribute name at class creation
    def __get__(self, obj, objtype=None):
        if obj is None:
            return self             # accessed on the class: return the descriptor
        return obj.__dict__[self.name]
    def __set__(self, obj, value):
        print(f"setting {self.name} = {value}")
        obj.__dict__[self.name] = value
\`\`\`

Key distinctions:

- **Data descriptor**: defines \`__set__\` or \`__delete__\`. Wins over the instance \`__dict__\` (Lesson 4's lookup order).
- **Non-data descriptor**: only \`__get__\`. The instance dict wins instead. Plain functions are non-data descriptors - that is how methods bind.
- \`__set_name__\` is called by \`type.__new__\` when the owner class is created, so one descriptor instance can know its own attribute name. Descriptors are class-level objects, shared by all instances; per-instance values live on the instances.
`),
    read("property-machinery", "How @property actually works", `
\`@property\` is not magic syntax - it builds an instance of the built-in \`property\` class, which is itself a **data descriptor**:

\`\`\`python
class Thermostat:
    def __init__(self):
        self._temp_c = 20

    @property
    def temp_c(self):
        return self._temp_c

    @temp_c.setter
    def temp_c(self, value):
        if value < 0:
            raise ValueError("below absolute zero")
        self._temp_c = value
\`\`\`

Mechanics to remember:

- The \`property\` object defines \`__get__\` **and** \`__set__\`, so it is a data descriptor and takes precedence over any instance-dict entry of the same name. With no setter, \`__set__\` raises \`AttributeError\` (read-only).
- \`@temp_c.setter\` returns a **new** property combining the old getter with your setter; the class attribute is rebound to it.
- The backing field must have a **different** name (\`_temp_c\`). Storing to \`self.temp_c\` inside the setter calls the property itself - infinite recursion (Lesson 5's debug step).
`),
    read("custom-vs-property", "Custom descriptor vs property: reuse decides", `
A property is perfect for validation or computation tied to **one** attribute of **one** class. A custom descriptor earns its keep when the same rule must apply in many places:

\`\`\`python
class NonNegative:
    def __set_name__(self, owner, name):
        self.name = name
    def __get__(self, obj, objtype=None):
        if obj is None:
            return self
        return obj.__dict__[self.name]
    def __set__(self, obj, value):
        if value < 0:
            raise ValueError("must be non-negative")
        obj.__dict__[self.name] = value

class Inventory:
    count = NonNegative()   # validation now shared by every such attribute
\`\`\`

Write the descriptor once, reuse it for any number of attributes and classes, and name the storage via \`__set_name__\`. Reach for \`@property\` when the logic is private to one class (computed values, a single backing field); reach for a descriptor when the rule itself is the reusable unit.
`),
    code("guided-property-setter", "Validate with a property setter", {
      prompt: "Complete Thermostat.temp_c: the getter returns the backing field _temp_c, and the setter rejects negative values with ValueError. Set 25 (prints), then try -5 and catch the rejection.",
      instructions: [
        "Implement the getter returning self._temp_c.",
        "Implement @temp_c.setter storing to self._temp_c after rejecting negatives.",
        "Keep the backing name _temp_c - never assign to self.temp_c inside the setter.",
        "Run the demo: prints 25, then rejected."
      ],
      starterCode: `class Thermostat:
    def __init__(self):
        self._temp_c = 20

    @property
    def temp_c(self):
        # TODO: return the backing field
        pass

    # TODO: add @temp_c.setter rejecting negatives

t = Thermostat()
t.temp_c = 25
print(t.temp_c)
try:
    t.temp_c = -5
except ValueError:
    print("rejected")`,
      expectedOutput: "25\nrejected",
      hints: [
        "The setter must store to self._temp_c, not self.temp_c.",
        "@temp_c.setter turns the existing property into a getter+setter pair."
      ],
      solution: {
        code: `class Thermostat:
    def __init__(self):
        self._temp_c = 20

    @property
    def temp_c(self):
        return self._temp_c

    @temp_c.setter
    def temp_c(self, value):
        if value < 0:
            raise ValueError("below absolute zero")
        self._temp_c = value

t = Thermostat()
t.temp_c = 25
print(t.temp_c)
try:
    t.temp_c = -5
except ValueError:
    print("rejected")`,
        explanation: "property is a data descriptor: reads call the getter, writes call the setter, and both use the separate backing field _temp_c so nothing recurses."
      },
      support: {
        simpler: "Getter reads _temp_c; setter validates then writes _temp_c.",
        example: "@temp_c.setter\ndef temp_c(self, value):\n    if value < 0:\n        raise ValueError(...)\n    self._temp_c = value",
        steps: "1. Add the getter body.\n2. Add the setter.\n3. Run and compare 25 / rejected."
      },
      check: {
        exactOutput: "25\nrejected",
        sourceRequires: [
          { pattern: /@property/, message: "Show the @property getter." },
          { pattern: /\.setter/, message: "Add a @temp_c.setter so writes are validated." },
          { pattern: /self\._temp_c/, message: "Use the _temp_c backing field." }
        ],
        sourceForbids: [
          { pattern: /self\.temp_c\s*=/, message: "Never assign to the property name inside its own setter (recursion)." }
        ],
        failure: "Expected 25 then rejected."
      },
      explanation: "A setter property validates on write and stores in a differently-named backing field."
    }),
    code("independent-descriptor", "Build a reusable NonNegative descriptor", {
      prompt: "Complete the NonNegative descriptor: __set_name__ records the attribute name, __get__ reads from the instance dict, __set__ rejects negatives and stores. Inventory.count uses it without any property code.",
      instructions: [
        "Store the name in __set_name__ as self.name.",
        "In __get__, return the descriptor itself when obj is None, else obj.__dict__[self.name].",
        "In __set__, raise ValueError for negatives and store valid values in obj.__dict__[self.name].",
        "Run the demo: count prints 4, then the negative assignment is rejected."
      ],
      starterCode: `class NonNegative:
    def __set_name__(self, owner, name):
        self.name = name

    def __get__(self, obj, objtype=None):
        if obj is None:
            return self
        # TODO: return the stored value from the instance dict

    # TODO: add __set__ rejecting negative values

class Inventory:
    count = NonNegative()

    def __init__(self):
        self.count = 0

inv = Inventory()
inv.count = 4
print(inv.count)
try:
    inv.count = -1
except ValueError:
    print("rejected")`,
      expectedOutput: "4\nrejected",
      hints: [
        "The descriptor instance is shared; per-instance values live in each instance's __dict__ under self.name.",
        "__set_name__ runs at Inventory class creation, before any instance exists."
      ],
      solution: {
        code: `class NonNegative:
    def __set_name__(self, owner, name):
        self.name = name

    def __get__(self, obj, objtype=None):
        if obj is None:
            return self
        return obj.__dict__[self.name]

    def __set__(self, obj, value):
        if value < 0:
            raise ValueError("must be non-negative")
        obj.__dict__[self.name] = value

class Inventory:
    count = NonNegative()

    def __init__(self):
        self.count = 0

inv = Inventory()
inv.count = 4
print(inv.count)
try:
    inv.count = -1
except ValueError:
    print("rejected")`,
        explanation: "This is a data descriptor (__set__ defined): __set_name__ learns the name, __set__ validates and stores per-instance, __get__ reads it back - reusable on any attribute."
      },
      support: {
        simpler: "Storage key is self.name in the instance dict; validation is one if.",
        example: "def __set__(self, obj, value):\n    if value < 0:\n        raise ValueError(...)\n    obj.__dict__[self.name] = value",
        steps: "1. Finish __get__.\n2. Add __set__.\n3. Run and compare 4 / rejected."
      },
      check: {
        exactOutput: "4\nrejected",
        sourceRequires: [
          { pattern: /__set_name__/, message: "Learn the attribute name in __set_name__." },
          { pattern: /def __get__/, message: "Implement __get__ to read the stored value." },
          { pattern: /def __set__/, message: "Implement __set__ to validate and store." }
        ],
        sourceForbids: [
          { pattern: /@property/, message: "This step is a custom descriptor, not a property." }
        ],
        failure: "Expected 4 then rejected."
      },
      explanation: "A custom data descriptor packages validation once and reuses it across attributes and classes."
    }),
    debug("debug-property-recursion", "The property that argues with itself forever", {
      prompt: "Reading Counter(7).value crashes with RecursionError. The property's getter and setter both use the property's own name instead of the backing field. Fix both to use _value so the demo prints 7.",
      instructions: [
        "Change the getter to return self._value.",
        "Change the setter to assign self._value.",
        "Keep the property named value; only the backing-field accesses change."
      ],
      starterCode: `class Counter:
    def __init__(self, start):
        self._value = start

    @property
    def value(self):
        return self.value

    @value.setter
    def value(self, new_value):
        self.value = new_value

print(Counter(7).value)`,
      expectedOutput: "7",
      hints: [
        "self.value inside the getter invokes the getter again - that is the recursion.",
        "The backing field _value already exists; both methods should use it."
      ],
      solution: {
        code: `class Counter:
    def __init__(self, start):
        self._value = start

    @property
    def value(self):
        return self._value

    @value.setter
    def value(self, new_value):
        self._value = new_value

print(Counter(7).value)`,
        explanation: "Inside a property, self.value re-enters the descriptor. Routing both methods to the _value backing field breaks the cycle."
      },
      support: {
        simpler: "Property name and backing field must differ - value vs _value.",
        example: "return self._value",
        steps: "1. Fix the getter to use _value.\n2. Fix the setter to use _value.\n3. Run and compare 7."
      },
      check: {
        exactOutput: "7",
        sourceRequires: [
          { pattern: /return self\._value/, message: "Getter must read the _value backing field." },
          { pattern: /self\._value\s*=\s*new_value/, message: "Setter must write the _value backing field." }
        ],
        sourceForbids: [
          { pattern: /return self\.value\s*$/m, message: "Getter must not return the property itself." },
          { pattern: /self\.value\s*=/, message: "Setter must not assign to the property itself." }
        ],
        failure: "Expected 7 once both methods use _value."
      },
      explanation: "Self-reference through the property name recurses; a separate backing field is the fix."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Storing to the property's own name inside its getter/setter. That re-enters the descriptor and recurses forever; use a backing field like _value.
- Expecting an instance-dict entry to shadow a property. property is a data descriptor, so it wins.
- Returning the descriptor instead of the value from __get__ when obj is not None (or forgetting the obj is None case for class access).
- Rewriting the same validation property in every class. A custom descriptor packages the rule once.

**Summary**

- Descriptors control attribute access from the class; __set_name__ teaches them their name.
- @property builds a data-descriptor property object; .setter returns a new combined property.
- Data descriptors (__set__/__delete__) beat the instance dict; non-data ones (methods) do not.
- Custom descriptors reuse one rule across many attributes; properties suit one class's own logic.
`),
    choice("quiz-property-precedence", "Lesson review", {
      prompt: "Why does a @property take precedence over an instance __dict__ entry with the same name?",
      options: [
        { value: "data-descriptor", label: "property is a data descriptor: it defines __set__, and data descriptors are looked up before the instance dict", feedback: "Correct - that is exactly the lookup order from Lesson 4." },
        { value: "decorator-magic", label: "The @ decorator rewrites __dict__ access", feedback: "@property just creates a property object; precedence comes from descriptor kind." },
        { value: "name-mangling", label: "The instance entry gets name-mangled away", feedback: "Name mangling concerns double-underscore names, not this precedence." }
      ],
      correct: "data-descriptor",
      explanation: "property defines __get__ and __set__, making it a data descriptor, which attribute lookup consults before the instance __dict__."
    })
  ],
  commonMistakes: [
    { mistake: "Getter/setter use the property's own name (RecursionError)", fix: "Use a differently-named backing field, e.g. _value, inside both methods." },
    { mistake: "Instance dict entry expected to override a property", fix: "Remember property is a data descriptor and outranks the instance dict." },
    { mistake: "Same validation rewritten as properties in many classes", fix: "Factor the rule into one custom descriptor and reuse it." }
  ],
  summary: [
    "Descriptors (__get__/__set__/__set_name__) control attribute access from the type.",
    "@property is a data-descriptor object; .setter/.deleter return new combined properties.",
    "Custom descriptors reuse a rule across attributes/classes; properties fit single-class logic."
  ]
};