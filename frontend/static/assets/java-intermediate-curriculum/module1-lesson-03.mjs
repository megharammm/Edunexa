// Java Intermediate - Module 1, Lesson 3: Encapsulation and Invariants
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Encapsulation and Invariants",
  minutes: 25,
  objectives: [
    "Hide fields with private and expose behaviour through methods.",
    "Define an invariant and enforce it in one place.",
    "Write a validating setter that rejects bad state.",
    "Diagnose a field that bypassed encapsulation from its symptom."
  ],
  prerequisites: [
    "Java Intermediate Module 1 Lessons 1-2: methods, overloading and constructors.",
    "Java Basic: classes and objects."
  ],
  steps: [
    read("hook", "An invariant is a promise", `
An **invariant** is a condition that must hold for every object of a class, at every moment anyone can observe it: "a Password is never empty", "an Account's balance is never negative", "a Range's low <= high".

Encapsulation is the mechanism that makes that promise keepable: fields are \`private\` (only the class can touch them) and every path that changes them runs through class code that can check the invariant first:

\`\`\`java
public class Password {
    private String value;

    public Password(String value) {
        if (value == null || value.isEmpty()) {
            throw new IllegalArgumentException("password must not be empty");
        }
        this.value = value;
    }
}
\`\`\`

Without \`private\`, any code could write \`password.value = ""\` and the promise is unenforceable - the field is a public variable wearing a class as a costume.
`),
    read("setters", "Getters, setters, and thinking twice", `
Getters (\`getValue()\`) expose read access; setters (\`setValue(v)\`) expose writes. The design question is never "how do I expose this field" but **"what invariant must hold"**:

\`\`\`java
public void setValue(String newValue) {
    if (newValue == null || newValue.isEmpty()) {
        throw new IllegalArgumentException("password must not be empty");
    }
    this.value = newValue;
}
\`\`\`

The same check now guards construction *and* mutation. If the check appears twice, extract it: a private \`validate(String)\` called from both keeps one version of the truth.

And the honest advice: a setter for every field is not encapsulation, it is public state with extra steps. Expose writes only when mutation is part of the model; prefer constructors (lesson 2) and intention-revealing methods (\`deactivate()\` over \`setActive(false)\`).
`),
    read("smell", "How broken encapsulation announces itself", `
Skipped encapsulation has a signature: **the same rule repeated at every call site**. Every caller of a raw \`balance\` field adds \`if (amount <= balance)\` itself - and one day one of them forgets, and the account overdrafts. The invariant lives in the class or it lives nowhere:

\`\`\`java
public void withdraw(int amount) {
    if (amount <= 0) {
        throw new IllegalArgumentException("amount must be positive");
    }
    if (amount > balance) {
        throw new IllegalStateException("insufficient funds");
    }
    balance -= amount;
}
\`\`\`

Callers now cannot misuse the class even if they try: the compiler hides the field and the methods enforce the rules. That is what "invariant enforced in one place" means in practice - and it is why today's debugging step shows the symptom (invalid state) rather than the cause (a bypass).
`),
    code("guided-account", "An account that cannot overdraft", {
      prompt: "Complete withdraw so it refuses non-positive amounts and amounts above the balance, and otherwise subtracts. The program prints 30 then the two refusal lines.",
      instructions: [
        "Throw new IllegalArgumentException for amount <= 0.",
        "Throw new IllegalStateException for amount > balance.",
        "Otherwise subtract from balance."
      ],
      starterCode: `public class Bank {
    static class Account {
        private int balance = 100;

        void withdraw(int amount) {
            // 1) amount <= 0 -> IllegalArgumentException
            // 2) amount > balance -> IllegalStateException
            // 3) otherwise subtract
        }

        int balance() {
            return balance;
        }
    }

    public static void main(String[] args) {
        Account account = new Account();
        try {
            account.withdraw(70);
            account.withdraw(50);
        } catch (IllegalStateException e) {
            System.out.println("refused: " + e.getMessage());
        }
        try {
            account.withdraw(0);
        } catch (IllegalArgumentException e) {
            System.out.println("refused: " + e.getMessage());
        }
        System.out.println(account.balance());
    }
}`,
      expectedOutput: "refused: insufficient funds\nrefused: amount must be positive\n30",
      expectedBehaviour: "The first withdrawal succeeds (30 left); the overdraft and the zero amount are refused with messages.",
      hints: [
        "throw new IllegalStateException(\"insufficient funds\");",
        "throw new IllegalArgumentException(\"amount must be positive\");",
        "balance -= amount; comes last - only after both checks pass."
      ],
      solution: {
        code: `public class Bank {
    static class Account {
        private int balance = 100;

        void withdraw(int amount) {
            if (amount <= 0) {
                throw new IllegalArgumentException("amount must be positive");
            }
            if (amount > balance) {
                throw new IllegalStateException("insufficient funds");
            }
            balance -= amount;
        }

        int balance() {
            return balance;
        }
    }

    public static void main(String[] args) {
        Account account = new Account();
        try {
            account.withdraw(70);
            account.withdraw(50);
        } catch (IllegalStateException e) {
            System.out.println("refused: " + e.getMessage());
        }
        try {
            account.withdraw(0);
        } catch (IllegalArgumentException e) {
            System.out.println("refused: " + e.getMessage());
        }
        System.out.println(account.balance());
    }
}`,
        explanation: "70 is valid (30 left); 50 would overdraw - refused before any change; 0 is not a real withdrawal - refused. The invariant 'balance >= 0' now holds no matter what callers do."
      },
      support: {
        simpler: "Check first, change last: a refused request must not modify anything.",
        example: `if (amount > balance) {
    throw new IllegalStateException("insufficient funds");
}
balance -= amount;`,
        steps: "1. Add both checks with their exceptions.\n2. Subtract only after them.\n3. Run: two refusals then 30."
      },
      check: {
        exactOutput: "refused: insufficient funds\nrefused: amount must be positive\n30",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 3,
        minComments: 0,
        minPrintCalls: 3,
        sourceRequires: [
          { pattern: /IllegalArgumentException/, message: "Refuse non-positive amounts with IllegalArgumentException." },
          { pattern: /IllegalStateException/, message: "Refuse overdrafts with IllegalStateException." },
          { pattern: /balance\s*-=\s*amount\s*;/, message: "Subtract only after the checks pass." }
        ],
        sourceForbids: [],
        failure: "70 succeeds, 50 and 0 are refused with the exact messages, and 30 remains."
      },
      explanation: "Two rules, two exception types, one place: withdraw owns the invariant."
    }),
    code("independent-range", "A range that stays ordered", {
      prompt: "Give the Range class a constructor that rejects low > high, and a setter setHigh that rejects a high below the current low. The program prints the refusal message then 5.",
      instructions: [
        "Constructor: throw new IllegalArgumentException(\"low must not exceed high\") when low > high.",
        "setHigh: throw new IllegalArgumentException(\"high must not drop below low\") when newHigh < low.",
        "Otherwise assign the fields."
      ],
      starterCode: `public class Ranges {
    static class Range {
        private int low;
        private int high;

        Range(int low, int high) {
            // 1) Validate, then assign.
        }

        void setHigh(int newHigh) {
            // 2) Validate against the current low, then assign.
        }

        int high() {
            return high;
        }
    }

    public static void main(String[] args) {
        Range range = new Range(0, 10);
        try {
            range.setHigh(5);
            range.setHigh(-1);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
        System.out.println(range.high());
    }
}`,
      expectedOutput: "high must not drop below low\n5",
      expectedBehaviour: "setHigh(5) is accepted; setHigh(-1) is refused with the exact message; high stays 10.",
      hints: [
        "The constructor check: if (low > high) throw ...",
        "The setter checks against the current low: if (newHigh < low) throw ...",
        "Assign the fields only after the checks."
      ],
      solution: {
        code: `public class Ranges {
    static class Range {
        private int low;
        private int high;

        Range(int low, int high) {
            if (low > high) {
                throw new IllegalArgumentException("low must not exceed high");
            }
            this.low = low;
            this.high = high;
        }

        void setHigh(int newHigh) {
            if (newHigh < low) {
                throw new IllegalArgumentException("high must not drop below low");
            }
            this.high = newHigh;
        }

        int high() {
            return high;
        }
    }

    public static void main(String[] args) {
        Range range = new Range(0, 10);
        try {
            range.setHigh(5);
            range.setHigh(-1);
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        }
        System.out.println(range.high());
    }
}`,
        explanation: "The invariant low <= high is checked at construction and at every mutation - there is no reachable state where the range is inverted."
      },
      support: {
        simpler: "Every path that changes state validates first.",
        example: `void setLow(int newLow) {
    if (newLow > high) throw new IllegalArgumentException(...);
    this.low = newLow;
}`,
        steps: "1. Add the constructor check.\n2. Add the setter check.\n3. Run: the refusal message then 10."
      },
      check: {
        exactOutput: "high must not drop below low\n5",
        exampleOutput: "",
        outputPattern: "",
        patternMessage: "",
        minOutputLines: 2,
        minComments: 0,
        minPrintCalls: 2,
        sourceRequires: [
          { pattern: /low\s*>\s*high/, message: "The constructor must reject low > high." },
          { pattern: /high must not drop below low/, message: "Refuse with the exact message." }
        ],
        sourceForbids: [],
        failure: "setHigh(5) succeeds; setHigh(-1) is refused; high stays 10."
      },
      explanation: "One rule, two enforcement points, zero illegal states."
    }),
    debug("debug-direct-field", "The field that leaked", {
      prompt: "This program should print refused: amount must be positive and then 70, but it prints -30: a withdrawal of 100 from a 70 balance went through because the caller bypassed withdraw. Make the field private so the bypass stops compiling, and change nothing else.",
      instructions: [
        "Find how main moves money without calling withdraw.",
        "The field balance is package-visible - any code in the file can write it.",
        "Add private to the field; the bypass no longer compiles, so main must use deposit."
      ],
      starterCode: `public class Leak {
    static class Account {
        int balance = 70;

        void withdraw(int amount) {
            if (amount <= 0 || amount > balance) {
                throw new IllegalStateException("refused: amount must be positive");
            }
            balance -= amount;
        }

        void deposit(int amount) {
            if (amount > 0) {
                balance += amount;
            }
        }

        int balance() {
            return balance;
        }
    }

    public static void main(String[] args) {
        Account account = new Account();
        account.balance = account.balance - 100;   /* the bypass */
        System.out.println(account.balance());
        account.deposit(0);
    }
}`,
      expectedOutput: "70",
      expectedBehaviour: "The fixed program prints 70: the field is private and main uses the API instead.",
      hints: [
        "int balance has no access modifier - package-visible.",
        "private int balance; hides it from main.",
        "Then delete the bypass line (it cannot compile) - the deposit(0) call already shows the API shape."
      ],
      solution: {
        code: `public class Leak {
    static class Account {
        private int balance = 70;

        void withdraw(int amount) {
            if (amount <= 0 || amount > balance) {
                throw new IllegalStateException("refused: amount must be positive");
            }
            balance -= amount;
        }

        void deposit(int amount) {
            if (amount > 0) {
                balance += amount;
            }
        }

        int balance() {
            return balance;
        }
    }

    public static void main(String[] args) {
        Account account = new Account();
        System.out.println(account.balance());
        account.deposit(0);
    }
}`,
        explanation: "The compiler is the enforcer: with a private field, the invariant-breaking line cannot exist. The program now prints 70 - the untouched, valid balance."
      },
      support: {
        simpler: "Encapsulation = private fields + validating methods. The keyword does the policing.",
        steps: "1. Add private to the balance field.\n2. Delete the bypass line in main.\n3. Run: 70."
      },
      check: {
        exactOutput: "70",
        sourceRequires: [
          { pattern: /private\s+int\s+balance/, message: "The field must be private." },
          { pattern: /account\.balance\(\)/, message: "Read the balance through the method." }
        ],
        sourceForbids: [
          { pattern: /account\.balance\s*=/, message: "Direct field writes from outside must be gone." }
        ],
        failure: "With the field private and the bypass removed, the balance is the valid 70."
      },
      explanation: "Broken invariants begin with a field someone could write directly; private is the one-word fix."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Public or package-visible fields with an invariant - any code can break the promise and the compiler cannot help.
- Setters that assign without validating - the invariant holds only at construction.
- Refusing a request *after* already modifying state - checks must come first.
- A getter/setter pair for every field, mistaken for encapsulation.

**Summary**

- An invariant is a condition that holds for every observable state of the object.
- private fields + validating constructor + validating mutators = the promise is keepable.
- Checks first, mutation last.
- Expose behaviour (withdraw, setHigh), not raw state.
`),
    choice("review", "Lesson review", {
      prompt: "Where does an invariant belong?",
      options: [
        { value: "class", label: "In the class that owns the state - enforced in its constructor and mutators", feedback: "Correct - one place, checked on every path that changes or creates state." },
        { value: "callers", label: "At every call site, before each use", feedback: "That is the smell from the lesson: N copies of the rule and one forgotten one away from a bug." },
        { value: "tests", label: "Only in unit tests", feedback: "Tests check the invariant; only the class can enforce it against arbitrary callers." },
        { value: "comments", label: "In a comment on the field", feedback: "Documentation states the promise; code enforces it." }
      ],
      correct: "class",
      explanation: "The owner of the state is the only code positioned to guard it on every path."
    })
  ],
  commonMistakes: [
    { mistake: "Non-private fields carrying invariants", fix: "Make them private; expose validating methods instead." },
    { mistake: "Setters without validation", fix: "Run the same check the constructor runs - extract a shared validate()." },
    { mistake: "Mutating before checking", fix: "Validate first; a refused request changes nothing." }
  ],
  summary: [
    "Invariants are promises about every observable state.",
    "private + validating constructor + validating mutators.",
    "Checks first, mutation last.",
    "Expose behaviour, not fields."
  ]
};