// Java Basic - Module 2, Lesson 1: Classes and Objects
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 1,
  title: "Classes and Objects",
  minutes: 25,
  objectives: [
    "Define a class with fields for state and methods for behaviour.",
    "Create an object with new and store it in a reference variable.",
    "Access fields and call methods on an object with the dot operator.",
    "Explain why two objects of the same class keep independent state."
  ],
  prerequisites: [
    "Java Basic Module 1 Lessons 1-7: programs, variables, decisions, loops and methods."
  ],
  steps: [
    read("hook", "A class is a blueprint, an object is one dog", `
A class describes a kind of thing. It bundles **state** (what the thing knows, in fields) with **behaviour** (what it can do, in methods):

\`\`\`java
class Dog {
    String name;
    int age;
    String breed;

    String describe() {
        return name + " is a " + age + "-year-old " + breed + ".";
    }
}
\`\`\`

The class itself is only a blueprint — no dog exists yet. \`new Dog()\` builds one object from the blueprint, and every object gets its **own copy** of the fields. Two dogs share the same methods but never the same \`name\` value: changing one dog's age leaves the other untouched.

That split is the whole idea of objects: the class says what shape the data has, each object supplies its own values.
`),
    read("pattern", "new, references and the dot", `
Creating and using an object takes two pieces on one line:

\`\`\`java
Dog rex = new Dog();
rex.name = "Rex";
rex.age = 3;
rex.breed = "Labrador";
System.out.println(rex.describe());
\`\`\`

- \`new Dog()\` — runs the blueprint, allocates the object, and hands back a **reference** to it. \`()\` here just means "build one now" (constructors get their own lesson next).
- \`Dog rex\` — declares a reference variable named \`rex\` of type \`Dog\`. The variable holds the reference, not the dog itself.
- \`rex.name\` — the dot operator reaches into the object \`rex\` points at: read a field, or assign a new value to it.

Fields you have not set yet hold defaults: \`null\` for \`String\`, \`0\` for \`int\`. That is why printing \`rex.describe()\` *before* assigning the fields shows \`null\` and \`0\` — the object exists, its state is just still empty.

One file rule from Module 1 still applies: the \`public\` class in a file must match the file name. The smaller \`Dog\` class in the snippets is not \`public\`, so it can share the file with the public demo class.
`),
    read("apply", "Two objects, independent state", `
Because each object owns its fields, references are the way to tell objects apart:

\`\`\`java
Dog rex = new Dog();
Dog bella = new Dog();
rex.name = "Rex";
bella.name = "Bella";
System.out.println(rex.name);    // Rex
System.out.println(bella.name);  // Bella
\`\`\`

A second reference can point at the *same* object — \`Dog copy = rex;\` does not build a new dog, it copies the reference, so \`copy.name = "Rexy"\` also changes what \`rex.name\` reads. Keep that in mind whenever two variables seem to share state: they may be two names for one object.

The habit for this lesson: create with \`new\`, set every field you rely on, then call methods through the reference — and verify the exact output.
`),
    code("guided-dog", "Guided practice: describe Rex", {
      prompt: "Create a Dog named Rex, age 3, breed Labrador. Print rex.describe(), then call rex.introduce(). The program prints two lines.",
      instructions: [
        "Keep the Dog class as given — it already has the fields and both methods.",
        "In main, create the object with: Dog rex = new Dog();",
        "Assign name, age and breed through rex, then print the two results."
      ],
      starterCode: `public class DogsDemo {
    public static void main(String[] args) {
        // TODO: create a Dog, set name/age/breed, then print
        //       describe() and call introduce().
    }
}

class Dog {
    String name;
    int age;
    String breed;

    String describe() {
        return name + " is a " + age + "-year-old " + breed + ".";
    }

    void introduce() {
        System.out.println("Woof! I am " + name + ".");
    }
}`,
      expectedOutput: "Rex is a 3-year-old Labrador.\nWoof! I am Rex.",
      expectedBehaviour: "describe() reports Rex's state, then introduce() greets with his name.",
      hints: [
        "Dog rex = new Dog(); builds the one object this program needs.",
        "rex.name = \"Rex\"; assigns through the reference — the dot reaches the field.",
        "System.out.println(rex.describe()); prints the first line; rex.introduce(); prints the second."
      ],
      solution: {
        code: `public class DogsDemo {
    public static void main(String[] args) {
        Dog rex = new Dog();
        rex.name = "Rex";
        rex.age = 3;
        rex.breed = "Labrador";
        System.out.println(rex.describe());
        rex.introduce();
    }
}

class Dog {
    String name;
    int age;
    String breed;

    String describe() {
        return name + " is a " + age + "-year-old " + breed + ".";
    }

    void introduce() {
        System.out.println("Woof! I am " + name + ".");
    }
}`,
        explanation: "new Dog() builds the object, rex stores its reference, and field assignments plus method calls all go through rex."
      },
      support: {
        simpler: "One object, three field assignments, two calls — in that order.",
        example: `Dog bella = new Dog();
bella.name = "Bella";
System.out.println(bella.describe());`,
        steps: "1. Write Dog rex = new Dog();\n2. Assign rex.name, rex.age and rex.breed.\n3. Print rex.describe(), then call rex.introduce()."
      },
      check: {
        exactOutput: "Rex is a 3-year-old Labrador.\nWoof! I am Rex.",
        sourceRequires: [
          { pattern: /new\s+Dog\s*\(\s*\)/, message: "Create the object with new Dog()." },
          { pattern: /rex\.name\s*=/, message: "Set the name through the rex reference." },
          { pattern: /\.describe\(\)/, message: "Call describe() on the object to print its state." }
        ],
        sourceForbids: [],
        failure: "The output should be the describe line for Rex, then the Woof line — exactly two lines."
      },
      explanation: "State lives in the object's fields, behaviour in its methods; the reference variable is how main reaches both."
    }),
    code("independent-two-dogs", "Independent practice: Bella and Milo", {
      prompt: "Create two dogs: Bella, age 2, breed Poodle, and Milo, age 5, breed Beagle. Print each describe() line, then print Dogs: 2.",
      instructions: [
        "Create each dog with its own new Dog() and its own reference variable.",
        "Set all three fields on each object before printing its describe() line.",
        "Count the dogs in a variable and print Dogs: followed by the count."
      ],
      starterCode: `public class DogsDemo {
    public static void main(String[] args) {
        // TODO: create Bella (2, Poodle) and Milo (5, Beagle),
        //       print both describe() lines, then print Dogs: 2.
    }
}

class Dog {
    String name;
    int age;
    String breed;

    String describe() {
        return name + " is a " + age + "-year-old " + breed + ".";
    }

    void introduce() {
        System.out.println("Woof! I am " + name + ".");
    }
}`,
      expectedOutput: "Bella is a 2-year-old Poodle.\nMilo is a 5-year-old Beagle.\nDogs: 2",
      expectedBehaviour: "Each dog's line uses its own field values; a third line reports the count.",
      hints: [
        "Two objects need two statements: Dog bella = new Dog(); and Dog milo = new Dog();",
        "Assign bella.breed = \"Poodle\"; and milo.breed = \"Beagle\"; — each reference reaches its own object.",
        "int dogs = 2; then System.out.println(\"Dogs: \" + dogs);"
      ],
      solution: {
        code: `public class DogsDemo {
    public static void main(String[] args) {
        Dog bella = new Dog();
        bella.name = "Bella";
        bella.age = 2;
        bella.breed = "Poodle";

        Dog milo = new Dog();
        milo.name = "Milo";
        milo.age = 5;
        milo.breed = "Beagle";

        System.out.println(bella.describe());
        System.out.println(milo.describe());

        int dogs = 2;
        System.out.println("Dogs: " + dogs);
    }
}

class Dog {
    String name;
    int age;
    String breed;

    String describe() {
        return name + " is a " + age + "-year-old " + breed + ".";
    }

    void introduce() {
        System.out.println("Woof! I am " + name + ".");
    }
}`,
        explanation: "Each new Dog() allocates fresh fields, so Bella and Milo keep separate names, ages and breeds."
      },
      support: {
        simpler: "Repeat the guided pattern twice — once per dog — then add the count line.",
        example: `Dog milo = new Dog();
milo.name = "Milo";
System.out.println(milo.describe());`,
        steps: "1. Create bella and fill her fields.\n2. Create milo and fill his fields.\n3. Print both describe() lines, then Dogs: 2."
      },
      check: {
        exactOutput: "Bella is a 2-year-old Poodle.\nMilo is a 5-year-old Beagle.\nDogs: 2",
        sourceRequires: [
          { pattern: /new\s+Dog\s*\(\s*\)/, message: "Create each dog with new Dog()." },
          { pattern: /Bella/, message: "Give the first dog the name Bella." },
          { pattern: /Milo/, message: "Give the second dog the name Milo." },
          { pattern: /Dogs: /, message: "Print the Dogs: count line exactly." }
        ],
        sourceForbids: [],
        failure: "Three lines are expected: Bella's line, Milo's line, then Dogs: 2."
      },
      explanation: "Independent state per object is what makes Bella's and Milo's lines differ even though they share one class."
    }),
    debug("debug-print-before-set", "Debug: printed before the fields were set", {
      prompt: "This program should print Rex is a 3-year-old Labrador. but instead prints null and 0 values. Find the bug and fix it without changing the Dog class.",
      instructions: [
        "Run the starter mentally: what are rex.name and rex.age at the moment describe() is called?",
        "The object exists — the ordering of the statements is the bug.",
        "Move the printing after all three field assignments, then run."
      ],
      starterCode: `public class DogsDemo {
    public static void main(String[] args) {
        Dog rex = new Dog();
        System.out.println(rex.describe());
        rex.name = "Rex";
        rex.age = 3;
        rex.breed = "Labrador";
    }
}

class Dog {
    String name;
    int age;
    String breed;

    String describe() {
        return name + " is a " + age + "-year-old " + breed + ".";
    }

    void introduce() {
        System.out.println("Woof! I am " + name + ".");
    }
}`,
      expectedOutput: "Rex is a 3-year-old Labrador.",
      expectedBehaviour: "The describe line shows the assigned values once printing happens after assignment.",
      hints: [
        "Java runs statements top to bottom: describe() runs while the fields still hold their defaults.",
        "Defaults are null for String and 0 for int, which is exactly the wrong output you see.",
        "Assignment first, printing second — move the println below the three assignments."
      ],
      solution: {
        code: `public class DogsDemo {
    public static void main(String[] args) {
        Dog rex = new Dog();
        rex.name = "Rex";
        rex.age = 3;
        rex.breed = "Labrador";
        System.out.println(rex.describe());
    }
}

class Dog {
    String name;
    int age;
    String breed;

    String describe() {
        return name + " is a " + age + "-year-old " + breed + ".";
    }

    void introduce() {
        System.out.println("Woof! I am " + name + ".");
    }
}`,
        explanation: "The bug was ordering, not the class: describe() read the fields before the assignments filled them, so it reported the defaults null and 0."
      },
      support: {
        simpler: "An object's fields start as defaults; read them only after you have assigned the real values.",
        steps: "1. Note what describe() prints from default fields.\n2. Move the println after the three assignments.\n3. Run and compare with the expected line."
      },
      check: {
        exactOutput: "Rex is a 3-year-old Labrador.",
        sourceRequires: [
          { pattern: /rex\.name\s*=\s*"Rex"/, message: "Assign Rex's name before printing." },
          { pattern: /rex\.describe\(\)/, message: "Print through rex.describe() after the fields are set." }
        ],
        sourceForbids: [],
        failure: "The single line should read Rex is a 3-year-old Labrador. — print only after assigning."
      },
      explanation: "Objects start with default field values; statements that read state must come after the statements that set it."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Declaring a reference but forgetting \`new\`: \`Dog rex;\` followed by \`rex.name = "Rex";\` throws a NullPointerException because \`rex\` points at nothing yet.
- Using the class name instead of the object: \`Dog.name\` does not exist — fields belong to objects, reached through a reference like \`rex.name\`.
- Expecting one object's field change to affect another: each \`new Dog()\` has its own fields.
- Printing before assigning: unset fields read as \`null\` / \`0\`, so set state first, then read it.

**Summary**

- A class bundles state (fields) with behaviour (methods); it is a blueprint, not a thing.
- \`new Dog()\` builds an object; a reference variable such as \`Dog rex\` stores where it lives.
- The dot operator reads fields and calls methods on the object a reference points at.
- Every object has independent field values; two references can also point at the same object.
`),
    choice("review", "Lesson review", {
      prompt: "Which line correctly creates a Dog object and stores its reference?",
      options: [
        { value: "newdog", label: "Dog rex = new Dog();", feedback: "Correct. new Dog() builds the object and rex stores the reference to it." },
        { value: "call", label: "Dog rex = Dog();", feedback: "A class name is not a method you can call like that. Creating an object needs the new keyword." },
        { value: "declare", label: "Dog rex;", feedback: "That only declares the reference. rex points at nothing until new Dog() creates an object." },
        { value: "assignclass", label: "Dog.name = new Dog();", feedback: "Fields belong to objects, not to the class. You assign through a reference such as rex.name." }
      ],
      correct: "newdog",
      explanation: "new builds the object from the class blueprint, and the reference variable rex is how the program reaches that object's fields and methods."
    })
  ],
  commonMistakes: [
    { mistake: "Forgetting new, then using the reference (NullPointerException)", fix: "Always create the object: Dog rex = new Dog(); before rex.name or rex.describe() is used." },
    { mistake: "Reaching for Dog.name instead of rex.name", fix: "Fields live on objects. Use a reference variable: rex.name." },
    { mistake: "Printing describe() before assigning the fields", fix: "Assign name, age and breed first; unset fields read as null and 0." },
    { mistake: "Assuming two Dog objects share field values", fix: "Each new Dog() gets its own fields — set them per object through its own reference." }
  ],
  summary: [
    "A class is a blueprint: fields hold state, methods hold behaviour.",
    "new ClassName() creates an object; a reference variable stores where it is.",
    "Use the dot operator through a reference to read fields and call methods.",
    "Each object has independent state, and unset fields start as null or 0."
  ]
};