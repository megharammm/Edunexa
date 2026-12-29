// Python Intermediate - Module 3, Lesson 4: Raising and Designing Custom Exceptions
//
// Format mirrors Module 1 and Module 2: the same helpers, step kinds and
// field names, wired into the same generator.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Raising and Designing Custom Exceptions",
  minutes: 30,
  objectives: [
    "Raise builtin exceptions with raise to reject invalid arguments early.",
    "Design a custom exception class by subclassing Exception (or ValueError).",
    "Catch your own exception types by name and read their message with str().",
    "Re-raise with a bare raise to preserve a traceback while adding context."
  ],
  prerequisites: [
    "Module 3 Lesson 3: try, except, else and finally.",
    "Module 2: classes, inheritance and super()."
  ],
  steps: [
    read("hook", "Saying no, precisely", `
Lesson 3 taught you to catch failures that happen to you. This lesson is the other direction: **raising** failures deliberately when a function's caller has broken the rules.

\`\`\`python
def withdraw(balance, amount):
    if amount < 0:
        raise ValueError("amount cannot be negative")
    ...
\`\`\`

Raising converts a silent wrong answer into a loud, typed signal. The caller decides whether that signal is recoverable. And when the builtin types do not say what you mean, you define your own - a class whose very name is documentation.
`),
    read("raise", "raise: builtin types first", `
\`raise SomeError("message")\` creates an exception object and unwinds with it, exactly like an interpreter-raised error. The message becomes the exception's string.

Good raise sites share traits:

- **Validate at the boundary.** Arguments are checked where they enter; invalid values never reach the core logic.
- **Name the problem by type.** \`ValueError\` for bad values, \`TypeError\` for bad types, \`KeyError\` for missing keys - callers catch what they can handle.
- **Say how to fix it** in the message: \`"amount cannot be negative"\` beats \`"bad amount"\`.

Bare \`raise\` inside an except block re-raises the exception being handled, traceback intact. Wrap-and-reraise adds context without losing the original cause:

\`\`\`python
try:
    score = int(text)
except ValueError:
    print("will re-raise after logging")
    raise
\`\`\`
`),
    read("custom", "Custom exceptions: classes with meaning", `
A custom exception is just a class:

\`\`\`python
class InsufficientFundsError(Exception):
    pass
\`\`\`

Subclassing \`Exception\` plugs it into every generic handler; subclassing \`ValueError\` additionally makes it catchable by existing \`except ValueError\` clauses - often the kinder choice for validation errors, because older callers keep working.

Design guidance:

- **Name by condition, not place:** \`InsufficientFundsError\`, not \`WithdrawError\`. The name answers "what went wrong".
- **Pass at first.** Add \`__str__\`/\`__init__\` only when the message needs structure (amounts, limits) beyond the default argument text.
- **Few types, used consistently.** A hierarchy of three or four meaningful types beats thirty tiny ones.

Catching reads naturally:

\`\`\`python
try:
    withdraw(50, 80)
except InsufficientFundsError as e:
    print("refused:", e)
\`\`\`
`),
    code("guided-withdraw", "A withdraw that refuses negative amounts", {
      prompt: "Write withdraw(balance, amount) that raises ValueError with message amount cannot be negative when amount is negative, otherwise returns balance - amount. Call it inside try, catch ValueError, and print the result or the refusal.",
      instructions: [
        "Validate first: if amount < 0, raise ValueError with the exact message.",
        "Otherwise return balance - amount.",
        "Call withdraw(100, 30) in try and print the returned balance.",
        "Catch ValueError as e and print refused: followed by e. Then call withdraw(100, -5) the same way."
      ],
      starterCode: `def withdraw(balance, amount):
    # Raise ValueError("amount cannot be negative") for negative amounts.
    # Otherwise return balance - amount.
    pass

try:
    print(withdraw(100, 30))
except ValueError as e:
    print("refused:", e)

try:
    print(withdraw(100, -5))
except ValueError as e:
    print("refused:", e)
`,
      expectedOutput: "70\nrefused: amount cannot be negative",
      expectedBehaviour: "The valid withdrawal prints 70; the negative one is refused with the exact message.",
      hints: [
        "if amount < 0: raise ValueError(\"amount cannot be negative\")",
        "The raise happens before any arithmetic, so no wrong balance is produced.",
        "print(\"refused:\", e) shows the message you raised with."
      ],
      solution: {
        code: `def withdraw(balance, amount):
    if amount < 0:
        raise ValueError("amount cannot be negative")
    return balance - amount


try:
    print(withdraw(100, 30))
except ValueError as e:
    print("refused:", e)

try:
    print(withdraw(100, -5))
except ValueError as e:
    print("refused:", e)
`,
        explanation: "Validation raises before arithmetic; the caller prints either the new balance or the refusal message."
      },
      support: {
        simpler: "raise stops the function and sends the error to whoever called it. The except block catches it.",
        example: "def set_age(age):\n    if age < 0:\n        raise ValueError(\"age cannot be negative\")\n    return age\n\ntry:\n    print(set_age(-1))\nexcept ValueError as e:\n    print(\"bad:\", e)\n# bad: age cannot be negative",
        steps: "1. Check amount < 0 first.\n2. Raise ValueError with the exact message.\n3. Return balance - amount otherwise."
      },
      check: {
        exactOutput: "70\nrefused: amount cannot be negative",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /raise\s+ValueError\s*\(/, message: "Raise ValueError for negative amounts." },
          { pattern: /except\s+ValueError\b/, message: "Catch ValueError at the call sites." }
        ],
        sourceForbids: [],
        failure: "Expected 70, then refused: amount cannot be negative."
      },
      explanation: "Raising at the boundary turns an invalid argument into a typed, catchable refusal."
    }),
    code("independent-insufficient-funds", "Your own exception type", {
      prompt: "Define InsufficientFundsError(Exception). Write withdraw(balance, amount) that raises it with message not enough balance when amount exceeds balance, otherwise returns the new balance. Catch it by its own name and print refused: plus the message.",
      instructions: [
        "Define the class with pass as its only body statement.",
        "In withdraw, raise InsufficientFundsError(\"not enough balance\") when amount > balance.",
        "Call withdraw(40, 90) in try; except InsufficientFundsError prints refused: and e.",
        "Also print withdraw(40, 15) inside the same try before the failing call."
      ],
      starterCode: `class InsufficientFundsError(Exception):
    pass


def withdraw(balance, amount):
    # Raise InsufficientFundsError("not enough balance")
    # when amount > balance; otherwise return balance - amount.
    pass


try:
    print(withdraw(40, 15))
    print(withdraw(40, 90))
except InsufficientFundsError as e:
    print("refused:", e)
`,
      expectedOutput: "25\nrefused: not enough balance",
      expectedBehaviour: "The affordable withdrawal prints 25; the unaffordable one is refused by the custom type.",
      hints: [
        "if amount > balance: raise InsufficientFundsError(\"not enough balance\")",
        "The class body is just pass - Exception already provides the message behaviour.",
        "except InsufficientFundsError catches only your type (and its subclasses)."
      ],
      solution: {
        code: `class InsufficientFundsError(Exception):
    pass


def withdraw(balance, amount):
    if amount > balance:
        raise InsufficientFundsError("not enough balance")
    return balance - amount


try:
    print(withdraw(40, 15))
    print(withdraw(40, 90))
except InsufficientFundsError as e:
    print("refused:", e)
`,
        explanation: "A one-line subclass of Exception becomes a precise, catchable refusal with a readable message."
      },
      support: {
        simpler: "class MyError(Exception): pass creates your own error word. raise MyError(\"...\") uses it.",
        example: "class EmptyCartError(Exception):\n    pass\n\nraise EmptyCartError(\"cart is empty\")",
        steps: "1. Define the class with pass.\n2. Raise it when amount > balance.\n3. Catch it by name and print e."
      },
      check: {
        exactOutput: "25\nrefused: not enough balance",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /class\s+InsufficientFundsError\s*\(\s*Exception\s*\)/, message: "Define InsufficientFundsError subclassing Exception." },
          { pattern: /raise\s+InsufficientFundsError\s*\(/, message: "Raise your custom exception for overdrafts." },
          { pattern: /except\s+InsufficientFundsError\b/, message: "Catch the custom type by name." }
        ],
        sourceForbids: [],
        failure: "Expected 25, then refused: not enough balance."
      },
      explanation: "Custom exception types let callers react to exactly this failure, with the message preserved."
    }),
    debug("debug-raise-string", "Raising a string instead of an exception", {
      prompt: "This program was meant to refuse a negative age, but raising a bare string crashes differently. Fix the raise so the ValueError handler prints the refusal and the program finishes.",
      instructions: [
        "raise requires an exception object; a plain string cannot be caught by except ValueError.",
        "Wrap the message in the exception type: raise ValueError(text).",
        "Change only the raise statement."
      ],
      starterCode: `def set_age(age):
    if age < 0:
        raise "age cannot be negative"
    return age


try:
    print(set_age(-1))
except ValueError as e:
    print("refused:", e)

print("finished")
`,
      expectedOutput: "refused: age cannot be negative\nfinished",
      expectedBehaviour: "The ValueError is raised properly, caught, printed, and finished prints.",
      hints: [
        "TypeError: exceptions must derive from BaseException",
        "raise ValueError(\"age cannot be negative\")",
        "The string goes INSIDE the exception constructor."
      ],
      solution: {
        code: `def set_age(age):
    if age < 0:
        raise ValueError("age cannot be negative")
    return age


try:
    print(set_age(-1))
except ValueError as e:
    print("refused:", e)

print("finished")
`,
        explanation: "raise needs an exception instance; the message string belongs inside ValueError(...)."
      },
      support: {
        simpler: "raise ValueError(\"words\") creates the error. raise \"words\" just raises the words themselves - illegal.",
        steps: "1. Find raise \"age cannot be negative\".\n2. Wrap it: raise ValueError(\"...\").\n3. Run again."
      },
      check: {
        exactOutput: "refused: age cannot be negative\nfinished",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /raise\s+ValueError\s*\(/, message: "Raise a ValueError instance." }
        ],
        sourceForbids: [
          { pattern: /raise\s+"/, message: "Raising a bare string is not an exception." }
        ],
        failure: "Expected refused: age cannot be negative, then finished."
      },
      explanation: "Only exception instances (or classes) may be raised; the text is the constructor argument."
    }),
    choice("check", "Quick check", {
      prompt: "class BelowMinimumError(ValueError): pass - which except clause catches raise BelowMinimumError(\"too small\")?",
      options: [
        { value: "valueerror", label: "except ValueError - and except BelowMinimumError too.", feedback: "Correct - handlers match subclasses, and BelowMinimumError is a ValueError." },
        { value: "onlyown", label: "Only except BelowMinimumError; ValueError handlers miss it.", feedback: "Subclasses match superclass handlers; that is the point of the family." },
        { value: "neither", label: "Neither - custom classes need special registration.", feedback: "No registration exists; subclassing puts the type in the family automatically." },
        { value: "typeerror", label: "except TypeError, as the closest builtin.", feedback: "TypeError is a sibling family and does not catch ValueError subclasses." }
      ],
      correct: "valueerror",
      explanation: "A handler catches its named type and every subclass, so BelowMinimumError is caught by both names."
    }),
    summary("recap", "Common mistakes and lesson summary", `
- Raising a bare string instead of an exception instance.
- Returning an error sentinel (\`-1\`) where a raise would force callers to notice.
- Catching your custom type with a sibling builtin (\`TypeError\` for a \`ValueError\` subclass).
- Defining dozens of one-off exception types instead of a few meaningful families.
- Swallowing the original exception in a wrapper without \`raise\` or chaining, losing the cause.
`),
    choice("review", "Lesson review", {
      prompt: "Inside an except block you log the error and want the caller to still see the original failure. What do you write after logging?",
      options: [
        { value: "bare", label: "A bare raise - it re-raises the exception being handled.", feedback: "Correct - bare raise preserves type, message and traceback." },
        { value: "new", label: "raise ValueError(\"logged\") with a fresh message.", feedback: "That replaces the original type and loses the cause; useful only when deliberately translating errors." },
        { value: "string", label: "raise str(e) to forward the message.", feedback: "Strings cannot be raised; the handler would crash with TypeError instead." },
        { value: "return", label: "return after logging.", feedback: "Returning converts the failure into a normal (wrong) result the caller cannot distinguish." }
      ],
      correct: "bare",
      explanation: "Bare raise is the log-and-continue-unwinding tool: observe, then let it propagate."
    })
  ],
  commonMistakes: [
    { mistake: "raise \"message\" with a bare string.", fix: "raise ValueError(\"message\") - the string is the constructor argument." },
    { mistake: "Catching a custom ValueError subclass with TypeError.", fix: "Handlers match subclasses of the named type; use the family you subclassed." },
    { mistake: "Printing and returning -1 instead of raising.", fix: "Raise a typed exception so callers must choose a handling path." },
    { mistake: "Re-raising a brand-new exception and losing the cause.", fix: "Use bare raise to preserve the original, or chain deliberately." }
  ],
  summary: [
    "raise Type(\"message\") rejects invalid input at the boundary with a catchable, typed signal.",
    "Custom exceptions are one-line subclasses of Exception (or ValueError for validation families).",
    "Handlers catch subclasses, so custom types slot into existing except clauses.",
    "Bare raise re-raises the handled exception with its traceback intact."
  ]
};