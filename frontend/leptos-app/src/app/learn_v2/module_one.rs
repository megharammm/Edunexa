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
        SceneSpec {
            id: "say-something-with-print",
            eyebrow: "SCENE 5 · FIRST STATEMENT",
            title: "Let your program say something",
            body: &[
                "Choose a short message of your own. Python's print() function displays the text you put inside it, and the console shows what the interpreter ran.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "say-something-with-print",
                prompt: "Write a print() statement that displays a short message of your choice about something you want to learn or build with Python.",
                instructions: &[
                    "Choose your own words; a greeting or a goal is fine.",
                    "Put the message inside matching quotes and call print().",
                    "Run it, read the console, and check that your message appeared.",
                ],
                starter: "# Write your own short Python message\n",
                expected_output: "",
                expected_behaviour: "Your program runs and displays at least one non-empty line that you chose.",
                hints: &[
                    "Start with the lowercase function name print.",
                    "Put an opening and closing parenthesis around the message.",
                    "Text needs matching quotes, for example: print(\"I want to learn Python\").",
                ],
                explanation: "print() displays the value passed to it. The message can be your own: the important part is that your Python statement really prints it.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::NonEmptyOutput,
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: None,
                    example_output: "",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 0,
                    min_comments: 0,
                    min_print_calls: 1,
                    source_requires: &[],
                    source_forbids: &[],
                    failure: "",
                },
            })),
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
            id: "run-inspect-repair-guided-program",
            eyebrow: "SCENE 3 · RUN AND INSPECT",
            title: "Run a program and inspect the result",
            body: &["Start with a complete program, run it, and compare the console with the intended output. Then try a small change before repairing a deliberate syntax error."],
            kind: SceneKind::Code(CodeSpec::Curriculum { step_id: "guided" }),
        },
        SceneSpec {
            id: "repair-the-syntax-error",
            eyebrow: "SCENE 4 · REPAIR",
            title: "Read the error, then repair the call",
            body: &["Python reports a syntax error because the function call is unfinished. Use the message and punctuation in the code to make one repair, then run it again."],
            kind: SceneKind::Code(CodeSpec::Curriculum { step_id: "debug" }),
        },
        SceneSpec {
            id: "install-python-on-your-computer",
            eyebrow: "SCENE 5 · OPTIONAL APPENDIX",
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
            eyebrow: "SCENE 6 · YOUR TURN",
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
        SceneSpec {
            id: "guided-comment-practice",
            eyebrow: "SCENE 5 · WRITE A COMMENT",
            title: "Explain the purpose, then print",
            body: &[
                "Try the original guided comment activity here. The comment belongs in your source code, while the console should show only the greeting.",
            ],
            kind: SceneKind::Code(CodeSpec::Curriculum { step_id: "guided" }),
        },
        SceneSpec {
            id: "repair-comment-marker",
            eyebrow: "SCENE 6 · DEBUG A COMMENT",
            title: "Repair the comment marker",
            body: &[
                "Read the syntax error, identify the comment style Python expects, and run the repaired program.",
            ],
            kind: SceneKind::Code(CodeSpec::Curriculum {
                step_id: "debug-comment",
            }),
        },
        SceneSpec {
            id: "join-output-with-end",
            eyebrow: "SCENE 7 · KEEP OUTPUT ON ONE LINE",
            title: "Use end to join two print calls",
            body: &[
                "print() normally ends with a newline. Use its end argument to keep the first message on the same line as the next print() call.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "join-output-with-end",
                prompt: "Use two print() calls to display exactly `Loading... done` on one line. Use end= in the first call so the second call continues that line.",
                instructions: &[
                    "The first call prints Loading and ends with three dots and a space, not a newline.",
                    "The second call prints done.",
                    "Run the program and compare the exact console output.",
                ],
                starter: "# Keep the two print calls on one output line\n",
                expected_output: "Loading... done",
                expected_behaviour: "The console contains one line: Loading... done.",
                hints: &[
                    "print() accepts a keyword argument named end.",
                    "Set the first call's end value to three dots followed by a space.",
                    "Call print(\"done\") on the next line; the first call must not end with the default newline.",
                ],
                explanation: "The end argument replaces print()'s usual newline. The first call leaves the cursor after `Loading... `, so the second call adds `done` on the same line.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::CheckDefinition,
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: Some("Loading... done"),
                    example_output: "Loading... done",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 1,
                    min_comments: 0,
                    min_print_calls: 2,
                    source_requires: &[super::super::SourceRule {
                        pattern: "\\bend\\s*=",
                        flags: "",
                        message: "Use print()'s end= argument to keep the next print call on the same line.",
                    }],
                    source_forbids: &[],
                    failure: "",
                },
            })),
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
        SceneSpec {
            id: "compare-a-score-at-the-boundary",
            eyebrow: "SCENE 5 · TEST THE BOUNDARY",
            title: "Check the exact boundary value",
            body: &[
                "A comparison uses the current value, so changing score should change the result. The checker re-runs your code with 59, 60 and 61 to make sure it is really evaluating the comparison.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "compare-a-score-at-the-boundary",
                prompt: "Set score to 60 and print whether score is greater than or equal to 60. Before checking, predict the result for 59, 60 and 61.",
                instructions: &[
                    "Assign a whole number to the variable score.",
                    "Print the comparison score >= 60 so Python displays True or False.",
                    "Check your prediction: the server tests the code at 59, 60 and 61, not just your starting value.",
                ],
                starter: "score = 60\n# Print whether score is at least 60\n",
                expected_output: "",
                expected_behaviour: "For score 59 the result is False; for 60 and 61 it is True. The checker changes score and runs your program for each case.",
                hints: &[
                    "A comparison produces a Boolean value: True or False.",
                    "Use the variable score in the comparison, not the word inside quotes.",
                    "The boundary operator is >=, which includes 60 itself.",
                ],
                explanation: "The comparison reads the current score each time the program runs. Because >= includes equality, 59 gives False while both 60 and 61 give True.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::ComparisonBoundary {
                    variable: "score",
                    threshold: 60,
                },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: None,
                    example_output: "True",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 1,
                    min_comments: 0,
                    min_print_calls: 1,
                    source_requires: &[super::super::SourceRule {
                        pattern: "\\bscore\\s*>=\\s*60\\b",
                        flags: "",
                        message: "Compare the score variable with 60 using >=.",
                    }],
                    source_forbids: &[],
                    failure: "",
                },
            })),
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
        SceneSpec {
            id: "guided-indented-block-practice",
            eyebrow: "SCENE 5 · BUILD A BLOCK",
            title: "Write an indented if block",
            body: &["Put the score check and its indented print() call together. The colon opens the block; indentation shows which statement belongs to it."],
            kind: SceneKind::Code(CodeSpec::Curriculum { step_id: "guided" }),
        },
        SceneSpec {
            id: "repair-the-indentation",
            eyebrow: "SCENE 6 · DEBUG THE BLOCK",
            title: "Repair the indentation",
            body: &["Use the IndentationError as a clue. Move the print() line into the if block, then run the repaired code."],
            kind: SceneKind::Code(CodeSpec::Curriculum { step_id: "debug-indent" }),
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
        SceneSpec {
            id: "write-a-score-decision",
            eyebrow: "SCENE 5 · PUT IT TOGETHER",
            title: "Write and test a score decision",
            body: &[
                "Combine a variable, a comparison and an if/else block. The server changes score to values below, at and above 60, so your decision must use the variable rather than a hard-coded answer.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "write-a-score-decision",
                prompt: "Start with score = 60. Use if/else to print Pass when score is at least 60 and Try again otherwise. Predict what should happen at 59, 60 and 61 before checking.",
                instructions: &[
                    "Store a whole number in score.",
                    "Write an if line that compares score with 60 and ends with a colon.",
                    "Indent print(\"Pass\") under if; put print(\"Try again\") under else.",
                    "Check your answer; the server runs your code with 59, 60 and 61.",
                ],
                starter: "score = 60\n# Add an if/else decision below\n",
                expected_output: "",
                expected_behaviour: "At 59 the program prints Try again. At 60 and 61 it prints Pass. The checker changes score and runs each case.",
                hints: &[
                    "The condition should use the variable: score >= 60.",
                    "An if line ends with a colon, and its print() line is indented.",
                    "else: handles the below-boundary case; it also needs an indented print() call.",
                ],
                explanation: "The if/else chooses one branch from the current value of score. The >= operator includes 60, so 60 and 61 print Pass while 59 takes the else branch.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::DecisionBoundary {
                    variable: "score",
                    threshold: 60,
                    pass_output: "Pass",
                    fail_output: "Try again",
                },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: None,
                    example_output: "Pass",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 1,
                    min_comments: 0,
                    min_print_calls: 2,
                    source_requires: &[
                        super::super::SourceRule {
                            pattern: "\\bif\\s+score\\s*>=\\s*60\\s*:",
                            flags: "",
                            message: "Use an if statement with the condition score >= 60:.",
                        },
                        super::super::SourceRule {
                            pattern: "\\belse\\s*:",
                            flags: "",
                            message: "Add an else: branch for scores below 60.",
                        },
                    ],
                    source_forbids: &[],
                    failure: "",
                },
            })),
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
