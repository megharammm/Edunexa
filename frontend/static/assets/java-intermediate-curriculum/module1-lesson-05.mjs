// Java Intermediate - Module 1, Lesson 5: Polymorphism and Dynamic Dispatch
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Polymorphism and Dynamic Dispatch",
  minutes: 25,
  objectives: [
    "Use a parent-typed variable to hold child instances.",
    "Explain dynamic dispatch: the runtime type picks the method.",
    "Write code that operates on many subtypes through one type.",
    "Diagnose a compile-time cast error from its message."
  ],
  prerequisites: [
    "Java Intermediate Module 1 Lesson 4: inheritance and super."
  ],
  steps: [
    read("hook", "One variable type, many real shapes", `
Last lesson's overrides become powerful when a variable of the **parent type** holds any child instance:

\`\`\`java
Employee worker = new Manager("Ada");
Employee coder  = new Developer("Grace");

System.out.println(worker.describe());   // Ada (manager)
System.out.println(coder.describe());    // Grace (developer)
\`\`\`

Both variables are \`Employee\` - the compiler knows only that much. Yet each call prints the child's version. That is **polymorphism**: one call site, many behaviours, chosen per object.
`),
    read("dispatch", "Dynamic dispatch: the object decides", `
The compiler checks that \`Employee\` *has* a \`describe\` method. Which **override** runs is decided at run time by the object's actual class - **dynamic dispatch**:

\`\`\`java
static void announce(Employee e) {
    System.out.println(e.describe());   // Manager's or Developer's - per instance
}

announce(new Manager("Ada"));
announce(new Developer("Grace"));
\`\`\`

\`announce\` was written once, against the parent, and works for every current and future subclass - a new \`Contractor\` class needs no change to \`announce\`. This is the Open/Closed idea in miniature: the method is open to extension, closed to modification.

The flip side: through an \`Employee\` variable you may only call what \`Employee\` declares. \`worker.setTeamSize(5)\` does not compile - the *variable's* type is the contract, even when the object underneath has more.
`),
    read("cast", "Casts and instanceof: down the ladder deliberately", `
When you genuinely need child-specific behaviour, narrow explicitly:

\`\`\`java
if (worker instanceof Manager manager) {     // pattern matching (Java 16+)
    System.out.println(manager.teamSize());
}
\`\`\`

The pattern variable tests and casts in one step, scoped to the branch. A wrong cast (\`Developer d = (Developer) worker;\` where worker is a Manager) throws \`ClassCastException\` at run time - which is why the \`instanceof\` check comes first. Design goal: dispatch through overridden methods so casts stay rare; they are a tool for the boundaries, not the daily path.
`),
    code("guided-shapes", "One loop, many shapes", {
      prompt: "Call area() on every shape in the array through the Shape type. The program prints 3.0 then 6.0... check the math: rectangle 2x3 = 6.0. The order is circle first: 3.0 then 6.0.",
      instructions: [
        "The array is Shape[] - loop with for (Shape s : shapes).",
        "Call s.area() - dispatch picks Circle's or Rectangle's version.",
        "Print each result with println."
      ],
      starterCode: `public class Shapes {
    static class Shape {
        double area() {
            return 0;
        }
    }

    static class Circle extends Shape {
        private double radius;

        Circle(double radius) {
            this.radius = radius;
        }

        @Override
        double area() {
            return Math.PI * radius * radius;
        }
    }

    static class Rectangle extends Shape {
        private double width;
        private double height;

        Rectangle(double width, double height) {
            this.width = width;
            this.height = height;
        }

        @Override
        double area() {
            return width * height;
        }
    }

    public static void main(String[] args) {
        Shape[] shapes = { new Circle(1), new Rectangle(2, 3) };
        // 1) Print each shape's area, one per line.
    }
}`,
      expectedOutput: "3.141592653589793\n6.0",
      expectedBehaviour: "Each element's own area() runs: the circle's formula for the circle, the rectangle's for the rectangle.",
      hints: [
        "for (Shape s : shapes) { System.out.println(s.area()); }",
        "No instanceof needed - dispatch does the choosing.",
        "s.area() compiles because Shape declares area()."
      ],
      solution: {
        code: `public class Shapes {
    static class Shape {
        double area() {
            return 0;
        }
    }

    static class Circle extends Shape {
        private double radius;

        Circle(double radius) {
            this.radius = radius;
        }

        @Override
        double area() {
            return Math.PI * radius * radius;
        }
    }

    static class Rectangle extends Shape {
        private double width;
        private double height;

        Rectangle(double width, double height) {
            this.width = width;
            this.height = height;
        }

        @Override
        double area() {
            return width * height;
        }
    }

    public static void main(String[] args) {
        Shape[] shapes = { new Circle(1), new Rectangle(2, 3) };
        for (Shape s : shapes) {
            System.out.println(s.area());
        }
    }
}`,
        explanation: "One loop, two behaviours: dynamic dispatch runs the object's own area(). Adding a Triangle later changes nothing here."
      },
      support: {
        simpler: "Hold children as parents; call parent methods; children's versions run.",
        example: `Shape s = new Circle(2);
System.out.println(s.area());   // Circle.area()`,
        steps: "1. Loop over shapes.\n2. Print s.area() each time.\n3. Run: pi then 6.0."
      },
      check: {
        exactOutput: "3.141592653589793\n6.0",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /for\s*\(\s*Shape\s+\w+\s*:\s*shapes\s*\)/, message: "Loop through the Shape-typed array." },
          { pattern: /\.area\s*\(\s*\)/, message: "Call area() through the parent type." }
        ],
        sourceForbids: [],
        failure: "The circle's area then the rectangle's, one per line."
      },
      explanation: "Polymorphism in four lines: one declared type, two runtime behaviours."
    }),
    code("independent-announce", "One method, every subtype", {
      prompt: "Complete announce so it prints e.describe() - then verify main prints both subclasses' versions without any instanceof.",
      instructions: [
        "announce(Employee e) prints e.describe().",
        "Call announce for both the Manager and the Developer.",
        "No casts, no instanceof - just dispatch."
      ],
      starterCode: `public class Firm {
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

    static class Developer extends Employee {
        Developer(String name) {
            super(name);
        }

        @Override
        String describe() {
            return name + " (developer)";
        }
    }

    // 1) announce(Employee e) prints e.describe().

    public static void main(String[] args) {
        // 2) announce for a Manager("Ada") and a Developer("Grace").
    }
}`,
      expectedOutput: "Ada (manager)\nGrace (developer)",
      expectedBehaviour: "One method serves both subclasses; each prints its own description.",
      hints: [
        "static void announce(Employee e) { System.out.println(e.describe()); }",
        "announce(new Manager(\"Ada\")); announce(new Developer(\"Grace\"));",
        "The parameter type is Employee; the runtime type chooses."
      ],
      solution: {
        code: `public class Firm {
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

    static class Developer extends Employee {
        Developer(String name) {
            super(name);
        }

        @Override
        String describe() {
            return name + " (developer)";
        }
    }

    static void announce(Employee e) {
        System.out.println(e.describe());
    }

    public static void main(String[] args) {
        announce(new Manager("Ada"));
        announce(new Developer("Grace"));
    }
}`,
        explanation: "announce is written once against Employee; every subclass - present or future - plugs in through dispatch."
      },
      support: {
        simpler: "Write against the parent; the objects bring their own behaviour.",
        example: `static void show(Employee e) { System.out.println(e.describe()); }`,
        steps: "1. Add announce with an Employee parameter.\n2. Call it twice in main.\n3. Run: both descriptions."
      },
      check: {
        exactOutput: "Ada (manager)\nGrace (developer)",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 1,
        sourceRequires: [
          { pattern: /static\s+void\s+announce\s*\(\s*Employee\s+\w+\s*\)/, message: "announce takes an Employee - the parent type." },
          { pattern: /\.describe\s*\(\s*\)/, message: "Call describe through the parameter." }
        ],
        sourceForbids: [
          { pattern: /instanceof/, message: "No instanceof needed - dispatch already picks the right version." }
        ],
        failure: "Both subclasses' descriptions print through the one method."
      },
      explanation: "The method signature is the contract; the objects supply the behaviour. That is the whole pattern."
    }),
    debug("debug-narrow-call", "The method the variable cannot see", {
      prompt: "This program should print 5, but the compiler refuses: cannot find symbol - method teamSize() in Firm.Employee. The object has the method; the variable's type does not. Fix the call site.",
      instructions: [
        "Read the error: the compiler looks in Employee, not Manager.",
        "worker is declared as Employee - only Employee's methods are callable.",
        "Use instanceof with a pattern variable to narrow, then call."
      ],
      starterCode: `public class Narrow {
    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }
    }

    static class Manager extends Employee {
        Manager(String name) {
            super(name);
        }

        int teamSize() {
            return 5;
        }
    }

    public static void main(String[] args) {
        Employee worker = new Manager("Ada");
        System.out.println(worker.teamSize());
    }
}`,
      expectedOutput: "5",
      expectedBehaviour: "The call is narrowed to Manager and prints 5.",
      hints: [
        "The variable type (Employee) is the compiler's contract - not the object's.",
        "if (worker instanceof Manager manager) { ... manager.teamSize() ... }",
        "Inside the branch, manager is a real Manager variable."
      ],
      solution: {
        code: `public class Narrow {
    static class Employee {
        protected String name;

        Employee(String name) {
            this.name = name;
        }
    }

    static class Manager extends Employee {
        Manager(String name) {
            super(name);
        }

        int teamSize() {
            return 5;
        }
    }

    public static void main(String[] args) {
        Employee worker = new Manager("Ada");
        if (worker instanceof Manager manager) {
            System.out.println(manager.teamSize());
        }
    }
}`,
        explanation: "instanceof with a pattern variable narrows the type safely: the cast and the check are one construct, and teamSize() compiles inside the branch."
      },
      support: {
        simpler: "Parent variables see parent methods; narrow when you need child methods.",
        example: `if (obj instanceof String s) { System.out.println(s.length()); }`,
        steps: "1. Wrap the call in instanceof with a pattern variable.\n2. Call teamSize() on the narrowed variable.\n3. Run: 5."
      },
      check: {
        exactOutput: "5",
        sourceRequires: [
          { pattern: /instanceof\s+Manager\s+\w+/, message: "Narrow with instanceof and a pattern variable." }
        ],
        sourceForbids: [],
        failure: "The call must compile through a Manager-typed variable: 5."
      },
      explanation: "The compiler enforces the variable's contract; narrowing is the explicit, checked way to reach child methods."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Calling child methods through a parent-typed variable - cannot find symbol; narrow with \`instanceof\`.
- Blind casts without \`instanceof\` - ClassCastException waiting in the data.
- Overriding in the child but calling through a type that lacks the method - dispatch needs the parent to declare it.
- Designing code around concrete classes when a parent/interface parameter would serve all subtypes.

**Summary**

- One parent-typed variable, many runtime behaviours: polymorphism.
- Dynamic dispatch: the object's actual class picks the override at run time.
- The variable's type is the compile-time contract; narrow deliberately with \`instanceof\` patterns.
- Write methods against the parent - future subclasses plug in unchanged.
`),
    choice("review", "Lesson review", {
      prompt: "Why does e.describe() run the Manager version when e is declared Employee?",
      options: [
        { value: "runtime", label: "Dynamic dispatch: the object's actual class is checked at run time", feedback: "Correct - the compiler validates the method exists; the JVM picks the override by real type." },
        { value: "compile", label: "The compiler saw the assignment and inlined Manager.describe", feedback: "No inlining decision changes which override runs - dispatch is a run-time property." },
        { value: "cast", label: "Java silently casts e to Manager", feedback: "No silent casts occur; the declared type stays Employee." },
        { value: "order", label: "The last defined method always wins", feedback: "Definition order is irrelevant; the object's class decides." }
      ],
      correct: "runtime",
      explanation: "Compile-time checks the contract; run-time picks the implementation. That split IS dynamic dispatch."
    })
  ],
  commonMistakes: [
    { mistake: "Child method called through parent variable", fix: "Narrow with instanceof + pattern variable." },
    { mistake: "Unchecked downcasts", fix: "instanceof first, cast inside the branch." },
    { mistake: "Concrete-class parameters where the parent would serve", fix: "Take the parent/interface; dispatch handles the variety." }
  ],
  summary: [
    "Parent-typed variables hold child instances.",
    "Dynamic dispatch picks overrides at run time.",
    "instanceof patterns narrow safely.",
    "Program to the parent for extensibility."
  ]
};