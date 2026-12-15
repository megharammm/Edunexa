import { choice, read, summary, text } from "./helpers.mjs";

const hasAll = (value, words) => words.every((word) => value.includes(word));

export const lesson = {
  sortOrder: 1,
  title: "What is Programming?",
  minutes: 22,
  objectives: [
    "Explain what programming is and why computers need precise instructions.",
    "Distinguish an algorithm from a program and describe how the two work together.",
    "Trace a simple task through input, processing, and output.",
    "Recognise ambiguous instructions and rewrite them as clear steps."
  ],
  steps: [
    read("hook", "A machine that follows instructions", `
Imagine that you order food through an app. You tap a restaurant, choose a dish, pay, and a few minutes later the app shows an order number. Nobody typed those screens by hand for you in that moment. A set of instructions, written by people, reacted to your taps and produced the result.

Now imagine explaining that same process to someone who takes every word literally. "Bring me dinner" is not enough. Which restaurant? Which dish? How much money is allowed? Where should it be delivered? A computer is like that literal helper: it can do extraordinary things, but it does exactly what its instructions say, not what we meant to say.

That gap between **what we mean** and **what we actually wrote** is where programming begins.
`),
    read("what", "What programming really is", `
**Programming** is the process of writing a sequence of instructions that a computer can carry out. The instructions are written in a programming language, saved as **source code**, and then executed by a computer.

A **program** is the finished set of instructions. It may be one line or millions of lines. When the program runs, the computer reads the instructions in order and performs the actions they describe.

A useful way to remember the flow is **input, process, output**:

- **Input** is information that goes into the program. It might be a tap, a typed name, a file, or a number.
- **Processing** is the work the program does with that information: comparing, adding, sorting, checking, or choosing.
- **Output** is the result the program produces: text on a screen, a saved file, a sound, or a message sent to another system.

A calculator is a small example. The numbers you type are input. The calculation is processing. The answer on the screen is output. A food-delivery app is a much larger example, but the same three ideas are present.

Programming is not only for scientists or people who are "good at maths". It is a way of turning a repeatable process into instructions that a machine can run quickly and reliably.
`),
    read("algorithm", "Algorithms: the plan before the program", `
Before writing code, experienced programmers plan. The plan is called an **algorithm**: an ordered set of steps for solving a problem.

An algorithm for adding two prices might be:

1. Read the first price.
2. Read the second price.
3. Add the two prices.
4. Display the total.

The algorithm does not depend on Python, Java, or any other language. It is the logic of the solution. A **program** expresses that logic in a form a computer can execute.

This distinction matters because a program can run without errors and still be wrong. If the algorithm says to subtract instead of add, Python will happily subtract. The computer is not judging whether the plan makes sense; it is following the plan.

Precision is the price of admission. "If the total is high, show a warning" is not precise enough. How high? Higher than what? What should the warning say? What if the total is exactly the limit? A computer needs every branch and every value defined.
`),
    read("execution", "What happens when a program runs", `
A computer's processor does not read English, and it does not read Python directly. It executes very small machine instructions: load a value, compare two values, jump to another instruction, store a result.

When you run a Python program, a program called the **Python interpreter** reads your source code and translates it into actions the computer can perform. You can think of the interpreter as a careful translator sitting between your readable code and the machine.

At a beginner level, three things happen:

1. **The interpreter reads your code.** It checks the grammar, called **syntax**, and reports an error if a rule is broken.
2. **It carries out the instructions in order.** Values are stored in the computer's memory, and the processor performs the requested operations.
3. **It produces output and reports problems.** Output may appear in a terminal. If something goes wrong, the interpreter shows an error message with clues about where and why.

If you use a tool that compiles code instead of interpreting it, the translation happens earlier. The important idea is the same: people write readable instructions, and a translation step turns them into machine work.

Here is the same task at three levels:

**Plain English:** Add two prices and show the total.

**Algorithm:**

1. Read the first price.
2. Read the second price.
3. Add them.
4. Display the total.

**Python-like pseudocode:**

\`\`\`pseudocode
120 + 80
\`\`\`

Expected output:

\`\`\`output
200
\`\`\`

This is not yet a runnable Python program: it only shows the calculation from the algorithm. In the next lesson you will learn how \`print()\` displays a value you write. The important point is the journey: a plain-English goal becomes an algorithm, and the algorithm becomes a program.
`),
    choice("check-algorithm", "Knowledge check: what comes first?", {
      prompt: "You are asked to build a program that calculates a student's average marks. What should you do before writing code?",
      options: [
        { value: "plan", label: "Write an algorithm that lists the inputs, the calculation, and the output.", feedback: "Exactly. The algorithm is the plan; the program is the implementation." },
        { value: "decorate", label: "Choose colours for the result screen.", feedback: "Presentation matters later, but it does not define the logic. Start with the steps." },
        { value: "guess", label: "Start typing Python and hope the structure becomes clear.", feedback: "Typing can help you explore, but a short plan prevents a confused program." },
        { value: "peer-guess", label: "Ask a classmate to guess the steps from the program name alone.", feedback: "Guessing from a title is not a plan. List the inputs, processing, and output explicitly first." }
      ],
      correct: "plan",
      explanation: "An algorithm clarifies the inputs, the processing, and the output before syntax gets in the way."
    }),
    choice("predict", "Predict the result", {
      prompt: "Follow this algorithm: start with 5, add 3, multiply the result by 2, then display the final value. What is displayed?",
      options: [
        { value: "16", label: "16", feedback: "Correct. Add first: 5 + 3 = 8, then multiply by 2 to get 16." },
        { value: "11", label: "11", feedback: "That is 5 + 3 × 2 if multiplication happened before the addition. The algorithm says add first, then multiply." },
        { value: "13", label: "13", feedback: "That is 5 + 3 + 5, which is not the sequence described." },
        { value: "8", label: "8", feedback: "8 is only the intermediate result after adding. The algorithm then multiplies by 2." }
      ],
      correct: "16",
      explanation: "Order matters. The algorithm adds 3 to 5 to get 8, then doubles 8 to get 16."
    }),
    text("guided-alarm", "Guided activity: write an alarm algorithm", {
      prompt: "Write a precise algorithm, in plain English, for a phone alarm. Include choosing a time, saving it, comparing the current time with the alarm time, alerting the user, and stopping when dismissed.",
      placeholder: "1. ...",
      minLength: 40,
      validateAnswer(value, original) {
        const hasSteps = (original.match(/\n/g) || []).length >= 2 || /(?:^|\s)(?:1[.)]|2[.)]|3[.)])/.test(original);
        const complete = hasAll(value, ["time", "save", "compare", "alert", "dismiss"]);
        if (!hasSteps) return { passed: false, feedback: "Break the plan into at least three ordered steps so another person could follow it." };
        if (!complete) return { passed: false, feedback: "Your algorithm is missing one of the essential actions: choosing a time, saving it, comparing times, alerting the user, or stopping after dismissal." };
        return true;
      },
      explanation: "A complete alarm algorithm names the input (the chosen time), the stored value, the repeated comparison, the alert, and the stopping condition.",
      wrongFeedback: "Check that your algorithm covers every required action, not just the final alert.",
      hints: [
        "Start by naming the time the user chooses.",
        "The phone must keep checking whether the current time matches the saved time.",
        "Do not forget what happens after the user dismisses the alert."
      ],
      solution: {
        answer: "1. Ask the user to choose an alarm time. 2. Save that time. 3. Repeatedly compare the current time with the saved time. 4. When they match, sound the alert. 5. Stop the alert when the user dismisses it.",
        explanation: "The plan is precise because it states what is saved, what is compared, what happens on a match, and how the process ends."
      }
    }),
    choice("debug", "Debug the instructions", {
      prompt: "A recipe step says: 'Cook the pasta until it is ready.' Why is this a poor instruction for a beginner or a machine?",
      options: [
        { value: "vague", label: "It does not define how long, at what heat, or how to recognise 'ready'.", feedback: "Correct. The instruction is missing measurable details." },
        { value: "too-long", label: "It contains too many numbers.", feedback: "There are no numbers in the instruction; the problem is the opposite." },
        { value: "wrong-language", label: "It is not written in Python.", feedback: "Everyday instructions can be algorithms. The issue is ambiguity, not the language." },
        { value: "numbers", label: "It contains several numbers that contradict each other.", feedback: "There are no numbers in the instruction at all. The problem is missing detail, not conflicting detail." }
      ],
      correct: "vague",
      explanation: "Precise instructions replace vague words like 'ready' with observable conditions: a time, a temperature, or a clear test."
    }),
    text("independent-task", "Independent practice: make a daily task precise", {
      prompt: "Choose one everyday task: making tea, packing a bag, or submitting a college assignment. Write a five-step algorithm for it. Each step must describe an action another person could perform.",
      placeholder: "1. ...",
      minLength: 60,
      validateAnswer(value, original) {
        const steps = (original.match(/\n/g) || []).length + 1;
        const vague = /\b(?:do it|stuff|things|properly|appropriately|etc\.?)\b/i.test(value);
        if (steps < 5) return { passed: false, feedback: "Write at least five separate steps so the plan is genuinely ordered." };
        if (vague) return { passed: false, feedback: "Replace vague words such as 'stuff' or 'properly' with an observable action or condition." };
        if (value.length < 60) return { passed: false, feedback: "Add more detail: each step should say what to do and, where needed, what to check." };
        return true;
      },
      explanation: "A useful algorithm is ordered, specific, and testable. It names the actions and any conditions needed to decide what happens next.",
      wrongFeedback: "Your plan needs clearer, observable actions. Imagine someone who has never done the task following each line literally.",
      hints: [
        "Use one line per step.",
        "Start each step with a verb: fill, place, check, wait, submit.",
        "Add a condition where a decision is needed, such as 'if the water is boiling'."
      ],
      solution: {
        answer: "1. Fill the kettle with water.\n2. Boil the water.\n3. Put a tea bag in a cup.\n4. Pour the boiled water into the cup.\n5. Wait three minutes, then remove the tea bag.",
        explanation: "This plan has five ordered, observable steps. It names the actions and the waiting condition instead of saying 'make tea properly'."
      }
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the mistakes below before the final knowledge check. They are the ones beginners make most often when they first think about programming."),
    choice("review", "Lesson review", {
      prompt: "Which statement best explains the relationship between an algorithm and a program?",
      options: [
        { value: "same", label: "They are the same thing with different names.", feedback: "They are related, but not identical. An algorithm is the plan; a program is an implementation in a language." },
        { value: "plan", label: "An algorithm is the plan; a program expresses that plan in a form a computer can execute.", feedback: "Exactly. The plan is language-independent; the program uses a language." },
        { value: "program-first", label: "A program always comes first, and an algorithm is created only after it runs.", feedback: "That reverses the useful order. Planning first usually produces clearer code." },
        { value: "after-debug", label: "An algorithm is written only after the program has been debugged and finished.", feedback: "The plan comes before coding. Debugging later checks the program against that plan." }
      ],
      correct: "plan",
      explanation: "Algorithms describe the logic. Programs turn that logic into executable instructions and add the details the machine needs."
    })
  ],
  commonMistakes: [
    { mistake: "Confusing an algorithm with a programming language.", fix: "An algorithm is a plan; a language is one way to express the plan." },
    { mistake: "Assuming the computer understands intent.", fix: "Write every required action and condition explicitly." },
    { mistake: "Skipping the plan and typing immediately.", fix: "Write a short algorithm first, especially when the task has more than two steps." },
    { mistake: "Testing only the happy path.", fix: "Try inputs that are zero, empty, unusually large, or in the wrong order." },
    { mistake: "Treating a running program as a correct program.", fix: "Compare the output with the intended result; syntax errors and logic errors are different." }
  ],
  summary: [
    "Programming is the process of writing precise instructions for a computer.",
    "A program is an executable set of instructions; an algorithm is the ordered plan behind it.",
    "Most programs can be understood as input, processing, and output.",
    "The interpreter or compiler translates readable code into machine actions.",
    "Precision matters: vague steps produce unpredictable results.",
    "Programmers plan, write, run, test, and fix rather than getting everything right on the first attempt."
  ]
};