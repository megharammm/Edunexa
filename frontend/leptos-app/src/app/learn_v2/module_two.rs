//! Module 2: conditions, decisions, loops and the assessment.

use super::model::*;

const DECISION_BAND_CASES: &[AuthoredTestCase] = &[
    AuthoredTestCase {
        inputs: &[AuthoredTestInput {
            variable: "score",
            value: 59,
        }],
        expected_output: "Retry",
    },
    AuthoredTestCase {
        inputs: &[AuthoredTestInput {
            variable: "score",
            value: 60,
        }],
        expected_output: "Pass",
    },
    AuthoredTestCase {
        inputs: &[AuthoredTestInput {
            variable: "score",
            value: 89,
        }],
        expected_output: "Pass",
    },
    AuthoredTestCase {
        inputs: &[AuthoredTestInput {
            variable: "score",
            value: 90,
        }],
        expected_output: "Excellent",
    },
    AuthoredTestCase {
        inputs: &[AuthoredTestInput {
            variable: "score",
            value: 95,
        }],
        expected_output: "Excellent",
    },
];

const TOTAL_CASES: &[AuthoredTestCase] = &[
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "start",
                value: 2,
            },
            AuthoredTestInput {
                variable: "stop",
                value: 5,
            },
            AuthoredTestInput {
                variable: "total",
                value: 3,
            },
        ],
        expected_output: "12",
    },
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "start",
                value: 0,
            },
            AuthoredTestInput {
                variable: "stop",
                value: 3,
            },
            AuthoredTestInput {
                variable: "total",
                value: 5,
            },
        ],
        expected_output: "8",
    },
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "start",
                value: 4,
            },
            AuthoredTestInput {
                variable: "stop",
                value: 4,
            },
            AuthoredTestInput {
                variable: "total",
                value: 7,
            },
        ],
        expected_output: "7",
    },
];

const ASSESSMENT_CONDITION_CASES: &[AuthoredTestCase] = &[
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "score",
                value: 59,
            },
            AuthoredTestInput {
                variable: "attendance",
                value: 75,
            },
        ],
        expected_output: "False",
    },
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "score",
                value: 60,
            },
            AuthoredTestInput {
                variable: "attendance",
                value: 75,
            },
        ],
        expected_output: "True",
    },
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "score",
                value: 60,
            },
            AuthoredTestInput {
                variable: "attendance",
                value: 74,
            },
        ],
        expected_output: "False",
    },
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "score",
                value: 61,
            },
            AuthoredTestInput {
                variable: "attendance",
                value: 76,
            },
        ],
        expected_output: "True",
    },
];

const RANGE_CASES: &[AuthoredTestCase] = &[
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "start",
                value: 1,
            },
            AuthoredTestInput {
                variable: "stop",
                value: 4,
            },
        ],
        expected_output: "1\n2\n3",
    },
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "start",
                value: 5,
            },
            AuthoredTestInput {
                variable: "stop",
                value: 5,
            },
        ],
        expected_output: "",
    },
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "start",
                value: 3,
            },
            AuthoredTestInput {
                variable: "stop",
                value: 7,
            },
        ],
        expected_output: "3\n4\n5\n6",
    },
];

const TRACE_CONTROL_CASES: &[AuthoredTestCase] = &[
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "start",
                value: 0,
            },
            AuthoredTestInput {
                variable: "stop",
                value: 6,
            },
            AuthoredTestInput {
                variable: "skip_at",
                value: 1,
            },
            AuthoredTestInput {
                variable: "stop_at",
                value: 4,
            },
        ],
        expected_output: "Check 0\nKeep 0\nCheck 1\nSkip 1\nCheck 2\nKeep 2\nCheck 3\nKeep 3\nCheck 4\nBreak 4",
    },
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "start",
                value: 2,
            },
            AuthoredTestInput {
                variable: "stop",
                value: 7,
            },
            AuthoredTestInput {
                variable: "skip_at",
                value: 4,
            },
            AuthoredTestInput {
                variable: "stop_at",
                value: 5,
            },
        ],
        expected_output: "Check 2\nKeep 2\nCheck 3\nKeep 3\nCheck 4\nSkip 4\nCheck 5\nBreak 5",
    },
];

