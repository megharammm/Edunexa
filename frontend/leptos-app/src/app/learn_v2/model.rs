//! Data model for the V2 learning experience.
//!
//! Lessons are plain static data so every scene stays reviewable in one
//! place, and the player, the progress store and the tests share the same
//! shapes.

/// Stable activity id for an authored scene. Both the lesson slug and the
/// authored scene id are constants, so reordering or inserting scenes never
/// changes a student's saved progress or a reward idempotency key.
pub fn scene_activity_id(lesson_id: &str, scene_id: &str) -> String {
    format!("{lesson_id}:scene:{scene_id}")
}

/// Stable activity id for a curriculum practice step. Derived from the
/// curriculum step's own id, never from its array position.
pub fn step_activity_id(lesson_id: &str, step_id: &str) -> String {
    format!("{lesson_id}:step:{step_id}")
}

/// One V2 lesson: a short scene sequence sharing the visual system.
#[derive(Clone, Copy, Debug)]
pub struct LessonSpec {
    /// Stable identifier for debugging and tests (matches the lesson slug).
    pub id: &'static str,
    pub title: &'static str,
    /// Three short lines shown on the completion screen.
    pub takeaways: &'static [&'static str],
    pub scenes: &'static [SceneSpec],
}

/// One scene: a short read with a visual, or a knowledge check.
#[derive(Clone, Copy, Debug)]
pub struct SceneSpec {
    /// Stable activity id within the lesson. Never derived from its position:
    /// reordering or inserting scenes must not rewrite a student's saved
    /// progress or a reward idempotency key.
    pub id: &'static str,
    pub eyebrow: &'static str,
    pub title: &'static str,
    /// One to three short paragraphs. Never a wall of text.
    pub body: &'static [&'static str],
    pub kind: SceneKind,
}

#[derive(Clone, Copy, Debug)]
pub enum SceneKind {
    /// Reading scene, optionally with an animated, interactive visual.
    Explain { visual: Option<VisualSpec> },
    /// Knowledge check with immediate feedback.
    Quiz(QuizSpec),
    /// Hands-on coding: write, run and check real Python.
    Code(CodeSpec),
    /// Optional material, collapsed by default (for example installation).
    Appendix(AppendixSpec),
}

/// A code scene.
#[derive(Clone, Copy, Debug)]
pub enum CodeSpec {
    /// Reuse the step with this id from the guided lesson at the same
    /// position: its prompt, starter code, hints and checker stay in the
    /// curriculum, so the exercise cannot drift from the lesson.
    Curriculum { step_id: &'static str },
    /// First program: free-form code run through the playground endpoint
    /// with a simple expected-output check in the browser.
    FirstRun {
        prompt: &'static str,
        starter: &'static str,
        expected: &'static str,
    },
}

/// Optional appendix content, rendered collapsed.
#[derive(Clone, Copy, Debug)]
pub struct AppendixSpec {
    pub title: &'static str,
    pub body: &'static [&'static str],
}

/// Reusable animated visual kinds. Each maps to a component in
/// `visuals.rs` and can be parameterised by any lesson.
#[derive(Clone, Copy, Debug)]
pub enum VisualSpec {
    /// Ambiguous versus precise instructions, drawn by a turtle.
    InstructionTurtle,
    /// Input, processing, output pipeline with a travelling value.
    ValueFlow {
        left: i64,
        right: i64,
        operation: &'static str,
    },
    /// An ordered algorithm translating into program instructions.
    AlgorithmProgram,
    /// A short Python snippet that runs line by line with its output.
    CodeLines {
        lines: &'static [&'static str],
        output: &'static [&'static str],
    },
    /// Comparison statements revealing True or False one at a time.
    CompareValues {
        pairs: &'static [(&'static str, &'static str, &'static str, bool)],
    },
    /// A value walking an if / elif / else chain; the score is adjustable.
    BranchPath {
        start: i64,
        branches: &'static [(i64, &'static str)],
        fallback: &'static str,
    },
    /// A for loop over range(): each pass lights up and the total grows.
    LoopTrack,
}

#[derive(Clone, Copy, Debug)]
pub struct QuizSpec {
    pub question: &'static str,
    pub options: &'static [QuizOption],
    /// `QuizOption::value` of the correct option.
    pub correct: &'static str,
    /// Shown once the correct option is chosen.
    pub explanation: &'static str,
}

#[derive(Clone, Copy, Debug)]
pub struct QuizOption {
    pub value: &'static str,
    pub label: &'static str,
    /// Immediate feedback shown when this option is chosen.
    pub feedback: &'static str,
}
