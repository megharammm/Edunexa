// Java Intermediate - Module 1, Lesson 4: Inheritance and super
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Inheritance and super",
  minutes: 25,
  objectives: [
    "Extend a class and inherit its members.",
    "Override a method and call the parent version with super.",
    "Chain constructors from child to parent.",
    "Diagnose an accidental overload (wrong parameter type) from its symptom."
  ],
  prerequisites: [
    "Java Intermediate Module 1 Lesson 3: encapsulation and invariants.",
    "Java Intermediate Module 1 Lesson 2: constructors and this."
  ],
  steps: [
    read("hook", "extends: build on what exists", `
Inheritance models "is a": a Manager **is an** Employee with more. The child class extends the parent and inherits its fields and methods:

\`\`\`java
class Employee {
    protected String name;

    Employee(String name) {
        this.name = name;
    }

    String describe() {
        return name;
    }
}

class Manager extends Employee {
    private int teamSize;

    Manager(String name, int teamSize) {
        super(name);              // parent constructor first
        this.teamSize = teamSize;
    }
}
\`\`\`

\`super(...)\` calls the parent constructor and must be the first statement - the parent's invariants run before the child adds its own. \`protected\` sits between \`private\` and \`public\`: visible to subclasses, hidden from everyone else.
`),
    read("override", "Overriding and super.method()", `
A child may **override** a parent method with the same signature; the child's version runs for child instances:

\`\`\`java
class Manager extends Employee {
    @Override
    String describe() {
        return super.describe() + " (manager)";   // reuse, then extend
    }
}
\`\`\`

\`@Override\` is optional syntax with a big payoff: the compiler verifies the parent really has that method. Without it, a typo creates a brand-new method and silently never overrides anything - today's debug step. Inside the override, \`super.describe()\` calls the parent's version, letting you build on it instead of copying it.

One boundary: you cannot weaken visibility (public parent method cannot become private in the child), and constructors are never inherited - each class writes its own.
`),
    read("chain", "One constructor path, bottom to top", `
Every construction runs parent-first. If the parent has only a parameterised constructor, the child **must** call \`super(...)\` explicitly - there is no no-argument constructor for the implicit \`super()\` to find:

\`\`\`java
Manager(String name, int teamSize) {
    super(name);        // required: Employee has no no-arg constructor
    this.teamSize = teamSize;
}
\`\`\`

Forgetting it produces the classic error: *constructor Employee cannot be applied to given types* - the compiler tried the implicit no-arg \`super()\` and the parent does not have one. The rule of thumb: if the parent's constructor takes arguments, every child constructor starts with a matching \`super(...)\`.
`),
    code("guided-describe", "Override and reuse", {
      prompt: "Override describe in Manager so it returns the parent's text plus \" (manager)\". The program prints Ada (manager).",
      instructions: [
        "Add @Override above the method.",
        "Call super.describe() to get the parent's text.",
        "Concatenate \" (manager)\" and return it."
      ],
      starterCode: `public class Org {
    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }

        String describe() {
            return name;
        }
    }

    static class Manager extends Employee {
        Manager(String name) {
            super(name);
        }

        // 1) Override describe: parent text + " (manager)".
    }

    public static void main(String[] args) {
        Manager manager = new Manager("Ada");
        System.out.println(manager.describe());
    }
}`,
      expectedOutput: "Ada (manager)",
      expectedBehaviour: "The Manager's describe builds on Employee's version.",
      hints: [
        "@Override String describe() { ... }",
        "Inside: return super.describe() + \" (manager)\";",
        "super.describe() runs the Employee version with this.name."
      ],
      solution: {
        code: `public class Org {
    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }

        String describe() {
            return name;
        }
    }

    static class Manager extends Employee {
        Manager(String name) {
            super(name);
        }

        @Override
        String describe() {
            return super.describe() + " (manager)";
        }
    }

    public static void main(String[] args) {
        Manager manager = new Manager("Ada");
        System.out.println(manager.describe());
    }
}`,
        explanation: "The override extends instead of duplicating: super.describe() supplies the name, the child adds the role."
      },
      support: {
        simpler: "super.method() = run the parent's version from inside the child's.",
        example: `@Override
String describe() {
    return super.describe() + "!";
}`,
        steps: "1. Write the override with @Override.\n2. Build on super.describe().\n3. Run: Ada (manager)."
      },
      check: {
        exactOutput: "Ada (manager)",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /@Override/, message: "Mark the override with @Override." },
          { pattern: /super\s*\.\s*describe\s*\(\s*\)/, message: "Reuse the parent's version with super.describe()." }
        ],
        sourceForbids: [],
        failure: "The override must extend the parent text: Ada (manager)."
      },
      explanation: "Overriding plus super is the reuse pattern: the child specialises, the parent stays the single source of the base behaviour."
    }),
    code("independent-super-ctor", "Chain the constructor", {
      prompt: "Give Developer a constructor that passes name up with super and stores its own language. The program prints Grace writes Rust.",
      instructions: [
        "Developer(String name, String language) starts with super(name);",
        "Store language in a private field.",
        "describe() returns name + \" writes \" + language."
      ],
      starterCode: `public class Team {
    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }

        String describe() {
            return name;
        }
    }

    static class Developer extends Employee {
        // 1) private String language field.
        // 2) Constructor: super(name), then store language.
        // 3) describe(): name + " writes " + language.
    }

    public static void main(String[] args) {
        Developer dev = new Developer("Grace", "Rust");
        System.out.println(dev.describe());
    }
}`,
      expectedOutput: "Grace writes Rust",
      expectedBehaviour: "The child constructor initialises the parent's field via super and its own field directly.",
      hints: [
        "Developer(String name, String language) {\n    super(name);\n    this.language = language;\n}",
        "@Override describe() to add the language.",
        "super(name) must be the first statement."
      ],
      solution: {
        code: `public class Team {
    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }

        String describe() {
            return name;
        }
    }

    static class Developer extends Employee {
        private String language;

        Developer(String name, String language) {
            super(name);
            this.language = language;
        }

        @Override
        String describe() {
            return name + " writes " + language;
        }
    }

    public static void main(String[] args) {
        Developer dev = new Developer("Grace", "Rust");
        System.out.println(dev.describe());
    }
}`,
        explanation: "One construction path: super(name) satisfies the parent's contract first, then the child's own state. The override reads both."
      },
      support: {
        simpler: "Parent first (super), then self (this).",
        example: `Child(int a, int b) {
    super(a);
    this.b = b;
}`,
        steps: "1. Add the field.\n2. Constructor: super(name) then assign language.\n3. Override describe.\n4. Run: Grace writes Rust."
      },
      check: {
        exactOutput: "Grace writes Rust",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 0,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /super\s*\(\s*\w+\s*\)\s*;/, message: "Chain to the parent constructor with super(name)." },
          { pattern: /this\s*\.\s*language\s*=\s*language\s*;/, message: "Store the child's own field." }
        ],
        sourceForbids: [],
        failure: "The construction path must cover parent and child: Grace writes Rust."
      },
      explanation: "super(...) first, then this.*: the parent's invariants hold before the child's state exists."
    }),
    debug("debug-overload-trap", "The override that never was", {
      prompt: "This program should print Ada (manager), but it prints Ada: the 'override' has a String parameter, so it is a new method, not an override. Fix the signature - and keep the @Override.",
      instructions: [
        "Compare the two describe signatures: one takes no parameters, one takes String.",
        "A different parameter list means overload, not override.",
        "Remove the String parameter so the signature matches the parent exactly."
      ],
      starterCode: `public class Trap {
    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }

        String describe() {
            return name;
        }
    }

    static class Manager extends Employee {
        Manager(String name) {
            super(name);
        }

        @Override
        String describe(String prefix) {
            return prefix + name + " (manager)";
        }
    }

    public static void main(String[] args) {
        Manager manager = new Manager("Ada");
        System.out.println(manager.describe());
    }
}`,
      expectedOutput: "Ada (manager)",
      expectedBehaviour: "describe() matches the parent's signature, so it truly overrides - and the program prints Ada (manager).",
      hints: [
        "@Override is complaining for a reason: Employee has no describe(String).",
        "An override needs the same parameter list.",
        "String describe() { return name + \" (manager)\"; }"
      ],
      solution: {
        code: `public class Trap {
    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }

        String describe() {
            return name;
        }
    }

    static class Manager extends Employee {
        Manager(String name) {
            super(name);
        }

        @Override
        String describe() {
            return name + " (manager)";
        }
    }

    public static void main(String[] args) {
        Manager manager = new Manager("Ada");
        System.out.println(manager.describe());
    }
}`,
        explanation: "With matching signatures, @Override verifies and the call reaches the child version. The parameterised 'override' was an overload - a new method the call site never chose."
      },
      support: {
        simpler: "Override = same signature. Different parameters = overload.",
        example: `@Override
String describe() { ... }    // matches Employee.describe()`,
        steps: "1. Remove the String prefix parameter.\n2. Return name + \" (manager)\".\n3. Run: Ada (manager)."
      },
      check: {
        exactOutput: "Ada (manager)",
        sourceRequires: [
          { pattern: /@Override\s*\n\s*String\s+describe\s*\(\s*\)/, message: "describe must take no parameters to override the parent." }
        ],
        sourceForbids: [
          { pattern: /describe\s*\(\s*String/, message: "describe(String) is an overload, not an override - remove the parameter." }
        ],
        failure: "The call must reach a true override: Ada (manager)."
      },
      explanation: "@Override exists precisely for this trap: with the annotation, the compiler refuses a signature that overrides nothing."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- A near-miss override (different parameter type) that silently becomes an overload - always use \`@Override\`.
- Forgetting \`super(...)\` when the parent lacks a no-arg constructor - cannot-be-applied errors follow.
- Calling \`super(...)\` anywhere but first statement.
- Weakening visibility in an override - the compiler refuses.

**Summary**

- \`extends\` inherits members; \`protected\` exposes them to subclasses.
- \`@Override\` + same signature specialises behaviour; \`super.method()\` reuses the parent's.
- Construction runs parent-first: \`super(...)\` is the child constructor's first statement.
- Constructors are not inherited; each class declares its own.
`),
    choice("review", "Lesson review", {
      prompt: "Employee has only Employee(String name). What must every Manager constructor do?",
      options: [
        { value: "super", label: "Call super(name) (or some string) as its first statement", feedback: "Correct - without a no-arg parent constructor, the implicit super() cannot work." },
        { value: "implicit", label: "Nothing - super() is implicit", feedback: "The implicit super() is no-arg; the parent has none, so the explicit call is required." },
        { value: "copy", label: "Copy the name field manually", feedback: "name is the parent's to initialise; super(name) is the path." },
        { value: "static", label: "Make the constructor static", feedback: "Constructors are never static." }
      ],
      correct: "super",
      explanation: "Parent construction is not optional; when the parent demands arguments, the child supplies them via super(...)."
    })
  ],
  commonMistakes: [
    { mistake: "Near-miss signatures that overload instead of override", fix: "Always annotate @Override; fix the signature when it errors." },
    { mistake: "Missing super(...) with a parameterised parent", fix: "Every child constructor chains explicitly, first statement." },
    { mistake: "Duplicating parent behaviour in overrides", fix: "Call super.method() and build on it." }
  ],
  summary: [
    "extends inherits; protected opens to subclasses.",
    "@Override + matching signature + super.method() reuse.",
    "super(...) first: parent invariants before child state.",
    "Construction runs bottom-up; each class has its own constructors."
  ]
};