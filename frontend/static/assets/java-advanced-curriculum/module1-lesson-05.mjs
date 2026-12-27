// Java Advanced - Module 1, Lesson 5: Optional and Records
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Optional and Records",
  minutes: 25,
  objectives: [
    "Return Optional instead of null for absent results.",
    "Consume optionals with map, orElse and ifPresent.",
    "Model immutable data with records.",
    "Diagnose a record misuse from its compiler error."
  ],
  prerequisites: [
    "Java Advanced Module 1 Lessons 1-4: generics, wildcards, lambdas, streams."
  ],
  steps: [
    read("hook", "Two classes that delete code", `
Two modern Java types earn their place by removing bug classes. \`Optional<T>\` makes absence explicit - a returned box that may be empty instead of a null that explodes later:

\`\`\`java
Optional<String> found = findUser("ada");
found.ifPresent(name -> System.out.println(name));
String label = found.orElse("guest");
\`\`\`

\`record\` makes immutable data one line - constructor, accessors, equals, hashCode, toString generated:

\`\`\`java
record Point(int x, int y) { }

Point p = new Point(3, 4);
System.out.println(p.x());        // 3
System.out.println(p);            // Point[x=3, y=4]
\`\`\`

Both exist because the old defaults (\`null\` returns, mutable getter/setter classes) produced endless defensive code and bugs.
`),
    read("optional", "Optional as an API contract", `
A method returning \`Optional<String>\` *says* in its signature that the result may be absent. Callers cannot ignore that politely:

\`\`\`java
static Optional<String> findEmail(String name) {
    if (name.equals("ada")) {
        return Optional.of("ada@example.org");
    }
    return Optional.empty();
}

String email = findEmail("ada").orElse("unknown");       // always a value
findEmail("bob").ifPresent(System.out::println);         // nothing prints
findEmail("ada").map(String::toUpperCase).orElse("?");   // transform or default
\`\`\`

The rules that keep Optional honest: **never return null** from an Optional-returning method (use \`Optional.empty()\`); never call \`.get()\` without \`isPresent()\` - it is the null crash wearing a method name; keep it in return types, not fields or parameters.
`),
    read("records", "Records: data with the ceremony removed", `
A record states its fields; everything else follows:

\`\`\`java
record Range(int low, int high) {
    Range {                                    // compact constructor: validate
        if (low > high) {
            throw new IllegalArgumentException("low must not exceed high");
        }
    }
}

Range r = new Range(0, 10);
\`\`\`

The compact constructor runs before the fields are assigned - validation without repeating \`this.low = low\`. Records are shallowly immutable: fields are final, no setters exist. Pairs, coordinates, money amounts, DTOs - whenever a class exists only to hold data, a record is the honest shape. Need a derived value? Add a method; need normalisation? Add it to the compact constructor.
`),
    code("guided-find", "Find with Optional", {
      prompt: "Complete find so it returns Optional.of(name) for \"ada\" and Optional.empty() otherwise. Do not change main.",
      instructions: [
        "Return type: Optional<String>.",
        "Return Optional.of(name) when the name matches.",
        "Return Optional.empty() otherwise."
      ],
      starterCode: `import java.util.Optional;

public class Finder {
    static Optional<String> find(String name) {
        // 1) "ada" -> Optional.of(name); otherwise Optional.empty().
    }

    public static void main(String[] args) {
        System.out.println(find("ada").orElse("unknown"));
        System.out.println(find("bob").orElse("unknown"));
    }
}`,
      expectedOutput: "ada\nunknown",
      expectedBehaviour: "The found name passes through; the absent one falls back to the default.",
      hints: [
        "if (name.equals(\"ada\")) { return Optional.of(name); }",
        "return Optional.empty(); for everything else.",
        "orElse supplies the default at the call site."
      ],
      solution: {
        code: `import java.util.Optional;

public class Finder {
    static Optional<String> find(String name) {
        if (name.equals("ada")) {
            return Optional.of(name);
        }
        return Optional.empty();
    }

    public static void main(String[] args) {
        System.out.println(find("ada").orElse("unknown"));
        System.out.println(find("bob").orElse("unknown"));
    }
}`,
        explanation: "Absence is now part of the API: the signature promises a box that may be empty, and orElse handles both cases uniformly."
      },
      support: {
        simpler: "Optional.of = present; Optional.empty = absent; orElse = default.",
        example: `Optional<Integer> parse(String s) {
    return s.matches("\\\\d+") ? Optional.of(Integer.parseInt(s)) : Optional.empty();
}`,
        steps: "1. Return Optional.of for the match.\n2. Return Optional.empty otherwise.\n3. Run: ada then unknown."
      },
      check: {
        exactOutput: "ada\nunknown",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /Optional\s*\.\s*of\s*\(/, message: "Return Optional.of for the present case." },
          { pattern: /Optional\s*\.\s*empty\s*\(\s*\)/, message: "Return Optional.empty for absence." }
        ],
        sourceForbids: [
          { pattern: /return\s+null\s*;/, message: "Never return null from an Optional API - use Optional.empty()." }
        ],
        failure: "ada for the hit, unknown for the miss - no null anywhere."
      },
      explanation: "The type replaces the convention: absence is visible, checkable and defaultable."
    }),
    code("independent-record", "A validated record", {
      prompt: "Give the Percent record a compact constructor that rejects values below 0 or above 100. Do not change main.",
      instructions: [
        "Write the compact constructor: Percent { ... } - no parameter list.",
        "Throw new IllegalArgumentException(\"out of range\") outside 0..100.",
        "Records assign fields automatically after the compact constructor."
      ],
      starterCode: `public class Scores {
    record Percent(int value) {
        // 1) Compact constructor that validates 0..100.
    }

    public static void main(String[] args) {
        System.out.println(new Percent(85));
        try {
            new Percent(150);
        } catch (IllegalArgumentException e) {
            System.out.println("rejected");
        }
    }
}`,
      expectedOutput: "Percent[value=85]\nrejected",
      expectedBehaviour: "A valid percent prints in record form; an invalid one is refused.",
      hints: [
        "Percent { if (value < 0 || value > 100) throw ...; }",
        "The compact constructor has NO parameter list - the fields are in scope.",
        "No need to assign anything; the record does it after your checks."
      ],
      solution: {
        code: `public class Scores {
    record Percent(int value) {
        Percent {
            if (value < 0 || value > 100) {
                throw new IllegalArgumentException("out of range");
            }
        }
    }

    public static void main(String[] args) {
        System.out.println(new Percent(85));
        try {
            new Percent(150);
        } catch (IllegalArgumentException e) {
            System.out.println("rejected");
        }
    }
}`,
        explanation: "The compact constructor validates at the single point every Percent must pass through - the record's immutability then guarantees the value never drifts."
      },
      support: {
        simpler: "Record name alone, no parens: the compact constructor.",
        example: `record Ratio(double value) {
    Ratio { if (value < 0) throw new IllegalArgumentException(); }
}`,
        steps: "1. Add the compact constructor.\n2. Validate 0..100.\n3. Run: Percent[value=85] then rejected."
      },
      check: {
        exactOutput: "Percent[value=85]\nrejected",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /Percent\s*\{/, message: "Write the compact constructor: Percent { ... }." },
          { pattern: /IllegalArgumentException/, message: "Refuse out-of-range values." }
        ],
        sourceForbids: [],
        failure: "Valid values print; 150 must be refused."
      },
      explanation: "Invariants meet immutability: one validation, forever guaranteed."
    }),
    debug("debug-get-without-check", "The Optional that exploded", {
      prompt: "This program should print unknown, but it throws NoSuchElementException: No value present - .get() on an empty Optional. Fix the consumption without removing the fallback.",
      instructions: [
        "Read the exception: get() ran on an empty box.",
        "get() without isPresent() is the null crash in disguise.",
        "Replace .get() with .orElse(\"unknown\")."
      ],
      starterCode: `import java.util.Optional;

public class Boom {
    static Optional<String> find(String name) {
        return name.equals("ada") ? Optional.of(name) : Optional.empty();
    }

    public static void main(String[] args) {
        System.out.println(find("bob").get());
    }
}`,
      expectedOutput: "unknown",
      expectedBehaviour: "The absent result falls back to unknown instead of throwing.",
      hints: [
        ".get() only works when a value is present - check first, or don't use it.",
        "orElse supplies a default for the empty case.",
        "find(\"bob\").orElse(\"unknown\") never throws."
      ],
      solution: {
        code: `import java.util.Optional;

public class Boom {
    static Optional<String> find(String name) {
        return name.equals("ada") ? Optional.of(name) : Optional.empty();
    }

    public static void main(String[] args) {
        System.out.println(find("bob").orElse("unknown"));
    }
}`,
        explanation: "orElse handles present and absent uniformly: the value or the default. get() is the one Optional method that can throw - reserve it for code that already checked."
      },
      support: {
        simpler: "orElse = value-or-default; get = value-or-crash.",
        example: `String name = find("ada").orElse("guest");`,
        steps: "1. Replace .get() with .orElse(\"unknown\").\n2. Run: unknown."
      },
      check: {
        exactOutput: "unknown",
        sourceRequires: [
          { pattern: /orElse\s*\(/, message: "Consume with orElse(...) instead of get()." }
        ],
        sourceForbids: [
          { pattern: /\.get\s*\(\s*\)/, message: "get() on an empty Optional throws - use orElse." }
        ],
        failure: "The absent case must fall back, not throw: unknown."
      },
      explanation: "The crash was Optional refusing to hide the absent case; orElse is the honest way to answer it."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Calling \`.get()\` unchecked - NoSuchElementException on empty.
- Returning \`null\` from an Optional-returning method - the contract becomes a lie.
- Using Optional for fields or parameters - it is a return-type tool.
- Adding setters to records - they are immutable by design; use \`with\`-style copies or a new instance.

**Summary**

- \`Optional<T>\` makes absence part of the signature; orElse/ifPresent/map consume it safely.
- Optional.empty(), never null; get() only after a check.
- Records: fields in, everything generated; compact constructors validate.
- Immutability plus validation at one chokepoint = data you can trust.
`),
    choice("review", "Lesson review", {
      prompt: "A lookup may find nothing. Which return type states that honestly?",
      options: [
        { value: "optional", label: "Optional<User> - empty means not found", feedback: "Correct - absence is in the signature, and the compiler pushes callers to handle it." },
        { value: "null", label: "User - return null when absent", feedback: "The signature says a User always comes back; the crash says otherwise at run time." },
        { value: "exception", label: "Throw when not found", feedback: "Not-found is a normal answer, not an exceptional one - Optional fits better." },
        { value: "boolean", label: "Return boolean and take the user via out-parameter", feedback: "That is C-style; Java expresses it with Optional." }
      ],
      correct: "optional",
      explanation: "Make the absent case a type, not a surprise."
    })
  ],
  commonMistakes: [
    { mistake: "Unchecked .get()", fix: "orElse / ifPresent / map cover the cases without throwing." },
    { mistake: "null inside an Optional API", fix: "Return Optional.empty()." },
    { mistake: "Optional fields or parameters", fix: "Reserve Optional for return types." }
  ],
  summary: [
    "Optional encodes absence in the type system.",
    "orElse, ifPresent, map are the safe consumers.",
    "Records generate the data-class ceremony.",
    "Compact constructors validate immutable data once."
  ]
};