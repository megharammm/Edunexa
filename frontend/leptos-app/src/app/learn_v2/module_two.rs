//! Module 2: conditions, decisions, loops and the assessment.

use super::model::*;

const CONDITIONS: LessonSpec = LessonSpec {
    id: "conditions-and-truth-values",
    title: "Conditions and Truth Values",
    takeaways: &[
        "Comparisons produce True or False.",
        "and / or / not combine tests.",
        "Falsy: 0, '', None, False - prefer explicit rules.",
    ],
    scenes: &[
        SceneSpec {
            id: "comparisons-produce-true-or-false",
            eyebrow: "SCENE 1 · COMPARISONS",
            title: "Comparisons produce True or False",
            body: &[
                "Every comparison answers one yes/no question: == equal, != different, < <= > >= for order.",
                "Boundaries matter: >= includes the value, > does not.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CompareValues {
                pairs: &[
                    ("7", ">=", "7", true),
                    ("3", "!=", "3", false),
                    ("10", "<=", "9", false),
                ],
            }) },
        },
        SceneSpec {
            id: "and-or-and-not-combine-answers",
            eyebrow: "SCENE 2 · COMBINING TESTS",
            title: "and, or and not combine answers",
            body: &[
                "and needs both sides True; or needs one; not flips the answer.",
                "Evaluate each side first, then combine - exactly like Python does.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["print(5 > 3 and 2 > 4)", "print(5 > 3 or 2 > 4)", "print(not 5 > 3)"],
                output: &["False", "True", "False"],
            }) },
        },
        SceneSpec {
            id: "some-values-count-as-false",
            eyebrow: "SCENE 3 · TRUTHINESS",
            title: "Some values count as False",
            body: &[
                "In a condition, 0, 0.0, '' (empty text), None and False are falsy - most other values are truthy.",
                "When a rule has a clear threshold, write the comparison explicitly instead of relying on truthiness.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "Which value is falsy in a condition?",
                options: &[
                    QuizOption { value: "zero", label: "0", feedback: "Correct - 0 counts as False." },
                    QuizOption { value: "str0", label: "'0'", feedback: "A non-empty string is truthy, even '0'." },
                    QuizOption { value: "neg", label: "-1", feedback: "Any non-zero number is truthy." },
                    QuizOption { value: "strfalse", label: "'False'", feedback: "Non-empty text is truthy - only the empty string is falsy." },
                ],
                correct: "zero",
                explanation: "0, 0.0, '', None and False are falsy; '0', 'False' and -1 are truthy.",
            }),
        },
    ],
};

const DECISIONS: LessonSpec = LessonSpec {
    id: "decisions-with-if-elif-and-else",
    title: "Decisions with if, elif and else",
    takeaways: &[
        "Exactly one branch of an if/elif/else chain runs.",
        "Order rules from most specific to most general.",
        "Test the boundary values on purpose.",
    ],
    scenes: &[
        SceneSpec {
            id: "one-condition-at-a-time-top-to-bottom",
            eyebrow: "SCENE 1 · THE CHAIN",
            title: "One condition at a time, top to bottom",
            body: &[
                "if runs its block when the condition is True; elif adds another test; else catches the rest.",
                "Exactly one branch runs - the first whose test is True. Change the score and watch the active branch move.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::BranchPath {
                start: 75,
                branches: &[(90, "Excellent"), (60, "Pass")],
                fallback: "Retry",
            }) },
        },
        SceneSpec {
            id: "specific-rules-first",
            eyebrow: "SCENE 2 · ORDER",
            title: "Specific rules first",
            body: &[
                "If score >= 60 came before score >= 90, a 95 would stop at Pass and the Excellent branch would never run.",
                "Write the most specific threshold first, then test the boundaries: exactly 90, exactly 60, and just below 60.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "else-catches-what-is-left",
            eyebrow: "SCENE 3 · ELSE",
            title: "else catches what is left",
            body: &[
                "else has no condition - it handles every value that failed the earlier tests.",
                "Keep it meaningful: if the remaining case is really an error, say so instead of silently treating it as normal.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "With score = 60, which branch runs?",
                options: &[
                    QuizOption { value: "pass", label: "Pass", feedback: "Correct - 60 >= 60, and 60 >= 90 was False." },
                    QuizOption { value: "excellent", label: "Excellent", feedback: "60 is below 90." },
                    QuizOption { value: "retry", label: "Retry", feedback: "Retry only runs when both earlier tests fail." },
                    QuizOption { value: "none", label: "No branch", feedback: "Exactly one branch always runs." },
                ],
                correct: "pass",
                explanation: "The chain tests 60 >= 90 first (False), then 60 >= 60 (True) - so Pass runs and else is skipped.",
            }),
        },
    ],
};

