import { choice, read, summary, text } from "./helpers.mjs";

export const lesson = {
  sortOrder: 4,
  title: "Understanding Programming Languages",
  minutes: 26,
  objectives: [
    "Explain what a programming language provides beyond individual instructions.",
    "Distinguish high-level from low-level languages and compiled from interpreted execution.",
    "Compare Python, Java, C, and JavaScript using trade-offs rather than slogans.",
    "Choose a language for a scenario and justify the choice."
  ],
  steps: [
    read("hook", "The same idea, different clothes", `
The sentence "display a greeting" can be expressed in many human languages: Namaste, Hello, Bonjour, Hola. The meaning is similar, but the grammar and the audience differ.

Programming languages work in a similar way. Python, Java, C, and JavaScript can all display a greeting, but they require different syntax, different tools, and different levels of machine detail. None of them is "English with a compiler". Each is a formal language with rules, a community, and a set of problems it handles well.

Learning one language teaches you patterns that transfer. Learning a second language makes those patterns visible, because you stop confusing "how Python does it" with "how programming must work".
`),
    read("what-language", "What a programming language actually provides", `
A programming language gives you more than a list of commands. It provides:

- **Syntax:** the grammar for writing valid code.
- **Semantics:** the meaning of each construct. For example, what does addition do to two strings?
- **Types:** rules for values such as numbers, text, and collections.
- **Abstractions:** ways to group instructions, such as functions, classes, and modules.
- **A standard library:** built-in tools for files, dates, networking, and more.
- **An ecosystem:** third-party packages, frameworks, documentation, and people who can help.
- **A runtime or toolchain:** the interpreter, compiler, virtual machine, or browser that executes the code.

A **high-level language** hides machine details so you can work with readable concepts. Python and JavaScript are high-level. A **low-level language** exposes more of the machine, such as memory addresses and processor instructions. C is lower-level than Python, though it is still far above raw machine code.

Lower-level does not automatically mean "better". It means more control and more responsibility. Higher-level does not automatically mean "slower" either; modern runtimes are complex, and performance depends on the task.
`),
    read("translation", "How code becomes action: compilers and interpreters", `
A processor executes machine instructions. A programming language is not machine code, so something must translate it.

A **compiler** translates source code into another form, often machine code or bytecode, before the program runs. If compilation succeeds, the resulting program can often start without the compiler present. Errors are reported during compilation, and some errors may only appear at runtime.

An **interpreter** reads source code and executes it, usually translating and running it step by step. Python is commonly described as interpreted. In practice, Python first compiles source code to an internal **bytecode**, then a virtual machine executes that bytecode. This is why you may see a \`.pyc\` file or a \`__pycache__\` folder: Python has cached a compiled form.

Some languages use both approaches. Java compiles to bytecode and runs it on the Java Virtual Machine. JavaScript engines use just-in-time compilation, translating hot code while the program runs. The labels are useful starting points, not absolute walls.

For a beginner, the practical differences are:

1. **How you run the program.** Python usually runs a file directly; C usually needs a compile step.
2. **When errors appear.** Some problems are caught before running; others only appear with specific inputs.
3. **What must be installed.** A Python program needs Python; a compiled C program may run without a C compiler.
4. **How performance is achieved.** Interpreted code often has overhead, while compiled code can be optimised for the machine.
`),
    read("compare", "A fair comparison of four languages", `
Here is the same greeting in four languages. The point is not to memorise the syntax; it is to notice how much surrounding structure each language requires.

**Python**

\`\`\`python
print("Hello, world!")
\`\`\`

\`\`\`example-output
Hello, world!
\`\`\`

**JavaScript**

\`\`\`javascript
console.log("Hello, world!");
\`\`\`

\`\`\`example-output
Hello, world!
\`\`\`

**Java**

\`\`\`java
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, world!");
    }
}
\`\`\`

\`\`\`example-output
Hello, world!
\`\`\`

**C**

\`\`\`c
#include <stdio.h>

int main(void) {
    printf("Hello, world!\\n");
    return 0;
}
\`\`\`

\`\`\`example-output
Hello, world!
\`\`\`

Python is concise and readable. JavaScript is essential for browser interaction. Java is common in large enterprise systems and Android-related development, with a strong type system. C gives direct control over memory and hardware, which is valuable in operating systems, embedded devices, and performance-sensitive components.

A simplified comparison:

| Language | Common strengths | Common costs |
| --- | --- | --- |
| Python | Readable, fast to develop, strong data/AI ecosystem | Slower for some CPU-heavy work; dynamic typing can hide errors |
| Java | Strong tooling, explicit types, large enterprise ecosystem | More boilerplate; JVM startup and memory overhead |
| C | Direct control, small runtime, predictable performance | Manual memory management; more room for dangerous mistakes |
| JavaScript | Runs in every modern browser; huge web ecosystem | Browser and runtime quirks; dynamic typing |

Every row is incomplete. Python can be fast with optimised libraries; JavaScript can run servers; Java can run on small devices; C can be used for application code. The table describes common strengths, not absolute limits.
`),
    choice("check-translation", "Knowledge check: translation", {
      prompt: "What is the main difference between a compiler and an interpreter?",
      options: [
        { value: "before", label: "A compiler translates before execution; an interpreter translates and executes as the program runs.", feedback: "Correct. The boundary is when translation happens and what the runtime needs." },
        { value: "compiler-better", label: "A compiler always produces a better program.", feedback: "Compilation can improve performance, but quality depends on the code, optimisations, and requirements." },
        { value: "interpreter-no-errors", label: "An interpreter cannot report errors before running a line.", feedback: "Interpreters still parse and can report syntax errors before executing the program." },
        { value: "never-errors", label: "A compiler checks every possible input before the program ever runs.", feedback: "Compilation checks the code structure. Input-dependent problems can still appear later when the program runs." }
      ],
      correct: "before",
      explanation: "Compilation and interpretation are strategies for turning source into action. They can be combined, as in Java bytecode or JavaScript JIT compilation."
    }),
    choice("predict-choice", "Predict the best fit", {
      prompt: "A team is building a small program that must run directly on a microcontroller with very little memory and must control hardware pins. Which language is the most natural starting point?",
      options: [
        { value: "c", label: "C", feedback: "Correct. C gives direct hardware and memory control with a small runtime, which suits constrained embedded systems." },
        { value: "python", label: "Python", feedback: "Python can run on some microcontrollers, but it is not the most natural default when memory is extremely limited." },
        { value: "javascript", label: "JavaScript", feedback: "JavaScript is primarily a browser and server language; it is not the usual choice for bare-metal hardware control." },
        { value: "java", label: "Java", feedback: "Java can run in constrained environments with a suitable runtime, but its runtime footprint makes it a less natural first choice than C here." }
      ],
      correct: "c",
      explanation: "Choose based on constraints. C's low-level control and small runtime fit the hardware and memory limits in this scenario."
    }),
    text("guided", "Guided scenario: browser reactions, stored records", {
      prompt: "A student club app must react instantly when a member taps a button in the browser, and it must also save those sign-ups on a server so nobody loses them. Recommend a sensible language/tool split for the browser part and the server part, and give one reason for each choice.",
      placeholder: "For instant browser reactions I would use ... because ...",
      minLength: 80,
      validateAnswer(value) {
        const hasBrowserTech = /\b(?:javascript|browser|client-side|html|css)\b/i.test(value);
        const hasServerPart = /\b(?:server|backend|python|java|node|database|stored|save|records?|accounts?)\b/i.test(value);
        const hasReason = /\b(?:instant|immediate|responsive|react|click|interaction|animations?|storage|store|saved|rules|secure|ecosystem|readable)\b/i.test(value);
        if (!hasBrowserTech) {
          return { passed: false, feedback: "Name the browser-side technology for instant reactions. Interactive browser work is normally handled by JavaScript or related browser technology." };
        }
        if (!hasServerPart) {
          return { passed: false, feedback: "Also name the server side that saves sign-ups, such as a Python or Java backend with a database." };
        }
        if (!hasReason) {
          return { passed: false, feedback: "Give a reason for each part, such as instant browser response on one side and reliable stored records on the other." };
        }
        if (value.length < 80) {
          return { passed: false, feedback: "Add a little more detail so both choices and both reasons are clear." };
        }
        return true;
      },
      explanation: "A strong answer splits the work by layer: browser technology for instant interaction, and a server language with storage for saved records, each with a fit-based reason.",
      wrongFeedback: "Cover both layers separately: what reacts instantly in the browser, and what saves the records on the server, with a reason for each.",
      hints: [
        "Think about which part runs inside the browser when a button is tapped.",
        "Think about which part must keep the sign-ups safely after the page closes.",
        "One sentence per layer is enough: choice first, then because."
      ],
      solution: {
        answer: "For instant browser reactions I would use JavaScript, because the browser runs it directly for clicks and animations. For saving sign-ups I would use a Python backend on the server, because Python web frameworks make stored records and simple rules quick to build and read.",
        explanation: "JavaScript fits the browser layer because it runs there natively. A server backend such as Python fits the storage layer because frameworks handle records and rules away from the browser."
      }
    }),
    text("independent-language", "Independent practice: defend a choice", {
      prompt: "A student wants to build a data-analysis project that reads a CSV file and produces charts. Choose Python, C, JavaScript, or Java. Give two reasons for your choice and one trade-off. Any of these languages can be defended when your reasons match the task and you name an honest cost.",
      placeholder: "I would choose ... because ...",
      minLength: 70,
      validateAnswer(value) {
        const mentionsLanguage = /\b(?:python|javascript|java)\b/i.test(value) || /\bc\b/i.test(value);
        const reasonCategories = [
          /\b(?:pandas|numpy|matplotlib|libraries|ecosystem|packages|charts?|csv)\b/i,
          /\b(?:readable|easy to (?:write|maintain)|quick to develop|fast to develop|productive|development speed)\b/i,
          /\b(?:browser|web|server|platform|runs? (?:in|on)|deployment)\b/i,
          /\b(?:performance|fast|speed|control|low-level|low level|small runtime|efficient)\b/i,
          /\b(?:tooling|community|documentation|support|popular|mature)\b/i
        ].filter((pattern) => pattern.test(value)).length;
        const mentionsTradeoff = /\b(?:trade-?off|slower|memory|boilerplate|complexity|limitation|downside|however|but\b|harder|less suitable|more work|overhead)\b/i.test(value);
        if (!mentionsLanguage) {
          return { passed: false, feedback: "Name one language clearly: Python, C, JavaScript, or Java. There is no single forced answer, but your choice must be explicit." };
        }
        if (reasonCategories < 2) {
          return { passed: false, feedback: "Give at least two different kinds of reason, such as available libraries, readability, platform fit, performance, or tooling. One reason is not enough." };
        }
        if (!mentionsTradeoff) {
          return { passed: false, feedback: "Name one honest trade-off or cost of your choice, such as speed, memory, extra boilerplate, or harder deployment." };
        }
        if (value.length < 70) {
          return { passed: false, feedback: "Develop the answer a little further so the reasons and trade-off are clear." };
        }
        return true;
      },
      explanation: "For CSV analysis and charts, Python is a common strong fit because of its data libraries, but a C, JavaScript, or Java answer can also pass when it gives task-matching reasons and names a real trade-off.",
      wrongFeedback: "Name your language, support it with two different kinds of reason, and include one honest trade-off.",
      hints: [
        "Start with the language name, then say what it makes easy for this task.",
        "A second reason can come from platform fit, performance, or tooling, not just libraries.",
        "Finish with a cost: every language gives something up for this kind of project."
      ],
      solution: {
        answer: "I would choose Python because its data libraries handle CSV files and charts well, and its readable syntax makes the analysis easier to develop and maintain. A trade-off is that Python may be slower than C for very large or CPU-heavy computations.",
        explanation: "The answer names a language, supports it with two different reasons (libraries and readability), and acknowledges a real limitation (speed on heavy workloads)."
      }
    }),    choice("debug-compare", "Debug the comparison", {
      prompt: "A classmate says: 'Python is interpreted, so it never reports an error before running, and JavaScript only works inside browsers.' Which response is the most accurate correction?",
      options: [
        { value: "both", label: "Python still parses the whole file and can report a SyntaxError before executing, and JavaScript also runs on servers through Node.js and other runtimes.", feedback: "Correct. Both halves of the claim are oversimplifications." },
        { value: "python-only", label: "Only the Python half is wrong; JavaScript really is limited to browsers.", feedback: "JavaScript is not limited to browsers; server-side runtimes are common." },
        { value: "javascript-only", label: "Only the JavaScript half is wrong; interpreted languages never check anything before running.", feedback: "Interpreters still parse source code, so syntax errors can appear before execution." },
        { value: "both-correct", label: "Both halves of the claim are fully correct as written.", feedback: "Neither half survives scrutiny. Python parses before running, and JavaScript also runs on servers." }
      ],
      correct: "both",
      explanation: "Interpretation does not mean 'no pre-checks'. Python parses the file first, and JavaScript is used both in browsers and on servers."
    }),
    summary("recap", "Common mistakes and lesson summary", "Review the common mistakes before the final check. Language debates often go wrong when people compare slogans instead of requirements."),
    choice("review", "Lesson review", {
      prompt: "Which statement is the most accurate comparison?",
      options: [
        { value: "tradeoffs", label: "Languages make different trade-offs; the best choice depends on the task, constraints, and ecosystem.", feedback: "Correct. Requirements come before preference." },
        { value: "python-always", label: "Python is always the fastest and best choice.", feedback: "Python is readable and productive, but it is not always the fastest or best fit." },
        { value: "same", label: "All languages have identical syntax, so only the name changes.", feedback: "Syntax, types, runtimes, and ecosystems differ substantially." },
        { value: "newest", label: "The newest language is always the best choice for every new project.", feedback: "Recency is not a requirement. Ecosystems, platform fit, team skills, and constraints decide the choice." }
      ],
      correct: "tradeoffs",
      explanation: "A fair comparison names strengths and costs and connects them to the problem being solved."
    })
  ],
  commonMistakes: [
    { mistake: "Saying one language is 'best' without naming the task.", fix: "State the requirements first: platform, performance, libraries, team, and maintainability." },
    { mistake: "Confusing a language with its runtime or framework.", fix: "Python is the language; the interpreter is the runtime; Django is a framework." },
    { mistake: "Assuming interpreted code is always slow and compiled code is always fast.", fix: "Performance depends on the workload, libraries, optimisations, and runtime." },
    { mistake: "Treating syntax differences as the whole comparison.", fix: "Also compare types, tooling, ecosystem, deployment, and error behaviour." },
    { mistake: "Believing a second language erases the first.", fix: "Concepts transfer; syntax changes. Learning more languages deepens your understanding." }
  ],
  summary: [
    "A language provides syntax, semantics, types, abstractions, a standard library, an ecosystem, and a runtime.",
    "High-level languages hide machine details; low-level languages expose more control and responsibility.",
    "Compilers translate before execution; interpreters translate and execute as the program runs; many systems combine both.",
    "Python favours readability and a broad ecosystem; Java favours explicit structure and enterprise tooling; C favours control; JavaScript is central to browsers.",
    "Choose a language by matching its strengths and costs to the problem."
  ]
};