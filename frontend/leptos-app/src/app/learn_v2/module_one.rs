//! Module 1, lessons 2-7, condensed from the legacy curriculum's
//! objectives and summaries into the V2 scene format.

use super::model::*;

const LESSON_2: LessonSpec = LessonSpec {
    id: "introduction-to-python-and-its-applications",
    title: "Introduction to Python and Its Applications",
    takeaways: &[
        "Python is a high-level, general-purpose, interpreted language.",
        "The interpreter runs your source code and reports errors.",
        "Libraries extend Python into web, data, AI, automation and more.",
    ],
    scenes: &[
        SceneSpec {
            id: "python-is-a-language-for-people-and-machines",
            eyebrow: "SCENE 1 · THE LANGUAGE",
            title: "Python is a language for people and machines",
            body: &[
                "Python is high-level: you write readable words instead of machine instructions. It is general-purpose: web backends, data work, automation, AI, science and teaching all use it.",
                "It is interpreted: the Python interpreter reads your source file (normally ending in .py) and executes it line by line.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["# hello.py", "print('Hello, Python!')"],
                output: &["Hello, Python!"],
            }) },
        },
        SceneSpec {
            id: "the-interpreter-is-the-engine",
            eyebrow: "SCENE 2 · THE INTERPRETER",
            title: "The interpreter is the engine",
            body: &[
                "Source code alone does nothing - the interpreter checks the grammar (syntax), runs the statements in order, and shows an error with clues when something is wrong.",
                "A statement is one instruction. print() is a built-in function that displays values in the terminal.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "libraries-turn-a-language-into-a-toolkit",
            eyebrow: "SCENE 3 · WHERE IT SHINES",
            title: "Libraries turn a language into a toolkit",
            body: &[
                "Python itself is small; libraries do the heavy lifting. A web framework handles requests, pandas handles tables, and AI libraries handle models.",
                "Your job is usually the glue: read input, make decisions, and call the right tools in the right order.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "Which statement best describes Python?",
                options: &[
                    QuizOption { value: "lang", label: "A high-level, general-purpose, interpreted programming language.", feedback: "Correct - high-level, general-purpose and interpreted." },
                    QuizOption { value: "browser", label: "A web browser that runs programs.", feedback: "A browser displays pages; Python is a language executed by its interpreter." },
                    QuizOption { value: "db", label: "A database for storing student records.", feedback: "Databases store data; Python is a language that can talk to them." },
                    QuizOption { value: "editor", label: "A text editor for writing files.", feedback: "Editors write files; the Python interpreter runs them." },
                ],
                correct: "lang",
                explanation: "Python is a high-level, general-purpose, interpreted language - the interpreter executes your .py source code.",
            }),
        },
    ],
};

const LESSON_3: LessonSpec = LessonSpec {
    id: "installing-and-running-python",
    title: "Installing and Running Python",
    takeaways: &[
        "The browser editor runs your Python and shows the real output.",
        "The interpreter reads, checks and executes your code in order.",
        "Installing Python and VS Code locally is optional; PATH explains most setup errors.",
    ],
    scenes: &[
        SceneSpec {
            id: "you-write-code-the-browser-runs-it",
            eyebrow: "SCENE 1 · RUN FIRST",
            title: "You write code; the browser runs it",
            body: &[
                "You do not need to install anything to start learning. The course editor runs your Python on the EduNexa sandbox and shows the real output in the console.",
                "Installing Python on your own computer is useful later, and it is covered in the optional appendix at the end of this lesson.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["print(\"Hello!\")", "print(2 + 3)"],
                output: &["Hello!", "5"],
            }) },
        },
        SceneSpec {
            id: "the-interpreter-reads-checks-and-executes",
            eyebrow: "SCENE 2 · WHAT RUNNING MEANS",
            title: "The interpreter reads, checks and executes",
            body: &[
                "Running a program means the Python interpreter reads your source in order, checks the syntax, executes each statement and shows the result - or the first error with its line number.",
                "That loop is the same in the browser sandbox as on your own computer: write, run, read the output or error, fix, run again.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "install-python-on-your-computer",
            eyebrow: "SCENE 3 · OPTIONAL APPENDIX",
            title: "Install Python on your computer",
            body: &[],
            kind: SceneKind::Appendix(AppendixSpec {
                title: "Optional: install Python, VS Code and fix PATH",
                body: &[
                    "You can finish the whole course in the browser editor, so nothing here is required. Install locally when you want to run Python outside EduNexa, for example in a college lab or on a laptop without internet.",
                    "Python: download it from python.org. On Windows tick \"Add Python to PATH\" in the installer, then verify in a terminal with python --version (or py --version). macOS and Linux usually run python3 --version, and often already include Python.",
                    "VS Code: install it, open your project folder, add the Python extension and select the interpreter it finds. The integrated terminal runs python hello.py for a saved file.",
                    "PATH is the terminal's list of folders it searches for commands. If it says \"python is not recognized\", the install folder is missing from PATH: re-run the installer with the PATH option, or add it in Environment Variables, then open a new terminal - an old one keeps the old PATH.",
                ],
            }),
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "You saved hello.py but the terminal says 'python is not recognized'. What is the most likely cause?",
                options: &[
                    QuizOption { value: "path", label: "The Python install folder is not on PATH.", feedback: "Correct - the terminal cannot find the command." },
                    QuizOption { value: "slow", label: "Python is too slow to start.", feedback: "Speed is not the issue; the command is not found at all." },
                    QuizOption { value: "file", label: "hello.py has a typo.", feedback: "A typo in the file would be a Python error, not a missing command." },
                    QuizOption { value: "net", label: "The computer is offline.", feedback: "Running local code does not need the internet." },
                ],
                correct: "path",
                explanation: "PATH tells the terminal where to look. If python is not on PATH, the command itself is not found.",
            }),
        },
    ],
};