const WHILE_CASES: &[AuthoredTestCase] = &[
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "count",
                value: 2,
            },
            AuthoredTestInput {
                variable: "limit",
                value: 5,
            },
        ],
        expected_output: "2\n3\n4",
    },
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "count",
                value: 0,
            },
            AuthoredTestInput {
                variable: "limit",
                value: 2,
            },
        ],
        expected_output: "0\n1",
    },
    AuthoredTestCase {
        inputs: &[
            AuthoredTestInput {
                variable: "count",
                value: 4,
            },
            AuthoredTestInput {
                variable: "limit",
                value: 4,
            },
        ],
        expected_output: "",
    },
];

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
            kind: SceneKind::Explain {
                visual: Some(VisualSpec::CompareValues {
                    pairs: &[
                        ("7", ">=", "7", true),
                        ("3", "!=", "3", false),
                        ("10", "<=", "9", false),
                    ],
                }),
            },
        },
        SceneSpec {
            id: "and-or-and-not-combine-answers",
            eyebrow: "SCENE 2 · COMBINING TESTS",
            title: "and, or and not combine answers",
            body: &[
                "and needs both sides True; or needs one; not flips the answer.",
                "Evaluate each side first, then combine - exactly like Python does.",
            ],
            kind: SceneKind::Explain {
                visual: Some(VisualSpec::CodeLines {
                    lines: &[
                        "print(5 > 3 and 2 > 4)",
                        "print(5 > 3 or 2 > 4)",
                        "print(not 5 > 3)",
                    ],
                    output: &["False", "True", "False"],
                }),
            },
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
                    QuizOption {
                        value: "zero",
                        label: "0",
                        feedback: "Correct - 0 counts as False.",
                    },
                    QuizOption {
                        value: "str0",
                        label: "'0'",
                        feedback: "A non-empty string is truthy, even '0'.",
                    },
                    QuizOption {
                        value: "neg",
                        label: "-1",
                        feedback: "Any non-zero number is truthy.",
                    },
                    QuizOption {
                        value: "strfalse",
                        label: "'False'",
                        feedback: "Non-empty text is truthy - only the empty string is falsy.",
                    },
                ],
                correct: "zero",
                explanation: "0, 0.0, '', None and False are falsy; '0', 'False' and -1 are truthy.",
            }),
        },
        SceneSpec {
            id: "predict-boundary-booleans",
            eyebrow: "SCENE 5 · PREDICT",
            title: "Predict both boundary results",
            body: &[
                "Before running code, decide what Python prints when the score is exactly the pass mark.",
            ],
            kind: SceneKind::Quiz(QuizSpec {
                question: "With score = 60, what do these lines print in order?\n\nprint(score > 60)\nprint(score >= 60)",
                options: &[
                    QuizOption {
                        value: "false-true",
                        label: "False, then True",
                        feedback: "Correct. 60 is not greater than 60, but it is greater than or equal to 60.",
                    },
                    QuizOption {
                        value: "true-true",
                        label: "True, then True",
                        feedback: "The first test uses >, which excludes a value equal to 60. Only >= includes the boundary.",
                    },
                    QuizOption {
                        value: "false-false",
                        label: "False, then False",
                        feedback: "The second test includes equality: 60 >= 60 is True.",
                    },
                    QuizOption {
                        value: "true-false",
                        label: "True, then False",
                        feedback: "The results are reversed: > excludes equality and >= includes it.",
                    },
                ],
                correct: "false-true",
                explanation: "The operators differ only at equality: 60 > 60 is False, while 60 >= 60 is True.",
            }),
        },
        SceneSpec {
            id: "write-a-boolean-boundary-check",
            eyebrow: "SCENE 6 · WRITE AND TEST",
            title: "Write a Boolean condition",
            body: &[
                "Now write the comparison yourself. The checker changes score to 59, 60 and 61 so a fixed True or False cannot pass.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "write-a-boolean-boundary-check",
                prompt: "With score = 60, print whether the score is at least 60. Use a comparison so the answer changes when the score changes.",
                instructions: &[
                    "Keep the score assignment in the starter.",
                    "Write a Boolean comparison and print its result.",
                    "Predict the result for 59, 60 and 61 before checking.",
                ],
                starter: "score = 60\n# Write a comparison and print its True/False result\n",
                expected_output: "True",
                expected_behaviour: "The console prints True for 60. The server also checks 59 (False), 60 (True) and 61 (True).",
                hints: &[
                    "At least 60 includes 60 itself.",
                    "Use a comparison operator rather than printing a fixed Boolean.",
                    "For example, print(score >= 60) uses the current score and includes equality.",
                ],
                explanation: "The program must use the current score: 59 is below the boundary, 60 is on it, and 61 is above it. That is why >= prints False, True, True.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::ComparisonBoundary {
                    variable: "score",
                    threshold: 60,
                },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: Some("True"),
                    example_output: "",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 0,
                    min_comments: 0,
                    min_print_calls: 1,
                    source_requires: &[super::super::SourceRule {
                        pattern: "(?:==|!=|<=|>=|<|>)",
                        flags: "",
                        message: "Write a comparison that reads the score and produces a Boolean value.",
                    }],
                    source_forbids: &[],
                    failure: "For score = 60 the console should print True. Compare score with the boundary and print the Boolean result.",
                },
            })),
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
            kind: SceneKind::Explain {
                visual: Some(VisualSpec::BranchPath {
                    start: 75,
                    branches: &[(90, "Excellent"), (60, "Pass")],
                    fallback: "Retry",
                }),
            },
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
                    QuizOption {
                        value: "pass",
                        label: "Pass",
                        feedback: "Correct - 60 >= 60, and 60 >= 90 was False.",
                    },
                    QuizOption {
                        value: "excellent",
                        label: "Excellent",
                        feedback: "60 is below 90.",
                    },
                    QuizOption {
                        value: "retry",
                        label: "Retry",
                        feedback: "Retry only runs when both earlier tests fail.",
                    },
                    QuizOption {
                        value: "none",
                        label: "No branch",
                        feedback: "Exactly one branch always runs.",
                    },
                ],
                correct: "pass",
                explanation: "The chain tests 60 >= 90 first (False), then 60 >= 60 (True) - so Pass runs and else is skipped.",
            }),
        },
        SceneSpec {
            id: "write-the-full-branch-chain",
            eyebrow: "SCENE 5 · WRITE THE CHAIN",
            title: "Turn the branch path into Python",
            body: &[
                "Use the same Excellent / Pass / Retry decisions shown in the BranchPath visual. Write all three branches, then the next activity checks boundary scores.",
            ],
            kind: SceneKind::Code(CodeSpec::Curriculum {
                step_id: "guided-branch",
            }),
        },
        SceneSpec {
            id: "test-score-bands-at-boundaries",
            eyebrow: "SCENE 6 · TEST ALL THREE BRANCHES",
            title: "Check which branch actually runs",
            body: &[
                "A correct chain must choose exactly one matching label. The checker re-runs your code below, at and above both cut-offs.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "test-score-bands-at-boundaries",
                prompt: "Write an if/elif/else chain for score = 82: print Excellent at 90 or above, Pass at 60 or above, and Retry otherwise.",
                instructions: &[
                    "Test the higher threshold (90) before the lower threshold (60).",
                    "Print exactly one matching label from the branch that runs.",
                    "Check that 59, 60, 89, 90 and 95 select Retry, Pass, Pass, Excellent and Excellent.",
                ],
                starter: "score = 82\n# Write the complete if / elif / else chain\n",
                expected_output: "Pass",
                expected_behaviour: "82 selects Pass; changed-value checks also verify the Retry, Pass and Excellent branches.",
                hints: &[
                    "Start with if score >= 90 so the highest band gets first chance.",
                    "Use elif score >= 60 for the middle band and else for what remains.",
                    "At 60, the first test is False and the second is True; at 90, the first test is True.",
                ],
                explanation: "Python checks the chain from top to bottom and runs only the first True branch. The server checks 59, 60, 89, 90 and 95, so the output must follow the score rather than stay hard-coded.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::InputCases {
                    cases: DECISION_BAND_CASES,
                },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: Some("Pass"),
                    example_output: "",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 0,
                    min_comments: 0,
                    min_print_calls: 1,
                    source_requires: &[
                        super::super::SourceRule {
                            pattern: "\\bif\\b",
                            flags: "",
                            message: "Begin a real decision chain with if.",
                        },
                        super::super::SourceRule {
                            pattern: "\\belif\\b",
                            flags: "",
                            message: "Use elif for the middle score band.",
                        },
                        super::super::SourceRule {
                            pattern: "\\belse\\s*:",
                            flags: "",
                            message: "Use else: for scores below 60.",
                        },
                    ],
                    source_forbids: &[],
                    failure: "The console should show Pass for score 82. Build all three branches in threshold order.",
                },
            })),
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
            kind: SceneKind::Explain {
                visual: Some(VisualSpec::LoopTrack),
            },
        },
        SceneSpec {
            id: "range-start-stop-step",
            eyebrow: "SCENE 2 · RANGE",
            title: "range(start, stop, step)",
            body: &[
                "range(stop) starts at 0 and excludes stop. range(start, stop) also excludes stop. A third argument is the step.",
                "If you need 1 through 5, the stop value is 6 - that is the classic off-by-one trap.",
            ],
            kind: SceneKind::Explain {
                visual: Some(VisualSpec::CodeLines {
                    lines: &["for n in range(2, 8, 2):", "    print(n)"],
                    output: &["2", "4", "6"],
                }),
            },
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
                    QuizOption {
                        value: "123",
                        label: "1, 2, 3",
                        feedback: "Correct - 4 is excluded.",
                    },
                    QuizOption {
                        value: "1234",
                        label: "1, 2, 3, 4",
                        feedback: "The stop value is excluded.",
                    },
                    QuizOption {
                        value: "0123",
                        label: "0, 1, 2, 3",
                        feedback: "With a start value the sequence begins at 1.",
                    },
                    QuizOption {
                        value: "4",
                        label: "4 values starting at 1",
                        feedback: "It is three values: 1, 2, 3.",
                    },
                ],
                correct: "123",
                explanation: "range(1, 4) starts at 1 and stops before 4: 1, 2, 3.",
            }),
        },
        SceneSpec {
            id: "independent-range-bounds",
            eyebrow: "SCENE 5 · INDEPENDENT LOOP",
            title: "Choose the loop bounds",
            body: &[
                "Write a for loop that prints each value from start up to—but not including—stop. Then test a different range, including an empty one.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "independent-range-bounds",
                prompt: "With start = 2 and stop = 6, print each value in range(start, stop) on its own line.",
                instructions: &[
                    "Write one for loop over range(start, stop).",
                    "Print the loop variable inside the loop.",
                    "Remember that stop is excluded; the server also tries other start/stop pairs.",
                ],
                starter: "start = 2\nstop = 6\n# Write your for loop here\n",
                expected_output: "2\n3\n4\n5",
                expected_behaviour: "The first value is included and the stop value is not; changed ranges are checked too.",
                hints: &[
                    "The loop heading begins with for and ends with a colon.",
                    "Use both variables as the two arguments to range().",
                    "Indent one print(value) under the loop; do not add stop to the output.",
                ],
                explanation: "range(start, stop) includes start and stops before stop. The checker varies both inputs, including start == stop, to catch copied output and off-by-one bounds.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::InputCases { cases: RANGE_CASES },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: Some("2\n3\n4\n5"),
                    example_output: "",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 0,
                    min_comments: 0,
                    min_print_calls: 1,
                    source_requires: &[super::super::SourceRule {
                        pattern: "\\bfor\\s+\\w+\\s+in\\s+range\\s*\\(",
                        flags: "",
                        message: "Use a for loop over range(start, stop) so Python generates each value.",
                    }],
                    source_forbids: &[],
                    failure: "Print the values generated by range(start, stop). The stop is not part of the sequence.",
                },
            })),
        },
        SceneSpec {
            id: "accumulate-a-changed-range",
            eyebrow: "SCENE 6 · ACCUMULATE",
            title: "Add each pass to a running total",
            body: &[
                "An accumulator carries a result from one iteration to the next: create it before the loop, update it inside, and display it after.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "accumulate-a-changed-range",
                prompt: "Start total at 10, add every value from range(1, 5), then print the final total.",
                instructions: &[
                    "Use total as the accumulator and initialize it before the loop.",
                    "Loop over start and stop with range().",
                    "Add each loop value once, then print total after the loop.",
                ],
                starter: "start = 1\nstop = 5\ntotal = 10\n# Add the range values to total and print the result\n",
                expected_output: "20",
                expected_behaviour: "The total is 20 for the starter values; changed starts, stops and starting totals are tested.",
                hints: &[
                    "The accumulator starts at 10 before the loop begins.",
                    "Inside the loop, update total using the current loop value.",
                    "Print the finished total after the loop, not once per pass.",
                ],
                explanation: "The starter adds 1 + 2 + 3 + 4 to 10, giving 20. The checker changes the bounds and starting total so a fixed answer cannot pass.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::InputCases { cases: TOTAL_CASES },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: Some("20"),
                    example_output: "",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 0,
                    min_comments: 0,
                    min_print_calls: 1,
                    source_requires: &[
                        super::super::SourceRule {
                            pattern: "\\bfor\\s+\\w+\\s+in\\s+range\\s*\\(",
                            flags: "",
                            message: "Loop over the range so each value is added once.",
                        },
                        super::super::SourceRule {
                            pattern: "\\btotal\\s*(?:\\+=|=\\s*(?:total\\s*\\+|\\w+\\s*\\+\\s*total))",
                            flags: "",
                            message: "Use total as an accumulator and add the current loop value inside the loop.",
                        },
                    ],
                    source_forbids: &[],
                    failure: "The console should show 20. Initialize total before the loop, update it on every pass, and print it after.",
                },
            })),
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
            kind: SceneKind::Explain {
                visual: Some(VisualSpec::CodeLines {
                    lines: &[
                        "count = 3",
                        "while count > 0:",
                        "    print(count)",
                        "    count -= 1",
                        "print('Go!')",
                    ],
                    output: &["3", "2", "1", "Go!"],
                }),
            },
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
                    QuizOption {
                        value: "cond",
                        label: "The condition never becomes False.",
                        feedback: "Correct - nothing inside the block makes progress.",
                    },
                    QuizOption {
                        value: "indent",
                        label: "The block is indented.",
                        feedback: "Indentation is required for the block to belong to the loop.",
                    },
                    QuizOption {
                        value: "print",
                        label: "It calls print().",
                        feedback: "print() cannot keep a loop alive.",
                    },
                    QuizOption {
                        value: "lines",
                        label: "It has too many lines.",
                        feedback: "Length is not the cause - missing progress is.",
                    },
                ],
                correct: "cond",
                explanation: "A while loop only stops when its condition becomes False (or on break). Update the tested value inside the block.",
            }),
        },
        SceneSpec {
            id: "trace-break-and-continue",
            eyebrow: "SCENE 5 · TRACE CONTROL FLOW",
            title: "Trace what break and continue skip",
            body: &[
                "Print a trace before each decision. continue skips the rest of just that pass; break ends the loop immediately.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "trace-break-and-continue",
                prompt: "Trace values in range(start, stop): print Check n each pass, Skip n and continue at skip_at, and Break n and stop_at. Print Keep n for values that reach the end of the loop body.",
                instructions: &[
                    "Use one for loop over range(start, stop).",
                    "Print Check with the current value before either control statement.",
                    "At skip_at, print Skip and continue; at stop_at, print Break and use break.",
                    "Print Keep only when neither control statement ran.",
                ],
                starter: "start = 1\nstop = 8\nskip_at = 3\nstop_at = 6\n# Write the loop trace\n",
                expected_output: "Check 1\nKeep 1\nCheck 2\nKeep 2\nCheck 3\nSkip 3\nCheck 4\nKeep 4\nCheck 5\nKeep 5\nCheck 6\nBreak 6",
                expected_behaviour: "The skip value has no Keep line, and values after the break value are never checked.",
                hints: &[
                    "Print Check before testing skip_at and stop_at.",
                    "Use continue after the Skip line so Keep is skipped for that value.",
                    "Use break after the Break line; it exits the loop, so later values produce no trace.",
                ],
                explanation: "The trace shows both control statements: continue moves to the next value, while break prevents every later pass. The checker changes the bounds and both control values.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::InputCases {
                    cases: TRACE_CONTROL_CASES,
                },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: Some(
                        "Check 1\nKeep 1\nCheck 2\nKeep 2\nCheck 3\nSkip 3\nCheck 4\nKeep 4\nCheck 5\nKeep 5\nCheck 6\nBreak 6",
                    ),
                    example_output: "",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 0,
                    min_comments: 0,
                    min_print_calls: 4,
                    source_requires: &[
                        super::super::SourceRule {
                            pattern: "\\bfor\\s+\\w+\\s+in\\s+range\\s*\\(",
                            flags: "",
                            message: "Use a for loop over the controlled range.",
                        },
                        super::super::SourceRule {
                            pattern: "\\bcontinue\\b",
                            flags: "",
                            message: "Use continue to skip the rest of the selected pass.",
                        },
                        super::super::SourceRule {
                            pattern: "\\bbreak\\b",
                            flags: "",
                            message: "Use break to leave the loop at the stop value.",
                        },
                    ],
                    source_forbids: &[],
                    failure: "Compare each trace line. continue should skip Keep for one value; break should stop all later values.",
                },
            })),
        },
        SceneSpec {
            id: "repair-while-loop-progress",
            eyebrow: "SCENE 6 · REPAIR THE LOOP",
            title: "Repair a loop that cannot reach its stop",
            body: &[
                "This starter moves count away from limit, so the condition stays True. Repair its progress and let the while loop finish.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "repair-while-loop-progress",
                prompt: "Repair the while loop so it prints count from its starting value up to (but not including) limit, then stops. Keep a while loop; do not replace it with for.",
                instructions: &[
                    "Trace count after the first pass: it starts at 0 and currently decreases.",
                    "Add print(count) inside the loop, then make the update move count toward limit.",
                    "The server checks additional starting values and a case where count already equals limit.",
                ],
                starter: "count = 0\nlimit = 3\nwhile count < limit:\n    count -= 1\n",
                expected_output: "0\n1\n2",
                expected_behaviour: "The loop prints 0, 1, 2 and stops at 3; changed inputs verify progress and the zero-pass boundary.",
                hints: &[
                    "After the first pass the current update makes count smaller, not closer to 3.",
                    "Add print(count) inside the loop so each pass is visible, then update count toward limit.",
                    "Increase count by 1 inside the loop after printing it.",
                ],
                explanation: "The starter's count -= 1 moves away from the stopping boundary and hits the interpreter's execution limit. Print the value and increase count so the condition becomes false at the limit; changed-input tests ensure it also works from other starts.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::InputCases { cases: WHILE_CASES },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: Some("0\n1\n2"),
                    example_output: "",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 0,
                    min_comments: 0,
                    min_print_calls: 1,
                    source_requires: &[super::super::SourceRule {
                        pattern: "\\bwhile\\b",
                        flags: "",
                        message: "Keep the while loop and repair the tested value or stopping condition.",
                    }],
                    source_forbids: &[],
                    failure: "The loop should print 0, 1, 2 and stop. Check whether count moves toward the limit on every pass.",
                },
            })),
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
                    QuizOption {
                        value: "012",
                        label: "0, 1, 2",
                        feedback: "Correct - range(3) is 0, 1, 2.",
                    },
                    QuizOption {
                        value: "123",
                        label: "1, 2, 3",
                        feedback: "range starts at 0 when only the stop is given.",
                    },
                    QuizOption {
                        value: "0123",
                        label: "0, 1, 2, 3",
                        feedback: "The stop value is excluded.",
                    },
                    QuizOption {
                        value: "3",
                        label: "3",
                        feedback: "print(n) prints each value, not the count.",
                    },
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
                    QuizOption {
                        value: "12",
                        label: "12",
                        feedback: "Correct - 2 + 4 + 6.",
                    },
                    QuizOption {
                        value: "6",
                        label: "6",
                        feedback: "That is only the last value.",
                    },
                    QuizOption {
                        value: "3",
                        label: "3",
                        feedback: "That is the number of items.",
                    },
                    QuizOption {
                        value: "24",
                        label: "24",
                        feedback: "That would be a product, not a sum.",
                    },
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
                    QuizOption {
                        value: "gt",
                        label: "x > 4",
                        feedback: "Correct - 5 > 4 is True, 3 > 4 is False.",
                    },
                    QuizOption {
                        value: "lt",
                        label: "x < 4",
                        feedback: "That is True for 3 and False for 5 - reversed.",
                    },
                    QuizOption {
                        value: "eq",
                        label: "x == 3",
                        feedback: "True only for 3.",
                    },
                    QuizOption {
                        value: "neq",
                        label: "x != 5",
                        feedback: "False for 5 and True for 3 - reversed.",
                    },
                ],
                correct: "gt",
                explanation: "x > 4 holds for 5 and fails for 3.",
            }),
        },
        SceneSpec {
            id: "assessment-condition-behavior",
            eyebrow: "ASSESSMENT · CONDITIONS",
            title: "Check both parts of a condition",
            body: &[
                "Write the Boolean rule yourself: both the score and attendance must meet their minimums. The changed-value checks test each boundary separately.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "assessment-condition-behavior",
                prompt: "Print True only when score is at least 60 AND attendance is at least 75. For the starter values, the answer is True.",
                instructions: &[
                    "Keep the two starter values.",
                    "Write both comparisons and combine them with and.",
                    "Predict what happens when either one falls just below its boundary.",
                ],
                starter: "score = 60\nattendance = 75\n# Print whether both requirements are met\n",
                expected_output: "True",
                expected_behaviour: "Both minimum values qualify; the checker lowers each input in turn and verifies the combined result.",
                hints: &[
                    "At the starter values, both comparisons are True.",
                    "and is True only when both sides are True.",
                    "Print one combined Boolean expression using the current score and attendance.",
                ],
                explanation: "The boundary values 60 and 75 are included, but falling below either one makes the combined and condition False.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::InputCases {
                    cases: ASSESSMENT_CONDITION_CASES,
                },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: Some("True"),
                    example_output: "",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 0,
                    min_comments: 0,
                    min_print_calls: 1,
                    source_requires: &[
                        super::super::SourceRule {
                            pattern: "\\band\\b",
                            flags: "",
                            message: "Use and because both the score and attendance rules must pass.",
                        },
                        super::super::SourceRule {
                            pattern: "(?:==|!=|<=|>=|<|>)",
                            flags: "",
                            message: "Compare the current inputs with their minimum values.",
                        },
                    ],
                    source_forbids: &[],
                    failure: "The starter values should produce True. Check that both comparisons are combined with and.",
                },
            })),
        },
        SceneSpec {
            id: "assessment-decision-boundaries",
            eyebrow: "ASSESSMENT · BRANCHING",
            title: "Select the matching result branch",
            body: &[
                "Demonstrate all three score bands with a real decision chain. Your output must change when the score crosses either boundary.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "assessment-decision-boundaries",
                prompt: "Write the Excellent / Pass / Retry if/elif/else chain for score = 82.",
                instructions: &[
                    "Check score >= 90 before score >= 60.",
                    "Print Excellent, Pass or Retry in the matching branch.",
                    "The server checks below, at and above both cut-offs.",
                ],
                starter: "score = 82\n# Build the full three-branch decision\n",
                expected_output: "Pass",
                expected_behaviour: "82 prints Pass; all five changed scores must select the correct one of three labels.",
                hints: &[
                    "The highest threshold should come first so it is not hidden by a lower one.",
                    "Use elif for the pass threshold and else for the remaining scores.",
                    "At 60 the result is Pass; at 90 it changes to Excellent; below 60 it is Retry.",
                ],
                explanation: "The chain runs the first True branch, so boundary order determines whether 59, 60, 89 and 90 receive Retry, Pass, Pass and Excellent.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::InputCases {
                    cases: DECISION_BAND_CASES,
                },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: Some("Pass"),
                    example_output: "",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 0,
                    min_comments: 0,
                    min_print_calls: 1,
                    source_requires: &[
                        super::super::SourceRule {
                            pattern: "\\bif\\b",
                            flags: "",
                            message: "Start with an if condition for the highest band.",
                        },
                        super::super::SourceRule {
                            pattern: "\\belif\\b",
                            flags: "",
                            message: "Add an elif for the middle band.",
                        },
                        super::super::SourceRule {
                            pattern: "\\belse\\s*:",
                            flags: "",
                            message: "Finish with else: for scores below the pass mark.",
                        },
                    ],
                    source_forbids: &[],
                    failure: "For score 82, print Pass. Write all three branches in descending threshold order.",
                },
            })),
        },
        SceneSpec {
            id: "assessment-loop-accumulator",
            eyebrow: "ASSESSMENT · LOOPS",
            title: "Accumulate a range with changed inputs",
            body: &[
                "Use a loop and a running total. This final code check changes the start, stop and initial total to catch copied answers and range-bound mistakes.",
            ],
            kind: SceneKind::Code(CodeSpec::Authored(&AuthoredCodeSpec {
                id: "assessment-loop-accumulator",
                prompt: "Add every value in range(start, stop) to total = 0, then print the final total.",
                instructions: &[
                    "Initialize total before the loop.",
                    "Loop from start up to but not including stop.",
                    "Update the accumulator once per value and print it after the loop.",
                ],
                starter: "start = 1\nstop = 5\ntotal = 0\n# Add the range values to total and print once\n",
                expected_output: "10",
                expected_behaviour: "The starter range totals 10; the checker also changes both bounds and the starting total.",
                hints: &[
                    "range(start, stop) does not include stop.",
                    "Create total = 0 before entering the loop.",
                    "Use total += value (or an equivalent update) inside the loop, then print total after it.",
                ],
                explanation: "The starter adds 1 + 2 + 3 + 4. Re-running with different ranges and starting totals verifies the accumulator really uses each input.",
                #[cfg(feature = "ssr")]
                output_rule: AuthoredOutputRule::InputCases { cases: TOTAL_CASES },
                #[cfg(feature = "ssr")]
                check: super::super::CodeCheck {
                    exact_output: Some("10"),
                    example_output: "",
                    output_pattern: "",
                    output_pattern_flags: "",
                    pattern_message: "",
                    min_output_lines: 0,
                    min_comments: 0,
                    min_print_calls: 1,
                    source_requires: &[
                        super::super::SourceRule {
                            pattern: "\\bfor\\s+\\w+\\s+in\\s+range\\s*\\(",
                            flags: "",
                            message: "Loop over range(start, stop) so the total uses each value.",
                        },
                        super::super::SourceRule {
                            pattern: "\\btotal\\s*(?:\\+=|=\\s*(?:total\\s*\\+|\\w+\\s*\\+\\s*total))",
                            flags: "",
                            message: "Update total as an accumulator inside the loop.",
                        },
                    ],
                    source_forbids: &[],
                    failure: "The total should be 10 for the starter range. Add every value inside the loop and print the result after.",
                },
            })),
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
