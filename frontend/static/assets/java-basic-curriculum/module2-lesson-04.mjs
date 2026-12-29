// Java Basic - Module 2, Lesson 4: Inheritance Basics
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Inheritance Basics",
  minutes: 25,
  objectives: [
    "Declare a subclass with extends that inherits fields and methods.",
    "Call super(...) as the first constructor statement to initialise inherited state.",
    "Override a parent method with the same signature and @Override.",
    "Diagnose an override that never runs because its name is misspelled."
  ],
  prerequisites: [
    "Java Basic Module 2 Lessons 1-3: Classes and Objects, Constructors and this, Encapsulation."
  ],
  steps: [
    read("hook", "A Dog is an Animal, so say so once", `
Dog and Cat both have a name and can describe themselves. Writing that twice is duplication begging to drift apart. **Inheritance** lets a subclass say: I am a kind of the parent, reuse its state and behaviour, add my own.

\`\`\`java
class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }

    String describe() {
        return name + " makes a sound.";
    }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);
    }
}
\`\`\`

\`class Dog extends Animal\` makes Dog a subclass: it inherits \`name\` and \`describe()\` for free. An Animal is the parent (superclass); a Dog *is an* Animal — that is-a relationship is what \`extends\` claims, and it should only be used when it is true.
`),
    read("pattern", "super(...) runs first, @Override replaces the behaviour", `
Two mechanisms carry this lesson:

- **\`super(name)\`** — the first statement of the child constructor. It calls the parent constructor so inherited fields are initialised before the child adds its own. Java *requires* it first; skip guiding it and \`javac\` complains that the parent has no no-argument constructor to fall back on.
- **Overriding** — the child declares a method with the *same signature* as a parent method. Calls on a Dog then run the Dog version; the parent version is replaced for Dog objects. Mark it \`@Override\` and the compiler double-checks the signature — a typo like \`describeee\` becomes a compile error instead of silently doing nothing.

\`\`\`java
class Dog extends Animal {
    Dog(String name) {
        super(name);
    }

    @Override
    String describe() {
        return name + " barks: Woof!";
    }
}
\`\`\`

Inherited members are reached through \`this\` (or bare names) exactly as if declared in the child. Members the child does not override are simply inherited unchanged — \`Cat\` below can reuse \`name\` while replacing only \`describe()\`.
`),
    read("apply", "Inherit what fits, override what differs", `
The design habit: put in the parent what *all* children share (here: \`name\`, set via \`super(name)\`, and a default \`describe()\`), and override in each child only the part that differs (a dog's bark line, a cat's meow line).

\`\`\`java
Dog rex = new Dog("Rex");
System.out.println(rex.describe());  // Rex barks: Woof!
\`\`\`

\`rex\` is a Dog, so \`describe()\` is Dog's override; the \`name\` inside it is the inherited field \`super(name)\` filled in. Next lesson builds on this: a reference typed as the parent can hold a Dog or a Cat, and the child's override still runs — that is polymorphism.
`),
    code("guided-override-dog", "Guided practice: Dog overrides describe()", {
      prompt: "Dog already extends Animal and calls super(name). Add an overriding describe() in Dog so new Dog(\"Rex\").describe() prints Rex barks: Woof!",
      instructions: [
        "Animal, its name field, its describe() and Dog's constructor are given — only the override is missing.",
        "In Dog, add @Override String describe() returning name + \" barks: Woof!\";",
        "Keep main unchanged: it creates Rex and prints describe()."
      ],
      starterCode: `public class AnimalsDemo {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        System.out.println(rex.describe());
    }
}

class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }

    String describe() {
        return name + " makes a sound.";
    }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);
    }

    // TODO: override describe() to return name + " barks: Woof!"
}`,
      expectedOutput: "Rex barks: Woof!",
      expectedBehaviour: "The Dog override replaces Animal's generic line for Dog objects.",
      hints: [
        "@Override String describe() — same signature as Animal's method, plus the annotation.",
        "name is inherited, so the override can use it directly without declaring it again.",
        "return name + \" barks: Woof!\"; builds Rex's line — no printing inside describe()."
      ],
      solution: {
        code: `public class AnimalsDemo {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        System.out.println(rex.describe());
    }
}

class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }

    String describe() {
        return name + " makes a sound.";
    }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);
    }

    @Override
    String describe() {
        return name + " barks: Woof!";
    }
}`,
        explanation: "Dog's describe() has the same signature as Animal's, so calls on a Dog run this version; name is the inherited field super(name) initialised."
      },
      support: {
        simpler: "Copy Animal's describe() header, add @Override, change the returned words.",
        example: `@Override
String describe() {
    return name + " barks: Woof!";
}`,
        steps: "1. Add @Override describe() inside Dog.\n2. Return name + \" barks: Woof!\";\n3. Run: Rex barks: Woof!"
      },
      check: {
        exactOutput: "Rex barks: Woof!",
        sourceRequires: [
          { pattern: /class\s+Dog\s+extends\s+Animal/, message: "Dog must extend Animal." },
          { pattern: /super\s*\(\s*name\s*\)/, message: "Dog's constructor must call super(name) first." },
          { pattern: /@Override[\s\S]*?String\s+describe\s*\(\s*\)/, message: "Override describe() with the @Override annotation." }
        ],
        sourceForbids: [],
        failure: "Dog's describe() must override Animal's so Rex prints Rex barks: Woof!."
      },
      explanation: "Inheritance supplies the shared state (name, via super(name)); overriding customises only the behaviour that differs."
    }),
    code("independent-cat", "Independent practice: Cat meows", {
      prompt: "Add a Cat subclass of Animal that overrides describe() to meow, then in main create Cat(\"Mia\"), print describe(), and print Name: followed by the inherited name field.",
      instructions: [
        "Animal and Dog are complete — leave them unchanged.",
        "Complete the Cat stub: it already extends Animal and calls super(name); add the describe() override.",
        "In main, create Mia, print her describe() line, then print Name: Mia using the inherited name field."
      ],
      starterCode: `public class AnimalsDemo {
    public static void main(String[] args) {
        // TODO: create Cat mia = new Cat("Mia");
        //       print mia.describe(), then "Name: " + mia.name.
    }
}

class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }

    String describe() {
        return name + " makes a sound.";
    }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);
    }

    @Override
    String describe() {
        return name + " barks: Woof!";
    }
}

class Cat extends Animal {
    Cat(String name) {
        super(name);
    }

    // TODO: override describe() to return name + " meows: Meow!"
}`,
      expectedOutput: "Mia meows: Meow!\nName: Mia",
      expectedBehaviour: "Cat's override supplies the meow line; the inherited name field reads Mia.",
      hints: [
        "Cat(String name) { super(name); } is given — the inherited name is already Mia.",
        "@Override String describe() { return name + \" meows: Meow!\"; } mirrors Dog's override.",
        "mia.name works because name is inherited from Animal, even though Cat never declares it."
      ],
      solution: {
        code: `public class AnimalsDemo {
    public static void main(String[] args) {
        Cat mia = new Cat("Mia");
        System.out.println(mia.describe());
        System.out.println("Name: " + mia.name);
    }
}

class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }

    String describe() {
        return name + " makes a sound.";
    }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);
    }

    @Override
    String describe() {
        return name + " barks: Woof!";
    }
}

class Cat extends Animal {
    Cat(String name) {
        super(name);
    }

    @Override
    String describe() {
        return name + " meows: Meow!";
    }
}`,
        explanation: "Cat inherits name (filled by super(name)) and overrides only describe(); main reads the inherited field directly through mia."
      },
      support: {
        simpler: "Mirror Dog exactly: same constructor pattern, same override shape, different words.",
        example: `@Override
String describe() {
    return name + " meows: Meow!";
}`,
        steps: "1. Add the describe() override inside Cat.\n2. Create Mia in main.\n3. Print mia.describe() and \"Name: \" + mia.name."
      },
      check: {
        exactOutput: "Mia meows: Meow!\nName: Mia",
        sourceRequires: [
          { pattern: /class\s+Cat\s+extends\s+Animal/, message: "Cat must extend Animal." },
          { pattern: /@Override[\s\S]*?describe\s*\(\s*\)/, message: "Cat must override describe()." },
          { pattern: /meows: Meow!/, message: "Cat's line must say meows: Meow!." },
          { pattern: /new\s+Cat\s*\(\s*"Mia"\s*\)/, message: "Create Mia with new Cat(\"Mia\")." }
        ],
        sourceForbids: [],
        failure: "The output should be Mia's meow line, then Name: Mia."
      },
      explanation: "Each subclass inherits the shared name state and overrides only its own describe() behaviour."
    }),
    debug("debug-describeee", "Debug: describeee never overrides anything", {
      prompt: "Dog should print Rex barks: Woof! but prints the generic Rex makes a sound. The Dog method looks right — find why it never runs and fix it.",
      instructions: [
        "Compare Dog's method header character by character with Animal's describe().",
        "Count the letters: something is one character too long.",
        "Rename the method to match (and keep/add @Override, which would have caught this), then run."
      ],
      starterCode: `public class AnimalsDemo {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        System.out.println(rex.describe());
    }
}

class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }

    String describe() {
        return name + " makes a sound.";
    }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);
    }

    String describeee() {
        return name + " barks: Woof!";
    }
}`,
      expectedOutput: "Rex barks: Woof!",
      expectedBehaviour: "With the name corrected (and @Override guarding it), rex.describe() runs Dog's version.",
      hints: [
        "describeee has three e's — it is a brand-new method, not an override of describe().",
        "rex.describe() still finds Animal's describe(), because Dog never replaced it.",
        "@Override String describe() both fixes the name and lets javac police it forever after."
      ],
      solution: {
        code: `public class AnimalsDemo {
    public static void main(String[] args) {
        Dog rex = new Dog("Rex");
        System.out.println(rex.describe());
    }
}

class Animal {
    String name;

    Animal(String name) {
        this.name = name;
    }

    String describe() {
        return name + " makes a sound.";
    }
}

class Dog extends Animal {
    Dog(String name) {
        super(name);
    }

    @Override
    String describe() {
        return name + " barks: Woof!";
    }
}`,
        explanation: "describeee() was a new overload-free method that matched nothing, so the inherited describe() ran. Renaming it to describe() (with @Override) makes it a true override."
      },
      support: {
        simpler: "An override must match the parent signature exactly — name, parameters and all.",
        steps: "1. Compare describeee with describe letter by letter.\n2. Rename it to describe and add @Override.\n3. Run: Rex barks: Woof!"
      },
      check: {
        exactOutput: "Rex barks: Woof!",
        sourceRequires: [
          { pattern: /@Override[\s\S]*?String\s+describe\s*\(\s*\)/, message: "Dog must truly override describe(), guarded by @Override." }
        ],
        sourceForbids: [
          { pattern: /describeee/, message: "Remove the misspelled describeee method." }
        ],
        failure: "rex.describe() must run Dog's override and print Rex barks: Woof!."
      },
      explanation: "Without @Override a typo silently creates a different method; with it, javac rejects any method that fails to override."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Misspelling the overridden method (the \`describeee\` bug) — without \`@Override\` it compiles and silently does nothing; with \`@Override\` javac catches it.
- Forgetting \`super(name)\`, or putting a statement before it — the child constructor must call the parent constructor first, and Animal has no no-argument constructor to fall back on.
- Redeclaring the inherited field in the child (\`String name;\` again in Dog) — you now have two \`name\` slots and confusing reads; inherit it instead.
- Using inheritance for "shares some code" when there is no is-a relationship — \`extends\` claims Dog *is an* Animal.

**Summary**

- \`extends\` gives a subclass its parent's fields and methods unchanged.
- \`super(args)\` as the first constructor statement initialises inherited state.
- Overriding replaces a parent method for child objects; \`@Override\` guards the signature.
- Inherit what all children share; override only what differs.
`),
    choice("review", "Lesson review", {
      prompt: "Animal only has Animal(String name). What must Dog's constructor contain?",
      options: [
        { value: "superfirst", label: "super(name); as its first statement", feedback: "Correct. The parent constructor initialises the inherited name field, and it must be called first." },
        { value: "thisname", label: "this.name = name; only", feedback: "That works only if Dog declares its own name field. The inherited field is set by super(name) — redeclaring it creates a second slot." },
        { value: "nothing", label: "Nothing — the parent constructor runs automatically with no arguments", feedback: "Automatic super() needs a no-argument Animal constructor, which does not exist here. javac would reject Dog." },
        { value: "superlast", label: "super(name); after other statements", feedback: "Java requires the super(...) call to be the first statement of the child constructor." }
      ],
      correct: "superfirst",
      explanation: "super(name) must be the first statement: it runs the Animal constructor to fill the inherited name field before Dog's own initialisation."
    })
  ],
  commonMistakes: [
    { mistake: "Misspelled override (describeee) that silently never runs", fix: "Match the parent signature exactly and mark it @Override so javac checks it." },
    { mistake: "Missing or not-first super(...) in the child constructor", fix: "Call super(name); first — Animal has no no-argument constructor." },
    { mistake: "Redeclaring an inherited field in the subclass", fix: "Inherit name from Animal; do not declare String name; again in Dog." },
    { mistake: "extends used without a true is-a relationship", fix: "Only extend when the child really is a kind of the parent." }
  ],
  summary: [
    "extends inherits the parent's fields and methods into the subclass.",
    "super(...) first in the child constructor initialises inherited state.",
    "@Override replaces a parent method for child objects and guards its signature.",
    "Inherit shared state once; override only what differs per subclass."
  ]
};