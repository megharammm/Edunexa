// Python Advanced - Module 3, Lesson 3: Type Hints in Practice
import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Type Hints in Practice",
  minutes: 25,
  objectives: ["Annotate real function signatures and read them back with typing.get_type_hints.","Write a generic function with TypeVar and apply it to two different types.","Spot annotations that lie about runtime values (float returned as int)."],
  prerequisites: ["Python Intermediate: functions and collections.","Module 2, Lesson 2 (Protocols) for structural typing context."],
  steps: [
    read("annotations-data", "Annotations are data you can inspect", "In Python 3 annotations on a function are stored in __annotations__ and are evaluated at definition time by default. typing.get_type_hints(fn) resolves them (including string annotations and ForwardRefs) into real type objects. Two practical uses: document intent for readers and static checkers (mypy, pyright), and drive runtime behaviour in frameworks. Hints do not enforce anything by themselves - a function annotated -> int can still return a float, which is exactly the bug in this lesson's debug step."),
    read("generics", "TypeVar: one function, many types", "A generic function relates input and output types: with T = TypeVar('T'), def first(items: list[T]) -> T: says 'whatever type goes in is the type that comes out'. The checker tracks T per call site, so first([1, 2]) is int and first(['a']) is str, both from one definition. Modern code can also write def first[T](items: list[T]) -> T (PEP 695, Python 3.12). Generics also appear on classes: class Stack[T] with push(value: T) keeps a stack homogeneous."),
    read("modern-hints", "Practical annotation choices", "Prefer built-in generics (list[int], dict[str, int]) over typing.List. Use X | None instead of Optional[X] in new code. Annotate public APIs fully - parameters and return - and leave private helpers leaner. Callable[[int], str] describes a function parameter; Protocol (Module 2) describes object shapes; Literal['fast', 'slow'] restricts a parameter to named values and gives checkers a union to switch on. The goal is not decoration: a good signature makes whole classes of bugs ('wrong type passed', 'float where int expected') visible before runtime."),
    code("guided-annotations-introspection", "Read hints back at runtime", {
      prompt: "Define total(values: list[int]) -> int returning the sum, then print the resolved hints from get_type_hints(total) so both the parameter and return annotations show as real types.",
      instructions: ["Import get_type_hints from typing.", "Annotate total(values: list[int]) -> int and return sum(values).", "Print get_type_hints(total)."],
      starterCode: "from typing import get_type_hints\n\ndef total(values):\n    # TODO: annotate and return the sum\n    pass\n\n# TODO: print get_type_hints(total)\nprint('placeholder')",
      expectedOutput: "{'values': list[int], 'return': <class 'int'>}",
      hints: ["get_type_hints resolves annotations to type objects; printing the dict shows them.", "list[int] is a real runtime generic alias in Python 3.9+."],
      solution: { code: "from typing import get_type_hints\n\ndef total(values: list[int]) -> int:\n    return sum(values)\n\nprint(get_type_hints(total))", explanation: "The resolved hints dict maps each parameter name (and 'return') to its annotation object." },
      support: { simpler: "Annotate, then ask the function what it promised.", example: "get_type_hints(total)", steps: "1. Annotate total. 2. Print resolved hints. 3. Compare the dict line." },
      check: { exactOutput: "{'values': list[int], 'return': <class 'int'>}", sourceRequires: [{ pattern: /->\s*int/, message: "Annotate the return type as int." }, { pattern: /list\[int\]/, message: "Annotate values as list[int]." }, { pattern: /get_type_hints\(total\)/, message: "Print the resolved hints." }], sourceForbids: [], failure: "Expected the resolved hints dict; the return annotation prints as <class 'int'>." },
      explanation: "get_type_hints resolves stored annotations into real type objects."
    }),
    code("independent-generic-first", "One generic, two element types", {
      prompt: "With T = TypeVar('T'), write first(items: list[T]) -> T returning items[0]. Print first([10, 20]) and first(['alpha', 'beta']) to show the same function serving int and str.",
      instructions: ["Declare T = TypeVar('T').", "Annotate first(items: list[T]) -> T.", "Print both calls."],
      starterCode: "from typing import TypeVar\n\nT = TypeVar('T')\n\ndef first(items):\n    # TODO: annotate with list[T] -> T and return items[0]\n    pass\n\n# TODO: print first([10, 20]) and first(['alpha', 'beta'])\nprint('placeholder')",
      expectedOutput: "10\nalpha",
      hints: ["The body is one line; the generic annotation is the lesson.", "Checkers infer T per call: int for the first, str for the second."],
      solution: { code: "from typing import TypeVar\n\nT = TypeVar('T')\n\ndef first(items: list[T]) -> T:\n    return items[0]\n\nprint(first([10, 20]))\nprint(first(['alpha', 'beta']))", explanation: "list[T] -> T ties the return type to the element type, so one definition serves both calls type-safely." },
      support: { simpler: "TypeVar once, reuse T in and out.", example: "def first(items: list[T]) -> T:", steps: "1. Declare T. 2. Annotate first. 3. Print both calls." },
      check: { exactOutput: "10\nalpha", sourceRequires: [{ pattern: /TypeVar\(.T.\)/, message: "Declare the TypeVar T." }, { pattern: /list\[T\]\s*->\s*T/, message: "Tie input and return types with list[T] -> T." }], sourceForbids: [], failure: "Expected 10 then alpha." },
      explanation: "One TypeVar binds element type to return type across unrelated calls."
    }),
    debug("debug-float-as-int", "Annotated int, returned float", {
      prompt: "mean_int promises -> int but uses true division, so the demo prints 3.0 instead of 3. Python never checks the annotation for you. Fix the body to integer division so the printed value matches the promised type.",
      instructions: ["Replace sum/len with sum // len.", "Keep the -> int annotation unchanged."],
      starterCode: "def mean_int(values: list[int]) -> int:\n    return sum(values) / len(values)\n\nresult = mean_int([2, 4])\nprint(result)",
      expectedOutput: "3",
      hints: ["/ always returns float in Python 3, whatever the annotation says.", "// on two ints gives an int."],
      solution: { code: "def mean_int(values: list[int]) -> int:\n    return sum(values) // len(values)\n\nresult = mean_int([2, 4])\nprint(result)", explanation: "Integer division keeps the runtime value inside the annotated int contract; (2+4)//2 is 3 with no fraction." },
      support: { simpler: "Match the body to the annotation.", example: "return sum(values) // len(values)", steps: "1. Swap / for //. 2. Run. 3. Compare 3." },
      check: { exactOutput: "3", sourceRequires: [{ pattern: /\/\/\s*len/, message: "Use integer division so the result is an int." }], sourceForbids: [{ pattern: /sum\(values\)\s*\/\s*len/, message: "True division returns float despite the -> int hint." }], failure: "Expected 3 (not 3.0) once the body matches the annotation." },
      explanation: "Annotations do not enforce runtime types; bodies must honour them."
    }),
    summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Believing annotations enforce anything at runtime. They are promises to checkers and readers; the body must keep them (/ returning float under -> int).\n- Writing Optional[X] and typing.List in new code. Prefer X | None and list[X].\n- Annotating only return types, leaving parameters untyped where callers most need guidance.\n- Repeating a value type per function instead of binding it once with a TypeVar.\n\n**Summary**\n\n- get_type_hints(fn) resolves __annotations__ into real type objects.\n- TypeVar ties input and output types in one generic definition.\n- Annotations document contracts; bodies must honour them."),
    choice("quiz-annotations", "Lesson review", {
      prompt: "What happens at runtime when a function annotated -> int returns a float?",
      options: [{ value: "nothing", label: "Nothing - annotations are not enforced at runtime; the float is returned as-is", feedback: "Correct - enforcement belongs to static checkers, not the interpreter." }, { value: "coerce", label: "Python silently converts the float to int", feedback: "No conversion happens; 3.0 stays 3.0." }, { value: "error", label: "Python raises TypeError on return", feedback: "Only a checker or explicit runtime validation would raise." }],
      correct: "nothing",
      explanation: "Annotations are metadata for checkers and introspection (get_type_hints); the interpreter does not enforce them."
    })
  ],
  commonMistakes: [{ mistake: "Trusting annotations to fix runtime types", fix: "Keep bodies honest: // for int results, int() conversions where needed." }, { mistake: "Using typing.List/Optional in new code", fix: "Use built-in generics and X | None." }, { mistake: "Unrelated annotations per function", fix: "Bind shared types with TypeVar for generics." }],
  summary: ["get_type_hints resolves annotations to type objects at runtime.","TypeVar links input and output types in generic functions.","Annotations are not enforced; bodies must match the promised types."]
};
