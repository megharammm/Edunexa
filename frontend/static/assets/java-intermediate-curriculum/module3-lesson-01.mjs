// Java Intermediate - Module 3, Lesson 1: Generics Fundamentals
// Java 21 (LTS); code activities are deterministic and require no stdin.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Generics Fundamentals",
  minutes: 28,
  objectives: [
    "Explain how a type parameter lets one method or class work with several reference types while keeping compile-time checks.",
    "Use a generic method and a generic class without raw types or unchecked casts.",
    "Read a compiler type-mismatch diagnostic as evidence that generics prevented an unsafe operation."
  ],
  prerequisites: [
    "Java Basic: classes, methods, arrays and ArrayList.",
    "Module 1: methods, constructors and interfaces; Module 2: exceptions and file basics."
  ],
  steps: [
read("read-1", "A type parameter keeps the promise", "A raw collection forgets what it contains. A parameterized collection records the element type at compile time: `List<String>` accepts strings and returns strings. The compiler can reject a mistaken integer before the program runs. The angle brackets are a type contract, not decoration."),
read("read-2", "Methods and classes can be generic", "A method can declare its own `<T>` before its return type, and a class can declare `<T>` after its name. Java infers many method type arguments from the call. Prefer a meaningful type parameter to `Object` plus casts; raw types discard the safety that generics provide."),
read("read-3", "Generics do not mean every type", "Java generics work with reference types, so use `List<Integer>`, not `List<int>`. Type erasure means the runtime does not create a separate `Box<String>` class, but compile-time checking still prevents mixing values. Do not use raw types or unchecked casts to bypass that protection."),
  code(
    "guided-1",
    "Return the first typed value",
    {
      "prompt": "Complete firstOf so it returns the first value from a List<T>. Call it for a String list and an Integer list, printing `first=maple` and `number=7` without a cast or raw type.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class GenericsDemo {\n    static <T> T firstOf(List<T> values) {\n        // TODO: return the first element without casting.\n        return null;\n    }\n    public static void main(String[] args) {\n        List<String> trees = List.of(\"maple\", \"cedar\");\n        List<Integer> sizes = List.of(7, 12);\n        System.out.println(\"first=\" + firstOf(trees));\n        System.out.println(\"number=\" + firstOf(sizes));\n    }\n}",
      "expectedOutput": "first=maple\nnumber=7",
      "expectedBehaviour": "first=maple\nnumber=7",
      "hints": [
        "The method type parameter appears before the return type: `<T> T`.",
        "Return `values.get(0)`; its type is T.",
        "Use the same method for both typed lists."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class GenericsDemo {\n    static <T> T firstOf(List<T> values) {\n        return values.get(0);\n    }\n    public static void main(String[] args) {\n        List<String> trees = List.of(\"maple\", \"cedar\");\n        List<Integer> sizes = List.of(7, 12);\n        System.out.println(\"first=\" + firstOf(trees));\n        System.out.println(\"number=\" + firstOf(sizes));\n    }\n}",
        "explanation": "The type parameter links the input list element type to the return type, so each call returns String or Integer without casts."
      },
      "support": {
        "simpler": "Declare `<T>` on the method, then return the first element of `List<T>`.",
        "example": "static <T> T firstOf(List<T> values) { return values.get(0); }",
        "steps": "1. Add a method type parameter. 2. Return index 0. 3. Run for both lists."
      },
      "check": {
        "exactOutput": "first=maple\nnumber=7",
        "sourceRequires": [
          {
            "pattern": new RegExp("<T> T firstOf"),
            "message": "Solution must include <T> T firstOf."
          },
          {
            "pattern": new RegExp("List<T>"),
            "message": "Solution must include List<T>."
          },
          {
            "pattern": new RegExp("List<String>"),
            "message": "Solution must include List<String>."
          },
          {
            "pattern": new RegExp("List<Integer>"),
            "message": "Solution must include List<Integer>."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 2,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nfirst=maple\nnumber=7"
      },
      "explanation": "The type parameter links the input list element type to the return type, so each call returns String or Integer without casts."
    }
  ),
  code(
    "independent-1",
    "Build a typed Box",
    {
      "prompt": "Finish Box<T> with a constructor and get method. Store and retrieve a String and an Integer, printing `item=notebook` and `count=4`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "public class Box<T> {\n    // TODO: store one final T value and initialize it in a constructor.\n    // TODO: add a T get() method.\n    public static void main(String[] args) {\n        Box<String> item = new Box<>(\"notebook\");\n        Box<Integer> count = new Box<>(4);\n        System.out.println(\"item=\" + item.get());\n        System.out.println(\"count=\" + count.get());\n    }\n}",
      "expectedOutput": "item=notebook\ncount=4",
      "expectedBehaviour": "item=notebook\ncount=4",
      "hints": [
        "Declare the class as `Box<T>`.",
        "The constructor parameter and get return type are both T.",
        "The diamond operator infers T from the variable declaration."
      ],
      "solution": {
        "code": "public class Box<T> {\n    private final T value;\n    public Box(T value) { this.value = value; }\n    public T get() { return value; }\n    public static void main(String[] args) {\n        Box<String> item = new Box<>(\"notebook\");\n        Box<Integer> count = new Box<>(4);\n        System.out.println(\"item=\" + item.get());\n        System.out.println(\"count=\" + count.get());\n    }\n}",
        "explanation": "The class parameter T is fixed for each Box instance, keeping its stored value and getter type aligned."
      },
      "support": {
        "simpler": "A Box stores exactly one value of its declared type.",
        "example": "private final T value;\npublic T get() { return value; }",
        "steps": "1. Add `class Box<T>`. 2. Initialize a final field. 3. Retrieve both values."
      },
      "check": {
        "exactOutput": "item=notebook\ncount=4",
        "sourceRequires": [
          {
            "pattern": new RegExp("class Box<T>"),
            "message": "Solution must include class Box<T>."
          },
          {
            "pattern": new RegExp("private final T value"),
            "message": "Solution must include private final T value."
          },
          {
            "pattern": new RegExp("T get\\(\\)"),
            "message": "Solution must include T get()."
          },
          {
            "pattern": new RegExp("Box<String>"),
            "message": "Solution must include Box<String>."
          },
          {
            "pattern": new RegExp("Box<Integer>"),
            "message": "Solution must include Box<Integer>."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 2,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\nitem=notebook\ncount=4"
      },
      "explanation": "The class parameter T is fixed for each Box instance, keeping its stored value and getter type aligned."
    }
  ),
  debug(
    "debug-1",
    "A raw list hides a type error",
    {
      "prompt": "The raw List accepts both a String and an Integer, then crashes when the loop assumes every value is a String. Parameterize the list and remove the unsafe cast so output is `oak` then `pine`.",
      "instructions": [
        "Use the named collection or class contract; keep input deterministic.",
        "Match the exact output shown; do not read stdin.",
        "Compile and run the complete Java 21 program."
      ],
      "starterCode": "import java.util.*;\npublic class RawListBug {\n    public static void main(String[] args) {\n        List trees = new ArrayList();\n        trees.add(\"oak\");\n        trees.add(42);\n        trees.add(\"pine\");\n        for (Object value : trees) {\n            System.out.println((String) value);\n        }\n    }\n}",
      "expectedOutput": "oak\npine",
      "expectedBehaviour": "oak\npine",
      "hints": [
        "Raw List accepts any Object, so the compiler cannot catch the Integer insertion.",
        "Declare `List<String>` and use the diamond operator.",
        "Remove the non-string entry and iterate as String."
      ],
      "solution": {
        "code": "import java.util.*;\npublic class RawListBug {\n    public static void main(String[] args) {\n        List<String> trees = new ArrayList<>();\n        trees.add(\"oak\");\n        trees.add(\"pine\");\n        for (String tree : trees) {\n            System.out.println(tree);\n        }\n    }\n}",
        "explanation": "The bug combines an unchecked raw collection with a cast that fails at runtime. A parameterized list rejects the wrong value at compile time."
      },
      "support": {
        "simpler": "Tell the compiler the list stores String values, then use that type directly.",
        "example": "List<String> trees = new ArrayList<>();",
        "steps": "1. Parameterize the list. 2. Keep only strings. 3. Iterate without casts."
      },
      "check": {
        "exactOutput": "oak\npine",
        "sourceRequires": [
          {
            "pattern": new RegExp("List<String>"),
            "message": "Solution must include List<String>."
          },
          {
            "pattern": new RegExp("for \\(String tree : trees\\)"),
            "message": "Solution must include for (String tree : trees)."
          }
        ],
        "sourceForbids": [
          {
            "pattern": new RegExp("System\\\\\\.in"),
            "message": "Do not read standard input."
          }
        ],
        "minOutputLines": 2,
        "minPrintCalls": 1,
        "failure": "Expected exact output:\noak\npine"
      },
      "explanation": "The bug combines an unchecked raw collection with a cast that fails at runtime. A parameterized list rejects the wrong value at compile time."
    }
  ),
  summary("recap", "Common mistakes and lesson summary", "**Common mistakes**\n\n- Using raw List or Map: Supply type arguments such as List<String> so the compiler checks values.\n\n- Casting an Object back to the expected type: Use a parameterized collection or generic method so the type is known.\n\n- Trying to use a primitive type argument: Use the wrapper type, for example Integer rather than int.\n\n**Summary**\n\n- A type parameter links related input and output types.\n- Use parameterized classes and methods instead of raw collections and casts.\n- Java generic type arguments are reference types such as Integer, not primitives."),
  choice("review", "Lesson review", {
      prompt: "Why prefer `List<String>` over raw `List`?",
      options: [
        { value: "typed", label: "The compiler checks inserted and retrieved values, preventing many type errors before runtime.", feedback: "Correct - this choice matches the contract and requirements." },
        { value: "faster", label: "Every generic collection is always faster than a raw collection.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "convert", label: "Generics automatically convert every value to a String.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." },
        { value: "primitive", label: "`List<String>` can store primitive values directly.", feedback: "Not quite - reconsider the collection/design rule described in this lesson." }
      ],
      correct: "typed",
      explanation: "A type argument preserves a compile-time contract; it does not promise speed, conversion, or primitive storage."
    })
  ],
  commonMistakes: [
    { mistake: "Using raw List or Map", fix: "Supply type arguments such as List<String> so the compiler checks values." },
    { mistake: "Casting an Object back to the expected type", fix: "Use a parameterized collection or generic method so the type is known." },
    { mistake: "Trying to use a primitive type argument", fix: "Use the wrapper type, for example Integer rather than int." }
  ],
  summary: [
    "A type parameter links related input and output types.",
    "Use parameterized classes and methods instead of raw collections and casts.",
    "Java generic type arguments are reference types such as Integer, not primitives."
  ]
};
