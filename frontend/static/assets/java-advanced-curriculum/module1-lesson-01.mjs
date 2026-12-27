// Java Advanced - Module 1, Lesson 1: Generics Fundamentals
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2):
// the same helpers, step kinds and field names.
//
// Execution note: the code steps run only after the isolated Java runner
// (services/java-runner) passes its security review and the owner approves
// exposing it. Content targets Java 21 (LTS).

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  "sortOrder": 1,
  "title": "Generics Fundamentals",
  "minutes": 25,
  "objectives": [
    "Declare a generic class with a type parameter.",
    "Explain what generics check at compile time and what they erase at run time.",
    "Constrain a type parameter with a bound.",
    "Diagnose a missing type-parameter declaration."
  ],
  "prerequisites": [
    "Java Intermediate: interfaces, inheritance and collections basics."
  ],
  "steps": [
    {
      "id": "hook",
      "kind": "read",
      "title": "One class, many types - checked by the compiler",
      "body": "\nBefore generics, containers held `Object` and every read was a cast that could explode at run time:\n\n```java\nList names = new ArrayList();        // raw List: holds anything\nnames.add(\"Ada\");\nnames.add(42);                        // compiles; wrong and unnoticed\nString s = (String) names.get(1);     // ClassCastException at run time\n```\n\nGenerics move that failure to compile time by letting you declare what a type holds:\n\n```java\nList<String> names = new ArrayList<>();\nnames.add(\"Ada\");\nnames.add(42);                        // compile-time error: no Integer allowed\nString s = names.get(0);               // no cast needed\n```\n\nThe same idea applies to your own types. A **type parameter** is a placeholder the caller fills in:\n\n```java\npublic class Box<T> {\n    private T value;\n\n    public void set(T value)    { this.value = value; }\n    public T get()              { return value; }\n}\n\nBox<String> label = new Box<>();\nlabel.set(\"fragile\");\nString text = label.get();          // typed, cast-free\n```\n\n`Box<String>` and `Box<Integer>` are one class at run time, but the compiler checks each against its own type argument.\n"
    },
    {
      "id": "what",
      "kind": "read",
      "title": "What the compiler checks and what it erases",
      "body": "\nGenerics are a **compile-time contract**. javac uses `T` to check every set and get against the type argument you chose, then - for compatibility with pre-generics Java - it **erases** `T` and inserts the casts itself:\n\n```java\nBox<String> b = new Box<>();\nb.set(\"hi\");\nString s = b.get();     // compiler rewrites this to (String) b.get()\n```\n\nConsequences worth memorising now:\n\n- You cannot do `new T()`, `new T[]`, or `instanceof T` - at run time `T` is gone.\n- A `static` member cannot use the class's `T`, because the class is shared by all `Box<...>` variants.\n- `Box<String>` and `Box<Integer>` are the **same class** (`Box`) at run time.\n\nType parameters are for expressing and checking relationships between types - \"whatever comes out is the same type that went in\" - and that is exactly how the collections you use daily stay safe.\n"
    },
    {
      "id": "bound",
      "kind": "read",
      "title": "Type parameters with requirements",
      "body": "\nAn unbounded `T` can be *anything*, so inside the class you can only do things valid for `Object`. When your code needs more, you give `T` a **bound**:\n\n```java\nstatic <T extends Comparable<T>> T max(T a, T b) {\n    return a.compareTo(b) >= 0 ? a : b;\n}\n```\n\nNow `T` is guaranteed to have `compareTo`, so the body compiles. And callers get the guarantee back: `max(3, 7)` returns an `Integer`, `max(\"a\", \"b\")` a `String` - no casts anywhere.\n\nNote the placement for a generic *method*: the type parameter is declared **before the return type**, as part of the method's own `<...>`. Forgetting that declaration is the classic day-one generics bug - the compiler has never heard of your `T` - and it is exactly what you will fix in the debugging step.\n\nBounds scale up: `<T extends Readable & Comparable<T>>` lists several requirements when a single interface is not enough.\n"
    },
    {
      "id": "guided-box",
      "kind": "code",
      "title": "Complete the generic class",
      "prompt": "Complete Box<T> so main can store and read back a String without casts. Do not change main.",
      "instructions": [
        "Store the argument of set in the field value.",
        "Return value from get.",
        "Keep the type parameter T in the signatures exactly as declared."
      ],
      "starterCode": "public class BoxDemo {\n    static class Box<T> {\n        private T value;\n\n        void set(T value) {\n            // 1) Store the argument in this.value.\n        }\n\n        T get() {\n            // 2) Return the stored value.\n        }\n    }\n\n    public static void main(String[] args) {\n        Box<String> label = new Box<>();\n        label.set(\"fragile\");\n        System.out.println(label.get());\n    }\n}",
      "expectedOutput": "fragile",
      "expectedBehaviour": "Box<String> stores and returns the String; no cast appears in main.",
      "hints": [
        "In set, write this.value = value;",
        "In get, write return value;",
        "T is just the declared type of the field - nothing exotic."
      ],
      "solution": {
        "code": "public class BoxDemo {\n    static class Box<T> {\n        private T value;\n\n        void set(T value) {\n            this.value = value;\n        }\n\n        T get() {\n            return value;\n        }\n    }\n\n    public static void main(String[] args) {\n        Box<String> label = new Box<>();\n        label.set(\"fragile\");\n        System.out.println(label.get());\n    }\n}",
        "explanation": "The field, the setter parameter and the getter return type all share T, so whatever type the caller chooses flows through unchanged."
      },
      "support": {
        "simpler": "T is a placeholder the caller picks; inside the class you just pass it along.",
        "example": "static class Pair<A, B> {\n    A first;\n    B second;\n}",
        "steps": "1. Add this.value = value; in set.\n2. Add return value; in get.\n3. Run: the console shows fragile."
      },
      "check": {
        "exactOutput": "fragile",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 0,
        "minComments": 0,
        "minPrintCalls": 1,
        "sourceRequires": [
          {
            "pattern": /this\.value\s*=\s*value\s*;/,
            "message": "Store the argument in the field: this.value = value;"
          },
          {
            "pattern": /return\s+value\s*;/,
            "message": "Return the stored value from get."
          },
          {
            "pattern": /class\s+Box<T>/,
            "message": "Keep the type parameter: class Box<T>."
          }
        ],
        "sourceForbids": [],
        "failure": "Box<String> must round-trip the value; the output is fragile."
      },
      "explanation": "One class, any element type: the compiler specialises the checks per call site while the class itself stays single."
    },
    {
      "id": "independent-max",
      "kind": "code",
      "title": "A bounded generic method",
      "prompt": "Add a generic method max that works for any Comparable type and returns the larger argument. main already calls max(3, 7) and max(\"apple\", \"pear\"). Do not change main.",
      "instructions": [
        "Declare the method's own type parameter: <T extends Comparable<T>>.",
        "Use compareTo for the comparison.",
        "Return one of the two parameters - never a new object."
      ],
      "starterCode": "public class MaxDemo {\n    // 1) Add the generic max method here.\n\n    public static void main(String[] args) {\n        System.out.println(max(3, 7));\n        System.out.println(max(\"apple\", \"pear\"));\n    }\n}",
      "expectedOutput": "7\npear",
      "expectedBehaviour": "max(3, 7) returns 7 and max(\"apple\", \"pear\") returns pear - one method, two unrelated types.",
      "hints": [
        "Signature shape: static <T extends Comparable<T>> T max(T a, T b)",
        "compareTo returns >= 0 when the receiver is not smaller than the argument.",
        "Return a or b; do not convert or copy."
      ],
      "solution": {
        "code": "public class MaxDemo {\n    static <T extends Comparable<T>> T max(T a, T b) {\n        return a.compareTo(b) >= 0 ? a : b;\n    }\n\n    public static void main(String[] args) {\n        System.out.println(max(3, 7));\n        System.out.println(max(\"apple\", \"pear\"));\n    }\n}",
        "explanation": "The bound gives the body compareTo, and the caller keeps the specific type: Integer comes back as Integer, String as String."
      },
      "support": {
        "simpler": "The bound is a promise to the compiler: whatever T is, it will have compareTo.",
        "example": "static <T extends Comparable<T>> T min(T a, T b) {\n    return a.compareTo(b) <= 0 ? a : b;\n}",
        "steps": "1. Write the full signature with <T extends Comparable<T>>.\n2. Return a.compareTo(b) >= 0 ? a : b.\n3. Run: 7 then pear."
      },
      "check": {
        "exactOutput": "7\npear",
        "exampleOutput": "",
        "outputPattern": "",
        "patternMessage": "",
        "minOutputLines": 2,
        "minComments": 0,
        "minPrintCalls": 2,
        "sourceRequires": [
          {
            "pattern": /static\s+<T\s+extends\s+Comparable<T>>\s+T\s+max\s*\(/,
            "message": "Declare the type parameter before the return type: static <T extends Comparable<T>> T max(...)."
          },
          {
            "pattern": /compareTo\s*\(/,
            "message": "Compare with compareTo, not > or <."
          }
        ],
        "sourceForbids": [],
        "failure": "One generic method must serve both calls; the output is 7 then pear."
      },
      "explanation": "Bounded type parameters are how one method serves many types while the compiler still checks every call site."
    },
    {
      "id": "debug-missing-t",
      "kind": "debug",
      "title": "Fix the unknown T",
      "prompt": "This program should print cherry, but javac reports: cannot find symbol: T. Add what is missing - one declaration.",
      "instructions": [
        "Read the compiler message before changing anything.",
        "Ask where the method says what T is.",
        "Change the signature only; leave the body alone."
      ],
      "starterCode": "public class Pick {\n    static T pick(T a, T b) {\n        return a.equals(b) ? b : a;\n    }\n\n    public static void main(String[] args) {\n        System.out.println(pick(\"cherry\", \"plum\"));\n    }\n}",
      "expectedOutput": "cherry",
      "expectedBehaviour": "The program compiles and prints cherry.",
      "hints": [
        "The method uses T but never introduces it.",
        "Generic methods declare type parameters in angle brackets right after static.",
        "No bound is needed here: equals comes from Object."
      ],
      "solution": {
        "code": "public class Pick {\n    static <T> T pick(T a, T b) {\n        return a.equals(b) ? b : a;\n    }\n\n    public static void main(String[] args) {\n        System.out.println(pick(\"cherry\", \"plum\"));\n    }\n}",
        "explanation": "static <T> T pick declares T for this method. Without that <T>, T is just an unknown name - hence cannot find symbol. With T declared, pick returns the first argument when the two differ, so cherry prints."
      },
      "support": {
        "simpler": "Every type parameter must be declared before it is used.",
        "example": "static <T> T first(T a, T b) {\n    return a;\n}",
        "steps": "1. Change static T pick to static <T> T pick.\n2. Rebuild.\n3. The console shows cherry."
      },
      "check": {
        "exactOutput": "cherry",
        "sourceRequires": [
          {
            "pattern": /static\s+<T>\s*T\s+pick\s*\(/,
            "message": "Declare the type parameter: static <T> T pick(T a, T b)."
          }
        ],
        "sourceForbids": [],
        "failure": "The program must compile with no unknown-symbol errors and print cherry."
      },
      "explanation": "cannot find symbol: T at a generic method almost always means the <T> declaration is missing from the signature."
    },
    {
      "id": "recap",
      "kind": "summary",
      "title": "Common mistakes and lesson summary",
      "body": "\n**Common mistakes**\n\n- Using `T` in a method that never declared `<T>` - cannot find symbol.\n- Expecting `new T()` or `instanceof T` to work; erasure removes `T` at run time.\n- Referencing the class's `T` from a static member; static members belong to the erased class, not to one `Box<String>`.\n- Dropping the bound when the body calls `compareTo`, which leaves the method uncompilable.\n\n**Summary**\n\n- Generics parameterise types and are enforced at compile time; the JVM sees plain classes.\n- `Box<T>` - the caller chooses T, the compiler checks every use of it.\n- Bounds (`<T extends Comparable<T>>`) give the body capabilities and keep callers cast-free.\n- Generic methods declare their own type parameters before the return type.\n"
    },
    {
      "id": "review",
      "kind": "choice",
      "title": "Lesson review",
      "prompt": "Why is new T() not allowed inside a generic class?",
      "options": [
        {
          "value": "erasure",
          "label": "T is erased at run time, so the JVM has no T to instantiate",
          "feedback": "Correct - after compilation only the erasure of T remains; the constructor to call is unknowable."
        },
        {
          "value": "private",
          "label": "Type parameters are private to the class",
          "feedback": "Visibility has nothing to do with it; T is simply not a runtime type."
        },
        {
          "value": "final",
          "label": "T is always final and cannot be constructed",
          "feedback": "Type parameters are not final; the obstacle is erasure, not modifiers."
        },
        {
          "value": "slow",
          "label": "It compiles but is too slow, so it is banned",
          "feedback": "There is no performance ban; the construct does not exist at run time to begin with."
        }
      ],
      "correct": "erasure",
      "explanation": "Generics exist to check types at compile time; erasure then removes them, which rules out anything that needs T at run time."
    }
  ],
  "commonMistakes": [
    {
      "mistake": "Method uses T without declaring <T>",
      "fix": "Put the type parameter in angle brackets before the return type."
    },
    {
      "mistake": "Trying new T() or instanceof T",
      "fix": "Pass a Class<T> or a factory when you need runtime type information."
    },
    {
      "mistake": "Dropping the bound and calling compareTo",
      "fix": "Constrain T with <T extends Comparable<T>> before using its methods."
    }
  ],
  "summary": [
    "Type parameters are compile-time contracts, erased at run time.",
    "Generic classes hold one T; generic methods declare their own.",
    "Bounds add capabilities to T.",
    "cannot find symbol: T means a missing declaration."
  ]
};