const LESSON_4: LessonSpec = LessonSpec {
    id: "print-comments-and-clean-output",
    title: "Print, Comments and Clean Output",
    takeaways: &[
        "print() displays values; arguments go inside the parentheses.",
        "sep and end control how output is joined and finished.",
        "Comments explain why - Python ignores them.",
    ],
    scenes: &[
        SceneSpec {
            id: "a-print-call-part-by-part",
            eyebrow: "SCENE 1 · ANATOMY",
            title: "A print() call, part by part",
            body: &[
                "print is the function name, the parentheses hold the arguments, and quotes mark text (a string). Numbers have no quotes.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["print('Hello, world!')", "print(42)", "print('Score:', 42)"],
                output: &["Hello, world!", "42", "Score: 42"],
            }) },
        },
        SceneSpec {
            id: "sep-and-end-shape-the-line",
            eyebrow: "SCENE 2 · CONTROL THE OUTPUT",
            title: "sep and end shape the line",
            body: &[
                "With several arguments, print() puts a space between them. sep replaces that space; end replaces the newline that normally finishes the line.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["print('Asha', 'Python', sep=' - ')", "print('Loading', end='... ')", "print('done')"],
                output: &["Asha - Python", "Loading... done"],
            }) },
        },
        SceneSpec {
            id: "comments-are-notes-for-humans",
            eyebrow: "SCENE 3 · COMMENTS",
            title: "Comments are notes for humans",
            body: &[
                "A # starts a comment. Python ignores it while running, so it costs nothing at runtime - but it helps the next reader (often future you).",
                "Write comments that explain purpose, not ones that repeat the code.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["# Show the final score with a label", "score = 82", "print('Score:', score)  # same line works too"],
                output: &["Score: 82"],
            }) },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "Which comment is most useful?",
                options: &[
                    QuizOption { value: "why", label: "# Retry once when the network times out", feedback: "Correct - it explains why the code exists." },
                    QuizOption { value: "what", label: "# Add one to x", feedback: "That repeats the code; the code already says it." },
                    QuizOption { value: "noise", label: "# TODO", feedback: "A bare TODO says nothing about what is left to do." },
                    QuizOption { value: "none", label: "Comments are never useful.", feedback: "Comments explaining intent are useful - they are just ignored by Python." },
                ],
                correct: "why",
                explanation: "Good comments explain why, not what. Python ignores them when running.",
            }),
        },
    ],
};

const LESSON_5: LessonSpec = LessonSpec {
    id: "variables-values-and-comparisons",
    title: "Variables, Values and Comparisons",
    takeaways: &[
        "A variable is a name for a value you can reuse.",
        "'80' is text, 80 is a number.",
        "Comparisons answer a yes/no question with True or False.",
    ],
    scenes: &[
        SceneSpec {
            id: "store-once-use-many-times",
            eyebrow: "SCENE 1 · NAMES FOR VALUES",
            title: "Store once, use many times",
            body: &[
                "Assignment stores a value under a name: score = 80. Reading the name gives the value back, and you can update it with a new assignment.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["score = 80", "score = score + 5", "print(score)"],
                output: &["85"],
            }) },
        },
        SceneSpec {
            id: "text-or-number",
            eyebrow: "SCENE 2 · TYPES",
            title: "Text or number?",
            body: &[
                "Quotes make text: '80' is a string of two characters. Without quotes, 80 is a number you can add to. Mixing them is one of the most common beginner surprises.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "questions-with-two-answers",
            eyebrow: "SCENE 3 · COMPARISONS",
            title: "Questions with two answers",
            body: &[
                "Comparison operators compare two values and produce True or False: == equal, != different, > < >= <= for order.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CompareValues {
                pairs: &[
                    ("7", ">", "5", true),
                    ("3", "==", "3", true),
                    ("10", "<", "9", false),
                ],
            }) },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "What is the value of 5 >= 5?",
                options: &[
                    QuizOption { value: "true", label: "True", feedback: "Correct - >= includes the boundary." },
                    QuizOption { value: "false", label: "False", feedback: ">= means greater than OR equal, and 5 equals 5." },
                    QuizOption { value: "five", label: "5", feedback: "A comparison produces True or False, not a number." },
                    QuizOption { value: "error", label: "An error", feedback: ">= is valid between two numbers." },
                ],
                correct: "true",
                explanation: ">= includes the boundary value, so 5 >= 5 is True.",
            }),
        },
    ],
};

