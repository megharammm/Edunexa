// Java Basic - Module 2, Lesson 2: Constructors and this
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 2,
  title: "Constructors and this",
  minutes: 25,
  objectives: [
    "Write a constructor whose name matches the class and has no return type.",
    "Use this.field = parameter to copy constructor arguments into fields.",
    "Overload constructors and delegate with this(...) to a shared one.",
    "Diagnose the self-assignment bug name = name in a constructor."
  ],
  prerequisites: [
    "Java Basic Module 2 Lesson 1: Classes and Objects.",
    "Java Basic Module 1 Lessons 1-7: programs, variables, decisions and methods."
  ],
  steps: [
    read("hook", "Objects should arrive initialised", `
Last lesson you created a dog with \`new Dog()\` and then had to fill in every field by hand, in the right order. Forget one, and \`describe()\` prints \`null\`. A **constructor** fixes that: it runs the moment \`new\` builds the object and copies the starting values in.

\`\`\`java
class Student {
    String name;
    int score;

    Student(String name, int score) {
        this.name = name;
        this.score = score;
    }
}
\`\`\`

A constructor has three tells: its name is exactly the class name, it has **no return type** (not even \`void\`), and it runs only via \`new\`. \`new Student("Ana", 82)\` hands Ana and 82 to the constructor, which stores them in the object's fields before \`main\` ever sees the object.
`),
    read("pattern", "this names the object itself", `
Inside the constructor, \`name\` and \`this.name\` mean different things:

- \`name\` (bare) is the **parameter** — the value the caller passed in.
- \`this.name\` is the **field of the object being built** — the \`this\` object.

\`this.name = name;\` reads: "store the parameter's value into this object's field." Leave out \`this.\` and \`name = name;\` just assigns the parameter to itself — the field stays \`null\`. That one missing word is the most common constructor bug, and the debug step makes you fix it.

Constructors can be **overloaded** — several with the same name but different parameter lists, chosen by the arguments at \`new\`. One constructor can also delegate to another with \`this(...)\` as its first statement, so shared initialisation is written once:

\`\`\`java
Student(String name) {
    this(name, 0);
}
\`\`\`
`),
    read("apply", "Two constructors, one rule", `
Overloading is for different *starting situations*, not different behaviour:

\`\`\`java
Student ana = new Student("Ana", 82);  // known score
Student ben = new Student("Ben");      // not tested yet: score 0
\`\`\`

Both objects end up fully initialised because the one-argument constructor delegates to the two-argument one. The habit to keep: every constructor path must set every field — either directly with \`this.field = ...\` or by delegating with \`this(...)\` — so no object can exist half-built.

When you add or change a constructor, the compiler checks every \`new\` call site: call a constructor that does not exist and \`javac\` names the mismatch immediately.
`),
    code("guided-constructor", "Guided practice: build Ana with a constructor", {
      prompt: "Complete the Student constructor so that new Student(\"Ana\", 82) prints Ana: 82 and Passed: true.",
      instructions: [
        "The fields, report() and passed() are given — only the constructor body is empty.",
        "Copy both parameters into the fields with this.name = name; and this.score = score;",
        "Keep main unchanged: it already creates Ana and prints both lines."
      ],
      starterCode: `public class StudentsDemo {
    public static void main(String[] args) {
        Student ana = new Student("Ana", 82);
        System.out.println(ana.report());
        System.out.println("Passed: " + ana.passed());
    }
}

class Student {
    String name;
    int score;

    Student(String name, int score) {
        // TODO: copy the parameters into this object's fields.
    }

    String report() {
        return name + ": " + score;
    }

    boolean passed() {
        return score >= 60;
    }
}`,
      expectedOutput: "Ana: 82\nPassed: true",
      expectedBehaviour: "The constructor stores Ana and 82 in the fields, so report() and passed() read real values.",
      hints: [
        "this.name refers to the field; bare name refers to the parameter.",
        "this.name = name; stores the caller's name into this Student.",
        "this.score = score; does the same for the score — both lines are needed."
      ],
      solution: {
        code: `public class StudentsDemo {
    public static void main(String[] args) {
        Student ana = new Student("Ana", 82);
        System.out.println(ana.report());
        System.out.println("Passed: " + ana.passed());
    }
}

class Student {
    String name;
    int score;

    Student(String name, int score) {
        this.name = name;
        this.score = score;
    }

    String report() {
        return name + ": " + score;
    }

    boolean passed() {
        return score >= 60;
    }
}`,
        explanation: "The constructor runs inside new Student(...), copying each parameter into the matching field of the new object with this."
      },
      support: {
        simpler: "Left side this.field, right side the bare parameter — one line per field.",
        example: `Student(String name, int score) {
    this.name = name;
    this.score = score;
}`,
        steps: "1. Add this.name = name; in the constructor.\n2. Add this.score = score; below it.\n3. Run: Ana: 82 then Passed: true."
      },
      check: {
        exactOutput: "Ana: 82\nPassed: true",
        sourceRequires: [
          { pattern: /this\.name\s*=\s*name/, message: "Copy the name parameter into the field with this.name = name." },
          { pattern: /this\.score\s*=\s*score/, message: "Copy the score parameter into the field with this.score = score." }
        ],
        sourceForbids: [],
        failure: "The constructor must store both values so the output is Ana: 82 and Passed: true."
      },
      explanation: "this.field = parameter is the bridge between what the caller passes to new and what the object keeps."
    }),
    code("independent-overload", "Independent practice: the one-argument constructor", {
      prompt: "Add a one-argument Student constructor that delegates with this(name, 0), then create Ben with it. The program prints Ben: 0 and Passed: false.",
      instructions: [
        "The two-argument constructor is complete — do not change it.",
        "Add Student(String name) whose only statement is this(name, 0);",
        "In main, create Ben with new Student(\"Ben\") and print report() and passed() exactly as for Ana."
      ],
      starterCode: `public class StudentsDemo {
    public static void main(String[] args) {
        // TODO: create Ben with the one-argument constructor and
        //       print his report() and passed() lines.
    }
}

class Student {
    String name;
    int score;

    Student(String name, int score) {
        this.name = name;
        this.score = score;
    }

    // TODO: add Student(String name) delegating with this(name, 0).

    String report() {
        return name + ": " + score;
    }

    boolean passed() {
        return score >= 60;
    }
}`,
      expectedOutput: "Ben: 0\nPassed: false",
      expectedBehaviour: "Ben's one-argument construction defaults his score to 0 through delegation.",
      hints: [
        "Student(String name) { this(name, 0); } — this(...) must be the first statement.",
        "Delegating reuses the two-argument constructor, so the field copies are written once.",
        "Student ben = new Student(\"Ben\"); selects the one-argument constructor by its argument."
      ],
      solution: {
        code: `public class StudentsDemo {
    public static void main(String[] args) {
        Student ben = new Student("Ben");
        System.out.println(ben.report());
        System.out.println("Passed: " + ben.passed());
    }
}

class Student {
    String name;
    int score;

    Student(String name, int score) {
        this.name = name;
        this.score = score;
    }

    Student(String name) {
        this(name, 0);
    }

    String report() {
        return name + ": " + score;
    }

    boolean passed() {
        return score >= 60;
    }
}`,
        explanation: "The overloaded one-argument constructor delegates to the two-argument one, defaulting the score to 0 while reusing its this.field assignments."
      },
      support: {
        simpler: "One new constructor, one statement: this(name, 0);",
        example: `Student(String name) {
    this(name, 0);
}`,
        steps: "1. Add the one-argument constructor delegating with this(name, 0);.\n2. Create Ben in main with new Student(\"Ben\").\n3. Print report() and passed as Passed: ..."
      },
      check: {
        exactOutput: "Ben: 0\nPassed: false",
        sourceRequires: [
          { pattern: /Student\s*\(\s*String\s+\w+\s*\)/, message: "Define the one-argument Student(String) constructor." },
          { pattern: /this\s*\(\s*\w+\s*,\s*0\s*\)/, message: "Delegate with this(name, 0) as the first statement." },
          { pattern: /new\s+Student\s*\(\s*"Ben"\s*\)/, message: "Create Ben with the one-argument constructor." }
        ],
        sourceForbids: [],
        failure: "Ben must be built through the delegating constructor and print Ben: 0 and Passed: false."
      },
      explanation: "Overloaded constructors cover different starting situations; delegation keeps every path fully initialised."
    }),
    debug("debug-self-assign", "Debug: name = name assigns nothing", {
      prompt: "new Student(\"Ana\", 82) should print Ana: 82 and Passed: true, but the fields stay at their defaults. Find the constructor bug and fix it.",
      instructions: [
        "Read the constructor body out loud: which names are parameters, and which are fields?",
        "The bug is a missing word on the left side of two assignments.",
        "Fix both assignments, then run and compare."
      ],
      starterCode: `public class StudentsDemo {
    public static void main(String[] args) {
        Student ana = new Student("Ana", 82);
        System.out.println(ana.report());
        System.out.println("Passed: " + ana.passed());
    }
}

class Student {
    String name;
    int score;

    Student(String name, int score) {
        name = name;
        score = score;
    }

    String report() {
        return name + ": " + score;
    }

    boolean passed() {
        return score >= 60;
    }
}`,
      expectedOutput: "Ana: 82\nPassed: true",
      expectedBehaviour: "With this. on the left, the fields receive the parameter values and the report is correct.",
      hints: [
        "On the right of =, name is the parameter. On the left without this., it is the same parameter again.",
        "name = name; assigns the parameter to itself — the field is never touched and stays null.",
        "this.name = name; reaches the field through this, the object under construction."
      ],
      solution: {
        code: `public class StudentsDemo {
    public static void main(String[] args) {
        Student ana = new Student("Ana", 82);
        System.out.println(ana.report());
        System.out.println("Passed: " + ana.passed());
    }
}

class Student {
    String name;
    int score;

    Student(String name, int score) {
        this.name = name;
        this.score = score;
    }

    String report() {
        return name + ": " + score;
    }

    boolean passed() {
        return score >= 60;
    }
}`,
        explanation: "Without this., both assignments are self-assignments of the parameters, so the fields keep their defaults null and 0. this.name reaches the field of the object being built."
      },
      support: {
        simpler: "Bare name on the left is the parameter; this.name on the left is the field.",
        steps: "1. Spot the two self-assignments in the constructor.\n2. Prefix the left side of each with this.\n3. Run: Ana: 82 and Passed: true."
      },
      check: {
        exactOutput: "Ana: 82\nPassed: true",
        sourceRequires: [
          { pattern: /this\.name\s*=\s*name/, message: "Assign the field through this.name = name." },
          { pattern: /this\.score\s*=\s*score/, message: "Assign the field through this.score = score." }
        ],
        sourceForbids: [
          { pattern: /^\s*name\s*=\s*name\s*;/m, message: "Remove the self-assignment name = name." }
        ],
        failure: "Both fields must be set through this. so the output is Ana: 82 and Passed: true."
      },
      explanation: "When a parameter shadows a field, this.field is the only way to name the field — forgetting it silently leaves defaults behind."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Writing \`name = name;\` in a constructor — a self-assignment of the parameter; the field stays \`null\`. Use \`this.name = name;\`.
- Giving the constructor a return type such as \`void Student(...)\` — then it is an ordinary method and \`new Student(...)\` finds no constructor.
- Naming the constructor anything but the class (\`student(...)\` is just a method).
- Putting a statement before \`this(...)\` delegation — the delegating call must be the first statement.
- Overloading with the same parameter list but different names — overloads are told apart by their parameter types/count, not parameter names.

**Summary**

- A constructor has the class's name, no return type, and runs inside \`new\`.
- \`this.field = parameter\` copies a passed-in value into the object being built.
- Overloaded constructors cover different starting situations; \`this(...)\` delegation reuses one of them.
- Every construction path must initialise every field, directly or by delegation.
`),
    choice("review", "Lesson review", {
      prompt: "In Student(String name, int score), what does this.name = name; do?",
      options: [
        { value: "field", label: "Stores the name parameter into this object's name field", feedback: "Correct. this.name is the field; the bare name on the right is the parameter." },
        { value: "self", label: "Assigns the parameter to itself, doing nothing", feedback: "That is what bare name = name; does. The this. prefix is what reaches the field." },
        { value: "returns", label: "Returns the name from the constructor", feedback: "Constructors have no return type and return nothing; they initialise the new object." },
        { value: "creates", label: "Creates a second Student object", feedback: "No object is created inside the constructor; new already created this one before it ran." }
      ],
      correct: "field",
      explanation: "this. names the object under construction, so this.name = name copies the caller's value into that object's field."
    })
  ],
  commonMistakes: [
    { mistake: "name = name; self-assignment in the constructor", fix: "Write this.name = name; so the field, not the parameter, receives the value." },
    { mistake: "Adding void (or another return type) to the constructor header", fix: "A constructor is ClassName(parameters) with no return type at all." },
    { mistake: "Constructor named differently from the class", fix: "The constructor must be spelled exactly like the class: Student(...)." },
    { mistake: "Statement before this(...) in a delegating constructor", fix: "this(...) must be the very first statement of the delegating constructor." }
  ],
  summary: [
    "A constructor runs during new, has the class name and no return type.",
    "this.field = parameter copies caller values into the new object's fields.",
    "Overloaded constructors handle different starts; this(...) delegates to share code.",
    "The classic bug is name = name; — prefix the field with this. to fix it."
  ]
};