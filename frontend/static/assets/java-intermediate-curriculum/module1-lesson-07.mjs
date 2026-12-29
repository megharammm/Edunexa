// Java Intermediate - Module 1, Lesson 7: Module 1 Assessment
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 7,
  title: "Module 1 Assessment",
  minutes: 30,
  objectives: [
    "Combine encapsulation, inheritance, polymorphism and interfaces in one program.",
    "Apply constructors, chaining and dispatch under time pressure.",
    "Keep invariants enforced while extending behaviour.",
    "Diagnose a dispatch mistake from its output."
  ],
  prerequisites: [
    "Java Intermediate Module 1 Lessons 1-6: methods, constructors, encapsulation, inheritance, polymorphism, interfaces."
  ],
  steps: [
    read("brief", "What this assessment covers", `
Module 1 built the object model in six layers: method contracts, constructors, encapsulated invariants, inheritance, dynamic dispatch and interfaces. This assessment composes them - one small hierarchy, several behaviours.

The three habits being tested:

- **Constructors chain** - \`super(...)\` first, parent invariants before child state.
- **Overrides are real** - \`@Override\` plus matching signatures; \`super.method()\` for reuse.
- **Program to the parent** - parent-typed variables and interface references, dispatch doing the choosing.
`),
    read("warmup", "Warm-up: predict before running", `
Before writing anything, predict each output:

\`\`\`java
Employee e = new Manager("Ada");
System.out.println(e.describe());      // Manager's version - dispatch

Notifier n = new ConsoleNotifier();
n.send("hi");                          // ConsoleNotifier's implementation
\`\`\`

And one compile-time question: which methods may be called through \`e\`? Only \`Employee\`'s - the variable's type is the contract. If any line surprises you, that lesson is where to go after the assessment.
`),
    read("setup", "How to work through the exercises", `
Each code step stands alone. For the first one, build bottom-up: the parent, then the child constructor with \`super\`, then the override - the same order the JVM runs them.

The debug step shows wrong output, not an error. Ask: whose method ran, whose should have, and what signature difference sent the call astray?
`),
    code("guided-hierarchy", "One parent, one child, one dispatch", {
      prompt: "Complete Developer so main prints Grace (developer) then Grace. The parent method must stay reachable via super.",
      instructions: [
        "Developer extends Employee; constructor chains with super(name).",
        "@Override describe() returns super.describe() + \" (developer)\".",
        "The base() call must print the Employee version - no override changes that for a Developer-typed... check: base() takes Employee, so dispatch still runs Developer's describe. Read the expected output carefully."
      ],
      starterCode: `public class Crew {
    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }

        String describe() {
            return name;
        }
    }

    // 1) Developer extends Employee, chains super, overrides describe.

    static void base(Employee e) {
        System.out.println(e.describe());
    }

    public static void main(String[] args) {
        Developer dev = new Developer("Grace");
        System.out.println(dev.describe());
        base(dev);
    }
}`,
      expectedOutput: "Grace (developer)\nGrace (developer)",
      expectedBehaviour: "Both calls dispatch to the Developer's override - base()'s Employee parameter does not change the runtime type.",
      hints: [
        "Developer(String name) { super(name); }",
        "@Override String describe() { return super.describe() + \" (developer)\"; }",
        "base(dev) passes a Developer as Employee - dispatch still picks the child's override."
      ],
      solution: {
        code: `public class Crew {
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
        Developer(String name) {
            super(name);
        }

        @Override
        String describe() {
            return super.describe() + " (developer)";
        }
    }

    static void base(Employee e) {
        System.out.println(e.describe());
    }

    public static void main(String[] args) {
        Developer dev = new Developer("Grace");
        System.out.println(dev.describe());
        base(dev);
    }
}`,
        explanation: "Both print the child's version: dynamic dispatch follows the object, not the variable. The Employee parameter widens what base() accepts, never which override runs."
      },
      support: {
        simpler: "The object decides; the variable only widens acceptance.",
        example: `Employee e = new Developer("G");
e.describe();   // Developer's version`,
        steps: "1. Chain the constructor.\n2. Override with super reuse.\n3. Run: both lines show (developer)."
      },
      check: {
        exactOutput: "Grace (developer)\nGrace (developer)",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /super\s*\(\s*\w+\s*\)\s*;/, message: "Chain the constructor with super(name)." },
          { pattern: /@Override/, message: "Mark the override." },
          { pattern: /super\s*\.\s*describe\s*\(\s*\)/, message: "Reuse the parent's version inside the override." }
        ],
        sourceForbids: [],
        failure: "Both lines must dispatch to the Developer: Grace (developer) twice."
      },
      explanation: "The assessment's central fact: dispatch follows the instance, whatever the declared type."
    }),
    code("independent-interface", "Capability across the hierarchy", {
      prompt: "Make both Employee subclasses implement Banner so the loop prints both banners. The program prints [DEV] then [QA].",
      instructions: [
        "interface Banner { String banner(); }",
        "Developer.banner() returns \"[DEV]\"; Qa.banner() returns \"[QA]\".",
        "The loop calls banner() through the Banner type."
      ],
      starterCode: `public class Wall {
    interface Banner {
        String banner();
    }

    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }
    }

    // 1) Developer extends Employee implements Banner: banner() -> "[DEV]".
    // 2) Qa extends Employee implements Banner: banner() -> "[QA]".

    public static void main(String[] args) {
        Banner[] banners = { new Developer("Ada"), new Qa("Linus") };
        for (Banner b : banners) {
            System.out.println(b.banner());
        }
    }
}`,
      expectedOutput: "[DEV]\n[QA]",
      expectedBehaviour: "Two unrelated-behaving classes share the Banner contract; the loop serves both.",
      hints: [
        "static class Developer extends Employee implements Banner { ... }",
        "@Override public String banner() { return \"[DEV]\"; }",
        "Same shape for Qa with \"[QA]\"."
      ],
      solution: {
        code: `public class Wall {
    interface Banner {
        String banner();
    }

    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }
    }

    static class Developer extends Employee implements Banner {
        Developer(String name) {
            super(name);
        }

        @Override
        public String banner() {
            return "[DEV]";
        }
    }

    static class Qa extends Employee implements Banner {
        Qa(String name) {
            super(name);
        }

        @Override
        public String banner() {
            return "[QA]";
        }
    }

    public static void main(String[] args) {
        Banner[] banners = { new Developer("Ada"), new Qa("Linus") };
        for (Banner b : banners) {
            System.out.println(b.banner());
        }
    }
}`,
        explanation: "Inheritance (extends Employee) and capability (implements Banner) compose: one hierarchy line, one contract line, dispatch through the interface."
      },
      support: {
        simpler: "extends for the family, implements for the capability.",
        example: `class X extends Employee implements Banner { ... }`,
        steps: "1. Implement Banner in both subclasses.\n2. Return the bracket tags.\n3. Run: [DEV] then [QA]."
      },
      check: {
        exactOutput: "[DEV]\n[QA]",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /implements\s+Banner/, message: "Both subclasses must implement Banner." },
          { pattern: /String\s+banner\s*\(\s*\)/, message: "Implement banner() in each." }
        ],
        sourceForbids: [],
        failure: "Both tags must print through the Banner loop."
      },
      explanation: "The interface cuts across the inheritance tree - the composition this module built toward."
    }),
    debug("debug-overload-trap", "The override that drifted", {
      prompt: "This program should print Ada (manager) then Ada (manager), but the second line prints Ada: one describe has a String parameter, so base()'s call never reaches it. Fix the signature.",
      instructions: [
        "Compare the two describe signatures in Manager.",
        "describe(String) is an overload - base() calls the no-arg version, which was never overridden.",
        "Remove the parameter; keep @Override."
      ],
      starterCode: `public class Drift {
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

    static void base(Employee e) {
        System.out.println(e.describe());
    }

    public static void main(String[] args) {
        Manager manager = new Manager("Ada");
        base(manager);
        base(manager);
    }
}`,
      expectedOutput: "Ada (manager)\nAda (manager)",
      expectedBehaviour: "With a matching signature, both calls dispatch to the override.",
      hints: [
        "The parent declares describe() with no parameters.",
        "describe(String) never overrides anything - the @Override annotation is refusing to compile... remove the parameter so it matches.",
        "String describe() { return name + \" (manager)\"; }"
      ],
      solution: {
        code: `public class Drift {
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

    static void base(Employee e) {
        System.out.println(e.describe());
    }

    public static void main(String[] args) {
        Manager manager = new Manager("Ada");
        base(manager);
        base(manager);
    }
}`,
        explanation: "The parameter drift made the override an overload; base() kept calling the inherited no-arg version. Matching signatures restore dispatch."
      },
      support: {
        simpler: "Same signature or it is not an override.",
        example: `@Override String describe() { ... }`,
        steps: "1. Remove the String parameter.\n2. Keep the @Override.\n3. Run: both lines (manager)."
      },
      check: {
        exactOutput: "Ada (manager)\nAda (manager)",
        sourceRequires: [
          { pattern: /@Override\s*\n\s*String\s+describe\s*\(\s*\)/, message: "describe must take no parameters to override." }
        ],
        sourceForbids: [
          { pattern: /describe\s*\(\s*String/, message: "describe(String) is an overload - remove the parameter." }
        ],
        failure: "Both calls must reach the real override: (manager) twice."
      },
      explanation: "The module's trap, one last time: near-miss signatures silently route calls to the parent."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Assuming the variable's type changes dispatch - the instance decides, always.
- Near-miss override signatures - \`@Override\` catches them; skip it and they hide.
- Forgetting \`super(...)\` in child constructors with parameterised parents.
- Burning the single \`extends\` slot on a capability - interfaces compose, inheritance does not.

**Summary**

- Construction: parent first (\`super\`), then child state.
- Behaviour: \`@Override\` + matching signature + \`super.method()\` reuse.
- Dispatch: the object's class chooses, through parent or interface references.
- Module 1: contracts, invariants, hierarchies, capabilities - the object model complete.
`),
    choice("review", "Lesson review", {
      prompt: "void render(Employee e) calls e.describe(). A new Intern subclass overrides describe(). What must change in render()?",
      options: [
        { value: "nothing", label: "Nothing - dispatch picks up Intern automatically", feedback: "Correct - render is written against Employee; new subclasses plug in through dynamic dispatch." },
        { value: "overload", label: "Add a render(Intern) overload", feedback: "Overloads would multiply forever; the parent-typed parameter already accepts Intern." },
        { value: "cast", label: "Cast e to Intern inside render", feedback: "There is nothing Intern-specific to call; and the cast would break other subtypes." },
        { value: "interface", label: "Change the parameter to an interface", feedback: "Possible, but unnecessary - Employee already declares describe." }
      ],
      correct: "nothing",
      explanation: "Program to the parent once; every future subclass arrives through dispatch untouched."
    })
  ],
  commonMistakes: [
    { mistake: "Signature drift in overrides", fix: "Keep @Override on every intended override; fix what it flags." },
    { mistake: "Assuming declared type affects dispatch", fix: "The instance's class picks; the variable only sets the callable contract." },
    { mistake: "Missing super chains", fix: "First statement super(...) whenever the parent demands arguments." }
  ],
  summary: [
    "Module 1: methods, constructors, invariants, inheritance, dispatch, interfaces.",
    "Parent-first construction; child-specialised behaviour.",
    "Dispatch follows the instance.",
    "Capabilities compose through interfaces."
  ]
};