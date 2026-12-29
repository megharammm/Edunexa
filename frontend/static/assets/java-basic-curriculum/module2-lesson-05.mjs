// Java Basic - Module 2, Lesson 5: Polymorphism Intro
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 5,
  title: "Polymorphism Intro",
  minutes: 25,
  objectives: [
    "Store a subclass object in a parent-type reference: Shape s = new Rectangle(...).",
    "Predict which override runs from the runtime type, not the reference type.",
    "Explain that a parent reference can only call methods the parent declares.",
    "Diagnose an overload mistaken for an override in a subclass."
  ],
  prerequisites: [
    "Java Basic Module 2 Lessons 1-4: Classes and Objects, Constructors and this, Encapsulation, Inheritance Basics."
  ],
  steps: [
    read("hook", "One reference type, many runtime types", `
Last lesson, \`Dog rex = new Dog("Rex")\` and \`rex.describe()\` ran Dog's override. Now widen the idea: because a Dog *is an* Animal, a Dog can be stored in a variable declared as the parent:

\`\`\`java
Shape shape = new Rectangle(3, 4);
System.out.println(shape.describe());  // Rectangle area: 12
\`\`\`

The variable's declared type is \`Shape\`, but the object it points at is a \`Rectangle\` — its **runtime type**. When \`shape.describe()\` runs, Java dispatches to the override in the object's actual class, Rectangle. Same call text, different behaviour depending on which object sits behind the reference. That is **polymorphism**: one reference type, many runtime types.

The compiler only sees the declared type. \`Shape\` declares \`describe()\` and \`area()\`, so both calls compile — they just execute in whichever class the object really is.
`),
    read("pattern", "Runtime dispatch needs an exact signature", `
Dispatch chooses by **runtime type + signature**. The override must match the parent method exactly — same name, same parameters. Change the parameters and you have not overridden; you have *overloaded*, a completely different method the parent reference cannot even see:

\`\`\`java
class Shape {
    int area() { return 0; }
    String describe() { return name() + " area: " + area(); }
    String name() { return "Shape"; }
}

class Rectangle extends Shape {
    @Override
    int area() { return width * height; }   // overrides Shape.area()
}
\`\`\`

So \`shape.area()\` on a Rectangle object runs Rectangle's \`area()\` even though \`shape\` is declared \`Shape\`. And \`describe()\` — inherited, not overridden in Rectangle — calls \`area()\` on \`this\`, so it picks up Rectangle's version too. Polymorphism composes: an inherited method calling an overridden method still lands in the subclass.

The limit to respect: through a \`Shape\` reference you can only call methods \`Shape\` declares. A Rectangle-only method is invisible until the reference type allows it.
`),
    read("apply", "Program to the parent type", `
Polymorphism pays off when call sites stop caring about concrete classes:

\`\`\`java
Shape first = new Rectangle(2, 5);
Shape second = new Square(3);
System.out.println(first.describe());   // Rectangle area: 10
System.out.println(second.describe());  // Square area: 9
\`\`\`

Add a new shape class tomorrow and these lines do not change — new runtime types plug into the same parent-typed variables. That is the habit to build now: declare variables by the most general type whose behaviour you rely on (\`Shape\`), create objects of the specific type you need (\`Rectangle\`, \`Square\`), and let dispatch route each call.

Verify by reading calls twice: once for the declared type (what compiles) and once for the runtime type (what runs).
`),
    code("guided-polymorphic-rectangle", "Guided practice: a Shape that is really a Rectangle", {
      prompt: "Complete Rectangle.area() so that Shape shape = new Rectangle(3, 4); print shape.describe() as Rectangle area: 12.",
      instructions: [
        "Shape declares name(), area() and describe(); Rectangle's name() override is given.",
        "Add the missing @Override int area() in Rectangle returning width * height.",
        "Keep main unchanged: shape is declared as Shape but holds a Rectangle."
      ],
      starterCode: `public class ShapesDemo {
    public static void main(String[] args) {
        Shape shape = new Rectangle(3, 4);
        System.out.println(shape.describe());
    }
}

class Shape {
    String name() {
        return "Shape";
    }

    int area() {
        return 0;
    }

    String describe() {
        return name() + " area: " + area();
    }
}

class Rectangle extends Shape {
    private int width;
    private int height;

    Rectangle(int width, int height) {
        this.width = width;
        this.height = height;
    }

    @Override
    String name() {
        return "Rectangle";
    }

    // TODO: override area() to return width * height.
}`,
      expectedOutput: "Rectangle area: 12",
      expectedBehaviour: "The Shape reference holds a Rectangle, so describe() dispatches area() to Rectangle's override.",
      hints: [
        "@Override int area() { return width * height; } — the signature must match Shape.area() exactly.",
        "describe() is inherited, but it calls this.area(), and the runtime type is Rectangle.",
        "3 * 4 is 12 — that number proves the Rectangle override ran, not Shape's 0."
      ],
      solution: {
        code: `public class ShapesDemo {
    public static void main(String[] args) {
        Shape shape = new Rectangle(3, 4);
        System.out.println(shape.describe());
    }
}

class Shape {
    String name() {
        return "Shape";
    }

    int area() {
        return 0;
    }

    String describe() {
        return name() + " area: " + area();
    }
}

class Rectangle extends Shape {
    private int width;
    private int height;

    Rectangle(int width, int height) {
        this.width = width;
        this.height = height;
    }

    @Override
    String name() {
        return "Rectangle";
    }

    @Override
    int area() {
        return width * height;
    }
}`,
        explanation: "shape is declared Shape, but the object is a Rectangle, so describe() dispatches area() (and name()) to Rectangle's overrides at runtime."
      },
      support: {
        simpler: "The declared type decides what compiles; the runtime type decides what runs.",
        example: `Shape shape = new Rectangle(3, 4);
shape.area();   // Rectangle's 12, not Shape's 0`,
        steps: "1. Add @Override int area() returning width * height.\n2. Run: Rectangle area: 12."
      },
      check: {
        exactOutput: "Rectangle area: 12",
        sourceRequires: [
          { pattern: /Shape\s+\w+\s*=\s*new\s+Rectangle\s*\(/, message: "Declare the variable as Shape holding a new Rectangle." },
          { pattern: /@Override[\s\S]*?int\s+area\s*\(\s*\)/, message: "Override area() in Rectangle with @Override." },
          { pattern: /width\s*\*\s*height/, message: "Compute the rectangle area as width * height." }
        ],
        sourceForbids: [],
        failure: "A Shape holding a Rectangle(3, 4) must describe as Rectangle area: 12."
      },
      explanation: "Polymorphism in one line: Shape shape = new Rectangle(...) — parent reference, child object, child behaviour."
    }),
    code("independent-two-shapes", "Independent practice: Rectangle and Square through Shape", {
      prompt: "Complete Square.area(), then declare Shape first = new Rectangle(2, 5) and Shape second = new Square(3), and print both describe() lines.",
      instructions: [
        "Rectangle is complete; Square's constructor and name() override are given — finish Square.area().",
        "Declare both variables as Shape, one holding a Rectangle and one holding a Square.",
        "Print first.describe() then second.describe() — the same call text, two runtime types."
      ],
      starterCode: `public class ShapesDemo {
    public static void main(String[] args) {
        // TODO: Shape first = new Rectangle(2, 5);
        //       Shape second = new Square(3);
        //       print both describe() lines.
    }
}

class Shape {
    String name() {
        return "Shape";
    }

    int area() {
        return 0;
    }

    String describe() {
        return name() + " area: " + area();
    }
}

class Rectangle extends Shape {
    private int width;
    private int height;

    Rectangle(int width, int height) {
        this.width = width;
        this.height = height;
    }

    @Override
    String name() {
        return "Rectangle";
    }

    @Override
    int area() {
        return width * height;
    }
}

class Square extends Shape {
    private int side;

    Square(int side) {
        this.side = side;
    }

    @Override
    String name() {
        return "Square";
    }

    // TODO: override area() to return side * side.
}`,
      expectedOutput: "Rectangle area: 10\nSquare area: 9",
      expectedBehaviour: "Identical describe() calls dispatch to Rectangle's and Square's overrides respectively.",
      hints: [
        "@Override int area() { return side * side; } inside Square.",
        "Shape first = new Rectangle(2, 5); gives 2 * 5 = 10 through dispatch.",
        "Shape second = new Square(3); gives 3 * 3 = 9 — neither call site mentions the concrete class after creation."
      ],
      solution: {
        code: `public class ShapesDemo {
    public static void main(String[] args) {
        Shape first = new Rectangle(2, 5);
        Shape second = new Square(3);
        System.out.println(first.describe());
        System.out.println(second.describe());
    }
}

class Shape {
    String name() {
        return "Shape";
    }

    int area() {
        return 0;
    }

    String describe() {
        return name() + " area: " + area();
    }
}

class Rectangle extends Shape {
    private int width;
    private int height;

    Rectangle(int width, int height) {
        this.width = width;
        this.height = height;
    }

    @Override
    String name() {
        return "Rectangle";
    }

    @Override
    int area() {
        return width * height;
    }
}

class Square extends Shape {
    private int side;

    Square(int side) {
        this.side = side;
    }

    @Override
    String name() {
        return "Square";
    }

    @Override
    int area() {
        return side * side;
    }
}`,
        explanation: "Both variables are typed Shape, so the same describe() call runs each object's own overrides — Rectangle first, Square second."
      },
      support: {
        simpler: "Two Shape variables, two different objects, one call shape: describe() twice.",
        example: `Shape second = new Square(3);
System.out.println(second.describe());   // Square area: 9`,
        steps: "1. Add Square's @Override area() returning side * side.\n2. Declare first and second as Shape.\n3. Print both describe() lines."
      },
      check: {
        exactOutput: "Rectangle area: 10\nSquare area: 9",
        sourceRequires: [
          { pattern: /Shape\s+\w+\s*=\s*new\s+Rectangle\s*\(\s*2\s*,\s*5\s*\)/, message: "Hold the Rectangle in a Shape variable." },
          { pattern: /Shape\s+\w+\s*=\s*new\s+Square\s*\(\s*3\s*\)/, message: "Hold the Square in a Shape variable." },
          { pattern: /side\s*\*\s*side/, message: "Compute the square area as side * side." }
        ],
        sourceForbids: [],
        failure: "The output should be Rectangle area: 10 then Square area: 9, both through Shape references."
      },
      explanation: "One reference type, two runtime types, two behaviours — the call sites never needed to know which was which."
    }),
    debug("debug-overload-not-override", "Debug: area(int) is an overload, not an override", {
      prompt: "Shape shape = new Rectangle(3, 4) should print Rectangle area: 12 but prints Rectangle area: 0. Rectangle's area method looks plausible — find why dispatch misses it and fix it.",
      instructions: [
        "Compare Rectangle's area header with Shape's area() header, character by character.",
        "Dispatch matches the runtime class's override of the *called* signature: shape.area() has no arguments.",
        "Change Rectangle's method so it truly overrides area(), then run."
      ],
      starterCode: `public class ShapesDemo {
    public static void main(String[] args) {
        Shape shape = new Rectangle(3, 4);
        System.out.println(shape.describe());
    }
}

class Shape {
    String name() {
        return "Shape";
    }

    int area() {
        return 0;
    }

    String describe() {
        return name() + " area: " + area();
    }
}

class Rectangle extends Shape {
    private int width;
    private int height;

    Rectangle(int width, int height) {
        this.width = width;
        this.height = height;
    }

    @Override
    String name() {
        return "Rectangle";
    }

    int area(int scale) {
        return width * height * scale;
    }
}`,
      expectedOutput: "Rectangle area: 12",
      expectedBehaviour: "area() with no parameters overrides Shape.area(), so the Shape reference dispatches to Rectangle.",
      hints: [
        "Shape declares area() — zero parameters. Rectangle declares area(int) — a different signature entirely.",
        "area(int) is an overload: a new method, invisible to a Shape-typed call, so Shape.area() returning 0 runs.",
        "@Override int area() { return width * height; } replaces the overload with a true override."
      ],
      solution: {
        code: `public class ShapesDemo {
    public static void main(String[] args) {
        Shape shape = new Rectangle(3, 4);
        System.out.println(shape.describe());
    }
}

class Shape {
    String name() {
        return "Shape";
    }

    int area() {
        return 0;
    }

    String describe() {
        return name() + " area: " + area();
    }
}

class Rectangle extends Shape {
    private int width;
    private int height;

    Rectangle(int width, int height) {
        this.width = width;
        this.height = height;
    }

    @Override
    String name() {
        return "Rectangle";
    }

    @Override
    int area() {
        return width * height;
    }
}`,
        explanation: "area(int scale) overloaded rather than overrode, so shape.area() — the no-argument call — dispatched to Shape's area() returning 0. Matching the signature exactly makes it the runtime override."
      },
      support: {
        simpler: "Override = same name AND same parameters. One extra parameter quietly breaks it.",
        steps: "1. Spot the extra int parameter in Rectangle's area.\n2. Remove it and add @Override.\n3. Run: Rectangle area: 12."
      },
      check: {
        exactOutput: "Rectangle area: 12",
        sourceRequires: [
          { pattern: /@Override[\s\S]*?int\s+area\s*\(\s*\)/, message: "Rectangle must override the no-argument area() with @Override." }
        ],
        sourceForbids: [
          { pattern: /area\s*\(\s*int/, message: "Remove the area(int) overload that masquerades as an override." }
        ],
        failure: "shape.describe() must dispatch to Rectangle.area() and print Rectangle area: 12."
      },
      explanation: "@Override would have rejected area(int) at compile time — the annotation is the seatbelt for exactly this bug."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Expecting the declared type to choose the method: \`Shape shape = new Rectangle(...)\` runs Rectangle's overrides, because dispatch uses the runtime type.
- Overloading instead of overriding (extra parameter, different name) — the parent call still runs the parent method. \`@Override\` catches this at compile time.
- Calling a subclass-only method through a parent reference — the compiler only allows what \`Shape\` declares.
- Declaring variables with the concrete type (\`Rectangle r = ...\`) everywhere and losing the benefit: new runtime types then force call-site changes.

**Summary**

- A parent reference can hold any subclass object: one reference type, many runtime types.
- Method calls dispatch on the runtime type, provided the signature matches exactly.
- Inherited methods that call overridden methods still dispatch polymorphically.
- Program to the parent type; create objects of the specific type you need.
`),
    choice("review", "Lesson review", {
      prompt: "Shape shape = new Rectangle(3, 4); What does shape.area() run?",
      options: [
        { value: "rectangle", label: "Rectangle's area() override, returning 12", feedback: "Correct. Dispatch uses the runtime type — the object is a Rectangle, so its override runs." },
        { value: "shape", label: "Shape's area(), returning 0, because shape is declared Shape", feedback: "The declared type controls what compiles, not what runs. Runtime dispatch picks Rectangle's override." },
        { value: "compile", label: "Nothing — it is a compile error", feedback: "Shape declares area(), so the call compiles fine; polymorphism decides the target at runtime." },
        { value: "both", label: "Both methods run in sequence", feedback: "Exactly one implementation runs per call: the override in the object's runtime class." }
      ],
      correct: "rectangle",
      explanation: "The reference type (Shape) governs compilation; the runtime type (Rectangle) governs which override executes."
    })
  ],
  commonMistakes: [
    { mistake: "Believing the declared type picks the method", fix: "Dispatch follows the runtime type: Shape s = new Rectangle(...) calls Rectangle's overrides." },
    { mistake: "Overload mistaken for an override (area(int) vs area())", fix: "Match the parent signature exactly and mark it @Override." },
    { mistake: "Calling subclass-only methods through a parent reference", fix: "Through Shape you may only call Shape-declared methods; declare the reference by the type you need." },
    { mistake: "Concrete-typed variables everywhere", fix: "Declare by the parent type you rely on (Shape) and plug in specific runtime types." }
  ],
  summary: [
    "Shape s = new Rectangle(...) gives one reference type with many runtime types.",
    "Calls dispatch on the runtime type when the signature matches exactly.",
    "A parent reference may only call parent-declared methods.",
    "Overloads are not overrides — @Override proves the match to javac."
  ]
};