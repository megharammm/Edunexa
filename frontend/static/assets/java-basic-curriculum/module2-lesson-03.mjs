// Java Basic - Module 2, Lesson 3: Encapsulation
//
// Format mirrors frontend/static/assets/python-curriculum (Python Basics V2).
// Execution gated on the approved Java runner. Content targets Java 21.

import { choice, code, debug, read, summary } from "../python-curriculum/helpers.mjs";

export const lesson = {
  sortOrder: 3,
  title: "Encapsulation",
  minutes: 25,
  objectives: [
    "Declare fields private so outside code cannot reach them directly.",
    "Expose state only through getters and validating setters or methods.",
    "Keep an invariant (balance never negative) inside the class that owns it.",
    "Diagnose a setter that lets an invalid value corrupt the object."
  ],
  prerequisites: [
    "Java Basic Module 2 Lessons 1-2: Classes and Objects, Constructors and this.",
    "Java Basic Module 1 Lessons 1-7: programs, variables, decisions and methods."
  ],
  steps: [
    read("hook", "Private fields, public promises", `
In Lesson 1 the Dog's fields were wide open: any code could write \`rex.age = -40;\` and the object happily kept nonsense. **Encapsulation** fixes that by splitting access in two:

\`\`\`java
class BankAccount {
    private String owner;
    private int balance;

    BankAccount(String owner, int balance) {
        this.owner = owner;
        this.balance = balance;
    }
}
\`\`\`

\`private\` means only \`BankAccount\`'s own methods may touch those fields. Outside code — including \`main\` — gets no direct handle, so every change must go through a method the class controls. The class can then guarantee its rules: a balance is never negative, an owner never changes after opening.
`),
    read("pattern", "Getters read, setters and methods guard", `
Controlled access comes in three flavours:

- **Getter** — reads a private field without exposing it: \`int getBalance() { return balance; }\`. Callers ask; the class answers.
- **Setter** — writes a private field *after checking*: \`void setBalance(int newBalance) { if (newBalance >= 0) { this.balance = newBalance; } }\`. Invalid values are refused, so the invariant survives.
- **Action method** — changes state by a safe operation instead of a raw write: \`deposit(50)\` adds only when the amount is positive. This is usually better than a setter, because the *operation* is what callers mean.

\`\`\`java
void deposit(int amount) {
    if (amount > 0) {
        balance += amount;
    }
}
\`\`\`

The constructor is a gatekeeper too: it is the one place raw parameters become field values, so validate there as well. And notice what is *not* here: no \`setOwner\` — the owner is read-only after construction, because nothing in the account's promises requires changing it.
`),
    read("apply", "Encapsulation is controlled, not hidden", `
Encapsulation does not mean "nobody may know anything." It means the class decides *how* its state is read and changed, and enforces its invariants on every path:

- Every field starts \`private\`.
- Read access is granted deliberately, one getter at a time.
- Write access is granted as operations (\`deposit\`) or checked setters, never as open fields.
- A getter-plus-setter pair with no checks is just a public field wearing a costume — the checks (or the deliberate decision that any value is fine) are the point.

When you debug an encapsulated class, ask two questions: which method let the bad value in, and what check should that method have made? The debug step is exactly that shape.
`),
    code("guided-deposit", "Guided practice: deposit into Sam's account", {
      prompt: "Complete deposit(int amount) so it adds positive amounts to the balance. Opening Sam's account with 100 and depositing 50 must print Sam: 150.",
      instructions: [
        "The BankAccount class, constructor, getters and statement() are given — finish deposit().",
        "Inside deposit, add the amount to balance only when amount > 0.",
        "Keep main unchanged: it creates the account, deposits 50 and prints statement()."
      ],
      starterCode: `public class AccountsDemo {
    public static void main(String[] args) {
        BankAccount account = new BankAccount("Sam", 100);
        account.deposit(50);
        System.out.println(account.statement());
    }
}

class BankAccount {
    private String owner;
    private int balance;

    BankAccount(String owner, int balance) {
        this.owner = owner;
        this.balance = balance;
    }

    String getOwner() {
        return owner;
    }

    int getBalance() {
        return balance;
    }

    void deposit(int amount) {
        // TODO: add amount to balance, but only when it is positive.
    }

    String statement() {
        return owner + ": " + balance;
    }
}`,
      expectedOutput: "Sam: 150",
      expectedBehaviour: "deposit(50) raises the private balance from 100 to 150, visible through statement().",
      hints: [
        "balance += amount; is the one-line update — guarded by an if.",
        "if (amount > 0) { balance += amount; } refuses zero and negative deposits.",
        "The method changes this object's private field; main only ever calls deposit()."
      ],
      solution: {
        code: `public class AccountsDemo {
    public static void main(String[] args) {
        BankAccount account = new BankAccount("Sam", 100);
        account.deposit(50);
        System.out.println(account.statement());
    }
}

class BankAccount {
    private String owner;
    private int balance;

    BankAccount(String owner, int balance) {
        this.owner = owner;
        this.balance = balance;
    }

    String getOwner() {
        return owner;
    }

    int getBalance() {
        return balance;
    }

    void deposit(int amount) {
        if (amount > 0) {
            balance += amount;
        }
    }

    String statement() {
        return owner + ": " + balance;
    }
}`,
        explanation: "deposit() is the controlled write path: it checks the amount before touching the private balance, so the invariant holds."
      },
      support: {
        simpler: "Guard first, update second: if (amount > 0) { balance += amount; }",
        example: `void deposit(int amount) {
    if (amount > 0) {
        balance += amount;
    }
}`,
        steps: "1. Wrap the update in if (amount > 0).\n2. Inside, write balance += amount;\n3. Run: Sam: 150."
      },
      check: {
        exactOutput: "Sam: 150",
        sourceRequires: [
          { pattern: /void\s+deposit\s*\(\s*int\s+\w+\s*\)/, message: "Implement deposit(int) as the controlled write path." },
          { pattern: /balance\s*\+=/, message: "Add the amount to the private balance field." },
          { pattern: /amount\s*>\s*0/, message: "Only accept positive deposits." }
        ],
        sourceForbids: [],
        failure: "Depositing 50 into 100 must print Sam: 150 through statement()."
      },
      explanation: "The private field changed only inside deposit(), whose check is what makes the write safe."
    }),
    code("independent-getters", "Independent practice: refuse a negative deposit", {
      prompt: "Open Lee's account with 200. Try deposit(-50) (must be refused), then deposit(25). Print the owner with getOwner() and the balance with getBalance() on two lines.",
      instructions: [
        "The BankAccount class is complete except deposit() — implement the same guarded update as in guided practice, on your own.",
        "In main: create the account, call deposit(-50), then deposit(25).",
        "Print getOwner() on the first line and getBalance() on the second — do not use statement()."
      ],
      starterCode: `public class AccountsDemo {
    public static void main(String[] args) {
        // TODO: open Lee's account with 200, deposit(-50), deposit(25),
        //       then print getOwner() and getBalance().
    }
}

class BankAccount {
    private String owner;
    private int balance;

    BankAccount(String owner, int balance) {
        this.owner = owner;
        this.balance = balance;
    }

    String getOwner() {
        return owner;
    }

    int getBalance() {
        return balance;
    }

    void deposit(int amount) {
        // TODO: add amount to balance, but only when it is positive.
    }

    String statement() {
        return owner + ": " + balance;
    }
}`,
      expectedOutput: "Lee\n225",
      expectedBehaviour: "The negative deposit is refused, 25 is added, and the getters report Lee and 225.",
      hints: [
        "deposit must guard with if (amount > 0) — that one check refuses -50 and accepts 25.",
        "200 - 50 would be wrong: the guard means the -50 never touches balance at all.",
        "System.out.println(account.getOwner()); then System.out.println(account.getBalance());"
      ],
      solution: {
        code: `public class AccountsDemo {
    public static void main(String[] args) {
        BankAccount account = new BankAccount("Lee", 200);
        account.deposit(-50);
        account.deposit(25);
        System.out.println(account.getOwner());
        System.out.println(account.getBalance());
    }
}

class BankAccount {
    private String owner;
    private int balance;

    BankAccount(String owner, int balance) {
        this.owner = owner;
        this.balance = balance;
    }

    String getOwner() {
        return owner;
    }

    int getBalance() {
        return balance;
    }

    void deposit(int amount) {
        if (amount > 0) {
            balance += amount;
        }
    }

    String statement() {
        return owner + ": " + balance;
    }
}`,
        explanation: "The private balance survived the negative deposit because deposit() refused it; the getters then report the truthful state."
      },
      support: {
        simpler: "Same guarded deposit; the new skill is using the getters instead of statement().",
        example: `System.out.println(account.getOwner());
System.out.println(account.getBalance());`,
        steps: "1. Implement the guarded deposit().\n2. Create Lee with 200; deposit(-50) then deposit(25).\n3. Print getOwner() and getBalance()."
      },
      check: {
        exactOutput: "Lee\n225",
        sourceRequires: [
          { pattern: /deposit\s*\(\s*-50\s*\)/, message: "Attempt the negative deposit that must be refused." },
          { pattern: /getOwner\(\)/, message: "Read the owner through the getter." },
          { pattern: /getBalance\(\)/, message: "Read the balance through the getter." },
          { pattern: /amount\s*>\s*0/, message: "Guard deposit with amount > 0." }
        ],
        sourceForbids: [],
        failure: "The output should be Lee then 225 — the -50 deposit must have been refused."
      },
      explanation: "Encapsulation shows here twice: the write went through a checking method, and the reads went through getters."
    }),
    debug("debug-setter", "Debug: the setter lets the balance go negative", {
      prompt: "A balance must never be negative, but this program prints -100. The bug is in setBalance — fix the setter without changing main or the fields.",
      instructions: [
        "main calls setBalance(-100) and prints getBalance(). Which method should have refused that value?",
        "Read setBalance: does it check anything before assigning?",
        "Add the check so negative values are refused, then run."
      ],
      starterCode: `public class AccountsDemo {
    public static void main(String[] args) {
        BankAccount account = new BankAccount("Sam", 100);
        account.setBalance(-100);
        System.out.println(account.getBalance());
    }
}

class BankAccount {
    private String owner;
    private int balance;

    BankAccount(String owner, int balance) {
        this.owner = owner;
        this.balance = balance;
    }

    String getOwner() {
        return owner;
    }

    int getBalance() {
        return balance;
    }

    void setBalance(int newBalance) {
        this.balance = newBalance;
    }

    void deposit(int amount) {
        if (amount > 0) {
            balance += amount;
        }
    }

    String statement() {
        return owner + ": " + balance;
    }
}`,
      expectedOutput: "100",
      expectedBehaviour: "The guarded setter refuses -100, so the balance stays at the opening 100.",
      hints: [
        "setBalance assigns whatever it is given — including -100. The field is private, but the setter is an open door.",
        "if (newBalance >= 0) { this.balance = newBalance; } refuses negatives.",
        "A setter without a check is a public field in disguise; the check is the encapsulation."
      ],
      solution: {
        code: `public class AccountsDemo {
    public static void main(String[] args) {
        BankAccount account = new BankAccount("Sam", 100);
        account.setBalance(-100);
        System.out.println(account.getBalance());
    }
}

class BankAccount {
    private String owner;
    private int balance;

    BankAccount(String owner, int balance) {
        this.owner = owner;
        this.balance = balance;
    }

    String getOwner() {
        return owner;
    }

    int getBalance() {
        return balance;
    }

    void setBalance(int newBalance) {
        if (newBalance >= 0) {
            this.balance = newBalance;
        }
    }

    void deposit(int amount) {
        if (amount > 0) {
            balance += amount;
        }
    }

    String statement() {
        return owner + ": " + balance;
    }
}`,
        explanation: "The setter assigned unconditionally, so any caller could break the never-negative rule. Guarding the assignment restores the invariant at the only write path."
      },
      support: {
        simpler: "The door is fine; it is missing its lock. Add if (newBalance >= 0) around the assignment.",
        steps: "1. See that setBalance never checks its argument.\n2. Wrap the assignment in if (newBalance >= 0).\n3. Run: the balance stays 100."
      },
      check: {
        exactOutput: "100",
        sourceRequires: [
          { pattern: /setBalance\s*\(\s*int\s+\w+\s*\)/, message: "Keep setBalance(int) as the write path." },
          { pattern: /newBalance\s*>=\s*0/, message: "Refuse negative balances inside setBalance." }
        ],
        sourceForbids: [],
        failure: "setBalance(-100) must be refused so getBalance() prints 100."
      },
      explanation: "Private fields only protect state if every write path — setter included — enforces the class's rules."
    }),
    summary("recap", "Common mistakes and lesson summary", `
**Common mistakes**

- Making fields public "for convenience" — then no rule (like a non-negative balance) can be enforced anywhere.
- Writing a setter that assigns without checking: a public field in disguise.
- Adding a getter and setter for *every* field automatically — expose only the access the class's promises need (Sam's owner is read-only here).
- Trying to write \`account.balance\` from \`main\` — the field is private; go through \`deposit\` or a setter.
- Forgetting that the constructor is also a write path: validate initial values there too.

**Summary**

- \`private\` fields keep state reachable only through the class's own methods.
- Getters grant read access deliberately; setters and action methods grant write access with checks.
- The class that owns the data is the class that enforces its invariants.
- Encapsulation is controlled access, not secrecy: expose what callers need, guard what must stay true.
`),
    choice("review", "Lesson review", {
      prompt: "Which design actually encapsulates a bank balance?",
      options: [
        { value: "privategetter", label: "private int balance; with getBalance() and a checked deposit(int)", feedback: "Correct. The field is private; reads go through a getter and writes through a method that checks the amount." },
        { value: "publicfield", label: "public int balance; written directly by any caller", feedback: "Anyone can set it to anything, including a negative balance. No rule can be enforced." },
        { value: "bare setter", label: "private int balance; with setBalance(int) that assigns unconditionally", feedback: "Private in name only: the unchecked setter lets any caller store any value, negative included." },
        { value: "gettersetterall", label: "A getter and an unchecked setter for every field", feedback: "That mirrors public fields through methods. Encapsulation needs deliberate access plus checks where rules exist." }
      ],
      correct: "privategetter",
      explanation: "Encapsulation = private state plus deliberate, checked accessors. The checks inside the write paths are what protect the object's rules."
    })
  ],
  commonMistakes: [
    { mistake: "Public fields 'for convenience'", fix: "Declare fields private and expose getters and checked write methods instead." },
    { mistake: "Setter that assigns without any validation", fix: "Guard the assignment: if (newBalance >= 0) { this.balance = newBalance; }" },
    { mistake: "Automatic getter+setter for every field", fix: "Expose only access the class's behaviour needs — e.g. owner is read-only." },
    { mistake: "Writing account.balance directly from main", fix: "Use deposit(...) or a setter; private fields are reachable only inside their class." }
  ],
  summary: [
    "private fields are reachable only through the owning class's methods.",
    "Getters grant controlled reads; setters and action methods grant checked writes.",
    "Validation inside write paths is what enforces invariants like balance >= 0.",
    "Expose deliberately: not every field needs a setter."
  ]
};