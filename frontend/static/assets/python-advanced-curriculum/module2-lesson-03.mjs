// Python Advanced - Module 2, Lesson 3: Dunder Methods in Depth
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Dunder Methods in Depth",
  minutes: 30,
  objectives: [
    "Use __init_subclass__ to react when a subclass is defined, e.g. to maintain a registry.",
    "Write __eq__ and ordering methods that return NotImplemented for foreign types and let @total_ordering fill the rest.",
    "Keep __hash__ consistent with __eq__ so equal objects hash equally."
  ],
  prerequisites: [
    "Python Advanced Module 2, Lesson 2 (Protocols and ABCs) and Module 1 (decorators)."
  ],
  steps: [
    read("init-subclass", "__init_subclass__: the hook that fires at class creation", `
When Python is about to finish creating **any subclass** of your class, it calls \`__init_subclass__\` on the base. That makes it the place for class-creation policies: registries, validation, required attributes.

\`\`\`python
class Plugin:
    registry = []

    def __init_subclass__(cls, **kwargs):
        super().__init_subclass__(**kwargs)
        cls.registry.append(cls.__name__)

class Alpha(Plugin):
    pass

class Beta(Plugin):
    pass

Plugin.registry  # ['Alpha', 'Beta']
\`\`\`

Three details: the hook is defined on the **base** but receives the new subclass as \`cls\`; keyword arguments after the class name (like \`class C(Base, flag=True)\`) arrive as \`**kwargs\`, which you must forward with \`super().__init_subclass__(**kwargs)\`; and the hook runs at **definition time**, so the registry is complete before any instance exists.
`),
    read("comparisons", "Comparisons: __eq__, __lt__ and returning NotImplemented", `
Equality and ordering are just dunder methods Python calls for you:

\`\`\`python
from functools import total_ordering

@total_ordering
class Score:
    def __init__(self, points):
        self.points = points
    def __eq__(self, other):
        if not isinstance(other, Score):
            return NotImplemented
        return self.points == other.points
    def __lt__(self, other):
        if not isinstance(other, Score):
            return NotImplemented
        return self.points < other.points
\`\`\`

- Return \`NotImplemented\` (not \`False\`, not an exception) for unrelated types. Python then tries the other operand's method, and finally falls back to identity for \`==\`.
- \`@total_ordering\` derives \`>=\`, \`>\`, \`<=\` from one ordering method plus \`__eq__\`, so you write two methods, not five.
- In Python 3, \`__ne__\` is derived from \`__eq__\` automatically.
`),
    read("hashing", "The hashing protocol: equal objects must hash equally", `
Anything used as a dict key or set member needs \`__hash__\`. The rule is strict: **if \`a == b\`, then \`hash(a) == hash(b)\`** - hash only the fields \`__eq__\` compares, and only fields that will not change while the object sits in a set.

\`\`\`python
class Token:
    def __init__(self, text):
        self.text = text
    def __eq__(self, other):
        if not isinstance(other, Token):
            return NotImplemented
        return self.text == other.text
    def __hash__(self):
        return hash(self.text)
\`\`\`

Watch the trap: defining \`__eq__\` without \`__hash__\` makes Python set \`__hash__ = None\` in your class, so instances become **unhashable**. That is deliberate - mutable objects whose equality can change would corrupt sets. Frozen dataclasses sidestep it by supplying a matching \`__hash__\` for you.
`),
    code("guided-total-ordering", "Order scores with total_ordering", {
      prompt: "Build a Score class decorated with @total_ordering. __eq__ and __lt__ compare the points field and return NotImplemented for non-Score operands. Print Score(10) < Score(20), Score(10) == Score(10), and Score(20) > Score(10) (the last derived by total_ordering).",
      instructions: [
        "Store points in __init__.",
        "Implement __eq__ and __lt__ with an isinstance guard returning NotImplemented.",
        "Do not write __gt__ - @total_ordering derives it.",
        "Print the three comparisons."
      ],
      starterCode: `from functools import total_ordering

@total_ordering
class Score:
    def __init__(self, points):
        self.points = points
    # TODO: add __eq__ comparing points
    # TODO: add __lt__ comparing points

print(Score(10) < Score(20), Score(10) == Score(10), Score(20) > Score(10))`,
      expectedOutput: "True True True",
      hints: [
        "Both comparisons return NotImplemented when other is not a Score.",
        "total_ordering only needs __eq__ plus one ordering method."
      ],
      solution: {
        code: `from functools import total_ordering

@total_ordering
class Score:
    def __init__(self, points):
        self.points = points
    def __eq__(self, other):
        if not isinstance(other, Score):
            return NotImplemented
        return self.points == other.points
    def __lt__(self, other):
        if not isinstance(other, Score):
            return NotImplemented
        return self.points < other.points

print(Score(10) < Score(20), Score(10) == Score(10), Score(20) > Score(10))`,
        explanation: "__eq__ and __lt__ compare points and defer (NotImplemented) on foreign types; @total_ordering derives > from them."
      },
      support: {
        simpler: "Compare only self.points with other.points.",
        example: "def __eq__(self, other):\n    if not isinstance(other, Score):\n        return NotImplemented\n    return self.points == other.points",
        steps: "1. Add __eq__.\n2. Add __lt__.\n3. Run and compare True True True."
      },
      check: {
        exactOutput: "True True True",
        sourceRequires: [
          { pattern: /total_ordering/, message: "Decorate Score with @total_ordering." },
          { pattern: /def __eq__/, message: "Implement __eq__." },
          { pattern: /def __lt__/, message: "Implement __lt__." },
          { pattern: /NotImplemented/, message: "Return NotImplemented for non-Score operands." }
        ],
        sourceForbids: [
          { pattern: /def __gt__/, message: "total_ordering derives __gt__; do not hand-write it." }
        ],
        failure: "Expected True True True, with > derived by total_ordering."
      },
      explanation: "Two honest comparison methods plus @total_ordering give a full ordering."
    }),
    code("independent-registry", "Register subclasses with __init_subclass__", {
      prompt: "Plugin keeps a class-level registry list. Implement __init_subclass__ on Plugin so every subclass registers its own name automatically. After defining Alpha and Beta subclasses, print Plugin.registry.",
      instructions: [
        "Define __init_subclass__(cls, **kwargs) on Plugin.",
        "Forward kwargs by calling super().__init_subclass__(**kwargs).",
        "Append cls.__name__ to the registry inside the hook - not by hand in each subclass.",
        "Define Alpha(Plugin) and Beta(Plugin), then print Plugin.registry."
      ],
      starterCode: `class Plugin:
    registry = []
    # TODO: add __init_subclass__ that appends cls.__name__

class Alpha(Plugin):
    pass

class Beta(Plugin):
    pass

print(Plugin.registry)`,
      expectedOutput: "['Alpha', 'Beta']",
      hints: [
        "The hook lives on the base class but receives each new subclass as cls.",
        "cls.registry is the shared list defined on Plugin."
      ],
      solution: {
        code: `class Plugin:
    registry = []

    def __init_subclass__(cls, **kwargs):
        super().__init_subclass__(**kwargs)
        cls.registry.append(cls.__name__)

class Alpha(Plugin):
    pass

class Beta(Plugin):
    pass

print(Plugin.registry)`,
        explanation: "__init_subclass__ runs each time a Plugin subclass is created, appending its name to the shared registry at definition time."
      },
      support: {
        simpler: "One hook on Plugin registers every future subclass.",
        example: "def __init_subclass__(cls, **kwargs):\n    super().__init_subclass__(**kwargs)\n    cls.registry.append(cls.__name__)",
        steps: "1. Add the hook to Plugin.\n2. Define Alpha and Beta.\n3. Run and compare ['Alpha', 'Beta']."
      },
      check: {
        exactOutput: "['Alpha', 'Beta']",
        sourceRequires: [
          { pattern: /__init_subclass__/, message: "Implement __init_subclass__ on Plugin." },
          { pattern: /registry\.append/, message: "Append the subclass name inside the hook." }
        ],
        sourceForbids: [
          { pattern: /registry\.append\("(Alpha|Beta)"\)/, message: "Register from the hook, not by hand per subclass." }
        ],
        failure: "Expected ['Alpha', 'Beta'] in definition order."
      },
      explanation: "__init_subclass__ turns subclass definition into a registration event."
    }),
    debug("debug-hash", "Equal tokens that cannot be hashed", {
      prompt: "Token defines __eq__ by text, but hash(Token(...)) raises TypeError: unhashable type. Fix Token so equal tokens hash equally, keep equality unchanged, and print both checks.",
      instructions: [
        "Add __hash__ returning hash(self.text) - the same field __eq__ compares.",
        "Keep __eq__ as is.",
        "Print Token equality and whether two equal tokens hash equally."
      ],
      starterCode: `class Token:
    def __init__(self, text):
        self.text = text
    def __eq__(self, other):
        if not isinstance(other, Token):
            return NotImplemented
        return self.text == other.text

print(Token("a") == Token("a"), hash(Token("a")) == hash(Token("a")))`,
      expectedOutput: "True True",
      hints: [
        "Defining __eq__ without __hash__ sets __hash__ to None - that is the crash.",
        "Hash exactly the fields equality compares: text."
      ],
      solution: {
        code: `class Token:
    def __init__(self, text):
        self.text = text
    def __eq__(self, other):
        if not isinstance(other, Token):
            return NotImplemented
        return self.text == other.text
    def __hash__(self):
        return hash(self.text)

print(Token("a") == Token("a"), hash(Token("a")) == hash(Token("a")))`,
        explanation: "Python disables __hash__ when __eq__ is defined alone; adding __hash__ based on text restores hashability consistent with equality."
      },
      support: {
        simpler: "__hash__ mirrors __eq__: same field, hashed.",
        example: "def __hash__(self):\n    return hash(self.text)",
        steps: "1. Add __hash__ to Token.\n2. Run.\n3. Compare True True."
      },
      check: {
        exactOutput: "True True",
        sourceRequires: [
          { pattern: /def __hash__/, message: "Define __hash__ on Token." },
          { pattern: /hash\(self\.text\)/, message: "Hash the same field __eq__ compares." }
        ],
        sourceForbids: [
          { pattern: /__hash__\s*=\s*object\.__hash__/, message: "Identity hash breaks the equal-implies-equal-hash rule." }
        ],
        failure: "Expected True True: equal tokens, equal hashes."
      },
      explanation: "Equality and hashing are a pair: define both, over the same immutable fields."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Returning False from __eq__ for foreign types. Return NotImplemented so Python can try the other operand.
- Hand-writing all five comparisons. @total_ordering derives the rest from __eq__ plus one ordering method.
- Defining __eq__ and then discovering instances are unhashable. Python set __hash__ to None; define a matching __hash__.
- Hashing a field that __eq__ ignores, or that can mutate afterwards. Equal objects must hash equally, in sets and dicts, for as long as they are stored.

**Summary**

- __init_subclass__ fires at subclass definition time: registries, policies, validation.
- Comparisons are dunder methods; NotImplemented defers politely to the other operand.
- __eq__ and __hash__ must agree: equal objects, equal hashes.
`),
    choice("quiz-eq-hash", "Lesson review", {
      prompt: "A class defines __eq__ but no __hash__. What happens to its instances?",
      options: [
        { value: "unhashable", label: "They become unhashable: Python sets __hash__ to None in that class", feedback: "Correct - a custom __eq__ disables the inherited hash unless you define __hash__." },
        { value: "identity-hash", label: "They keep identity-based hashing from object", feedback: "That would break the equal-objects-equal-hashes rule, so Python disables it." },
        { value: "eq-ignored", label: "__eq__ is ignored and equality falls back to identity", feedback: "__eq__ still runs; it is hashing that gets switched off." }
      ],
      correct: "unhashable",
      explanation: "Defining __eq__ without __hash__ sets __hash__ = None in the class; define a consistent __hash__ (same fields) to restore hashability."
    })
  ],
  commonMistakes: [
    { mistake: "Returning False for foreign types in __eq__/__lt__", fix: "Return NotImplemented so Python can try the reflected operation." },
    { mistake: "Writing __gt__, __ge__, __le__ by hand", fix: "Use @total_ordering with __eq__ and one ordering method." },
    { mistake: "Instances suddenly unhashable after defining __eq__", fix: "Define __hash__ over the same immutable fields __eq__ compares." }
  ],
  summary: [
    "__init_subclass__ runs when a subclass is defined - ideal for registries and policies.",
    "Comparisons: __eq__/__lt__ with NotImplemented guards, @total_ordering for the rest.",
    "Hash contract: a == b implies hash(a) == hash(b); defining __eq__ alone disables hashing."
  ]
};