const LOOPS: LessonSpec = LessonSpec {
    id: "loops-and-repeated-work",
    title: "Loops and Repeated Work",
    takeaways: &[
        "for runs its block once per value.",
        "range excludes its stop value.",
        "Accumulate with a variable updated inside the loop.",
    ],
    scenes: &[
        SceneSpec {
            id: "a-for-loop-repeats-a-block",
            eyebrow: "SCENE 1 · FOR",
            title: "A for loop repeats a block",
            body: &[
                "for takes each value from a sequence in turn and runs the indented block once per value.",
                "The accumulator is created before the loop and updated inside it.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::LoopTrack) },
        },
        SceneSpec {
            id: "range-start-stop-step",
            eyebrow: "SCENE 2 · RANGE",
            title: "range(start, stop, step)",
            body: &[
                "range(stop) starts at 0 and excludes stop. range(start, stop) also excludes stop. A third argument is the step.",
                "If you need 1 through 5, the stop value is 6 - that is the classic off-by-one trap.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["for n in range(2, 8, 2):", "    print(n)"],
                output: &["2", "4", "6"],
            }) },
        },
        SceneSpec {
            id: "first-value-last-value",
            eyebrow: "SCENE 3 · TRACE",
            title: "First value, last value",
            body: &[
                "Before the loop the variable does not exist; on the last pass it holds the last value.",
                "Writing those two values down before you trace a loop prevents most off-by-one mistakes.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "What does range(1, 4) produce?",
                options: &[
                    QuizOption { value: "123", label: "1, 2, 3", feedback: "Correct - 4 is excluded." },
                    QuizOption { value: "1234", label: "1, 2, 3, 4", feedback: "The stop value is excluded." },
                    QuizOption { value: "0123", label: "0, 1, 2, 3", feedback: "With a start value the sequence begins at 1." },
                    QuizOption { value: "4", label: "4 values starting at 1", feedback: "It is three values: 1, 2, 3." },
                ],
                correct: "123",
                explanation: "range(1, 4) starts at 1 and stops before 4: 1, 2, 3.",
            }),
        },
    ],
};

const WHILE_LOOPS: LessonSpec = LessonSpec {
    id: "while-loops-break-and-continue",
    title: "While Loops, break and continue",
    takeaways: &[
        "while checks its condition before every pass.",
        "Guarantee progress or the loop never ends.",
        "break leaves; continue skips one pass.",
    ],
    scenes: &[
        SceneSpec {
            id: "repeat-until-the-condition-fails",
            eyebrow: "SCENE 1 · WHILE",
            title: "Repeat until the condition fails",
            body: &[
                "while checks its condition before every pass. Something inside the block must move the condition toward False, or it repeats forever.",
            ],
            kind: SceneKind::Explain { visual: Some(VisualSpec::CodeLines {
                lines: &["count = 3", "while count > 0:", "    print(count)", "    count -= 1", "print('Go!')"],
                output: &["3", "2", "1", "Go!"],
            }) },
        },
        SceneSpec {
            id: "break-leaves-continue-skips",
            eyebrow: "SCENE 2 · CONTROL",
            title: "break leaves, continue skips",
            body: &[
                "break leaves the loop immediately. continue skips the rest of this pass and jumps back to the condition.",
                "In a while loop, update the variable before continue - otherwise the loop may never progress.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "for-or-while",
            eyebrow: "SCENE 3 · CHOOSE",
            title: "for or while?",
            body: &[
                "Use for when the number of repetitions is known (or you iterate a collection). Use while when you repeat until a condition changes.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 4 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "A while loop runs forever. What is the most likely cause?",
                options: &[
                    QuizOption { value: "cond", label: "The condition never becomes False.", feedback: "Correct - nothing inside the block makes progress." },
                    QuizOption { value: "indent", label: "The block is indented.", feedback: "Indentation is required for the block to belong to the loop." },
                    QuizOption { value: "print", label: "It calls print().", feedback: "print() cannot keep a loop alive." },
                    QuizOption { value: "lines", label: "It has too many lines.", feedback: "Length is not the cause - missing progress is." },
                ],
                correct: "cond",
                explanation: "A while loop only stops when its condition becomes False (or on break). Update the tested value inside the block.",
            }),
        },
    ],
};

