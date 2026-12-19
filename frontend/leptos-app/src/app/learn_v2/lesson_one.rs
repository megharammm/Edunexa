//! Module 1, Lesson 1: Understanding Programming and Algorithms.
//!
//! Five scenes: a first real Python run, three animated explanations and a
//! knowledge check. The objectives of the legacy lesson are preserved: what
//! programming is, why instructions must be precise, input/processing/output,
//! and algorithm versus program.

use super::model::*;

pub const LESSON: LessonSpec = LessonSpec {
    id: "understanding-programming-and-algorithms",
    title: "Understanding Programming and Algorithms",
    takeaways: &[
        "Computers follow exact instructions, not intentions.",
        "Every program turns input into output through processing.",
        "An algorithm is the plan; a program is the plan in code.",
    ],
    scenes: &[
        SceneSpec {
            id: "type-your-first-line-of-python",
            eyebrow: "SCENE 1 · YOUR FIRST PROGRAM",
            title: "Type your first line of Python",
            body: &[
                "Welcome! You do not need to install anything: the editor below runs Python for you.",
                "Type the program exactly as shown and press Run code. This is the whole job - you give exact instructions, and the computer follows them.",
            ],
            kind: SceneKind::Code(CodeSpec::FirstRun {
                prompt: "Write a program that displays exactly: Hello, Python!",
                starter: "# Type your first program below\n",
                expected: "Hello, Python!",
            }),
        },
        SceneSpec {
            id: "computers-follow-instructions-not-intentions",
            eyebrow: "SCENE 2 · THINK LIKE A COMPUTER",
            title: "Computers follow instructions, not intentions",
            body: &[
                "A computer does exactly what you write - nothing more. \"Draw a square\" sounds clear to you, but the machine has no idea what a square is unless you describe every move.",
                "Try both instructions below and watch what the turtle does.",
            ],
            kind: SceneKind::Explain {
                visual: Some(VisualSpec::InstructionTurtle),
            },
        },
        SceneSpec {
            id: "every-program-turns-input-into-output",
            eyebrow: "SCENE 3 · INPUT → PROCESSING → OUTPUT",
            title: "Every program turns input into output",
            body: &[
                "A calculator takes two numbers, adds them, and shows the result. That is the same shape as every program: something goes in, work happens, something comes out.",
                "Press play to follow the values through the machine.",
            ],
            kind: SceneKind::Explain {
                visual: Some(VisualSpec::ValueFlow {
                    left: 120,
                    right: 80,
                    operation: "Addition",
                }),
            },
        },
        SceneSpec {
            id: "an-algorithm-is-the-plan-a-program-is-the-plan-in-code",
            eyebrow: "SCENE 4 · PLAN VS PROGRAM",
            title: "An algorithm is the plan. A program is the plan in code.",
            body: &[
                "An algorithm is an ordered list of steps anyone could follow. A program is that same plan written in a language a computer can execute.",
            ],
            kind: SceneKind::Explain {
                visual: Some(VisualSpec::AlgorithmProgram),
            },
        },
        SceneSpec {
            id: "quick-check",
            eyebrow: "SCENE 5 · YOUR TURN",
            title: "Quick check",
            body: &[],
            kind: SceneKind::Quiz(QuizSpec {
                question: "Which statement best describes an algorithm?",
                options: &[
                    QuizOption {
                        value: "plan",
                        label: "An ordered plan for solving a problem.",
                        feedback: "Correct - the plan is independent of any programming language.",
                    },
                    QuizOption {
                        value: "code",
                        label: "A finished program written in Python.",
                        feedback: "A program implements an algorithm, but the algorithm itself is just the plan.",
                    },
                    QuizOption {
                        value: "machine",
                        label: "A special instruction that only computers understand.",
                        feedback: "Algorithms are written for people too - like a recipe. Computers run programs that follow them.",
                    },
                    QuizOption {
                        value: "random",
                        label: "A random sequence of steps that usually works.",
                        feedback: "The steps must be ordered and complete, not random.",
                    },
                ],
                correct: "plan",
                explanation: "An algorithm is the ordered plan. A program expresses that plan in a language like Python.",
            }),
        },
    ],
};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lesson_opens_with_a_first_run_and_ends_with_a_quiz() {
        assert_eq!(LESSON.scenes.len(), 5);
        assert!(matches!(
            LESSON.scenes[0].kind,
            SceneKind::Code(CodeSpec::FirstRun { .. })
        ));
        for scene in &LESSON.scenes[1..4] {
            assert!(matches!(scene.kind, SceneKind::Explain { .. }));
            assert!(!scene.body.is_empty());
            assert!(scene.body.iter().all(|paragraph| paragraph.len() < 400));
        }
        let SceneKind::Quiz(quiz) = LESSON.scenes[4].kind else {
            panic!("last scene must be the knowledge check");
        };
        assert!(quiz.options.iter().any(|option| option.value == quiz.correct));
        assert!(quiz.options.iter().all(|option| !option.feedback.is_empty()));
        assert!(!quiz.explanation.is_empty());
    }

    #[test]
    fn at_least_two_scenes_have_visuals() {
        let visuals = LESSON
            .scenes
            .iter()
            .filter(|scene| matches!(scene.kind, SceneKind::Explain { visual: Some(_) }))
            .count();
        assert!(visuals >= 2);
    }
}
