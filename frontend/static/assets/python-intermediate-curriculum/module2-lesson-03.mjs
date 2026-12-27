// Python Intermediate - Module 2, Lesson 3: Dunder Methods
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Dunder Methods",
  minutes: 30,
  objectives: [
    "Explain what dunder methods are and when Python calls them.",
    "Control display with __str__ and __repr__.",
    "Define equality with __eq__.",
    "Support len() and truthiness with __len__."
  ],
  prerequisites: [
    "Module 2 Lesson 1: classes, instances and methods."
  ],
  steps: [
    read("hook", "The methods behind ordinary syntax", `
You already use dunder methods without naming them. \`print(obj)\`, \`obj == other\`, \`len(obj)\`, \`obj + 1\` - each piece of syntax quietly looks up a method with a double-underscore name.

"**Dunder**" means **d**ouble **under**score, like \`__str__\`. Defining them lets your own classes feel like built-in types instead of awkward strangers.
`),
    read("str-repr", "__str__ and __repr__: two kinds of display", `
\`\`\`python
class Book:
    def __init__(self, title):
        self.title = title

    def __str__(self):
        return f"Book: {self.title}"

    def __repr__(self):
        return f"Book({self.title!r})"

book = Book("Python")
print(book)        # Book: Python
print([book])      # [Book('Python')]
\`\`\`

- \`__str__\` is the friendly, human display used by \`print\` and \`str()\`.
- \`__repr__\` is the unambiguous developer display used inside lists, the console and debugging.

If you define only \`__repr__\`, Python falls back to it for \`print\` too. Define both when they really differ.
`),
    read("eq", "__eq__: what equality means", `
By default, \`==\` on objects compares identity - two separate objects are never equal. \`__eq__\` lets you define equality by value:

\`\`\`python
class Money:
    def __init__(self, amount):
        self.amount = amount

    def __eq__(self, other):
        return isinstance(other, Money) and self.amount == other.amount

print(Money(10) == Money(10))   # True
print(Money(10) == Money(20))   # False
\`\`\`

The \`isinstance\` guard matters: it makes comparison with an unrelated object (like \`Money(10) == "x"\`) return False instead of crashing on a missing attribute.
`),
    read("len", "__len__: the length of an object", `
\`\`\`python
class Playlist:
    def __init__(self, songs):
        self.songs = songs

    def __len__(self):
        return len(self.songs)

print(len(Playlist(["a", "b", "c"])))   # 3
\`\`\`

\`__len__\` also powers truthiness: an object with length 0 is falsy, so \`if playlist:\` is False for an empty one. One method, two pieces of natural behaviour.
`),
    code("guided-money", "A Money class with display and equality", {
      prompt: "Complete __str__ and __eq__ so the program prints Rs 75 and True.",
      instructions: [
        "__str__ returns a string - it must not print.",
        "__eq__ compares the amounts only when the other object is a Money.",
        "Use isinstance(other, Money) as a guard."
      ],
      starterCode: `class Money:
    def __init__(self, amount):
        self.amount = amount

    def __str__(self):
        # Return "Rs <amount>".
        pass

    def __eq__(self, other):
        # True when other is Money with the same amount.
        return isinstance(other, Money) and ...

wallet = Money(75)
print(wallet)
print(wallet == Money(75))`,
      expectedOutput: "Rs 75\nTrue",
      expectedBehaviour: "print uses __str__, and == uses __eq__ to compare amounts.",
      hints: [
        "return f\"Rs {self.amount}\"",
        "return isinstance(other, Money) and self.amount == other.amount",
        "Without the isinstance guard, other.amount could fail."
      ],
      solution: {
        code: `class Money:
    def __init__(self, amount):
        self.amount = amount

    def __str__(self):
        return f"Rs {self.amount}"

    def __eq__(self, other):
        return isinstance(other, Money) and self.amount == other.amount

wallet = Money(75)
print(wallet)
print(wallet == Money(75))`,
        explanation: "__str__ controls how print shows the object; __eq__ controls what == means for it."
      },
      support: {
        simpler: "print(obj) asks obj for __str__. obj == other asks obj for __eq__.",
        example: `class Tag:
    def __init__(self, name):
        self.name = name
    def __str__(self):
        return f"<{self.name}>"

print(Tag("python"))   # <python>`,
        steps: "1. Return the formatted string from __str__.\n2. Complete __eq__ with the guard and the amount comparison.\n3. Run and check Rs 75 then True."
      },
      check: {
        exactOutput: "Rs 75\nTrue",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /def\s+__str__\s*\(\s*self\s*\)/, message: "Keep __str__." },
          { pattern: /def\s+__eq__\s*\(\s*self\s*,\s*other\s*\)/, message: "Keep __eq__." },
          { pattern: /isinstance\s*\(\s*other\s*,\s*Money\s*\)/, message: "Guard with isinstance." }
        ],
        sourceForbids: [],
        failure: "Expected Rs 75 then True."
      },
      explanation: "Dunder methods let your objects behave like built-ins in ordinary syntax."
    }),
    code("independent-playlist", "A Playlist with length and equality", {
      prompt: "Complete __len__ and __eq__ so the three prints are 2, True and False.",
      instructions: [
        "__len__ returns the number of songs.",
        "__eq__ compares the song lists, which is order-sensitive.",
        "Guard with isinstance(other, Playlist)."
      ],
      starterCode: `class Playlist:
    def __init__(self, songs):
        self.songs = songs

    def __len__(self):
        # Number of songs.
        pass

    def __eq__(self, other):
        # Same songs in the same order.
        pass

mix = Playlist(["a", "b"])
print(len(mix))
print(mix == Playlist(["a", "b"]))
print(mix == Playlist(["b", "a"]))`,
      expectedOutput: "2\nTrue\nFalse",
      expectedBehaviour: "len() calls __len__, and == calls __eq__ comparing the lists in order.",
      hints: [
        "return len(self.songs)",
        "return isinstance(other, Playlist) and self.songs == other.songs",
        "List equality already checks order."
      ],
      solution: {
        code: `class Playlist:
    def __init__(self, songs):
        self.songs = songs

    def __len__(self):
        return len(self.songs)

    def __eq__(self, other):
        return isinstance(other, Playlist) and self.songs == other.songs

mix = Playlist(["a", "b"])
print(len(mix))
print(mix == Playlist(["a", "b"]))
print(mix == Playlist(["b", "a"]))`,
        explanation: "Delegating to the underlying list keeps both answers correct: length counts items, equality respects order."
      },
      support: {
        simpler: "An object's dunder methods usually delegate to the data it stores.",
        steps: "1. __len__: return len(self.songs).\n2. __eq__: guard then compare self.songs == other.songs.\n3. Check the three lines."
      },
      check: {
        exactOutput: "2\nTrue\nFalse",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /len\s*\(\s*self\.songs\s*\)/, message: "Delegate length to the list." },
          { pattern: /self\.songs\s*==\s*other\.songs/, message: "Compare the song lists." }
        ],
        sourceForbids: [],
        failure: "Expected 2, True, False."
      },
      explanation: "Dunder methods are the bridge between your class and Python's syntax."
    }),
    debug("debug-str-returns-none", "The __str__ that printed instead of returning", {
      prompt: "print(Tag('python')) crashes with TypeError. Fix __str__ so it prints <python>.",
      instructions: [
        "Read the error: __str__ returned non-string.",
        "print() displays text but returns None.",
        "__str__ must return its text."
      ],
      starterCode: `class Tag:
    def __init__(self, name):
        self.name = name

    def __str__(self):
        print(f"<{self.name}>")

print(Tag("python"))`,
      expectedOutput: "<python>",
      expectedBehaviour: "The object is displayed once, as text.",
      hints: [
        "TypeError: __str__ returned non-string (type NoneType).",
        "Replace print with return.",
        "return f\"<{self.name}>\""
      ],
      solution: {
        code: `class Tag:
    def __init__(self, name):
        self.name = name

    def __str__(self):
        return f"<{self.name}>"

print(Tag("python"))`,
        explanation: "__str__ must return the string; print already handles displaying it."
      },
      support: {
        simpler: "Python asks __str__ for a string to display. A function without return gives None.",
        steps: "1. Find the print inside __str__.\n2. Change it to return.\n3. Run again."
      },
      check: {
        exactOutput: "<python>",
        sourceRequires: [
          { pattern: /return\s+f?"/, message: "Return the formatted text." }
        ],
        sourceForbids: [],
        failure: "Expected <python> printed once."
      },
      explanation: "Dunder methods return values - they do not perform the action themselves."
    }),
    choice("check", "Quick check", {
      prompt: "Which dunder method does print(obj) use first?",
      options: [
        { value: "str", label: "__str__", feedback: "Correct - and it falls back to __repr__ when __str__ is not defined." },
        { value: "repr", label: "__repr__", feedback: "Only as the fallback when __str__ is missing." },
        { value: "eq", label: "__eq__", feedback: "That is for ==, not display." },
        { value: "len", label: "__len__", feedback: "That is for len() and truthiness." }
      ],
      correct: "str",
      explanation: "print calls str(obj), which prefers __str__ and falls back to __repr__."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- \`__str__\` printing instead of returning - it must return a string.
- \`__eq__\` without an \`isinstance\` guard - comparing with another type can crash.
- Forgetting that a custom \`__eq__\` removes the default identity behaviour.
- Expecting \`print(obj)\` to show \`__repr__\` when \`__str__\` exists.

**Summary**

- Dunder methods connect your class to Python syntax.
- \`__str__\` is for people; \`__repr__\` is for developers.
- \`__eq__\` defines \`==\`; guard the type first.
- \`__len__\` powers both \`len()\` and truthiness.
`),
    choice("review", "Lesson review", {
      prompt: "What does [obj] show in the console?",
      options: [
        { value: "repr", label: "The __repr__ of obj.", feedback: "Correct - containers display their items with repr." },
        { value: "str", label: "The __str__ of obj.", feedback: "print(obj) uses __str__; a list uses repr for its items." },
        { value: "id", label: "The memory address always.", feedback: "Only when neither method is defined." },
        { value: "error", label: "An error, because lists cannot hold objects.", feedback: "Lists hold any object." }
      ],
      correct: "repr",
      explanation: "Container display uses repr for each item, which is why __repr__ should be unambiguous."
    })
  ],
  commonMistakes: [
    { mistake: "__str__ prints instead of returning", fix: "Return the formatted string." },
    { mistake: "__eq__ without isinstance", fix: "Guard the type before reading attributes." },
    { mistake: "Calling obj.area() on a property", fix: "Read properties without brackets." }
  ],
  summary: [
    "__str__ and __repr__ control display.",
    "__eq__ defines equality by value.",
    "__len__ supports len() and truthiness.",
    "Dunders are looked up by ordinary syntax."
  ]
};
