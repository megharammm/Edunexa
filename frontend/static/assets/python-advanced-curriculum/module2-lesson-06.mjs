// Python Advanced - Module 2, Lesson 6: Module 2 Assessment
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 6,
  title: "Module 2 Assessment",
  minutes: 35,
  objectives: [
    "Build a frozen, slotted dataclass whose __post_init__ validates and whose computed attribute is a property.",
    "Satisfy a runtime-checkable Protocol structurally while using __slots__, a validating property, equality and a matching __hash__.",
    "Fix a shared mutable-default bug in a dataclass and pick the right Module 2 mechanism for a new requirement."
  ],
  prerequisites: [
    "Python Advanced Module 2, Lessons 1-5 (dataclasses, Protocols/ABCs, dunders, slots, descriptors/properties)."
  ],
  steps: [
    read("assessment-map", "Assessment map: one system, five mechanisms", `
This assessment integrates everything from Module 2 into small, exact-output programs. Keep this map beside you:

- **Lesson 1 - dataclasses**: \`@dataclass(frozen=True)\` generates init/repr/eq; \`field(default_factory=list)\` for mutable fields; \`__post_init__\` validates after construction.
- **Lesson 2 - protocols/ABCs**: \`Protocol\` + \`@runtime_checkable\` for structural contracts across unrelated classes; \`ABC\` + \`@abstractmethod\` for one family sharing implementation.
- **Lesson 3 - dunders**: \`__init_subclass__\` fires at class creation; comparisons return \`NotImplemented\` for foreign types; \`__eq__\` and \`__hash__\` must agree.
- **Lesson 4 - layout**: \`__slots__\` (or \`@dataclass(slots=True)\`) removes the per-instance \`__dict__\`; subclasses redeclare slots or regain one.
- **Lesson 5 - descriptors**: \`@property\` is a data descriptor storing to a backing field; custom descriptors reuse one rule across attributes.

Each scored step is self-contained and prints exactly what the prompt specifies - no extra lines.
`),
    read("dataclass-integration", "Validated dataclasses: post-init, factories, frozen + slots together", `
Two combinations do most of the work in real code:

\`\`\`python
from dataclasses import dataclass, field

@dataclass(frozen=True, slots=True)
class Ticket:
    ticket_id: str
    items: list[str] = field(default_factory=list)

    def __post_init__(self):
        if not self.ticket_id:
            raise ValueError("ticket_id required")
\`\`\`

- \`frozen=True\` blocks reassignment; \`slots=True\` gives the dataclass the fixed Lesson 4 layout. They compose - neither implies the other.
- \`__post_init__\` runs after the generated \`__init__\`, so it can reject invalid combinations (and, on frozen instances, would need \`object.__setattr__\` to *fix* a field - here it only validates).
- Mutable defaults go through \`field(default_factory=list)\`; a bare \`[]\` is rejected by modern dataclasses - and would be shared-state poison in older patterns.
- A plain \`@property\` inside the class body (no annotation) is not a dataclass field; it is computed machinery sitting beside the fields.
`),
    read("choosing-mechanism", "Under time pressure: pick the mechanism, then write it", `
For each requirement, one mechanism is the honest fit:

- *Unrelated classes must be interchangeable by behaviour* -> \`Protocol\`, plus \`@runtime_checkable\` if \`isinstance\` is needed at runtime.
- *One family must implement a method and can share code* -> \`ABC\` with \`@abstractmethod\`.
- *Objects must behave in sets/dicts* -> \`__eq__\` **and** a matching \`__hash__\` over the same immutable fields.
- *Many instances, closed attribute set, memory matters* -> \`__slots__\`, redeclared in subclasses.
- *One attribute needs validation or computation* -> \`@property\` with a backing field.
- *The same validation rule recurs across classes* -> one custom descriptor.

The code steps below force one combination (dataclass + slots + property) and another (protocol + slots + property + eq/hash), so practise naming the mechanism before writing its lines.
`),
    code("guided-parcel", "A validated, slotted Parcel", {
      prompt: "Create a frozen, slotted dataclass Parcel with a weight_kg float field. __post_init__ raises ValueError when weight is not positive. A read-only property category returns \"heavy\" for weight >= 10, else \"standard\". Print Parcel(12.5).category and Parcel(2.0).category.",
      instructions: [
        "Use @dataclass(frozen=True, slots=True) - let the dataclass manage the slot layout.",
        "Validate in __post_init__: raise ValueError if self.weight_kg <= 0.",
        "Add a category property (unannotated, so it is not a field) returning heavy/standard.",
        "Print both categories."
      ],
      starterCode: `from dataclasses import dataclass

@dataclass(frozen=True, slots=True)
class Parcel:
    weight_kg: float

    # TODO: add __post_init__ validation
    # TODO: add a category property

print(Parcel(12.5).category, Parcel(2.0).category)`,
      expectedOutput: "heavy standard",
      hints: [
        "frozen=True and slots=True are independent dataclass options - combine them.",
        "An unannotated @property inside a dataclass is computed machinery, not a field."
      ],
      solution: {
        code: `from dataclasses import dataclass

@dataclass(frozen=True, slots=True)
class Parcel:
    weight_kg: float

    def __post_init__(self):
        if self.weight_kg <= 0:
            raise ValueError("weight must be positive")

    @property
    def category(self):
        return "heavy" if self.weight_kg >= 10 else "standard"

print(Parcel(12.5).category, Parcel(2.0).category)`,
        explanation: "The dataclass supplies frozen slotted storage, __post_init__ enforces the invariant at construction, and the category property computes its label on read."
      },
      support: {
        simpler: "Validation first, then one computed property; fields stay minimal.",
        example: "@dataclass(frozen=True, slots=True)\nclass Parcel:\n    weight_kg: float",
        steps: "1. Add __post_init__ validation.\n2. Add the category property.\n3. Run and compare heavy standard."
      },
      check: {
        exactOutput: "heavy standard",
        sourceRequires: [
          { pattern: /dataclass\(frozen=True,\s*slots=True\)/, message: "Combine frozen=True and slots=True on the dataclass." },
          { pattern: /__post_init__/, message: "Validate in __post_init__." },
          { pattern: /@property/, message: "Compute category with a property." }
        ],
        sourceForbids: [
          { pattern: /__slots__\s*=/, message: "Let @dataclass(slots=True) create the layout; do not hand-write __slots__." }
        ],
        failure: "Expected heavy standard from the two Parcels."
      },
      explanation: "Frozen+slotted dataclass storage, post-init validation and a computed property compose cleanly."
    }),
    code("independent-announcer", "Protocol, slots, property and hashing in one class", {
      prompt: "Define a @runtime_checkable Protocol Speaker with speak() -> str. Announcer satisfies it structurally (no inheritance): __slots__ = (\"_name\", \"_volume\"), a volume property whose setter rejects negatives and stores to _volume, speak() returning f\"{_name} at {_volume}\", and __eq__/__hash__ based on (name, volume). Print isinstance, speak() and equality with an identical Announcer.",
      instructions: [
        "Decorate Speaker with @runtime_checkable; Announcer must not inherit from it.",
        "Give Announcer __slots__ = (\"_name\", \"_volume\") - the property name volume itself is not a slot.",
        "Route volume writes through the setter into _volume.",
        "Implement __eq__ (NotImplemented for foreign types) and __hash__ over (self._name, self._volume).",
        "Print isinstance(a, Speaker), a.speak(), and a == Announcer(\"Ada\", 7) for a = Announcer(\"Ada\", 7)."
      ],
      starterCode: `from typing import Protocol

class Speaker(Protocol):
    def speak(self) -> str: ...

class Announcer:
    # TODO: add __slots__ = ("_name", "_volume")
    def __init__(self, name, volume):
        self._name = name
        # TODO: assign volume through the property setter

    # TODO: volume property with validating setter
    # TODO: speak(), __eq__ and __hash__

a = Announcer("Ada", 7)
print(isinstance(a, Speaker), a.speak(), a == Announcer("Ada", 7))`,
      expectedOutput: "True Ada at 7 True",
      hints: [
        "isinstance passes structurally once @runtime_checkable is on Speaker and speak exists.",
        "Hash the same tuple __eq__ compares: (self._name, self._volume)."
      ],
      solution: {
        code: `from typing import Protocol, runtime_checkable

@runtime_checkable
class Speaker(Protocol):
    def speak(self) -> str: ...

class Announcer:
    __slots__ = ("_name", "_volume")

    def __init__(self, name, volume):
        self._name = name
        self.volume = volume

    @property
    def volume(self):
        return self._volume

    @volume.setter
    def volume(self, value):
        if value < 0:
            raise ValueError("volume must be non-negative")
        self._volume = value

    def speak(self) -> str:
        return f"{self._name} at {self._volume}"

    def __eq__(self, other):
        if not isinstance(other, Announcer):
            return NotImplemented
        return (self._name, self._volume) == (other._name, other._volume)

    def __hash__(self):
        return hash((self._name, self._volume))

a = Announcer("Ada", 7)
print(isinstance(a, Speaker), a.speak(), a == Announcer("Ada", 7))`,
        explanation: "Four mechanisms compose: a runtime-checkable Protocol matched structurally, slots for layout, a validating property over _volume, and eq/hash agreeing on (name, volume)."
      },
      support: {
        simpler: "Build bottom-up: slots and property first, then speak, then eq/hash as a pair.",
        example: "__slots__ = (\"_name\", \"_volume\")\n\ndef __hash__(self):\n    return hash((self._name, self._volume))",
        steps: "1. Add @runtime_checkable Speaker.\n2. Add slots, property and speak to Announcer.\n3. Add __eq__/__hash__.\n4. Run and compare True Ada at 7 True."
      },
      check: {
        exactOutput: "True Ada at 7 True",
        sourceRequires: [
          { pattern: /runtime_checkable/, message: "Make Speaker runtime-checkable." },
          { pattern: /__slots__\s*=\s*\("_name",\s*"_volume"\)/, message: "Declare the _name/_volume slots." },
          { pattern: /@property/, message: "Expose volume as a property." },
          { pattern: /def __hash__/, message: "Define __hash__ to match __eq__." }
        ],
        sourceForbids: [
          { pattern: /class Announcer\(Speaker\)/, message: "Satisfy Speaker structurally; do not inherit." }
        ],
        failure: "Expected True Ada at 7 True."
      },
      explanation: "Protocol dispatch, slotted layout, property validation and consistent eq/hash in a single small class."
    }),
    debug("debug-ticket-factory", "Tickets that share one items list", {
      prompt: "Ticket crashes at class creation in modern Python - and the intent behind the code would make every ticket share the same items list anyway. Fix the mutable default with field(default_factory=list), keep frozen+slots and the __post_init__ validation, so the demo prints ['seat'] [] without either ticket affecting the other.",
      instructions: [
        "Replace the [] default with field(default_factory=list) and import field.",
        "Keep @dataclass(frozen=True, slots=True); do not remove the validation.",
        "Run the demo: appending to the first ticket leaves the second empty."
      ],
      starterCode: `from dataclasses import dataclass

@dataclass(frozen=True, slots=True)
class Ticket:
    ticket_id: str
    items: list[str] = []

    def __post_init__(self):
        if not self.ticket_id:
            raise ValueError("ticket_id required")

first = Ticket("A1")
second = Ticket("B2")
first.items.append("seat")
print(first.items, second.items)`,
      expectedOutput: "['seat'] []",
      hints: [
        "A list literal as a dataclass default is mutable state waiting to be shared.",
        "default_factory=list is called fresh for every instance."
      ],
      solution: {
        code: `from dataclasses import dataclass, field

@dataclass(frozen=True, slots=True)
class Ticket:
    ticket_id: str
    items: list[str] = field(default_factory=list)

    def __post_init__(self):
        if not self.ticket_id:
            raise ValueError("ticket_id required")

first = Ticket("A1")
second = Ticket("B2")
first.items.append("seat")
print(first.items, second.items)`,
        explanation: "field(default_factory=list) calls list() per instance, so each Ticket owns its items; frozen/slots and post-init validation are unaffected."
      },
      support: {
        simpler: "Only the items default changes; everything else stays.",
        example: "items: list[str] = field(default_factory=list)",
        steps: "1. Import field.\n2. Swap [] for field(default_factory=list).\n3. Run and compare ['seat'] []."
      },
      check: {
        exactOutput: "['seat'] []",
        sourceRequires: [
          { pattern: /default_factory\s*=\s*list/, message: "Use field(default_factory=list) for the mutable field." }
        ],
        sourceForbids: [
          { pattern: /items:\s*list\[str\]\s*=\s*\[\]/, message: "Do not use a shared list-literal default." }
        ],
        failure: "Expected ['seat'] []: each ticket owns its list."
      },
      explanation: "Mutable dataclass fields need a factory so instances never share state."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Mutable dataclass defaults: [] is rejected (and would be shared anyway). Use field(default_factory=list).
- Defining __eq__ on a slotted class and losing hashability. Add a matching __hash__.
- Making a subclass of a slotted class without __slots__: __dict__ returns silently.
- Calling isinstance on a Protocol without @runtime_checkable, or expecting it to check signatures.
- Property backing field named like the property itself: recursion. Use _volume-style names.

**Summary**

- Dataclasses: frozen/slots options, __post_init__ validation, default_factory for mutables.
- Protocols give structural contracts; ABCs give enforced, shared implementation.
- Dunders: __init_subclass__ at class creation, NotImplemented guards, eq/hash as a pair.
- Layout and access: __slots__ for closed storage, properties/descriptors for guarded attributes.
`),
    choice("quiz-integration", "Module 2 review", {
      prompt: "A slotted class defines __eq__ by its fields, but its instances now fail as dict keys. What is the correct fix that preserves the equality?",
      options: [
        { value: "matching-hash", label: "Define __hash__ over the same immutable fields __eq__ compares", feedback: "Correct - that restores hashability while keeping equal objects hashing equally." },
        { value: "runtime-checkable", label: "Decorate the class with @runtime_checkable", feedback: "That only affects Protocol isinstance checks, not hashing." },
        { value: "drop-eq", label: "Remove __eq__ so identity equality (and object hash) come back", feedback: "That restores hashing by destroying the equality you wanted to keep." }
      ],
      correct: "matching-hash",
      explanation: "Defining __eq__ alone sets __hash__ to None. A __hash__ built from the same fields __eq__ compares satisfies the hash contract."
    })
  ],
  commonMistakes: [
    { mistake: "Sharing one list across dataclass instances via a [] default", fix: "Use field(default_factory=list) so each instance gets a fresh list." },
    { mistake: "Slotted __eq__ class becomes unhashable", fix: "Add __hash__ over the same immutable fields __eq__ compares." },
    { mistake: "Property setter recursing through its own name", fix: "Store to a backing field (_volume), never to the property name." }
  ],
  summary: [
    "Dataclasses combine frozen/slots options, __post_init__ validation and default_factory.",
    "Protocols (structural, runtime-checkable) and ABCs (nominal, shared code) cover interfaces.",
    "Dunders, slots and descriptors/properties are the machinery behind those higher-level tools."
  ]
};