const LESSON_6: LessonSpec = LessonSpec {
    id: "indentation-decisions-and-errors",
    title: "Indentation, Decisions and Errors",
    takeaways: &[
        "if runs its block only when the condition is True.",
        "A colon opens a block; the block is indented.",
        "Errors name a type, a line and a clue - read them.",
    ],
    scenes: &[
        SceneSpec {
            id: "a-decision-is-a-condition-plus-a-block",
            eyebrow: "SCENE 1 · IF",
            title: "A decision is a condition plus a block",
            body: &[
                "if evaluates a condition. When it is True the indented block runs; when it is False the block is skipped entirely.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["score = 72", "if score >= 50:", "    print('Pass')"],
                output: &["Pass"],
            }) },
        },
        SceneSpec {
            id: "indentation-is-grammar-not-style",
            eyebrow: "SCENE 2 · BLOCKS",
            title: "Indentation is grammar, not style",
            body: &[
                "The colon opens a block and four spaces mark it. Consistent indentation is how Python knows which lines belong together - mixed spaces and tabs raise IndentationError.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "errors-are-instructions",
            eyebrow: "SCENE 3 · ERRORS",
            title: "Errors are instructions",
            body: &[
                "A SyntaxError usually means broken punctuation; IndentationError means the block shape is wrong. The line number points where Python gave up - sometimes the real mistake is one line earlier.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["print('hello'"],
                output: &["SyntaxError: '(' was never closed"],
            }) },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "When does the body of an if statement run?",
                options: &[
                    QuizOption { value: "true", label: "When its condition is True.", feedback: "Correct - False skips the block." },
                    QuizOption { value: "always", label: "Always, once the file runs.", feedback: "The condition decides; the block can be skipped." },
                    QuizOption { value: "once", label: "Only the first time the program runs.", feedback: "It depends on the condition each time the line is reached." },
                    QuizOption { value: "indent", label: "Whenever the block is indented.", feedback: "Indentation defines the block, but the condition decides whether it runs." },
                ],
                correct: "true",
                explanation: "if runs its indented block only when the condition evaluates to True.",
            }),
        },
    ],
};

const LESSON_7: LessonSpec = LessonSpec {
    id: "putting-it-all-together",
    title: "Putting It All Together",
    takeaways: &[
        "Small pieces combine into a working program.",
        "Predict the exact output before running.",
        "Fix one error at a time from the console message.",
    ],
    scenes: &[
        SceneSpec {
            id: "every-idea-in-one-place",
            eyebrow: "SCENE 1 · ONE PROGRAM",
            title: "Every idea in one place",
            body: &[
                "A comment explains intent, a variable stores a value, a condition makes a decision, and print() shows the result.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &[
                    "# Grade one score",
                    "score = 82",
                    "if score >= 90:",
                    "    print('Excellent')",
                    "elif score >= 60:",
                    "    print('Pass')",
                    "else:",
                    "    print('Retry')",
                ],
                output: &["Pass"],
            }) },
        },
        SceneSpec {
            id: "read-it-like-the-computer",
            eyebrow: "SCENE 2 · PREDICT",
            title: "Read it like the computer",
            body: &[
                "Walk line by line: what is stored, which condition is checked first, which branch runs? If your prediction and the output disagree, the bug is in one of those steps.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "one-change-at-a-time",
            eyebrow: "SCENE 3 · DEBUG",
            title: "One change at a time",
            body: &[
                "When a program mixes a typo and a bad indent, fix the first reported error, rerun, and read the next. Guessing several fixes at once hides which one worked.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "With score = 82, which branch prints Pass?",
                options: &[
                    QuizOption { value: "elif", label: "The elif score >= 60 branch.", feedback: "Correct - 82 is not >= 90, but it is >= 60." },
                    QuizOption { value: "if", label: "The if score >= 90 branch.", feedback: "82 is below 90, so that branch is skipped." },
                    QuizOption { value: "else", label: "The else branch.", feedback: "else only runs when no earlier branch matched." },
                    QuizOption { value: "all", label: "All three branches run.", feedback: "Exactly one branch of an if/elif/else chain runs." },
                ],
                correct: "elif",
                explanation: "The chain checks in order: 82 fails >= 90, passes >= 60, so Pass prints and else is skipped.",
            }),
        },
    ],
};

pub fn lesson(sort_order: u32) -> Option<&'static LessonSpec> {
    match sort_order {
        2 => Some(&LESSON_2),
        3 => Some(&LESSON_3),
        4 => Some(&LESSON_4),
        5 => Some(&LESSON_5),
        6 => Some(&LESSON_6),
        7 => Some(&LESSON_7),
        _ => None,
    }
}