const ASSESSMENT: LessonSpec = LessonSpec {
    id: "module-2-assessment",
    title: "Module 2 Assessment",
    takeaways: &[
        "Read the code before answering.",
        "Trace loops value by value.",
        "Boundaries and updates cause most bugs.",
    ],
    scenes: &[
        SceneSpec {
            id: "module-2-readiness",
            eyebrow: "ASSESSMENT",
            title: "Module 2 readiness",
            body: &[
                "This assessment mixes comparisons, branches and loops. Predict the output before you answer - that is exactly the skill being checked.",
            ],
            kind: SceneKind::Explain { visual: None },
        },
        SceneSpec {
            id: "trace-a-loop",
            eyebrow: "QUESTION 1",
            title: "Trace a loop",
            body: &["for n in range(3): print(n)"],
            kind: SceneKind::Quiz(QuizSpec {
                question: "What does the program above display?",
                options: &[
                    QuizOption { value: "012", label: "0, 1, 2", feedback: "Correct - range(3) is 0, 1, 2." },
                    QuizOption { value: "123", label: "1, 2, 3", feedback: "range starts at 0 when only the stop is given." },
                    QuizOption { value: "0123", label: "0, 1, 2, 3", feedback: "The stop value is excluded." },
                    QuizOption { value: "3", label: "3", feedback: "print(n) prints each value, not the count." },
                ],
                correct: "012",
                explanation: "range(3) yields 0, 1, 2 - three passes.",
            }),
        },
        SceneSpec {
            id: "accumulate",
            eyebrow: "QUESTION 2",
            title: "Accumulate",
            body: &["total = 0", "for n in [2, 4, 6]: total += n"],
            kind: SceneKind::Quiz(QuizSpec {
                question: "What is total at the end?",
                options: &[
                    QuizOption { value: "12", label: "12", feedback: "Correct - 2 + 4 + 6." },
                    QuizOption { value: "6", label: "6", feedback: "That is only the last value." },
                    QuizOption { value: "3", label: "3", feedback: "That is the number of items." },
                    QuizOption { value: "24", label: "24", feedback: "That would be a product, not a sum." },
                ],
                correct: "12",
                explanation: "total starts at 0 and adds each item: 0 + 2 + 4 + 6 = 12.",
            }),
        },
        SceneSpec {
            id: "choose-a-condition",
            eyebrow: "QUESTION 3",
            title: "Choose a condition",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "Which condition is True when x = 5 but False when x = 3?",
                options: &[
                    QuizOption { value: "gt", label: "x > 4", feedback: "Correct - 5 > 4 is True, 3 > 4 is False." },
                    QuizOption { value: "lt", label: "x < 4", feedback: "That is True for 3 and False for 5 - reversed." },
                    QuizOption { value: "eq", label: "x == 3", feedback: "True only for 3." },
                    QuizOption { value: "neq", label: "x != 5", feedback: "False for 5 and True for 3 - reversed." },
                ],
                correct: "gt",
                explanation: "x > 4 holds for 5 and fails for 3.",
            }),
        },
    ],
};

pub fn lesson(sort_order: u32) -> Option<&'static LessonSpec> {
    match sort_order {
        1 => Some(&CONDITIONS),
        2 => Some(&DECISIONS),
        3 => Some(&LOOPS),
        4 => Some(&WHILE_LOOPS),
        5 => Some(&ASSESSMENT),
        _ => None,
    }
}
