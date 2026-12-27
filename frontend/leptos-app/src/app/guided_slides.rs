// Slide-based presentation of the guided Python curriculum.
//
// A slide is a pure projection of the existing curriculum data: every slide
// points back to the step it belongs to, so progress, unlock and completion
// keep using exactly the same rules as the step-based player. Nothing is
// added to, reordered in, or removed from the curriculum text.

use super::*;

/// Longest accepted `activeSlideKey`, matching the loose validation applied
/// when saved progress is read back.
pub const MAX_SLIDE_KEY_LENGTH: usize = 128;
/// Roughly one comfortable screen of reading per slide.
const SLIDE_TARGET_CHARS: usize = 460;
/// Never end a slide with less text than this unless it is the last one.
const SLIDE_MIN_CHARS: usize = 120;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SlideKind {
    Overview,
    Concept,
    Activity,
    Recap,
    Completion,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SlideVisualKind {
    Overview,
    Instructions,
    InputProcessOutput,
    Algorithm,
    Interpreter,
    Editor,
    Print,
    Comments,
    DataTypes,
    Variable,
    Condition,
    Loop,
    WhileLoop,
    Function,
    List,
    Dictionary,
    Debug,
    Applications,
    Question,
    Task,
    Recap,
    // Registry scenes: one dedicated illustration per teaching concept.
    // Lessons map to these explicitly in explicit_visual_for_step; the
    // older generic kinds above remain only as unreachable fallbacks.
    AlgorithmJourney,
    MachineInstructions,
    PreciseInstructions,
    AlarmAlgorithm,
    PythonReadable,
    StatementParts,
    FirstStatement,
    CaseSensitivePrint,
    ApplicationsGrid,
    ApplicationsFit,
    CompilerInterpreter,
    EditorVsEngine,
    FileAnatomy,
    ParenError,
    WorkflowCycle,
    InstallerPackage,
    InstallerSteps,
    TerminalRead,
    PathRoute,
    PrintOutput,
    FunctionCallRequest,
    StringsNumbers,
    SeparatorJoin,
    EndNewline,
    CommentsQuality,
    VariableAssignment,
    GrammarSlots,
    BooleanCompare,
    IndentBlocks,
    IndentError,
    CombinedCard,
    ComparisonOps,
    BooleanLogic,
    BoundaryMarker,
    ForkPaths,
    BranchStructure,
    BoundaryTrace,
    CopyPasteLines,
    ForRangeLoop,
    AccumulatorTotal,
    RangeEndExclusive,
    WhileCycle,
    WhileParts,
    BreakContinue,
    InfiniteLoop,
    AssessmentBrief,
    AssessmentLoop,
    FunctionRecipe,
    DefineCall,
    ReturnArrow,
    ScopeLocal,
    MissingReturn,
    EarlyReturn,
    DefaultsPanel,
    ParametersArgs,
    DefaultsKwargs,
    CollectionsPair,
    ListIndex,
    DictKeys,
    ChoosingCollections,
    AccumulatorGauge,
    ListAccumulator,
    DictIteration,
    AccumulatorShapes,
    SafeLookup,
    RawText,
    StringSlice,
    StringMethods,
    StringSearchFormat,
    UnpackError,
    NestedBoxes,
    ListOfDicts,
    DictOfLists,
    TracebackStack,
    DebugIsolate,
    BugPatterns,
    EmptyListGuard,
    FunctionsOverCollections,
    FinalDesign,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SlideSpec {
    /// Stable resume key, persisted in `activeSlideKey`.
    pub key: String,
    /// Owning step: progress, unlock and completion are still per step.
    pub step_index: usize,
    /// Position of this slide inside its step.
    pub local_index: usize,
    pub kind: SlideKind,
    pub title: String,
    pub eyebrow: String,
    /// Markdown blocks shown on the slide, already split and merged.
    pub blocks: Vec<String>,
    pub visual: SlideVisualKind,
    /// One concise extra statement where it genuinely helps.
    pub aside: Option<String>,
    /// Render the lesson prerequisites/objectives panel.
    pub overview: bool,
    /// Items of `lesson.common_mistakes` shown on this slide.
    pub recap_mistakes: Option<std::ops::Range<usize>>,
    /// Items of `lesson.summary` shown on this slide.
    pub recap_summary: Option<std::ops::Range<usize>>,
}

fn make_slide(
    key: String,
    step_index: usize,
    local_index: usize,
    kind: SlideKind,
    title: &str,
    eyebrow: &str,
    visual: SlideVisualKind,
) -> SlideSpec {
    SlideSpec {
        key,
        step_index,
        local_index,
        kind,
        title: title.to_string(),
        eyebrow: eyebrow.to_string(),
        blocks: Vec::new(),
        visual,
        aside: None,
        overview: false,
        recap_mistakes: None,
        recap_summary: None,
    }
}

/// Projects a lesson onto its slides. The sequence always starts with an
/// overview slide (when the lesson has something to prepare the learner with)
/// and ends with the completion slide.
pub fn build_guided_slides(lesson: &GuidedLesson) -> Vec<SlideSpec> {
    let step_count = lesson.steps.len();
    let mut slides: Vec<SlideSpec> = Vec::new();
    if !lesson.prerequisites.is_empty() || !lesson.objectives.is_empty() {
        let mut overview = make_slide(
            "overview".to_string(),
            0,
            0,
            SlideKind::Overview,
            lesson.title,
            "LESSON OVERVIEW",
            lesson_default_visual(lesson),
        );
        overview.overview = true;
        overview.aside = Some(format!("{} minutes", lesson.minutes));
        slides.push(overview);
    }
    for (step_index, step) in lesson.steps.iter().enumerate() {
        let eyebrow = format!("STEP {} OF {}", step_index + 1, step_count);
        let visual = slide_visual_for_step(lesson, step);
        if step.kind == GuidedKind::Read || step.kind == GuidedKind::Summary {
            let kind = if step.kind == GuidedKind::Summary {
                SlideKind::Recap
            } else {
                SlideKind::Concept
            };
            let mut local = 0usize;
            for block in split_slide_blocks(step.body) {
                let mut spec = make_slide(
                    format!("{}-{}", step.id, local),
                    step_index,
                    local,
                    kind,
                    step.title,
                    &eyebrow,
                    visual,
                );
                spec.blocks.push(block);
                slides.push(spec);
                local += 1;
            }
            if step.kind == GuidedKind::Summary {
                for range in recap_ranges(lesson.common_mistakes.len(), 3) {
                    let mut spec = make_slide(
                        format!("{}-{}", step.id, local),
                        step_index,
                        local,
                        SlideKind::Recap,
                        "Common mistakes and how to fix them",
                        &eyebrow,
                        lesson_default_visual(lesson),
                    );
                    spec.recap_mistakes = Some(range);
                    slides.push(spec);
                    local += 1;
                }
                for range in recap_ranges(lesson.summary.len(), 4) {
                    let mut spec = make_slide(
                        format!("{}-{}", step.id, local),
                        step_index,
                        local,
                        SlideKind::Recap,
                        "Lesson summary",
                        &eyebrow,
                        lesson_default_visual(lesson),
                    );
                    spec.recap_summary = Some(range);
                    slides.push(spec);
                    local += 1;
                }
            }
            if local == 0 {
                // A step with no body still needs a reachable slide.
                slides.push(make_slide(
                    format!("{}-0", step.id),
                    step_index,
                    0,
                    kind,
                    step.title,
                    &eyebrow,
                    visual,
                ));
            }
        } else {
            let mut spec = make_slide(
                format!("{}-0", step.id),
                step_index,
                0,
                SlideKind::Activity,
                step.title,
                &eyebrow,
                visual,
            );
            spec.blocks = split_slide_blocks(step.body);
            slides.push(spec);
        }
    }
    slides.push(make_slide(
        "completion".to_string(),
        step_count.saturating_sub(1),
        0,
        SlideKind::Completion,
        "Every guided step is complete",
        "LESSON MILESTONE",
        lesson_default_visual(lesson),
    ));
    slides
}

fn recap_ranges(len: usize, per_slide: usize) -> Vec<std::ops::Range<usize>> {
    let mut ranges = Vec::new();
    let mut start = 0usize;
    while start < len {
        let end = (start + per_slide).min(len);
        ranges.push(start..end);
        start = end;
    }
    ranges
}

/// Index of the slide a saved session should reopen on. A key that belongs
/// to another step (or no longer exists) falls back to the first slide of the
/// saved step, so old progress records resume exactly where they left off.
pub fn resolve_slide_index(
    slides: &[SlideSpec],
    active_step_id: &str,
    active_slide_key: &str,
    lesson: &GuidedLesson,
    lesson_complete: bool,
) -> usize {
    if slides.is_empty() {
        return 0;
    }
    if lesson_complete {
        // There is nothing left to resume in a finished lesson: review starts
        // at the first slide instead of dropping the learner at the last step.
        return 0;
    }
    let step_index = lesson
        .steps
        .iter()
        .position(|step| step.id == active_step_id)
        .unwrap_or(0);
    let candidate = slides
        .iter()
        .position(|slide| slide.step_index == step_index && slide.key == active_slide_key)
        .or_else(|| slides.iter().position(|slide| slide.step_index == step_index))
        .unwrap_or(0);
    if slides[candidate].kind == SlideKind::Completion && !lesson_complete {
        return slides
            .iter()
            .position(|slide| slide.step_index == step_index && slide.kind != SlideKind::Completion)
            .unwrap_or(0);
    }
    candidate
}

/// Rewrites `activeSlideKey` to the slide the session will actually open on.
pub fn normalize_slide_key(lesson: &GuidedLesson, progress: &mut GuidedProgress) {
    let slides = build_guided_slides(lesson);
    if slides.is_empty() {
        progress.active_slide_key.clear();
        return;
    }
    let index = resolve_slide_index(
        &slides,
        &progress.active_step_id,
        &progress.active_slide_key,
        lesson,
        guided_lesson_is_complete(lesson, progress),
    );
    progress.active_slide_key = slides[index].key.clone();
}

/// The hero illustration for a whole lesson: every published lesson has
/// its own, so two unrelated lessons never open with the same picture.
pub fn lesson_default_visual(lesson: &GuidedLesson) -> SlideVisualKind {
    use SlideVisualKind::*;
    // Approach visuals were authored per lesson for Python Basics only. A
    // different course reusing the same module/lesson numbers must not borrow
    // another course's diagram; it falls back to the neutral lesson visual.
    if lesson.course_slug != PYTHON_GUIDED_COURSE_SLUG {
        return Instructions;
    }
    match (lesson.module_sort_order, lesson.sort_order) {
        (1, 1) => AlgorithmJourney,
        (1, 2) => PythonReadable,
        (1, 3) => InstallerSteps,
        (1, 4) => PrintOutput,
        (1, 5) => VariableAssignment,
        (1, 6) => IndentBlocks,
        (1, 7) => CombinedCard,
        (2, 1) => ComparisonOps,
        (2, 2) => ForkPaths,
        (2, 3) => ForRangeLoop,
        (2, 4) => WhileCycle,
        (2, 5) => AssessmentLoop,
        (3, 1) => FunctionRecipe,
        (3, 2) => DefaultsPanel,
        (3, 3) => CollectionsPair,
        (3, 4) => AccumulatorGauge,
        (3, 5) => StringSlice,
        (3, 6) => NestedBoxes,
        (3, 7) => TracebackStack,
        (3, 8) => FinalDesign,
        _ => Instructions,
    }
}

/// Explicit per-lesson, per-step visual registry. Returns Some wherever the
/// step teaches a named concept; steps not listed here (generic checks,
/// reviews and coding practice) fall back to the lesson hero, which is the
/// concept the whole lesson is about.
fn explicit_visual_for_step(
    module_sort: u32,
    lesson_sort: u32,
    step: &GuidedStep,
) -> Option<SlideVisualKind> {
    use SlideVisualKind::*;
    let mapped = match (module_sort, lesson_sort) {
        (1, 1) => match step.id {
            "hook" => MachineInstructions,
            "what" => PreciseInstructions,
            "algorithm" | "marks-algorithm" | "predict" => Algorithm,
            "execution" => Interpreter,
            "check-algorithm" => PreciseInstructions,
            "guided-alarm-choice" => AlarmAlgorithm,
            "debug" => Debug,
            "independent-task-choice" => AlgorithmJourney,
            _ => return None,
        },
        (1, 2) => match step.id {
            "hook" => PythonReadable,
            "what" => Interpreter,
            "syntax" | "check-parts" => StatementParts,
            "predict" => FirstStatement,
            "guided" => FirstStatement,
            "debug" => CaseSensitivePrint,
            "overview" | "check-area" | "applications-scenario" => ApplicationsGrid,
            "fit" => ApplicationsFit,
            "translation" | "check-translation" => CompilerInterpreter,
            "independent-language" => PythonReadable,
            _ => return None,
        },
        (1, 3) => match step.id {
            "hook" | "setup" | "debug-interpreter" => EditorVsEngine,
            "anatomy" | "guided" => FileAnatomy,
            "debug" => ParenError,
            "workflow" => WorkflowCycle,
            "what-install" => InstallerPackage,
            "steps" | "debug-store" => InstallerSteps,
            "terminal" | "predict-version" | "guided-version" | "guided-run" => TerminalRead,
            "check-path" => PathRoute,
            "check-roles" => Interpreter,
            _ => return None,
        },
        (1, 4) => match step.id {
            "hook" => PrintOutput,
            "function" => FunctionCallRequest,
            "values" | "check-values" => StringsNumbers,
            "sep" | "guided-sep" | "debug-sep" => SeparatorJoin,
            "end" | "predict-end" => EndNewline,
            "quality" | "guided" | "debug-comment" => CommentsQuality,
            "independent" => PrintOutput,
            _ => return None,
        },
        (1, 5) => match step.id {
            "syntax" => GrammarSlots,
            "variables" | "predict-variable" | "guided-variables" => VariableAssignment,
            "booleans" => BooleanCompare,
            "values" | "check-value-types" => StringsNumbers,
            "debug-variable" => VariableAssignment,
            _ => return None,
        },
        (1, 6) => match step.id {
            "indentation" | "predict-indent" | "guided" | "independent-explain-choice" => IndentBlocks,
            "errors" => GrammarSlots,
            "check-syntax" | "debug-indent" => IndentError,
            _ => return None,
        },
        (1, 7) => match step.id {
            "putting-it-together" | "predict-mixed" | "guided-mixed" | "independent-mixed" => CombinedCard,
            "debug-mixed" => ParenError,
            "diagnose-error" => IndentError,
            _ => return None,
        },
        (2, 1) => match step.id {
            "hook" => ComparisonOps,
            "recall-module-one" => BooleanCompare,
            "comparisons" | "check-operators" | "guided-compare" => ComparisonOps,
            "combined" | "predict-combined" | "independent-conditions" => BooleanLogic,
            "debug-compare" => BoundaryMarker,
            _ => return None,
        },
        (2, 2) => match step.id {
            "hook" | "predict-first-true" | "guided-branch" | "independent-branch" => ForkPaths,
            "syntax" => BranchStructure,
            "walkthrough" | "check-boundary" | "debug-elif" => BoundaryTrace,
            _ => return None,
        },
        (2, 3) => match step.id {
            "hook" => CopyPasteLines,
            "for-range" | "check-range" | "guided-loop" | "independent-loop" => ForRangeLoop,
            "accumulator" | "predict-sum" => AccumulatorTotal,
            "debug-range" => RangeEndExclusive,
            _ => return None,
        },
        (2, 4) => match step.id {
            "hook" | "guided-while" => WhileCycle,
            "while-syntax" | "check-update" => WhileParts,
            "break-continue" | "predict-break" | "independent-while" => BreakContinue,
            "debug-indent-loop" => InfiniteLoop,
            _ => return None,
        },
        (2, 5) => match step.id {
            "assessment-brief" => AssessmentBrief,
            "worked-example" | "predict-assessment" => AssessmentLoop,
            "guided-task-a" => ForkPaths,
            "debug-assessment" => RangeEndExclusive,
            "independent-task-b" => AccumulatorTotal,
            _ => return None,
        },
        (3, 1) => match step.id {
            "recall-accumulator" => AccumulatorTotal,
            "hook" | "independent-function" => FunctionRecipe,
            "define-call" | "check-def" => DefineCall,
            "return-value" | "predict-return" | "m3-explain-return" | "guided-function" => ReturnArrow,
            "scope" => ScopeLocal,
            "debug-return" => MissingReturn,
            "safe-divide" => EarlyReturn,
            _ => return None,
        },
        (3, 2) => match step.id {
            "hook" | "check-default" => DefaultsPanel,
            "parameters-arguments" | "independent-default" => ParametersArgs,
            "defaults-kwargs" | "m3-explain-default" | "clamp" => DefaultsKwargs,
            "scope" | "predict-scope" => ScopeLocal,
            "guided-default" => DefaultsPanel,
            "debug-comma" => ParenError,
            _ => return None,
        },
        (3, 3) => match step.id {
            "hook" => CollectionsPair,
            "lists" | "check-index" | "guided-list" | "independent-list" => ListIndex,
            "dicts" | "predict-dict" | "debug-key" | "student-dict" => DictKeys,
            "choosing" | "m3-explain-collections" => ChoosingCollections,
            _ => return None,
        },
        (3, 4) => match step.id {
            "hook" | "m3-explain-accumulator" => AccumulatorGauge,
            "list-accumulator" | "predict-average" | "guided-average" => ListAccumulator,
            "dict-iteration" | "check-get-count" | "independent-count" => DictIteration,
            "more-shapes" | "passing-count" => AccumulatorShapes,
            "debug-keyerror" => SafeLookup,
            _ => return None,
        },
        (3, 5) => match step.id {
            "hook" => RawText,
            "basics" | "check-slice" | "m3-explain-strings" => StringSlice,
            "methods" | "predict-method" | "guided-username" | "initials" => StringMethods,
            "search-format" | "independent-words" => StringSearchFormat,
            "debug-unpack" => UnpackError,
            _ => return None,
        },
        (3, 6) => match step.id {
            "hook" | "check-nested-index" | "debug-nested-index" => NestedBoxes,
            "list-of-dicts" | "guided-profile" | "independent-students" => ListOfDicts,
            "dict-of-lists" | "predict-nested-update" | "update-nested" => DictOfLists,
            "safe-lookups" | "m3-explain-nested" => SafeLookup,
            _ => return None,
        },
        (3, 7) => match step.id {
            "hook" | "tracebacks" | "check-error-type" => TracebackStack,
            "isolate" | "m3-explain-debug" => DebugIsolate,
            "common-bugs" | "predict-bug" | "debug-average" | "debug-two-bugs" | "fix-count" => BugPatterns,
            "robust-average" => EmptyListGuard,
            _ => return None,
        },
        (3, 8) => match step.id {
            "assessment-brief" | "independent-task-b" => FinalDesign,
            "worked-example" | "predict-assessment" => FunctionsOverCollections,
            "guided-task-a" => AccumulatorShapes,
            "debug-return-place" => BugPatterns,
            _ => return None,
        },
        _ => return None,
    };
    Some(mapped)
}

pub fn slide_visual_for_step(lesson: &GuidedLesson, step: &GuidedStep) -> SlideVisualKind {
    if lesson.course_slug == PYTHON_GUIDED_COURSE_SLUG {
        if let Some(kind) = explicit_visual_for_step(lesson.module_sort_order, lesson.sort_order, step) {
            return kind;
        }
        // Fallback for steps the registry does not name (reviews, generic
        // practice, future curriculum): the lesson hero keeps the picture tied
        // to the topic being taught instead of a generic question/task icon.
        // Reading steps with a strong keyword signal keep the older heuristic.
        if step.kind == GuidedKind::Read {
            let haystack = format!("{} {} {}", step.title, step.body, step.prompt).to_lowercase();
            let heuristic = slide_visual_for_text(&haystack);
            if !matches!(heuristic, SlideVisualKind::Instructions) {
                return heuristic;
            }
        }
    }
    lesson_default_visual(lesson)
}

/// The explorer that matches a slide's diagram, when one exists.
fn visual_kind_for_slide(kind: SlideVisualKind) -> Option<VisualKind> {
    match kind {
        SlideVisualKind::DataTypes | SlideVisualKind::StringsNumbers | SlideVisualKind::BooleanCompare => Some(VisualKind::DataType),
        SlideVisualKind::Variable | SlideVisualKind::VariableAssignment => Some(VisualKind::Variable),
        SlideVisualKind::Condition | SlideVisualKind::ComparisonOps | SlideVisualKind::BooleanLogic | SlideVisualKind::ForkPaths | SlideVisualKind::BranchStructure => Some(VisualKind::Condition),
        SlideVisualKind::Loop | SlideVisualKind::WhileLoop | SlideVisualKind::ForRangeLoop | SlideVisualKind::WhileCycle | SlideVisualKind::WhileParts | SlideVisualKind::BreakContinue => Some(VisualKind::Loop),
        SlideVisualKind::Function | SlideVisualKind::FunctionRecipe | SlideVisualKind::DefineCall | SlideVisualKind::ReturnArrow | SlideVisualKind::DefaultsPanel | SlideVisualKind::ParametersArgs | SlideVisualKind::DefaultsKwargs => Some(VisualKind::Function),
        SlideVisualKind::List | SlideVisualKind::ListIndex | SlideVisualKind::ListOfDicts => Some(VisualKind::List),
        SlideVisualKind::Dictionary | SlideVisualKind::DictKeys | SlideVisualKind::DictOfLists | SlideVisualKind::NestedBoxes => Some(VisualKind::Dict),
        _ => None,
    }
}

fn slide_visual_for_text(text: &str) -> SlideVisualKind {
    if text.contains("algorithm") {
        SlideVisualKind::Algorithm
    } else if text.contains("interpreter") {
        SlideVisualKind::Interpreter
    } else if text.contains("vs code") || text.contains("editor") || text.contains("terminal") {
        SlideVisualKind::Editor
    } else if text.contains("comment") {
        SlideVisualKind::Comments
    } else if text.contains("print") {
        SlideVisualKind::Print
    } else if text.contains("while") {
        SlideVisualKind::WhileLoop
    } else if text.contains("loop") || text.contains("repeat") {
        SlideVisualKind::Loop
    } else if text.contains("function") || text.contains("def ") {
        SlideVisualKind::Function
    } else if text.contains("dictionary") || text.contains("dict") {
        SlideVisualKind::Dictionary
    } else if text.contains("list") {
        SlideVisualKind::List
    } else if text.contains("condition") || text.contains("boolean") {
        SlideVisualKind::Condition
    } else if text.contains("type") || text.contains("value") {
        SlideVisualKind::DataTypes
    } else if text.contains("variable") || text.contains("assign") {
        SlideVisualKind::Variable
    } else if text.contains("error") || text.contains("debug") {
        SlideVisualKind::Debug
    } else if text.contains("application") || text.contains("used for") || text.contains("web") {
        SlideVisualKind::Applications
    } else if text.contains("input") && text.contains("output") {
        SlideVisualKind::InputProcessOutput
    } else {
        SlideVisualKind::Instructions
    }
}

// ---------- markdown block splitting ----------
// The lesson body is cut only at safe boundaries: fenced code and tables stay
// whole, lists split between items, paragraphs between sentences. Chunks are
// then packed into slides of roughly one screen of reading.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum BodyChunkKind {
    Heading,
    Paragraph,
    List,
    Fence,
    Table,
    Quote,
    Rule,
}

#[derive(Clone, Debug)]
struct BodyChunk {
    kind: BodyChunkKind,
    text: String,
}

fn is_fence_start(line: &str) -> bool {
    let trimmed = line.trim_start();
    trimmed.starts_with("```")
}

fn body_chunks(body: &str) -> Vec<BodyChunk> {
    let normalized = body.replace("\r\n", "\n").replace('\r', "\n");
    let lines: Vec<&str> = normalized.lines().collect();
    let mut chunks: Vec<BodyChunk> = Vec::new();
    let mut index = 0usize;
    while index < lines.len() {
        let line = lines[index];
        if line.trim().is_empty() {
            index += 1;
            continue;
        }
        if is_fence_start(line) {
            let mut text: Vec<String> = vec![line.to_string()];
            index += 1;
            while index < lines.len() {
                text.push(lines[index].to_string());
                let closing = lines[index].trim() == "```";
                index += 1;
                if closing {
                    break;
                }
            }
            chunks.push(BodyChunk {
                kind: BodyChunkKind::Fence,
                text: text.join("\n"),
            });
            continue;
        }
        if md_heading(line).is_some() {
            chunks.push(BodyChunk {
                kind: BodyChunkKind::Heading,
                text: line.to_string(),
            });
            index += 1;
            continue;
        }
        if line.contains('|') && index + 1 < lines.len() && is_pipe_separator(lines[index + 1]) {
            let mut text: Vec<String> = vec![line.to_string(), lines[index + 1].to_string()];
            index += 2;
            while index < lines.len() && !lines[index].trim().is_empty() && lines[index].contains('|') {
                text.push(lines[index].to_string());
                index += 1;
            }
            chunks.push(BodyChunk {
                kind: BodyChunkKind::Table,
                text: text.join("\n"),
            });
            continue;
        }
        if !is_full_rule(line) && index + 1 < lines.len() && column_spans(lines[index + 1]).is_some() {
            let mut text: Vec<String> = vec![line.to_string(), lines[index + 1].to_string()];
            index += 2;
            while index < lines.len()
                && !lines[index].trim().is_empty()
                && !is_full_rule(lines[index])
                && md_heading(lines[index]).is_none()
            {
                text.push(lines[index].to_string());
                index += 1;
            }
            if index < lines.len() && is_full_rule(lines[index]) {
                text.push(lines[index].to_string());
                index += 1;
            }
            chunks.push(BodyChunk {
                kind: BodyChunkKind::Table,
                text: text.join("\n"),
            });
            continue;
        }
        if let Some((ordered, _, _)) = parse_list_item(line) {
            let mut text: Vec<String> = Vec::new();
            while index < lines.len() {
                let current = lines[index];
                if current.trim().is_empty() {
                    let mut next = index + 1;
                    while next < lines.len() && lines[next].trim().is_empty() {
                        next += 1;
                    }
                    let continues = next < lines.len()
                        && parse_list_item(lines[next])
                            .map(|(kind, _, _)| kind == ordered)
                            .unwrap_or(false);
                    if continues {
                        text.push(String::new());
                        index = next;
                        continue;
                    }
                    break;
                }
                let is_item = parse_list_item(current)
                    .map(|(kind, _, _)| kind == ordered)
                    .unwrap_or(false);
                let is_continuation = current.starts_with(' ') || current.starts_with('\t');
                if is_item || is_continuation {
                    text.push(current.to_string());
                    index += 1;
                } else {
                    break;
                }
            }
            chunks.push(BodyChunk {
                kind: BodyChunkKind::List,
                text: text.join("\n").trim_end().to_string(),
            });
            continue;
        }
        if line.trim_start().starts_with('>') {
            let mut text: Vec<String> = Vec::new();
            while index < lines.len() && lines[index].trim_start().starts_with('>') {
                text.push(lines[index].to_string());
                index += 1;
            }
            chunks.push(BodyChunk {
                kind: BodyChunkKind::Quote,
                text: text.join("\n"),
            });
            continue;
        }
        if is_full_rule(line) {
            chunks.push(BodyChunk {
                kind: BodyChunkKind::Rule,
                text: line.to_string(),
            });
            index += 1;
            continue;
        }
        let mut text: Vec<String> = Vec::new();
        while index < lines.len() {
            let current = lines[index];
            if current.trim().is_empty() {
                break;
            }
            let starts_structure = is_fence_start(current)
                || md_heading(current).is_some()
                || parse_list_item(current).is_some()
                || current.trim_start().starts_with('>')
                || (current.contains('|')
                    && index + 1 < lines.len()
                    && is_pipe_separator(lines[index + 1]));
            if starts_structure && !text.is_empty() {
                break;
            }
            text.push(current.to_string());
            index += 1;
        }
        chunks.push(BodyChunk {
            kind: BodyChunkKind::Paragraph,
            text: text.join("\n"),
        });
    }
    chunks
}

fn chunk_is_label(chunk: &BodyChunk) -> bool {
    match chunk.kind {
        BodyChunkKind::Heading => true,
        BodyChunkKind::Paragraph => {
            let text = chunk.text.trim();
            text.ends_with(':') && text.chars().count() <= 120
        }
        _ => false,
    }
}

/// A short label ("**Algorithm:**", "Expected output:") introduces what comes
/// next, so it is never left alone on a slide.
fn merge_label_chunks(chunks: Vec<BodyChunk>) -> Vec<BodyChunk> {
    let mut merged: Vec<BodyChunk> = Vec::new();
    for chunk in chunks {
        if let Some(last) = merged.last_mut() {
            if chunk_is_label(last) {
                last.text.push_str("\n\n");
                last.text.push_str(&chunk.text);
                last.kind = chunk.kind;
                continue;
            }
        }
        merged.push(chunk);
    }
    merged
}

fn split_sentences(text: &str) -> Vec<String> {
    let chars: Vec<char> = text.chars().collect();
    let mut sentences: Vec<String> = Vec::new();
    let mut start = 0usize;
    let mut index = 0usize;
    while index < chars.len() {
        if matches!(chars[index], '.' | '!' | '?') {
            let mut next = index + 1;
            while next < chars.len() && chars[next].is_whitespace() {
                next += 1;
            }
            let boundary = next > index + 1
                && next < chars.len()
                && (chars[next].is_uppercase()
                    || matches!(chars[next], '"' | '\'' | '*' | '`' | '(' | '#'));
            // "e.g." and initials end with a single-letter word: never split there.
            let mut previous_word = String::new();
            for c in chars[start..index].iter().rev() {
                if c.is_whitespace() {
                    break;
                }
                previous_word.insert(0, *c);
            }
            if boundary && previous_word.chars().count() > 1 {
                sentences.push(chars[start..next].iter().copied().collect::<String>().trim_end().to_string());
                start = next;
                index = next;
                continue;
            }
        }
        index += 1;
    }
    if start < chars.len() {
        sentences.push(chars[start..].iter().collect());
    }
    sentences
}

fn pack_pieces(pieces: Vec<String>, target: usize) -> Vec<String> {
    let mut groups: Vec<String> = Vec::new();
    let mut current = String::new();
    for piece in pieces {
        if !current.is_empty() && current.chars().count() + 1 + piece.chars().count() > target {
            groups.push(std::mem::take(&mut current));
        }
        if !current.is_empty() {
            current.push(' ');
        }
        current.push_str(&piece);
    }
    if !current.is_empty() {
        groups.push(current);
    }
    groups
}

fn split_list_items(text: &str, target: usize) -> Vec<String> {
    let mut items: Vec<String> = Vec::new();
    for line in text.lines() {
        if parse_list_item(line).is_some() {
            items.push(line.to_string());
        } else if line.trim().is_empty() {
            if let Some(last) = items.last_mut() {
                last.push('\n');
            }
        } else if line.starts_with(' ') || line.starts_with('\t') {
            if let Some(last) = items.last_mut() {
                last.push('\n');
                last.push_str(line);
            }
        }
    }
    let mut groups: Vec<String> = Vec::new();
    let mut current: Vec<String> = Vec::new();
    let mut size = 0usize;
    for item in items {
        let len = item.chars().count();
        if !current.is_empty() && size + len + 1 > target {
            groups.push(current.join("\n"));
            current.clear();
            size = 0;
        }
        size += len + 1;
        current.push(item);
    }
    if !current.is_empty() {
        groups.push(current.join("\n"));
    }
    groups
}

fn split_oversized_chunk(chunk: BodyChunk) -> Vec<BodyChunk> {
    let len = chunk.text.chars().count();
    if len <= SLIDE_TARGET_CHARS {
        return vec![chunk];
    }
    match chunk.kind {
        BodyChunkKind::Paragraph | BodyChunkKind::Quote => {
            let pieces = split_sentences(&chunk.text);
            if pieces.len() < 2 {
                return vec![chunk];
            }
            pack_pieces(pieces, SLIDE_TARGET_CHARS)
                .into_iter()
                .map(|text| BodyChunk { kind: chunk.kind, text })
                .collect()
        }
        BodyChunkKind::List => {
            let groups = split_list_items(&chunk.text, SLIDE_TARGET_CHARS);
            if groups.len() < 2 {
                return vec![chunk];
            }
            groups
                .into_iter()
                .map(|text| BodyChunk { kind: BodyChunkKind::List, text })
                .collect()
        }
        // Fences, tables, headings and rules are indivisible by design.
        _ => vec![chunk],
    }
}

fn pack_slides(chunks: Vec<BodyChunk>) -> Vec<String> {
    let mut groups: Vec<Vec<BodyChunk>> = Vec::new();
    let mut current: Vec<BodyChunk> = Vec::new();
    let mut size = 0usize;
    for chunk in chunks {
        let len = chunk.text.chars().count();
        if !current.is_empty() && size + len + 2 > SLIDE_TARGET_CHARS && size >= SLIDE_MIN_CHARS {
            groups.push(std::mem::take(&mut current));
            size = 0;
        }
        size += len + if current.is_empty() { 0 } else { 2 };
        current.push(chunk);
    }
    if !current.is_empty() {
        groups.push(current);
    }
    if groups.len() >= 2 {
        let last_len: usize = groups
            .last()
            .map(|group| group.iter().map(|c| c.text.chars().count() + 2).sum())
            .unwrap_or(0);
        let previous_len: usize = groups[groups.len() - 2]
            .iter()
            .map(|c| c.text.chars().count() + 2)
            .sum();
        if last_len < SLIDE_MIN_CHARS && previous_len + last_len <= SLIDE_TARGET_CHARS * 3 / 2 {
            let tail = groups.pop().unwrap_or_default();
            if let Some(previous) = groups.last_mut() {
                previous.extend(tail);
            }
        }
    }
    groups
        .into_iter()
        .map(|group| group.into_iter().map(|chunk| chunk.text).collect::<Vec<String>>().join("\n\n"))
        .collect()
}

/// Splits one markdown body into slide-sized blocks without losing text.
pub fn split_slide_blocks(body: &str) -> Vec<String> {
    let chunks = merge_label_chunks(body_chunks(body));
    let mut prepared: Vec<BodyChunk> = Vec::new();
    for chunk in chunks {
        prepared.extend(split_oversized_chunk(chunk));
    }
    pack_slides(prepared)
}

#[cfg(test)]
mod slide_tests {
    use super::*;

    fn all_lessons() -> Vec<&'static GuidedLesson> {
        PYTHON_MODULE_ONE_LESSONS
            .iter()
            .chain(PYTHON_MODULE_TWO_LESSONS.iter())
            .chain(PYTHON_MODULE_THREE_LESSONS.iter())
            .collect()
    }

    fn words(text: &str) -> Vec<String> {
        text.split_whitespace().map(|word| word.to_string()).collect()
    }

    fn fences(text: &str) -> Vec<String> {
        let mut blocks: Vec<String> = Vec::new();
        let mut current: Option<Vec<&str>> = None;
        for line in text.lines() {
            if line.trim_start().starts_with("```") {
                match current.as_mut() {
                    Some(block) => {
                        block.push(line);
                        blocks.push(block.join("\n"));
                        current = None;
                    }
                    None => current = Some(vec![line]),
                }
            } else if let Some(block) = current.as_mut() {
                block.push(line);
            }
        }
        blocks
    }

    #[test]
    fn every_lesson_has_an_overview_a_completion_and_unique_keys() {
        for lesson in all_lessons() {
            let slides = build_guided_slides(lesson);
            assert!(!slides.is_empty(), "{}", lesson.title);
            assert_eq!(slides.first().map(|s| s.kind), Some(SlideKind::Overview));
            assert_eq!(slides.last().map(|s| s.kind), Some(SlideKind::Completion));
            let mut keys: Vec<&str> = slides.iter().map(|s| s.key.as_str()).collect();
            keys.sort_unstable();
            let unique = keys.len();
            keys.dedup();
            assert_eq!(keys.len(), unique, "duplicate slide keys in {}", lesson.title);
            assert!(slides.iter().all(|s| s.step_index < lesson.steps.len()));
            assert!(slides.iter().all(|s| {
                !s.key.is_empty()
                    && s.key.chars().count() <= MAX_SLIDE_KEY_LENGTH
                    && s.key.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
            }));
        }
    }

    #[test]
    fn splitting_never_loses_or_reorders_body_text() {
        for lesson in all_lessons() {
            for step in lesson.steps {
                let slides = split_slide_blocks(step.body);
                let rejoined = slides.join("\n\n");
                assert_eq!(
                    words(&rejoined),
                    words(step.body),
                    "body of {}:{} changed",
                    lesson.title,
                    step.id
                );
                assert_eq!(
                    fences(&rejoined),
                    fences(step.body),
                    "code fence of {}:{} changed",
                    lesson.title,
                    step.id
                );
            }
        }
    }

    #[test]
    fn no_block_exceeds_the_target_unless_it_is_indivisible() {
        for lesson in all_lessons() {
            for step in lesson.steps {
                for block in split_slide_blocks(step.body) {
                    if block.chars().count() <= SLIDE_TARGET_CHARS * 2 {
                        continue;
                    }
                    // Only fences/tables may be long: they must stay whole.
                    assert!(
                        block.contains("```") || block.contains('|'),
                        "long splittable block in {}:{}",
                        lesson.title,
                        step.id
                    );
                }
            }
        }
    }

    #[test]
    fn lesson_one_becomes_a_slide_sequence() {
        let lesson = &PYTHON_MODULE_ONE_LESSONS[0];
        let slides = build_guided_slides(lesson);
        assert!(slides.len() >= 20, "expected a full lesson, got {}", slides.len());
        assert!(slides.len() <= 40, "expected a micro lesson, got {}", slides.len());
        let activities = lesson
            .steps
            .iter()
            .filter(|step| !matches!(step.kind, GuidedKind::Read | GuidedKind::Summary))
            .count();
        assert_eq!(
            slides.iter().filter(|slide| slide.kind == SlideKind::Activity).count(),
            activities
        );
        // Every step is reachable from at least one slide.
        for index in 0..lesson.steps.len() {
            assert!(slides.iter().any(|slide| slide.step_index == index));
        }
        // The recap step owns the mistakes and summary sections.
        let recap = slides
            .iter()
            .find(|slide| slide.recap_mistakes.is_some())
            .expect("mistakes slide");
        assert!(!lesson.common_mistakes.is_empty());
        assert!(recap.step_index == lesson.steps.len() - 2);
    }

    #[test]
    fn resume_resolves_unknown_keys_to_the_saved_step() {
        let lesson = &PYTHON_MODULE_ONE_LESSONS[0];
        let slides = build_guided_slides(lesson);
        let second_step = &lesson.steps[1];
        let expected = slides
            .iter()
            .position(|slide| slide.step_index == 1)
            .expect("step 1 slide");
        assert_eq!(
            resolve_slide_index(&slides, second_step.id, "", lesson, false),
            expected
        );
        assert_eq!(
            resolve_slide_index(&slides, second_step.id, "not-a-real-key", lesson, false),
            expected
        );
        let known = slides[expected].key.clone();
        assert_eq!(
            resolve_slide_index(&slides, second_step.id, &known, lesson, false),
            expected
        );
        // A key from another step never moves the session backwards.
        let first_key = slides[0].key.clone();
        assert_eq!(
            resolve_slide_index(&slides, second_step.id, &first_key, lesson, false),
            expected
        );
        // The completion slide only opens for a completed lesson...
        let completion_key = slides.last().map(|slide| slide.key.clone()).unwrap_or_default();
        let last_step = lesson.steps.last().map(|step| step.id).unwrap_or("");
        assert_ne!(
            resolve_slide_index(&slides, last_step, &completion_key, lesson, false),
            slides.len() - 1
        );
        // ...and a completed lesson always reviews from the first slide.
        assert_eq!(
            resolve_slide_index(&slides, last_step, &completion_key, lesson, true),
            0
        );
    }

    #[test]
    fn completed_lessons_open_at_the_first_slide() {
        let lesson = &PYTHON_MODULE_ONE_LESSONS[0];
        let slides = build_guided_slides(lesson);
        let last_step = lesson.steps.last().map(|step| step.id).unwrap_or("");
        let last_key = slides.last().map(|slide| slide.key.clone()).unwrap_or_default();
        assert_eq!(resolve_slide_index(&slides, last_step, &last_key, lesson, true), 0);
        let mut progress = GuidedProgress {
            active_step_id: last_step.to_string(),
            active_slide_key: last_key,
            completed_step_ids: lesson.steps.iter().map(|step| step.id.to_string()).collect(),
            ..GuidedProgress::default()
        };
        assert!(guided_lesson_is_complete(lesson, &progress));
        normalize_slide_key(lesson, &mut progress);
        assert_eq!(progress.active_slide_key, slides[0].key);
    }

    #[test]
    fn progress_normalization_keeps_old_records_and_their_step() {
        let lesson = &PYTHON_MODULE_ONE_LESSONS[0];
        let mut progress = GuidedProgress {
            active_step_id: lesson.steps[1].id.to_string(),
            ..GuidedProgress::default()
        };
        normalize_slide_key(lesson, &mut progress);
        let slides = build_guided_slides(lesson);
        let index = slides
            .iter()
            .position(|slide| slide.key == progress.active_slide_key)
            .expect("normalized key exists");
        assert_eq!(slides[index].step_index, 1);
    }


    fn python_course() -> Course {
        Course {
            id: "course-1".to_string(),
            title: Some("Python Beginner".to_string()),
            slug: Some(PYTHON_COURSE_SLUG.to_string()),
            description: Some("Learn Python step by step.".to_string()),
            programming_language: Some("Python".to_string()),
            level: Some("Basic".to_string()),
            price_inr: None,
            created_at: None,
        }
    }

    #[test]
    fn c_basic_selection_resolves_guided_lesson_and_v2_spec() {
        // Mirrors a published staging row: empty legacy content, published.
        let course = Course {
            id: "course-c-basic".to_string(),
            title: Some("C Programming - Basic".to_string()),
            slug: Some(C_BASIC_COURSE_SLUG.to_string()),
            description: None,
            programming_language: Some("C".to_string()),
            level: Some("Basic".to_string()),
            price_inr: None,
            created_at: None,
        };
        let module = ModuleData {
            id: "module-c-basic-1".to_string(),
            title: "First Steps in C".to_string(),
            description: None,
            sort_order: 1,
            lessons: vec![LessonData {
                id: "lesson-c-basic-1".to_string(),
                title: "From Source to Running Program".to_string(),
                content: String::new(),
                sort_order: 1,
                is_published: true,
            }],
        };
        let detail = CourseDetail {
            modules: vec![module],
            ..CourseDetail::default()
        };
        let (_, selected, guided) = guided_lesson_for_selection(
            &course,
            &detail,
            Some("from-source-to-running-program"),
            false,
        )
        .expect("published C Basic lesson must resolve as guided");
        assert_eq!(selected.id, "lesson-c-basic-1");
        assert_eq!(guided.title, "From Source to Running Program");
        assert_eq!(
            guided_lesson_for_route(Some(C_BASIC_COURSE_SLUG), Some("from-source-to-running-program"))
                .map(|g| g.title),
            Some("From Source to Running Program")
        );
        // The standalone page prefers the authored V2 spec for this position.
        let spec = learn_v2::lesson_spec_for(
            Some(C_BASIC_COURSE_SLUG),
            guided.module_sort_order,
            guided.sort_order,
        )
        .expect("C Basic (1,1) V2 spec");
        assert_eq!(spec.title, guided.title);
        // Unknown course and unknown lesson slug never resolve.
        assert!(guided_lesson_for_route(Some("does-not-exist"), Some("from-source-to-running-program")).is_none());
        assert!(guided_lesson_for_selection(&course, &detail, Some("no-such-lesson"), false).is_none());
    }

    #[test]
    fn guided_route_detection_matches_curriculum_titles() {
        assert!(guided_lesson_for_route(
            Some(PYTHON_GUIDED_COURSE_SLUG),
            Some("understanding-programming-and-algorithms")
        )
        .is_some());
        assert!(guided_lesson_for_route(
            Some(PYTHON_GUIDED_COURSE_SLUG),
            Some("print-comments-and-clean-output")
        )
        .is_some());
        assert!(guided_lesson_for_route(
            Some("some-other-course"),
            Some("understanding-programming-and-algorithms")
        )
        .is_none());
        assert!(guided_lesson_for_route(Some(PYTHON_GUIDED_COURSE_SLUG), None).is_none());
    }

    #[test]
    fn intermediate_lessons_do_not_borrow_basic_slide_visuals() {
        let basic = &PYTHON_MODULE_TWO_LESSONS[0];
        assert_ne!(lesson_default_visual(basic), SlideVisualKind::Instructions);
        assert!(PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS.iter().all(|lesson| {
            lesson_default_visual(lesson) == SlideVisualKind::Instructions
        }));
        for lesson in PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS {
            for step in lesson.steps {
                assert_eq!(
                    slide_visual_for_step(lesson, step),
                    SlideVisualKind::Instructions,
                    "Intermediate M{} L{} step {} must not borrow a Basic visual",
                    lesson.module_sort_order,
                    lesson.sort_order,
                    step.id
                );
            }
        }
    }

    #[test]
    fn guided_route_detection_is_course_scoped_for_intermediate() {
        assert_eq!(
            guided_lesson_for_route(
                Some(PYTHON_INTERMEDIATE_COURSE_SLUG),
                Some("classes-and-objects")
            )
            .map(|lesson| (lesson.module_sort_order, lesson.sort_order, lesson.title)),
            Some((2, 1, "Classes and Objects"))
        );
        assert_eq!(
            guided_lesson_for_route(
                Some(PYTHON_INTERMEDIATE_COURSE_SLUG),
                Some("module-2-assessment")
            )
            .map(|lesson| (lesson.module_sort_order, lesson.sort_order)),
            Some((2, 6))
        );
        assert_eq!(
            guided_lesson_for_route(Some(PYTHON_GUIDED_COURSE_SLUG), Some("module-2-assessment"))
                .map(|lesson| (lesson.module_sort_order, lesson.sort_order)),
            Some((2, 5))
        );
        assert!(guided_lesson_for_route(
            Some(PYTHON_INTERMEDIATE_COURSE_SLUG),
            Some("understanding-programming-and-algorithms")
        )
        .is_none());
        assert!(guided_lesson_for_route(
            Some(PYTHON_GUIDED_COURSE_SLUG),
            Some("classes-and-objects")
        )
        .is_none());
        assert!(guided_lesson_for_route(
            Some("python-programming-advanced"),
            Some("classes-and-objects")
        )
        .is_none());
        assert!(guided_lesson_for_route(Some(PYTHON_INTERMEDIATE_COURSE_SLUG), None).is_none());
    }

    #[test]
    fn guided_selection_uses_the_selected_course_lesson_numbers() {
        let intermediate_course = Course {
            id: "course-intermediate".to_string(),
            slug: Some(PYTHON_INTERMEDIATE_COURSE_SLUG.to_string()),
            title: Some("Python Intermediate".to_string()),
            ..Course::default()
        };
        let module = ModuleData {
            id: "module-intermediate-2".to_string(),
            title: "Module 2".to_string(),
            sort_order: 2,
            ..ModuleData::default()
        };
        let lesson = LessonData {
            id: "lesson-intermediate-6".to_string(),
            title: "Module 2 Assessment".to_string(),
            content: String::new(),
            sort_order: 6,
            is_published: true,
        };
        let mut module_with_lesson = module.clone();
        module_with_lesson.lessons = vec![lesson.clone()];
        let detail = CourseDetail {
            modules: vec![module_with_lesson],
            ..CourseDetail::default()
        };
        let (_, selected, guided) = guided_lesson_for_selection(
            &intermediate_course,
            &detail,
            Some("module-2-assessment"),
            false,
        )
        .expect("intermediate assessment lesson resolves");
        assert_eq!(selected.id, "lesson-intermediate-6");
        assert_eq!(guided.sort_order, 6);
        assert_eq!(guided.module_sort_order, 2);

        let basic_course = python_course();
        let basic_module = ModuleData {
            id: "module-basic-2".to_string(),
            title: "Module 2".to_string(),
            sort_order: 2,
            lessons: vec![LessonData {
                id: "lesson-basic-5".to_string(),
                title: "Module 2 Assessment".to_string(),
                content: String::new(),
                sort_order: 5,
                is_published: true,
            }],
            ..ModuleData::default()
        };
        let basic_detail = CourseDetail {
            modules: vec![basic_module],
            ..CourseDetail::default()
        };
        let (_, selected, guided) = guided_lesson_for_selection(
            &basic_course,
            &basic_detail,
            Some("module-2-assessment"),
            false,
        )
        .expect("basic assessment lesson resolves");
        assert_eq!(selected.id, "lesson-basic-5");
        assert_eq!(guided.sort_order, 5);
    }

    #[test]
    fn visual_registry_gives_each_lesson_a_distinct_hero_without_generic_icons() {
        let mut heroes: Vec<SlideVisualKind> = Vec::new();
        for lesson in all_lessons() {
            let slides = build_guided_slides(lesson);
            let hero = lesson_default_visual(lesson);
            heroes.push(hero);
            assert_eq!(
                slides.first().map(|slide| slide.visual),
                Some(hero),
                "overview hero for {}",
                lesson.title
            );
            let mut distinct: Vec<SlideVisualKind> = slides.iter().map(|slide| slide.visual).collect();
            distinct.sort_by_key(|kind| format!("{kind:?}"));
            distinct.dedup();
            assert!(
                distinct.len() >= 3,
                "{} shows only {:?} visuals",
                lesson.title,
                distinct
            );
            for slide in &slides {
                assert!(
                    !matches!(slide.visual, SlideVisualKind::Question | SlideVisualKind::Task),
                    "generic activity visual in {} ({})",
                    lesson.title,
                    slide.key
                );
            }
        }
        let mut unique = heroes.clone();
        unique.sort_by_key(|kind| format!("{kind:?}"));
        unique.dedup();
        assert_eq!(unique.len(), heroes.len(), "lesson heroes must all differ: {heroes:?}");
        assert_eq!(heroes.len(), 20);
    }

    #[test]
    fn every_registered_visual_renders_real_svg_markup() {
        let mut used: Vec<SlideVisualKind> = Vec::new();
        for lesson in all_lessons() {
            for slide in build_guided_slides(lesson) {
                if !used.contains(&slide.visual) {
                    used.push(slide.visual);
                }
            }
        }
        assert!(used.len() >= 40, "expected a rich visual set, got {}", used.len());
        for kind in used {
            let html = Owner::new().with(|| {
                leptos::tachys::view::RenderHtml::to_html(slide_visual_view(kind))
            });
            assert!(html.contains("<svg"), "visual {kind:?} rendered no svg: {html}");
            assert!(html.len() > 200, "visual {kind:?} markup too small: {html}");
        }
    }

}

// ---------- slide illustrations ----------
fn registry_visual_markup(kind: SlideVisualKind) -> Option<&'static str> {
    use SlideVisualKind::*;
    let markup = match kind {
        AlgorithmJourney => "<path d='M60 190 C150 190 150 120 240 120 S350 70 420 60'/><circle cx='60' cy='190' r='10'/><circle cx='240' cy='120' r='10'/><path d='M404 50l20 8-14 14'/><rect x='196' y='88' width='88' height='26' rx='13'/><text x='240' y='106' text-anchor='middle'>steps</text><text x='92' y='168' text-anchor='middle'>start</text><text x='392' y='44' text-anchor='middle'>goal</text>",
        MachineInstructions => "<rect x='150' y='60' width='180' height='120' rx='16'/><circle cx='190' cy='100' r='14'/><circle cx='290' cy='100' r='14'/><circle cx='190' cy='145' r='14'/><circle cx='290' cy='145' r='14'/><path d='M204 100h72M204 145h72M190 114v17M290 114v17'/><text x='240' y='205' text-anchor='middle'>follow each step</text>",
        PreciseInstructions => "<rect x='70' y='70' width='150' height='100' rx='12'/><text x='145' y='98' text-anchor='middle'>vague</text><path d='M100 118h90M100 140h60' stroke-dasharray='2 8'/><path d='M250 120h60M302 112l8 8-8 8'/><rect x='320' y='70' width='92' height='100' rx='12'/><path d='M338 104l8 8 14-14M338 132l8 8 14-14'/><text x='366' y='196' text-anchor='middle'>precise</text>",
        AlarmAlgorithm => "<circle cx='120' cy='120' r='56'/><path d='M120 92v30l22 12'/><path d='M84 66L58 40M156 66l26-26'/><rect x='196' y='72' width='64' height='34' rx='10'/><text x='228' y='94' text-anchor='middle'>alarm</text><path d='M260 89h34M286 81l8 8-8 8'/><rect x='302' y='72' width='110' height='34' rx='10'/><text x='357' y='94' text-anchor='middle'>wake up</text><text x='240' y='166' text-anchor='middle'>set time, then compare</text>",
        PythonReadable => "<rect x='90' y='52' width='300' height='136' rx='16'/><path d='M120 92h150M120 120h110M120 148h180'/> <text x='120' y='80'>name = 'Asha'</text><text x='120' y='110'>print(name)</text><circle cx='352' cy='92' r='18'/><path d='M344 92l6 6 11-12'/><text x='240' y='214' text-anchor='middle'>readable code</text>",
        StatementParts => "<rect x='70' y='88' width='340' height='64' rx='14'/><text x='130' y='128' text-anchor='middle'>print</text><text x='230' y='128' text-anchor='middle'>(</text><text x='300' y='128' text-anchor='middle'>value</text><text x='368' y='128' text-anchor='middle'>)</text><path d='M130 78v-14M230 78v-14M300 78v-14M368 78v-14'/><text x='130' y='58' text-anchor='middle'>name</text><text x='230' y='58' text-anchor='middle'>open</text><text x='300' y='58' text-anchor='middle'>data</text><text x='368' y='58' text-anchor='middle'>close</text>",
        FirstStatement => "<rect x='120' y='70' width='240' height='100' rx='14'/><text x='140' y='104'>print('hello')</text><path d='M140 130h120' stroke-dasharray='2 8'/><path d='M240 196v-20M232 168l8 8 8-8'/><text x='240' y='220' text-anchor='middle'>run it</text>",
        CaseSensitivePrint => "<rect x='80' y='78' width='140' height='84' rx='12'/><text x='150' y='128' text-anchor='middle'>Print</text><path d='M96 102l108 56'/><rect x='260' y='78' width='140' height='84' rx='12'/><path d='M332 110l10 10 18-22'/><text x='330' y='128' text-anchor='middle'>print</text><text x='330' y='152' text-anchor='middle'>exact name</text>",
        ApplicationsGrid => "<rect x='70' y='50' width='96' height='56' rx='12'/><rect x='192' y='50' width='96' height='56' rx='12'/><rect x='314' y='50' width='96' height='56' rx='12'/><rect x='70' y='132' width='96' height='56' rx='12'/><rect x='192' y='132' width='96' height='56' rx='12'/><rect x='314' y='132' width='96' height='56' rx='12'/><circle cx='240' cy='119' r='7'/><text x='240' y='214' text-anchor='middle'>six areas</text>",
        ApplicationsFit => "<rect x='80' y='60' width='140' height='120' rx='14'/><path d='M104 96l10 10 18-22M104 136l10 10 18-22'/><rect x='260' y='60' width='140' height='120' rx='14'/><path d='M284 92l28 28M312 92l-28 28M284 150h48' stroke-dasharray='2 8'/><text x='150' y='204' text-anchor='middle'>fits</text><text x='330' y='204' text-anchor='middle'>not best</text>",
        CompilerInterpreter => "<rect x='60' y='60' width='110' height='56' rx='12'/><text x='115' y='94' text-anchor='middle'>code</text><path d='M170 88h70M232 80l8 8-8 8'/><path d='M288 88l60 40M288 88l60 96' stroke-dasharray='3 6'/><rect x='352' y='100' width='76' height='44' rx='10'/><text x='390' y='128' text-anchor='middle'>all at once</text><rect x='352' y='156' width='76' height='44' rx='10'/><text x='390' y='184' text-anchor='middle'>line by line</text><text x='300' y='214' text-anchor='middle'>compiler vs interpreter</text>",
        EditorVsEngine => "<rect x='56' y='52' width='176' height='136' rx='14'/><path d='M56 84h176'/><circle cx='76' cy='68' r='5'/><circle cx='96' cy='68' r='5'/><path d='M80 116h90M80 140h60'/><text x='144' y='214' text-anchor='middle'>editor writes</text><path d='M248 120h48M288 112l8 8-8 8'/><circle cx='352' cy='120' r='38'/><path d='M352 96v24l16 12'/><text x='352' y='186' text-anchor='middle'>engine runs</text>",
        FileAnatomy => "<rect x='140' y='36' width='200' height='168' rx='14'/><path d='M140 72h200'/><text x='240' y='60' text-anchor='middle'>hello.py</text><path d='M166 104h120M166 130h84M166 156h140M166 182h60'/><circle cx='318' cy='104' r='6'/><circle cx='282' cy='156' r='6'/>",
        ParenError => "<rect x='100' y='70' width='280' height='100' rx='14'/><text x='140' y='112'>print('hello'</text><path d='M316 96l36 36M352 96l-36 36'/><text x='240' y='200' text-anchor='middle'>missing closing bracket</text>",
        WorkflowCycle => "<circle cx='240' cy='120' r='72'/><path d='M240 48a72 72 0 0 1 62 36'/><path d='M302 66v24h-24'/><rect x='196' y='66' width='88' height='30' rx='15'/><text x='240' y='86' text-anchor='middle'>write</text><rect x='268' y='140' width='88' height='30' rx='15'/><text x='312' y='160' text-anchor='middle'>run</text><rect x='124' y='140' width='88' height='30' rx='15'/><text x='168' y='160' text-anchor='middle'>fix</text><text x='240' y='124' text-anchor='middle'>save</text>",
        InstallerPackage => "<path d='M240 44l110 36v96L240 212 130 176V80z'/><path d='M130 80l110 36 110-36M240 116v96'/><text x='240' y='150' text-anchor='middle'>Python</text><text x='240' y='224' text-anchor='middle'>installer</text>",
        InstallerSteps => "<rect x='130' y='36' width='220' height='168' rx='14'/><path d='M160 72l10 10 18-22M160 116l10 10 18-22M160 160l10 10 18-22'/><path d='M206 72h110M206 116h84M206 160h96'/><text x='240' y='224' text-anchor='middle'>install, then verify</text>",
        TerminalRead => "<rect x='80' y='56' width='320' height='128' rx='14'/><path d='M104 92l18 16-18 16M136 132h44'/><text x='200' y='104'>Python 3.12</text><path d='M104 154h200' stroke-dasharray='2 8'/><text x='240' y='210' text-anchor='middle'>terminal output</text>",
        PathRoute => "<rect x='60' y='80' width='96' height='52' rx='10'/><text x='108' y='112' text-anchor='middle'>folder</text><path d='M156 106h60M208 98l8 8-8 8'/><rect x='224' y='80' width='96' height='52' rx='10'/><text x='272' y='112' text-anchor='middle'>Python</text><path d='M320 106h36M348 98l8 8-8 8'/><circle cx='392' cy='106' r='18'/><path d='M384 106l6 6 11-12'/><text x='240' y='162' text-anchor='middle'>PATH finds it</text>",
        PrintOutput => "<rect x='80' y='58' width='210' height='84' rx='16'/><text x='105' y='94'>print('Ready')</text><path d='M105 122h120' stroke-dasharray='2 8'/><path d='M290 100h34M316 92l8 8-8 8'/><rect x='332' y='72' width='88' height='56' rx='12'/><text x='376' y='106' text-anchor='middle'>Ready</text><text x='240' y='186' text-anchor='middle'>output on screen</text>",
        FunctionCallRequest => "<rect x='70' y='78' width='120' height='84' rx='14'/><text x='130' y='126' text-anchor='middle'>print</text><path d='M190 120h70M252 112l8 8-8 8'/><rect x='268' y='52' width='140' height='52' rx='12'/><text x='338' y='84' text-anchor='middle'>request</text><rect x='268' y='128' width='140' height='52' rx='12'/><text x='338' y='160' text-anchor='middle'>result</text><path d='M300 104v24M292 120l8 8 8-8'/>",
        StringsNumbers => "<rect x='70' y='80' width='140' height='80' rx='14'/><text x='140' y='128' text-anchor='middle'>50</text><text x='140' y='182' text-anchor='middle'>number</text><path d='M224 120h32M248 112l8 8-8 8'/><rect x='268' y='80' width='140' height='80' rx='14'/><text x='338' y='128' text-anchor='middle'>'50'</text><text x='338' y='182' text-anchor='middle'>text</text>",
        SeparatorJoin => "<text x='90' y='112'>print(a, b, sep='-')</text><rect x='90' y='140' width='70' height='36' rx='10'/><text x='125' y='164' text-anchor='middle'>a</text><text x='180' y='164' text-anchor='middle'>-</text><rect x='200' y='140' width='70' height='36' rx='10'/><text x='235' y='164' text-anchor='middle'>b</text><text x='290' y='164' text-anchor='middle'>-</text><rect x='310' y='140' width='70' height='36' rx='10'/><text x='345' y='164' text-anchor='middle'>c</text>",
        EndNewline => "<rect x='80' y='70' width='320' height='100' rx='14'/><text x='104' y='106'>A</text><text x='140' y='106'>B</text><path d='M104 132h180'/><path d='M296 132l24-14' stroke-dasharray='3 6'/><circle cx='340' cy='132' r='12'/><text x='240' y='202' text-anchor='middle'>end controls the newline</text>",
        CommentsQuality => "<rect x='80' y='54' width='320' height='132' rx='14'/><text x='104' y='92'># show the total</text><path d='M104 118h220' stroke-dasharray='2 8'/><text x='104' y='150'>total = sum(scores)</text><path d='M330 78l14 14M344 78l-14 14'/><text x='360' y='118' text-anchor='middle'>why</text><text x='240' y='212' text-anchor='middle'>comment the purpose</text>",
        VariableAssignment => "<rect x='80' y='78' width='150' height='84' rx='14'/><text x='155' y='111' text-anchor='middle'>name</text><path d='M155 122h70' stroke-dasharray='2 8'/><path d='M240 120h44M276 112l8 8-8 8'/><rect x='292' y='78' width='120' height='84' rx='14'/><text x='352' y='128' text-anchor='middle'>'Asha'</text><text x='240' y='196' text-anchor='middle'>store a value</text>",
        GrammarSlots => "<path d='M80 84h90v52H80zM170 84h90v52h-90zM260 84h90v52h-90z'/><path d='M350 110h40M382 102l8 8-8 8'/><rect x='120' y='160' width='240' height='34' rx='17'/><text x='240' y='182' text-anchor='middle'>valid sentence</text><text x='240' y='70' text-anchor='middle'>grammar slots</text>",
        BooleanCompare => "<rect x='80' y='70' width='120' height='64' rx='12'/><text x='140' y='108' text-anchor='middle'>age 17</text><text x='140' y='158' text-anchor='middle'>17 &lt; 18</text><path d='M200 102h60M252 94l8 8-8 8'/><circle cx='306' cy='102' r='30'/><text x='306' y='110' text-anchor='middle'>True</text><path d='M240 170h120' stroke-dasharray='2 8'/><text x='300' y='196' text-anchor='middle'>comparison result</text>",
        IndentBlocks => "<path d='M120 52h240v44H196v44h164v44H272v44H120z'/><path d='M196 96v44M272 140v44' stroke-dasharray='3 6'/><text x='150' y='82'>if ready:</text><text x='240' y='126'>print</text><text x='320' y='170'>nested</text>",
        IndentError => "<path d='M100 52h280v44H176v44h204v44H252v44H100z'/><path d='M176 96v44M252 140v44' stroke-dasharray='3 6'/><path d='M300 160l44 44M344 160l-44 44'/><text x='240' y='224' text-anchor='middle'>misaligned block</text>",
        CombinedCard => "<rect x='110' y='48' width='260' height='144' rx='16'/><path d='M110 88h260'/><text x='132' y='74'>COURSE CARD</text><path d='M132 118h140M132 144h190M132 170h90'/><circle cx='330' cy='118' r='8'/><circle cx='330' cy='144' r='8'/><text x='240' y='220' text-anchor='middle'>print + variables + blocks</text>",
        ComparisonOps => "<rect x='90' y='66' width='300' height='108' rx='14'/><text x='130' y='104'>3 &lt; 5</text><text x='210' y='104'>4 == 4</text><text x='300' y='104'>7 != 2</text><path d='M120 142h240' stroke-dasharray='2 8'/><text x='240' y='200' text-anchor='middle'>six comparisons</text>",
        BooleanLogic => "<rect x='80' y='70' width='110' height='56' rx='12'/><text x='135' y='104' text-anchor='middle'>ready</text><rect x='80' y='146' width='110' height='56' rx='12'/><text x='135' y='180' text-anchor='middle'>paid</text><circle cx='260' cy='174' r='34'/><text x='260' y='182' text-anchor='middle'>AND</text><path d='M190 98h36M190 174h36'/><path d='M260 140v-26'/><rect x='216' y='70' width='88' height='44' rx='12'/><text x='260' y='98' text-anchor='middle'>OR</text><path d='M330 174h60M382 166l8 8-8 8M330 98h60M382 90l8 8-8 8'/>",
        BoundaryMarker => "<path d='M80 150h320'/><path d='M150 150v-28M210 150v-28 60' stroke-dasharray='3 6'/><path d='M270 150v-52'/><circle cx='270' cy='98' r='10'/><text x='150' y='196' text-anchor='middle'>below</text><text x='270' y='78' text-anchor='middle'>boundary</text><text x='360' y='196' text-anchor='middle'>pass</text>",
        ForkPaths => "<path d='M90 196v-50M90 146l90-50M90 146l90 50'/><path d='M180 96h70M180 196h70'/><rect x='258' y='72' width='120' height='48' rx='12'/><text x='318' y='102' text-anchor='middle'>if</text><rect x='258' y='146' width='120' height='48' rx='12'/><text x='318' y='176' text-anchor='middle'>else</text><path d='M180 146h36'/><rect x='224' y='122' width='34' height='48' rx='10' stroke-dasharray='3 6'/><text x='241' y='152' text-anchor='middle'>elif</text>",
        BranchStructure => "<path d='M110 44h260v48H190v48h180v48H110z'/><path d='M190 92v48M270 140v48' stroke-dasharray='3 6'/><text x='160' y='78'>if</text><text x='230' y='126'>elif</text><text x='300' y='174'>else</text>",
        BoundaryTrace => "<path d='M70 160h340'/><circle cx='140' cy='160' r='9'/><circle cx='210' cy='160' r='9'/><circle cx='280' cy='160' r='9'/><circle cx='350' cy='160' r='9'/><path d='M140 160v-52M280 160v-52' stroke-dasharray='3 6'/><text x='140' y='92' text-anchor='middle'>70</text><text x='210' y='190' text-anchor='middle'>75</text><text x='280' y='92' text-anchor='middle'>90</text><text x='350' y='190' text-anchor='middle'>trace values</text>",
        CopyPasteLines => "<rect x='90' y='56' width='200' height='28' rx='8'/><rect x='90' y='94' width='200' height='28' rx='8'/><rect x='90' y='132' width='200' height='28' rx='8'/><rect x='90' y='170' width='200' height='28' rx='8'/><path d='M300 56l80 60M380 56l-80 60'/><path d='M300 170h80M372 162l8 8-8 8'/><text x='340' y='196' text-anchor='middle'>one loop</text>",
        ForRangeLoop => "<rect x='70' y='84' width='340' height='72' rx='16'/><circle cx='116' cy='120' r='16'/><circle cx='196' cy='120' r='16'/><circle cx='276' cy='120' r='16'/><circle cx='356' cy='120' r='16'/><text x='116' y='126' text-anchor='middle'>0</text><text x='196' y='126' text-anchor='middle'>1</text><text x='276' y='126' text-anchor='middle'>2</text><text x='356' y='126' text-anchor='middle'>3</text><text x='240' y='196' text-anchor='middle'>for i in range(...)</text>",
        AccumulatorTotal => "<rect x='80' y='80' width='90' height='90' rx='12'/><text x='125' y='130' text-anchor='middle'>2</text><rect x='190' y='80' width='90' height='90' rx='12'/><text x='235' y='130' text-anchor='middle'>3</text><path d='M280 125h40M312 117l8 8-8 8'/><path d='M340 70h70v110h-70z'/><text x='375' y='132' text-anchor='middle'>total</text><text x='375' y='156' text-anchor='middle'>5</text>",
        RangeEndExclusive => "<path d='M90 150h300'/><path d='M120 150v-36M330 150v-36' stroke-dasharray='3 6'/><path d='M330 114l14 36M316 150l14-36'/><circle cx='120' cy='150' r='8'/><text x='120' y='196' text-anchor='middle'>start</text><text x='330' y='196' text-anchor='middle'>stop excluded</text>",
        WhileCycle => "<circle cx='220' cy='120' r='68'/><path d='M220 52a68 68 0 0 1 58 34'/><path d='M278 68v24h-24'/><rect x='286' y='96' width='110' height='48' rx='12'/><text x='341' y='126' text-anchor='middle'>still true?</text><path d='M286 120h-30'/><text x='220' y='128' text-anchor='middle'>loop</text>",
        WhileParts => "<rect x='90' y='60' width='300' height='34' rx='10'/><text x='240' y='82' text-anchor='middle'>while ready:</text><rect x='130' y='108' width='220' height='34' rx='10'/><text x='240' y='130' text-anchor='middle'>body</text><rect x='170' y='156' width='140' height='34' rx='10'/><text x='240' y='178' text-anchor='middle'>update</text><path d='M310 173h40v-56h-55'/>",
        BreakContinue => "<path d='M120 120h180'/><circle cx='120' cy='120' r='14'/><circle cx='210' cy='120' r='14'/><circle cx='300' cy='120' r='14'/><path d='M300 106v-40h80'/><path d='M372 58l8 8-8 8'/><text x='360' y='48' text-anchor='middle'>break</text><path d='M210 134v40h-50'/><path d='M152 166l8 8 8-8'/><text x='200' y='204' text-anchor='middle'>continue</text>",
        InfiniteLoop => "<circle cx='240' cy='120' r='66'/><path d='M240 54a66 66 0 0 1 56 32'/><path d='M296 68v24h-24'/><path d='M216 96l48 48M264 96l-48 48'/><text x='240' y='212' text-anchor='middle'>no way out</text>",
        AssessmentBrief => "<rect x='150' y='40' width='180' height='160' rx='14'/><path d='M150 76h180'/><path d='M176 104l8 8 14-14M176 136l8 8 14-14M176 168l8 8 14-14'/><path d='M206 108h84M206 140h64M206 172h96'/><text x='240' y='224' text-anchor='middle'>brief</text>",
        AssessmentLoop => "<rect x='80' y='66' width='320' height='108' rx='16'/><text x='100' y='94'>for score in scores:</text><text x='130' y='124'>if score &gt;= 50:</text><text x='160' y='154'>passed += 1</text><circle cx='360' cy='94' r='16'/><path d='M352 94l6 6 11-12'/>",
        FunctionRecipe => "<rect x='130' y='50' width='220' height='140' rx='14'/><path d='M158 86h120M158 116h160M158 146h90'/><circle cx='306' cy='86' r='7'/><path d='M286 162l44 28M330 162l-44 28'/><text x='240' y='216' text-anchor='middle'>write once</text>",
        DefineCall => "<rect x='70' y='70' width='150' height='100' rx='14'/><text x='145' y='104' text-anchor='middle'>def</text><text x='145' y='128' text-anchor='middle'>make()</text><path d='M220 120h50M262 112l8 8-8 8'/><rect x='278' y='70' width='132' height='100' rx='14'/><text x='344' y='104' text-anchor='middle'>make()</text><path d='M344 128v24'/>",
        ReturnArrow => "<rect x='80' y='70' width='150' height='100' rx='14'/><text x='155' y='126' text-anchor='middle'>function</text><path d='M230 100h140M362 92l8 8-8 8'/><path d='M370 140H230M238 132l-8 8 8 8'/><rect x='90' y='150' width='120' height='40' rx='10'/><text x='150' y='176' text-anchor='middle'>caller</text><text x='300' y='126' text-anchor='middle'>return value</text>",
        ScopeLocal => "<rect x='110' y='56' width='260' height='128' rx='16'/><text x='130' y='82'>function</text><rect x='150' y='100' width='120' height='52' rx='10' stroke-dasharray='3 6'/><text x='210' y='132' text-anchor='middle'>local x</text><path d='M310 126h40'/><text x='240' y='212' text-anchor='middle'>names stay inside</text>",
        MissingReturn => "<rect x='90' y='70' width='150' height='100' rx='14'/><text x='165' y='126' text-anchor='middle'>function</text><path d='M240 120h60M292 112l8 8-8 8'/><rect x='308' y='92' width='92' height='56' rx='12' stroke-dasharray='3 6'/><text x='354' y='126' text-anchor='middle'>None</text>",
        EarlyReturn => "<path d='M90 70h300'/><rect x='90' y='90' width='110' height='60' rx='12'/><text x='145' y='126' text-anchor='middle'>guard?</text><path d='M200 120h60M252 112l8 8-8 8'/><rect x='268' y='90' width='120' height='60' rx='12'/><text x='328' y='126' text-anchor='middle'>return</text><path d='M145 150v40h240'/>",
        DefaultsPanel => "<rect x='90' y='70' width='300' height='100' rx='14'/><text x='110' y='104'>greet(name)</text><path d='M110 132h170' stroke-dasharray='2 8'/><rect x='110' y='146' width='180' height='28' rx='14'/><text x='200' y='165' text-anchor='middle'>default fills in</text><text x='240' y='204' text-anchor='middle'>shorter call</text>",
        ParametersArgs => "<rect x='70' y='78' width='120' height='84' rx='12'/><text x='130' y='126' text-anchor='middle'>caller</text><path d='M190 104h50M190 136h50'/><rect x='248' y='78' width='162' height='84' rx='12'/><text x='329' y='112' text-anchor='middle'>a, b</text><text x='329' y='136' text-anchor='middle'>values arrive</text>",
        DefaultsKwargs => "<text x='90' y='96'>area(width=4, height=3)</text><path d='M110 120v40M300 120v40'/><rect x='196' y='120' width='88' height='52' rx='12'/><text x='240' y='152' text-anchor='middle'>keyword</text><text x='240' y='204' text-anchor='middle'>named arguments</text>",
        CollectionsPair => "<rect x='70' y='84' width='160' height='72' rx='12'/><circle cx='100' cy='120' r='10'/><circle cx='140' cy='120' r='10'/><circle cx='180' cy='120' r='10'/><rect x='260' y='70' width='150' height='44' rx='10'/><text x='335' y='98' text-anchor='middle'>name: Asha</text><rect x='260' y='126' width='150' height='44' rx='10'/><text x='335' y='154' text-anchor='middle'>score: 9</text>",
        ListIndex => "<rect x='80' y='88' width='320' height='64' rx='14'/><path d='M160 88v64M240 88v64M320 88v64'/><text x='120' y='128' text-anchor='middle'>0</text><text x='200' y='128' text-anchor='middle'>1</text><text x='280' y='128' text-anchor='middle'>2</text><text x='360' y='128' text-anchor='middle'>3</text><text x='240' y='190' text-anchor='middle'>ordered by index</text>",
        DictKeys => "<rect x='80' y='64' width='150' height='48' rx='10'/><text x='155' y='94' text-anchor='middle'>'name'</text><rect x='80' y='126' width='150' height='48' rx='10'/><text x='155' y='156' text-anchor='middle'>'score'</text><path d='M230 88h50M230 150h50'/><rect x='288' y='64' width='122' height='48' rx='10'/><text x='349' y='94' text-anchor='middle'>'Asha'</text><rect x='288' y='126' width='122' height='48' rx='10'/><text x='349' y='156' text-anchor='middle'>9</text>",
        ChoosingCollections => "<path d='M240 60v70'/><path d='M240 130l-80 50M240 130l80 50'/><rect x='100' y='180' width='120' height='40' rx='10'/><text x='160' y='206' text-anchor='middle'>by position</text><rect x='260' y='180' width='120' height='40' rx='10'/><text x='320' y='206' text-anchor='middle'>by key</text><text x='240' y='110' text-anchor='middle'>choose shape</text>",
        AccumulatorGauge => "<path d='M110 170a130 90 0 0 1 260 0'/><path d='M240 170L310 105'/><circle cx='240' cy='170' r='10'/><path d='M90 190h300'/><text x='120' y='140'>count</text><text x='330' y='140'>sum</text><text x='240' y='220' text-anchor='middle'>start at zero, then grow</text>",
        ListAccumulator => "<text x='90' y='84'>scores = [8, 9, 7]</text><path d='M110 120h260' stroke-dasharray='2 8'/><rect x='110' y='140' width='260' height='44' rx='12'/><text x='240' y='168' text-anchor='middle'>total then average</text>",
        DictIteration => "<rect x='90' y='64' width='140' height='44' rx='10'/><text x='160' y='92' text-anchor='middle'>'en': 3</text><rect x='90' y='120' width='140' height='44' rx='10'/><text x='160' y='148' text-anchor='middle'>'py': 2</text><path d='M230 142h50M272 134l8 8-8 8'/><rect x='288' y='100' width='122' height='84' rx='12'/><text x='349' y='134' text-anchor='middle'>for key</text><text x='349' y='158' text-anchor='middle'>in counts</text>",
        AccumulatorShapes => "<rect x='80' y='70' width='140' height='100' rx='14'/><text x='150' y='112' text-anchor='middle'>count</text><text x='150' y='136' text-anchor='middle'>if passes</text><rect x='260' y='70' width='140' height='100' rx='14'/><text x='330' y='112' text-anchor='middle'>maximum</text><text x='330' y='136' text-anchor='middle'>best so far</text>",
        SafeLookup => "<rect x='110' y='60' width='180' height='120' rx='16'/><rect x='140' y='90' width='120' height='56' rx='12' stroke-dasharray='3 6'/><text x='200' y='124' text-anchor='middle'>value?</text><path d='M290 120h50M332 112l8 8-8 8'/><path d='M352 92l10 10 18-22'/><text x='240' y='210' text-anchor='middle'>check before you read</text>",
        RawText => "<path d='M90 80h300M90 120h240M90 160h280' stroke-dasharray='4 8'/><path d='M320 80l40 40M360 80l-40 40'/><text x='240' y='210' text-anchor='middle'>messy input text</text>",
        StringSlice => "<rect x='70' y='86' width='340' height='68' rx='14'/><text x='90' y='128'>p y t h o n</text><rect x='150' y='76' width='120' height='88' rx='10' stroke-dasharray='3 6'/><text x='210' y='196' text-anchor='middle'>slice window</text><path d='M70 170h340'/>",
        StringMethods => "<rect x='90' y='84' width='120' height='64' rx='12'/><text x='150' y='122' text-anchor='middle'>' hi '</text><path d='M210 116h50M252 108l8 8-8 8'/><rect x='268' y='70' width='130' height='44' rx='10'/><text x='333' y='98' text-anchor='middle'>strip</text><rect x='268' y='126' width='130' height='44' rx='10'/><text x='333' y='154' text-anchor='middle'>split</text>",
        StringSearchFormat => "<text x='90' y='100'>find 'py' in text</text><rect x='90' y='118' width='140' height='36' rx='10'/><text x='160' y='142' text-anchor='middle'>match</text><path d='M250 136h40M282 128l8 8-8 8'/><rect x='298' y='110' width='112' height='52' rx='12'/><text x='354' y='142' text-anchor='middle'>format</text>",
        UnpackError => "<rect x='80' y='80' width='150' height='80' rx='12'/><text x='155' y='128' text-anchor='middle'>a, b</text><path d='M230 120h50'/><rect x='288' y='60' width='122' height='44' rx='10'/><text x='349' y='88' text-anchor='middle'>1</text><rect x='288' y='114' width='122' height='44' rx='10'/><text x='349' y='142' text-anchor='middle'>2</text><rect x='288' y='168' width='122' height='44' rx='10'/><text x='349' y='196' text-anchor='middle'>3 extra</text>",
        NestedBoxes => "<rect x='100' y='44' width='280' height='152' rx='16'/><rect x='136' y='76' width='208' height='88' rx='12'/><rect x='172' y='104' width='136' height='44' rx='10'/><text x='240' y='132' text-anchor='middle'>inner value</text><text x='240' y='216' text-anchor='middle'>collections inside collections</text>",
        ListOfDicts => "<rect x='70' y='80' width='110' height='80' rx='12'/><rect x='190' y='80' width='110' height='80' rx='12'/><rect x='310' y='80' width='110' height='80' rx='12'/><path d='M90 106h70M210 106h70M330 106h70M90 132h50M210 132h50M330 132h50'/><text x='240' y='196' text-anchor='middle'>record cards in a row</text>",
        DictOfLists => "<rect x='80' y='84' width='110' height='72' rx='12'/><text x='135' y='126' text-anchor='middle'>'team'</text><path d='M190 120h50M232 112l8 8-8 8'/><rect x='248' y='70' width='70' height='40' rx='10'/><rect x='248' y='120' width='70' height='40' rx='10'/><rect x='328' y='95' width='70' height='40' rx='10'/><text x='240' y='196' text-anchor='middle'>one key, many values</text>",
        TracebackStack => "<rect x='120' y='40' width='240' height='36' rx='8'/><rect x='120' y='88' width='240' height='36' rx='8'/><rect x='120' y='136' width='240' height='36' rx='8'/><path d='M240 196v-16'/><text x='240' y='216' text-anchor='middle'>traceback reads down</text><circle cx='380' cy='104' r='22'/><path d='M396 120l18 18'/>",
        DebugIsolate => "<rect x='90' y='60' width='300' height='120' rx='14'/><rect x='190' y='92' width='100' height='56' rx='10' stroke-dasharray='3 6'/><path d='M120 92l24 24M144 92l-24 24'/><text x='240' y='210' text-anchor='middle'>shrink to the failing part</text>",
        BugPatterns => "<rect x='80' y='70' width='100' height='100' rx='12'/><text x='130' y='128' text-anchor='middle'>reset</text><rect x='192' y='70' width='100' height='100' rx='12'/><text x='242' y='128' text-anchor='middle'>index</text><rect x='304' y='70' width='100' height='100' rx='12'/><text x='354' y='128' text-anchor='middle'>None</text><text x='240' y='204' text-anchor='middle'>common bugs</text>",
        EmptyListGuard => "<rect x='110' y='80' width='260' height='80' rx='14'/><text x='240' y='126' text-anchor='middle'>[] empty?</text><path d='M240 160v28M232 180l8 8 8-8'/><text x='240' y='212' text-anchor='middle'>guard before average</text>",
        FunctionsOverCollections => "<rect x='70' y='84' width='110' height='72' rx='12'/><text x='125' y='126' text-anchor='middle'>[8, 9]</text><path d='M180 120h50M222 112l8 8-8 8'/><rect x='238' y='84' width='110' height='72' rx='12'/><text x='293' y='126' text-anchor='middle'>moves</text><path d='M348 120h40M380 112l8 8-8 8'/><circle cx='414' cy='120' r='18'/><text x='240' y='196' text-anchor='middle'>functions over collections</text>",
        FinalDesign => "<rect x='100' y='44' width='280' height='152' rx='14'/><path d='M100 92h280M100 144h280'/><text x='240' y='74' text-anchor='middle'>plan</text><text x='240' y='126' text-anchor='middle'>build</text><text x='240' y='178' text-anchor='middle'>check</text><path d='M380 92h26v52h-26'/><text x='240' y='222' text-anchor='middle'>final project blueprint</text>",
        _ => return None,
    };
    Some(markup)
}

// One quiet line drawing per slide idea, drawn with the current text color so
// it inherits the shared tokens. Existing diagrams are reused where they
// already match the concept; the rest are simple structural sketches.

pub fn slide_visual_view(kind: SlideVisualKind) -> AnyView {
    if let Some(markup) = registry_visual_markup(kind) {
        return view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" inner_html=markup></svg>
            </div>
        }.into_any();
    }
    match kind {
        SlideVisualKind::DataTypes => view! { <StaticVisualView kind="datatype" /> }.into_any(),
        SlideVisualKind::Variable => view! { <StaticVisualView kind="variable" /> }.into_any(),
        SlideVisualKind::Condition => view! { <StaticVisualView kind="condition" /> }.into_any(),
        SlideVisualKind::Loop => view! { <StaticVisualView kind="loop" /> }.into_any(),
        SlideVisualKind::Function => view! { <StaticVisualView kind="function" /> }.into_any(),
        SlideVisualKind::List => view! { <StaticVisualView kind="list" /> }.into_any(),
        SlideVisualKind::Dictionary => view! { <StaticVisualView kind="dict" /> }.into_any(),
        SlideVisualKind::Overview => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="120" y="44" width="240" height="48" rx="12" />
                    <rect x="96" y="106" width="288" height="48" rx="12" />
                    <rect x="144" y="168" width="192" height="36" rx="12" />
                    <path d="M144 68h72M144 130h120M144 186h56" stroke-dasharray="2 8" />
                    <circle cx="316" cy="68" r="9" />
                    <path d="m311 68 4 4 7-8" />
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Instructions => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="120" y="32" width="240" height="176" rx="14" />
                    <circle cx="154" cy="72" r="12" />
                    <text x="154" y="77" text-anchor="middle">1</text>
                    <path d="M178 72h138" />
                    <circle cx="154" cy="120" r="12" />
                    <text x="154" y="125" text-anchor="middle">2</text>
                    <path d="M178 120h108" />
                    <circle cx="154" cy="168" r="12" />
                    <text x="154" y="173" text-anchor="middle">3</text>
                    <path d="M178 168h148" />
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::InputProcessOutput => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="40" y="96" width="96" height="48" rx="12" />
                    <text x="88" y="126" text-anchor="middle">input</text>
                    <path d="M136 120h44M172 112l8 8-8 8" />
                    <rect x="184" y="76" width="112" height="88" rx="14" />
                    <path d="M226 106l-14 14 14 14M254 106l14 14-14 14" />
                    <path d="M296 120h44M332 112l8 8-8 8" />
                    <rect x="344" y="96" width="96" height="48" rx="12" />
                    <text x="392" y="126" text-anchor="middle">output</text>
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Algorithm => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="48" y="42" width="132" height="48" rx="12" />
                    <text x="114" y="72" text-anchor="middle">start</text>
                    <path d="M114 90v30M106 112l8 8 8-8" />
                    <rect x="48" y="128" width="132" height="48" rx="12" />
                    <text x="114" y="158" text-anchor="middle">step</text>
                    <path d="M180 152h44M216 144l8 8-8 8" />
                    <path d="M270 100l50 32-50 32-50-32z" />
                    <text x="270" y="137" text-anchor="middle">ok?</text>
                    <path d="M320 132h52M364 124l8 8-8 8" />
                    <rect x="372" y="108" width="72" height="48" rx="12" />
                    <text x="408" y="138" text-anchor="middle">end</text>
                    <path d="M270 164v34H114v-22" stroke-dasharray="2 8" />
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Interpreter => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="36" y="78" width="112" height="84" rx="12" />
                    <path d="M58 104h62M58 124h44M58 144h54" stroke-dasharray="2 8" />
                    <text x="92" y="66" text-anchor="middle">hello.py</text>
                    <path d="M148 120h44M184 112l8 8-8 8" />
                    <rect x="192" y="78" width="112" height="84" rx="12" />
                    <text x="248" y="126" text-anchor="middle">Python</text>
                    <path d="M304 120h44M340 112l8 8-8 8" />
                    <rect x="348" y="88" width="92" height="64" rx="10" />
                    <path d="M366 112h56M366 132h38" />
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Editor => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="72" y="34" width="336" height="172" rx="14" />
                    <path d="M72 68h336" />
                    <circle cx="94" cy="51" r="4" fill="currentColor" stroke="none" />
                    <circle cx="110" cy="51" r="4" fill="currentColor" stroke="none" />
                    <circle cx="126" cy="51" r="4" fill="currentColor" stroke="none" />
                    <path d="M98 94h58M98 116h92M118 138h76M98 160h112" stroke-dasharray="2 8" />
                    <path d="M98 184h34" />
                    <path d="M138 178v12" stroke-width="3" />
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Print => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="72" y="44" width="336" height="120" rx="14" />
                    <path d="M72 80h336" />
                    <text x="98" y="116">"print(\"Hello\")"</text>
                    <path d="M98 144h136" stroke-dasharray="2 8" />
                    <path d="M196 164v22M188 178l8 8 8-8" />
                    <text x="240" y="212" text-anchor="middle">"Hello"</text>
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Comments => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="80" y="38" width="320" height="164" rx="14" />
                    <path d="M104 78h104" />
                    <text x="224" y="83">"# explains"</text>
                    <path d="M104 118h74" />
                    <text x="194" y="123">"# why"</text>
                    <path d="M104 158h128" />
                    <text x="248" y="163">"# what"</text>
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::WhileLoop => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <circle cx="240" cy="120" r="82" stroke-dasharray="4 10" />
                    <rect x="182" y="96" width="116" height="48" rx="12" />
                    <text x="240" y="126" text-anchor="middle">while</text>
                    <path d="M240 38v36M232 66l8 8 8-8" />
                    <path d="M240 202v-36M232 174l8-8 8 8" />
                    <path d="M322 120h24M338 112l8 8-8 8" />
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Debug => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <circle cx="222" cy="108" r="62" />
                    <path d="M266 154l44 44" stroke-width="3" />
                    <path d="M222 84v30" stroke-width="3" />
                    <circle cx="222" cy="134" r="2" fill="currentColor" stroke="none" />
                    <path d="M186 76l14 12M258 76l-14 12" />
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Applications => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="86" y="40" width="140" height="70" rx="12" />
                    <text x="156" y="80" text-anchor="middle">web</text>
                    <rect x="254" y="40" width="140" height="70" rx="12" />
                    <text x="324" y="80" text-anchor="middle">data</text>
                    <rect x="86" y="130" width="140" height="70" rx="12" />
                    <text x="156" y="170" text-anchor="middle">AI</text>
                    <rect x="254" y="130" width="140" height="70" rx="12" />
                    <text x="324" y="170" text-anchor="middle">automation</text>
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Question => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="96" y="48" width="288" height="112" rx="20" />
                    <path d="M210 160v32l40-32" />
                    <text x="240" y="120" text-anchor="middle" class="slide-visual-question">?</text>
                    <circle cx="180" cy="188" r="4" fill="currentColor" stroke="none" />
                    <circle cx="240" cy="188" r="4" fill="currentColor" stroke="none" />
                    <circle cx="300" cy="188" r="4" fill="currentColor" stroke="none" />
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Task => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="88" y="46" width="304" height="148" rx="14" />
                    <path d="M148 96l-26 24 26 24M194 96l26 24-26 24" />
                    <path d="M238 156l22 22 50-54" />
                </svg>
            </div>
        }.into_any(),
        SlideVisualKind::Recap => view! {
            <div class="lesson-slide-illustration">
                <svg class="slide-visual-svg" viewBox="0 0 480 240" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
                    <rect x="104" y="32" width="272" height="176" rx="14" />
                    <path d="M136 76l8 8 16-18" />
                    <path d="M172 78h156" />
                    <path d="M136 120l8 8 16-18" />
                    <path d="M172 122h124" />
                    <path d="M136 164l8 8 16-18" />
                    <path d="M172 166h104" />
                </svg>
            </div>
        }.into_any(),
        // Registry kinds are handled by registry_visual_markup above.
        _ => view! { <span></span> }.into_any(),
    }
}

// ---------- slide lesson player ----------
// Reuses the existing progress record, validation, hint/solution rules and
// completion endpoint; only the presentation changes from step panes to
// one-idea slides.

#[component]
#[allow(unused_variables)]
pub fn GuidedLessonView(
    module_sort: u32,
    lesson_sort: u32,
    lesson_id: String,
    student_id: Option<String>,
    module_title: String,
    course_title: String,
    course_slug: String,
    server_completed: bool,
    completion: CourseCompletion,
    complete_url: String,
    endpoint_url: String,
    state_url: String,
) -> impl IntoView {
    let lesson: &'static GuidedLesson =
        guided_lesson_for_course(Some(&course_slug), module_sort, lesson_sort)
            .expect("guided lesson must exist for GuidedLessonView");
    let course_slug_val = StoredValue::new(course_slug.clone());
    let slides: Vec<SlideSpec> = build_guided_slides(lesson);
    let slide_count: usize = slides.len().max(1);
    let slides_store: StoredValue<Vec<SlideSpec>> = StoredValue::new(slides);
    let storage_key = guided_storage_key(student_id.as_deref(), &lesson_id);
    let storage_key_val = StoredValue::new(storage_key.clone());
    let endpoint_val = StoredValue::new(endpoint_url.clone());
    let complete_val = StoredValue::new(complete_url.clone());
    let state_url_val = StoredValue::new(state_url.clone());
    let lesson_id_val = StoredValue::new(lesson_id.clone());

    let initial_progress = GuidedProgress {
        active_step_id: lesson.steps.first().map(|s| s.id.to_string()).unwrap_or_default(),
        active_slide_key: slides_store
            .with_value(|slides| slides.first().map(|s| s.key.clone()).unwrap_or_default()),
        ..GuidedProgress::default()
    };
    let progress = RwSignal::new(initial_progress);
    let active_slide = RwSignal::new(0usize);
    let loaded = RwSignal::new(false);
    let storage_message = RwSignal::new(String::new());
    let needs_reset = RwSignal::new(false);
    let feedback = RwSignal::new((String::new(), String::new(), String::new()));
    let busy = RwSignal::new(false);
    let outputs = RwSignal::new(std::collections::BTreeMap::<String, (String, String)>::new());
    let failed_attempts = RwSignal::new(std::collections::BTreeMap::<String, usize>::new());
    let server_completed_sig = RwSignal::new(server_completed);
    let completion_busy = RwSignal::new(false);
    let completion_error = RwSignal::new(String::new());
    let is_fullscreen = RwSignal::new(false);
    let playground_open = RwSignal::new(false);
    let playground_source = RwSignal::new(String::new());
    let playground_output = RwSignal::new((String::new(), String::new()));
    let playground_busy = RwSignal::new(false);
    let playground_loaded = RwSignal::new(false);
    let playground_key = student_id
        .as_deref()
        .map(str::trim)
        .filter(|id| !id.is_empty())
        .map(|id| format!("edunexa:playground:v1:{id}"));
    let playground_key_val = StoredValue::new(playground_key.clone());

    let slide_at = move |index: usize| -> Option<SlideSpec> {
        slides_store.with_value(|slides| slides.get(index).cloned())
    };
    let step_index_of = move |index: usize| -> usize {
        slides_store.with_value(|slides| {
            slides
                .get(index)
                .map(|slide| slide.step_index)
                .unwrap_or(0)
        })
    };
    let current_step = move || -> &'static GuidedStep {
        let index = step_index_of(active_slide.get()).min(lesson.steps.len().saturating_sub(1));
        &lesson.steps[index]
    };

    // Restore the independent playground draft for this student, exactly
    // as the previous lesson dialog did.
    {
        let key = playground_key.clone();
        Effect::new(move |_| {
            if playground_loaded.get_untracked() {
                return;
            }
            #[cfg(feature = "hydrate")]
            {
                if let Some(key) = key.as_deref() {
                    if let Some(Some(raw)) = guided_storage_get(key) {
                        playground_source.set(raw);
                    }
                }
            }
            #[cfg(not(feature = "hydrate"))]
            {
                let _ = &key;
            }
            playground_loaded.set(true);
        });
    }

    // Load saved progress once after hydration (SSR keeps defaults so the
    // first client render matches the server HTML).
    {
        let storage_key = storage_key.clone();
        Effect::new(move |_| {
            if loaded.get_untracked() {
                return;
            }
            #[cfg(feature = "hydrate")]
            {
                let mut rng = Mulberry32::new(guided_random_seed());
                match storage_key.as_deref() {
                    None => {
                        storage_message.set(
                            "Sign in to save your answers and progress. Nothing is stored in a shared browser namespace."
                                .to_string(),
                        );
                        needs_reset.set(false);
                        progress.set(create_guided_progress(lesson, &mut rng));
                    }
                    Some(storage_key) => match guided_storage_get(storage_key) {
                        Some(Some(raw)) => match parse_guided_progress(lesson, &raw, &mut rng) {
                            Ok(saved) => {
                                let index = slides_store.with_value(|slides| {
                                    resolve_slide_index(
                                        slides,
                                        &saved.active_step_id,
                                        &saved.active_slide_key,
                                        lesson,
                                        guided_lesson_is_complete(lesson, &saved),
                                    )
                                });
                                active_slide.set(index);
                                progress.set(saved);
                            }
                            Err(msg) => {
                                storage_message.set(msg);
                                needs_reset.set(true);
                                progress.set(create_guided_progress(lesson, &mut rng));
                            }
                        },
                        Some(None) => {
                            progress.set(create_guided_progress(lesson, &mut rng));
                            // No offline copy: recover the account copy if one exists.
                            let url = state_url_val.with_value(|url| url.clone());
                            wasm_bindgen_futures::spawn_local(async move {
                                if let Some(server_state) = learning_state_load(&url, "guided").await {
                                    let mut rng = Mulberry32::new(guided_random_seed());
                                    if let Ok(saved) = parse_guided_progress(lesson, &server_state.to_string(), &mut rng) {
                                        let index = slides_store.with_value(|slides| {
                                            resolve_slide_index(
                                                slides,
                                                &saved.active_step_id,
                                                &saved.active_slide_key,
                                                lesson,
                                                guided_lesson_is_complete(lesson, &saved),
                                            )
                                        });
                                        active_slide.set(index);
                                        progress.set(saved);
                                    }
                                }
                            });
                        }
                        None => {
                            storage_message.set(
                                "Lesson progress could not be read from this browser.".to_string(),
                            );
                            needs_reset.set(false);
                            progress.set(create_guided_progress(lesson, &mut rng));
                        }
                    },
                }
            }
            #[cfg(not(feature = "hydrate"))]
            {
                let _ = &storage_key;
            }
            loaded.set(true);
        });
    }

    let persist_now = move || {
        progress.update(|saved| {
            if let Some(spec) = slide_at(active_slide.get_untracked()) {
                saved.active_step_id = lesson
                    .steps
                    .get(spec.step_index)
                    .map(|step| step.id.to_string())
                    .unwrap_or_default();
                saved.active_slide_key = spec.key;
            }
        });
        storage_key_val.with_value(|key| match key {
            Some(key) => guided_persist(lesson, key, &progress.get_untracked(), storage_message),
            None => storage_message.set("Sign in to save your answers and progress.".to_string()),
        });
    };

    let go_to_slide = move |index: usize| {
        if busy.get_untracked() || index >= slide_count {
            return;
        }
        let Some(spec) = slide_at(index) else { return };
        if spec.kind == SlideKind::Completion
            && !guided_lesson_is_complete(lesson, &progress.get_untracked())
        {
            return;
        }
        let step_index = spec.step_index;
        let completed = progress.get_untracked().completed_step_ids;
        let step_id = lesson.steps[step_index].id;
        if !completed.iter().any(|id| id == step_id)
            && !guided_step_unlocked(lesson, step_index, &completed)
        {
            return;
        }
        active_slide.set(index);
        feedback.set((step_id.to_string(), String::new(), String::new()));
        persist_now();
    };

    let go_back = move || {
        if busy.get_untracked() {
            return;
        }
        let index = active_slide.get_untracked();
        if index == 0 {
            return;
        }
        go_to_slide(index - 1);
    };

    let advance = move || {
        if busy.get_untracked() {
            return;
        }
        let index = active_slide.get_untracked();
        let Some(spec) = slide_at(index) else { return };
        if spec.kind == SlideKind::Completion {
            return;
        }
        let step = &lesson.steps[spec.step_index];
        let complete = progress
            .get_untracked()
            .completed_step_ids
            .iter()
            .any(|id| id == step.id);
        if spec.kind == SlideKind::Activity && !complete {
            // Activities only continue once the checker has passed them.
            return;
        }
        let last_of_step = slides_store.with_value(|slides| {
            slides
                .get(index + 1)
                .map(|next| next.step_index != spec.step_index)
                .unwrap_or(true)
        });
        let mut just_marked = false;
        if !complete
            && last_of_step
            && matches!(step.kind, GuidedKind::Read | GuidedKind::Summary)
        {
            guided_mark_step_complete(lesson, progress, step.id);
            persist_now();
            just_marked = true;
        }
        // Only celebrate when this action finished the lesson: reviewing an
        // already completed lesson must keep walking its slides.
        if just_marked && guided_lesson_is_complete(lesson, &progress.get_untracked()) {
            if let Some(last) = slide_count.checked_sub(1) {
                let ends_with_completion = slides_store.with_value(|slides| {
                    slides
                        .get(last)
                        .map(|slide| slide.kind == SlideKind::Completion)
                        .unwrap_or(false)
                });
                if ends_with_completion {
                    go_to_slide(last);
                    return;
                }
            }
        }
        if index + 1 < slide_count {
            go_to_slide(index + 1);
        }
    };

    let fail_step = move |step: &'static GuidedStep, message: String| {
        let attempts = {
            let mut map = failed_attempts.get_untracked();
            let entry = map.entry(step.id.to_string()).or_insert(0);
            *entry += 1;
            *entry
        };
        failed_attempts.set({
            let mut map = failed_attempts.get_untracked();
            map.insert(step.id.to_string(), attempts);
            map
        });
        let has_solution = !step.solution_code.is_empty()
            || !step.solution_answer.is_empty()
            || !step.solution_explanation.is_empty()
            || !step.solution_summary.is_empty();
        let mut message = message;
        let revealed = progress
            .get_untracked()
            .solution_revealed
            .get(step.id)
            .copied()
            .unwrap_or(false);
        if attempts >= 3 && has_solution && !revealed {
            progress.update(|saved| {
                saved.solution_revealed.insert(step.id.to_string(), true);
            });
            message.push_str(" A worked solution is now available below the hints.");
        }
        feedback.set((step.id.to_string(), message, "error".to_string()));
    };

    let check_choice_text = move |step: &'static GuidedStep| {
        let answer = progress
            .get_untracked()
            .answers
            .get(step.id)
            .cloned()
            .unwrap_or_default();
        if step.kind == GuidedKind::Choice && answer.is_empty() {
            feedback.set((
                step.id.to_string(),
                "Choose one option before checking your answer.".to_string(),
                "error".to_string(),
            ));
            return;
        }
        if step.kind == GuidedKind::Text && answer.trim().is_empty() {
            feedback.set((
                step.id.to_string(),
                "Write an answer before checking it.".to_string(),
                "error".to_string(),
            ));
            return;
        }
        let (passed, message) = course_slug_val.with_value(|slug| {
            validate_guided_activity_for_course(
                Some(slug.as_str()),
                module_sort,
                lesson_sort,
                step,
                &answer,
                "",
                &RunResult::default(),
            )
        });
        if passed {
            guided_mark_step_complete(lesson, progress, step.id);
            persist_now();
            feedback.set((step.id.to_string(), message, "success".to_string()));
        } else {
            fail_step(step, message);
            persist_now();
        }
    };

    let run_code = move |check_solution: bool| {
        if busy.get_untracked() {
            return;
        }
        let step: &'static GuidedStep = current_step();
        let source = progress
            .get_untracked()
            .drafts
            .get(step.id)
            .cloned()
            .unwrap_or_else(|| step.starter_code.to_string());
        if source.trim().is_empty() {
            feedback.set((
                step.id.to_string(),
                "Write some code before running it.".to_string(),
                "error".to_string(),
            ));
            return;
        }
        busy.set(true);
        feedback.set((
            step.id.to_string(),
            if check_solution {
                "Running your code and checking the requirements...".to_string()
            } else {
                "Running your code...".to_string()
            },
            String::new(),
        ));
        #[cfg(feature = "hydrate")]
        {
            let endpoint = endpoint_val.with_value(|value| value.clone());
            let step_id = step.id.to_string();
            let source_async = source.clone();
            let course_slug_async = course_slug_val.with_value(|slug| slug.clone());
            wasm_bindgen_futures::spawn_local(async move {
                let payload = serde_json::json!({
                    "action": if check_solution { "check" } else { "run" },
                    "lesson_sort_order": lesson_sort,
                    "step_id": step_id.clone(),
                    "answer": "",
                    "source": source_async,
                });
                let response = guided_post_json(&endpoint, &payload).await;
                busy.set(false);
                let Some(response) = response else {
                    let run = RunResult {
                        ok: false,
                        stdout: String::new(),
                        stderr: String::new(),
                        error: "Python could not run.".to_string(),
                    };
                    let (_passed, message) = validate_guided_code_for_course(
                        Some(&course_slug_async),
                        module_sort,
                        lesson_sort,
                        step,
                        &source_async,
                        &run,
                    );
                    fail_step(step, message);
                    persist_now();
                    return;
                };
                let stdout = response.get("stdout").and_then(|value| value.as_str()).unwrap_or_default().to_string();
                let stderr = response.get("stderr").and_then(|value| value.as_str()).unwrap_or_default().to_string();
                let error = response.get("error").and_then(|value| value.as_str()).unwrap_or_default().to_string();
                let ok = response.get("ok").and_then(|value| value.as_bool()).unwrap_or(false);
                let raw_error = [stderr.clone(), error.clone()]
                    .into_iter()
                    .filter(|text| !text.is_empty())
                    .collect::<Vec<String>>()
                    .join("\n");
                outputs.update(|map| {
                    map.insert(step_id.clone(), (stdout.clone(), raw_error.clone()));
                });
                if !ok {
                    let run = RunResult { ok: false, stdout: stdout.clone(), stderr, error: error.clone() };
                    let (_passed, message) = validate_guided_code_for_course(
                        Some(&course_slug_async),
                        module_sort,
                        lesson_sort,
                        step,
                        &source_async,
                        &run,
                    );
                    fail_step(step, message);
                    persist_now();
                    return;
                }
                if !check_solution {
                    feedback.set((
                        step_id,
                        "Code ran. Compare your output with the expected output, then check your solution when you are ready.".to_string(),
                        String::new(),
                    ));
                    persist_now();
                    return;
                }
                let passed = response.get("passed").and_then(|value| value.as_bool()).unwrap_or(false);
                let message = response.get("feedback").and_then(|value| value.as_str()).unwrap_or_default().to_string();
                if passed {
                    guided_mark_step_complete(lesson, progress, step.id);
                    persist_now();
                    feedback.set((step_id, message, "success".to_string()));
                } else {
                    fail_step(step, message);
                    persist_now();
                }
            });
        }
        #[cfg(not(feature = "hydrate"))]
        {
            busy.set(false);
        }
    };

    let playground_run = move |_| {
        if playground_busy.get_untracked() {
            return;
        }
        let src = playground_source.get_untracked();
        playground_busy.set(true);
        #[cfg(feature = "hydrate")]
        {
            wasm_bindgen_futures::spawn_local(async move {
                let payload = serde_json::json!({ "source": src });
                let resp = guided_post_json("/playground/run", &payload).await;
                playground_busy.set(false);
                let Some(resp) = resp else {
                    playground_output.set((String::new(), "Python could not run.".to_string()));
                    return;
                };
                let stdout = resp.get("stdout").and_then(|v| v.as_str()).unwrap_or_default().to_string();
                let ok = resp.get("ok").and_then(|v| v.as_bool()).unwrap_or(false);
                let combined = [
                    resp.get("stderr").and_then(|v| v.as_str()).unwrap_or_default().to_string(),
                    resp.get("error").and_then(|v| v.as_str()).unwrap_or_default().to_string(),
                ]
                .into_iter()
                .filter(|s| !s.is_empty())
                .collect::<Vec<String>>()
                .join("\n");
                playground_output.set((
                    if stdout.is_empty() && ok { "(No output)".to_string() } else { stdout },
                    combined,
                ));
            });
        }
        #[cfg(not(feature = "hydrate"))]
        {
            playground_busy.set(false);
        }
    };

    let playground_clear = move |_| {
        playground_source.set(String::new());
        playground_output.set((String::new(), String::new()));
        playground_key_val.with_value(|k| {
            if let Some(k) = k {
                guided_storage_set(k, "");
            }
        });
    };

    let reset_exercise = move |_| {
        if busy.get_untracked() {
            return;
        }
        let step = current_step();
        progress.update(|saved| {
            saved.drafts.insert(step.id.to_string(), step.starter_code.to_string());
            saved.hint_index.remove(step.id);
            saved.solution_revealed.remove(step.id);
        });
        outputs.update(|map| {
            map.remove(step.id);
        });
        failed_attempts.update(|map| {
            map.remove(step.id);
        });
        feedback.set((step.id.to_string(), String::new(), String::new()));
        persist_now();
    };

    let finish_lesson = move |_| {
        if completion_busy.get_untracked() {
            return;
        }
        if !guided_lesson_is_complete(lesson, &progress.get_untracked()) {
            return;
        }
        completion_busy.set(true);
        completion_error.set(String::new());
        #[cfg(feature = "hydrate")]
        {
            let url = complete_val.with_value(|value| value.clone());
            wasm_bindgen_futures::spawn_local(async move {
                let ok = guided_post_complete(&url).await;
                completion_busy.set(false);
                if ok {
                    server_completed_sig.set(true);
                    completion.mark_completed(&lesson_id_val.with_value(|id| id.clone()));
                    if let Ok(json) = guided_progress_to_json(lesson, &progress.get_untracked()) {
                        if let Ok(state) = serde_json::from_str::<serde_json::Value>(&json) {
                            let url = state_url_val.with_value(|value| value.clone());
                            let _ = learning_state_save(&url, "guided", state).await;
                        }
                    }
                } else {
                    completion_error.set("Lesson completion could not be saved. Try again.".to_string());
                }
            });
        }
        #[cfg(not(feature = "hydrate"))]
        {
            completion_busy.set(false);
        }
    };

    let has_answers = move || {
        let saved = progress.get();
        !saved.answers.is_empty()
            || !saved.drafts.is_empty()
            || !saved.hint_index.is_empty()
            || !saved.solution_revealed.is_empty()
    };
    let has_step_progress = move || !progress.get().completed_step_ids.is_empty();

    let clear_answers = move |_| {
        progress.update(|saved| {
            saved.answers.clear();
            saved.drafts.clear();
            saved.hint_index.clear();
            saved.solution_revealed.clear();
        });
        outputs.update(|map| map.clear());
        failed_attempts.update(|map| map.clear());
        let step_id = current_step().id;
        feedback.set((step_id.to_string(), String::new(), String::new()));
        persist_now();
    };

    let restart_lesson = move |_| {
        if server_completed_sig.get_untracked() {
            return;
        }
        storage_key_val.with_value(|key| {
            if let Some(key) = key {
                guided_storage_remove(key);
            }
        });
        let mut rng = Mulberry32::new(guided_random_seed());
        progress.set(create_guided_progress(lesson, &mut rng));
        active_slide.set(0);
        storage_message.set(String::new());
        needs_reset.set(false);
        let first_id = lesson.steps.first().map(|step| step.id.to_string()).unwrap_or_default();
        feedback.set((first_id, String::new(), String::new()));
        outputs.update(|map| map.clear());
        failed_attempts.update(|map| map.clear());
        persist_now();
    };

    let repair_storage = move |_| {
        storage_key_val.with_value(|key| {
            if let Some(key) = key {
                guided_storage_remove(key);
            }
        });
        let mut rng = Mulberry32::new(guided_random_seed());
        let mut fresh = create_guided_progress(lesson, &mut rng);
        if server_completed_sig.get_untracked() {
            fresh.completed_step_ids = lesson.steps.iter().map(|step| step.id.to_string()).collect();
        }
        progress.set(fresh);
        active_slide.set(0);
        storage_message.set(String::new());
        needs_reset.set(false);
        let first_id = lesson.steps.first().map(|step| step.id.to_string()).unwrap_or_default();
        feedback.set((first_id, String::new(), String::new()));
        outputs.update(|map| map.clear());
        failed_attempts.update(|map| map.clear());
        persist_now();
    };

    let primary_label = move || -> String {
        let Some(spec) = slide_at(active_slide.get()) else {
            return "Continue".to_string();
        };
        if spec.kind != SlideKind::Activity {
            return "Continue".to_string();
        }
        let step = &lesson.steps[spec.step_index];
        if progress.get().completed_step_ids.iter().any(|id| id == step.id) {
            if guided_lesson_is_complete(lesson, &progress.get()) {
                "Review completion".to_string()
            } else {
                "Continue".to_string()
            }
        } else if busy.get() {
            "Working...".to_string()
        } else {
            match step.kind {
                GuidedKind::Code | GuidedKind::Debug => "Check solution".to_string(),
                _ => "Check answer".to_string(),
            }
        }
    };

    let primary_disabled = move || busy.get();

    let primary_action = move || {
        if let Some(spec) = slide_at(active_slide.get_untracked()) {
            if spec.kind == SlideKind::Activity {
                let step = &lesson.steps[spec.step_index];
                let complete = progress
                    .get_untracked()
                    .completed_step_ids
                    .iter()
                    .any(|id| id == step.id);
                if !complete {
                    match step.kind {
                        GuidedKind::Code | GuidedKind::Debug => run_code(true),
                        GuidedKind::Choice | GuidedKind::Text => check_choice_text(step),
                        _ => {}
                    }
                    return;
                }
            }
        }
        advance();
    };

    Effect::new(move |_| {
        #[cfg(feature = "hydrate")]
        {
            guided_slides_install_fullscreen_sync(is_fullscreen);
            guided_slides_install_keyboard(move |direction: &str| match direction {
                "next" => advance(),
                "back" => go_back(),
                "escape" => playground_open.set(false),
                _ => {}
            });
        }
    });
    on_cleanup(move || {
        guided_slides_keyboard_stop();
        guided_slides_fullscreen_stop();
    });

    view! {
        <div class="lesson-slides" id="lessonSlidesExperience" aria-label=format!("Guided lesson: {}", lesson.title)>
            <header class="lesson-slides-header">
                <div class="lesson-slides-bar">
                    <a class="lesson-slides-back" href=format!("/courses/{}/stage/{}", course_slug, module_sort) title=course_title.clone()>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="M19 12H5" />
                            <path d="m11 18-6-6 6-6" />
                        </svg>
                        <span>"Stage"</span>
                    </a>
                    <div class="lesson-slides-title-group">
                        <p class="lesson-slides-course">{module_title.clone()}</p>
                        <p class="lesson-slides-title">{lesson.title}</p>
                    </div>
                    <div class="lesson-slides-meta">
                        <p class=move || if storage_message.get().is_empty() { "lesson-slides-save" } else { "lesson-slides-save error" }>
                            {move || {
                                let message = storage_message.get();
                                if message.is_empty() { "Saved".to_string() } else { message }
                            }}
                        </p>
                        <p class="lesson-slides-count">
                            {move || format!("Slide {} of {}", active_slide.get() + 1, slide_count)}
                        </p>
                    </div>
                    <button
                        type="button"
                        class="lesson-slides-icon-btn"
                        aria-label="Open Python playground"
                        aria-expanded=move || if playground_open.get() { "true" } else { "false" }
                        on:click=move |_| playground_open.set(!playground_open.get_untracked())
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                            <path d="m8 6-5 6 5 6M16 6l5 6-5 6" />
                        </svg>
                    </button>
                    <button
                        type="button"
                        class="lesson-slides-icon-btn"
                        id="guidedFullscreenBtn"
                        aria-label="Toggle fullscreen"
                        aria-pressed=move || if is_fullscreen.get() { "true" } else { "false" }
                        on:click=move |_| guided_toggle_slides_fullscreen()
                    >
                        {move || if is_fullscreen.get() {
                            view! { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5" /></svg> }.into_any()
                        } else {
                            view! { <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V3h5M16 3h5v5M21 16v5h-5M3 16v5h5" /></svg> }.into_any()
                        }}
                    </button>
                    <details class="lesson-slides-options">
                        <summary class="lesson-slides-options-summary">"Options"</summary>
                        <div class="lesson-slides-options-body">
                            <p class="caption">
                                {move || if server_completed_sig.get() {
                                    "This lesson is complete on your EduNexa account. Clearing answers does not change your course progress.".to_string()
                                } else {
                                    "Clearing answers is different from restarting the lesson.".to_string()
                                }}
                            </p>
                            <button type="button" class="btn btn-outline btn-sm" hidden=move || !has_answers() on:click=clear_answers>
                                "Clear my answers (keeps completion)"
                            </button>
                            <button type="button" class="btn btn-outline btn-sm" hidden=move || server_completed_sig.get() || !has_step_progress() on:click=restart_lesson>
                                "Restart this lesson from the beginning"
                            </button>
                            <button type="button" class="btn btn-outline btn-sm" hidden=move || !needs_reset.get() on:click=repair_storage>
                                "Repair saved progress"
                            </button>
                        </div>
                    </details>
                </div>
                <div
                    class="lesson-slides-progress"
                    role="progressbar"
                    aria-label="Lesson slides"
                    aria-valuemin="0"
                    aria-valuemax=slide_count.to_string()
                    aria-valuenow=move || (active_slide.get() + 1).to_string()
                >
                    {move || {
                        let active = active_slide.get();
                        let completed_ids = progress.get().completed_step_ids;
                        let done: Vec<bool> = slides_store.with_value(|slides| {
                            slides
                                .iter()
                                .map(|slide| {
                                    lesson
                                        .steps
                                        .get(slide.step_index)
                                        .map(|step| completed_ids.iter().any(|id| id == step.id))
                                        .unwrap_or(false)
                                })
                                .collect()
                        });
                        done.iter()
                            .enumerate()
                            .map(|(index, is_done)| {
                                let mut class = "lesson-slides-segment".to_string();
                                if *is_done {
                                    class.push_str(" is-done");
                                }
                                if index == active {
                                    class.push_str(" is-current");
                                }
                                view! { <span class=class aria-hidden="true"></span> }.into_any()
                            })
                            .collect::<Vec<_>>()
                    }}
                </div>
            </header>
            <main class="lesson-slides-main">
                <section class="lesson-slide" aria-labelledby="slideHeading">
                    {move || {
                        let index = active_slide.get();
                        let Some(spec) = slide_at(index) else {
                            return view! { <p class="empty-state">"This slide is not available."</p> }.into_any();
                        };
                        let step = &lesson.steps[spec.step_index];
                        let mut parts: Vec<AnyView> = Vec::new();
                        parts.push(view! {
                            <div class="lesson-slide-visual" aria-hidden="true">{slide_visual_view(spec.visual)}</div>
                        }.into_any());
                        parts.push(view! { <p class="lesson-slide-eyebrow">{spec.eyebrow.clone()}</p> }.into_any());
                        parts.push(view! {
                            <h1 class="lesson-slide-heading" id="slideHeading" tabindex="-1">{spec.title.clone()}</h1>
                        }.into_any());
                        if let Some(aside) = spec.aside.clone() {
                            parts.push(view! { <p class="lesson-slide-aside">{aside}</p> }.into_any());
                        }
                        for block in spec.blocks.iter() {
                            parts.push(view! {
                                <div class="lesson-markdown lesson-slide-markdown">{render_lesson_markdown(block)}</div>
                            }.into_any());
                        }
                        if spec.overview {
                            if !lesson.prerequisites.is_empty() {
                                let items: Vec<AnyView> = lesson.prerequisites.iter().map(|item| view! { <li>{*item}</li> }.into_any()).collect();
                                parts.push(view! {
                                    <section class="lesson-slide-panel">
                                        <p class="lesson-slide-panel-label">"BEFORE YOU START"</p>
                                        <ul class="lesson-slide-list">{items}</ul>
                                    </section>
                                }.into_any());
                            }
                            if !lesson.objectives.is_empty() {
                                let items: Vec<AnyView> = lesson.objectives.iter().map(|item| view! { <li>{*item}</li> }.into_any()).collect();
                                parts.push(view! {
                                    <section class="lesson-slide-panel">
                                        <p class="lesson-slide-panel-label">"BY THE END OF THIS LESSON"</p>
                                        <ul class="lesson-slide-list">{items}</ul>
                                    </section>
                                }.into_any());
                            }
                        }
                        if let Some(range) = spec.recap_mistakes.clone() {
                            let items: Vec<AnyView> = lesson
                                .common_mistakes
                                .get(range)
                                .unwrap_or(&[])
                                .iter()
                                .map(|mistake| view! {
                                    <li><strong>{mistake.mistake}</strong>" "{mistake.fix}</li>
                                }.into_any())
                                .collect();
                            parts.push(view! {
                                <section class="lesson-slide-panel">
                                    <p class="lesson-slide-panel-label">"COMMON MISTAKES"</p>
                                    <ul class="lesson-slide-list">{items}</ul>
                                </section>
                            }.into_any());
                        }
                        if let Some(range) = spec.recap_summary.clone() {
                            let items: Vec<AnyView> = lesson
                                .summary
                                .get(range)
                                .unwrap_or(&[])
                                .iter()
                                .map(|point| view! { <li>{*point}</li> }.into_any())
                                .collect();
                            parts.push(view! {
                                <section class="lesson-slide-panel">
                                    <p class="lesson-slide-panel-label">"LESSON SUMMARY"</p>
                                    <ul class="lesson-slide-list">{items}</ul>
                                </section>
                            }.into_any());
                        }
                        if spec.kind == SlideKind::Concept {
                            // The existing visual-learning widgets stay one tap
                            // away instead of cluttering the slide.
                            let trace_code = spec.blocks.iter().find_map(|block| extract_python_block(block));
                            let explorer = visual_kind_for_slide(spec.visual).and_then(explorer_kind);
                            let mut extras: Vec<AnyView> = Vec::new();
                            if let Some(code) = trace_code {
                                extras.push(view! {
                                    <details class="lesson-slide-details">
                                        <summary>"Walk through this code line by line"</summary>
                                        <div class="lesson-slide-details-body"><CodeTraceView code=code /></div>
                                    </details>
                                }.into_any());
                            }
                            if let Some(kind) = explorer {
                                extras.push(view! {
                                    <details class="lesson-slide-details">
                                        <summary>"Try it yourself"</summary>
                                        <div class="lesson-slide-details-body"><VisualExplorerView kind=kind /></div>
                                    </details>
                                }.into_any());
                            }
                            if !extras.is_empty() {
                                parts.push(view! { <div class="lesson-slide-helps">{extras}</div> }.into_any());
                            }
                        }
                        if spec.kind == SlideKind::Activity {
                            if !step.prompt.is_empty() {
                                parts.push(view! { <p class="lesson-slide-prompt">{step.prompt}</p> }.into_any());
                            }
                            if !step.instructions.is_empty() {
                                let items: Vec<AnyView> = step.instructions.iter().map(|line| view! { <li>{*line}</li> }.into_any()).collect();
                                parts.push(view! { <ol class="lesson-slide-instructions">{items}</ol> }.into_any());
                            }
                            match step.kind {
                                GuidedKind::Choice => {
                                    let selected = progress.get().answers.get(step.id).cloned().unwrap_or_default();
                                    let order = progress.get().option_orders.get(step.id).cloned().unwrap_or_default();
                                    let ordered = ordered_options(step, &order);
                                    let feedback_state = feedback.get();
                                    let fieldset_name = lesson_id_val.with_value(|id| format!("guided-{id}-{}", step.id));
                                    let step_id_static = step.id;
                                    let options: Vec<AnyView> = ordered.iter().map(|option| {
                                        let value = option.value;
                                        let label = option.label;
                                        let is_selected = selected == value;
                                        let mut class = "lesson-slide-choice".to_string();
                                        if feedback_state.0 == step_id_static && feedback_state.2 == "error" && selected == value {
                                            class.push_str(" incorrect");
                                        }
                                        if feedback_state.0 == step_id_static && feedback_state.2 == "success" && selected == value {
                                            class.push_str(" correct");
                                        }
                                        let accessible_label = if label.contains('\n') {
                                            format!("{} (shown on separate lines)", label.replace('\n', " / "))
                                        } else {
                                            label.to_string()
                                        };
                                        view! {
                                            <label class=class>
                                                <input
                                                    type="radio"
                                                    name=fieldset_name.clone()
                                                    value=value
                                                    aria-label=accessible_label
                                                    checked=is_selected
                                                    on:change=move |event| {
                                                        let value = event_target_value(&event);
                                                        progress.update(|saved| { saved.answers.insert(step_id_static.to_string(), value); });
                                                        feedback.set((step_id_static.to_string(), String::new(), String::new()));
                                                        persist_now();
                                                    }
                                                />
                                                <span class="lesson-slide-choice-copy">{label}</span>
                                            </label>
                                        }.into_any()
                                    }).collect();
                                    parts.push(view! {
                                        <fieldset class="lesson-slide-choices">
                                            <legend class="sr-only">"Choose one answer"</legend>
                                            {options}
                                        </fieldset>
                                    }.into_any());
                                }
                                GuidedKind::Text => {
                                    let sid = step.id;
                                    let counter = move || format!(
                                        "{} characters",
                                        progress.get().answers.get(sid).cloned().unwrap_or_default().trim().chars().count()
                                    );
                                    let input: AnyView = if step.multiline || step.min_length >= 40 {
                                        view! {
                                            <textarea
                                                class="lesson-slide-text-input"
                                                rows="6"
                                                placeholder=step.placeholder
                                                aria-label="Your answer"
                                                prop:value=move || progress.get().answers.get(sid).cloned().unwrap_or_default()
                                                on:input=move |event| {
                                                    let value = event_target_value(&event);
                                                    progress.update(|saved| { saved.answers.insert(sid.to_string(), value.chars().take(MAX_GUIDED_ANSWER_LENGTH).collect()); });
                                                    feedback.set((sid.to_string(), String::new(), String::new()));
                                                    persist_now();
                                                }
                                            ></textarea>
                                        }.into_any()
                                    } else {
                                        view! {
                                            <input
                                                type="text"
                                                class="lesson-slide-text-input"
                                                placeholder=step.placeholder
                                                aria-label="Your answer"
                                                autocomplete="off"
                                                prop:value=move || progress.get().answers.get(sid).cloned().unwrap_or_default()
                                                on:input=move |event| {
                                                    let value = event_target_value(&event);
                                                    progress.update(|saved| { saved.answers.insert(sid.to_string(), value.chars().take(MAX_GUIDED_ANSWER_LENGTH).collect()); });
                                                    feedback.set((sid.to_string(), String::new(), String::new()));
                                                    persist_now();
                                                }
                                            />
                                        }.into_any()
                                    };
                                    parts.push(view! {
                                        <div class="lesson-slide-text">
                                            {input}
                                            <div class="lesson-slide-text-meta">
                                                <span>{counter}</span>
                                                {(step.min_length > 0).then(|| view! { <span>{format!("Minimum: {}", step.min_length)}</span> }).into_any()}
                                            </div>
                                        </div>
                                    }.into_any());
                                }
                                GuidedKind::Code | GuidedKind::Debug => {
                                    parts.push(view! {
                                        <div class="lesson-slide-code">
                                            <div class="lesson-slide-code-head">
                                                <p class="lesson-slide-code-label">{format!("lesson_{}_step_{}.py", lesson_sort, spec.step_index + 1)}</p>
                                                <div class="lesson-slide-code-actions">
                                                    <button type="button" class="btn btn-outline btn-sm" disabled=move || busy.get() on:click=move |_| run_code(false)>
                                                        "Run code"
                                                    </button>
                                                    <button type="button" class="btn btn-outline btn-sm" disabled=move || busy.get() on:click=move |_| reset_exercise(())>
                                                        "Reset exercise"
                                                    </button>
                                                    <button type="button" class="btn btn-outline btn-sm" on:click=move |_| guided_toggle_slides_fullscreen()>
                                                        "Fullscreen workspace"
                                                    </button>
                                                </div>
                                            </div>
                                            <div class="python-editor-shell lesson-slide-editor">
                                                <pre class="python-editor-highlight" id=format!("slide-highlight-{}", step.id) aria-hidden="true">
                                                    <code class="language-python">
                                                        {move || {
                                                            let source = progress.get().drafts.get(step.id).cloned().unwrap_or_else(|| step.starter_code.to_string());
                                                            highlight_python_view(&source)
                                                        }}
                                                    </code>
                                                </pre>
                                                <textarea
                                                    id=format!("slide-editor-{}", step.id)
                                                    class="python-editor-input"
                                                    aria-label="Python code editor"
                                                    spellcheck="false"
                                                    autocapitalize="off"
                                                    autocomplete="off"
                                                    wrap="off"
                                                    prop:value=move || progress.get().drafts.get(step.id).cloned().unwrap_or_else(|| step.starter_code.to_string())
                                                    on:input=move |event| {
                                                        let value = event_target_value(&event);
                                                        progress.update(|saved| {
                                                            saved.drafts.insert(step.id.to_string(), value.chars().take(MAX_GUIDED_DRAFT_LENGTH).collect());
                                                        });
                                                        persist_now();
                                                    }
                                                    on:keydown=move |event| {
                                                        if event.key() == "Tab" {
                                                            event.prevent_default();
                                                            if let Some(value) = guided_insert_tab() {
                                                                progress.update(|saved| { saved.drafts.insert(step.id.to_string(), value); });
                                                                persist_now();
                                                            }
                                                        }
                                                    }
                                                    on:scroll=move |_| {
                                                        guided_sync_editor_scroll(
                                                            &format!("slide-editor-{}", step.id),
                                                            &format!("slide-highlight-{}", step.id),
                                                        );
                                                    }
                                                ></textarea>
                                            </div>
                                            <div class="lesson-slide-expected">
                                                <p class="lesson-slide-panel-label">"EXPECTED"</p>
                                                {match step.expected_output {
                                                    Some(output) => view! { <pre class="lesson-slide-expected-output">{output}</pre> }.into_any(),
                                                    None => {
                                                        if step.expected_behaviour.is_empty() {
                                                            view! { <span></span> }.into_any()
                                                        } else {
                                                            view! { <p class="lesson-slide-expected-copy">{step.expected_behaviour}</p> }.into_any()
                                                        }
                                                    }
                                                }}
                                            </div>
                                            <div class="lesson-slide-console">
                                                <div class="lesson-slide-console-head">
                                                    <p class="lesson-slide-panel-label">"YOUR OUTPUT"</p>
                                                    <span class="caption">
                                                        {move || if outputs.get().contains_key(step.id) { "Last run" } else { "Not run yet" }}
                                                    </span>
                                                </div>
                                                <pre class="lesson-slide-console-output">
                                                    {move || match outputs.get().get(step.id) {
                                                        Some((output, _)) => if output.is_empty() { "(No output)".to_string() } else { output.clone() },
                                                        None => "Run your code to see output.".to_string(),
                                                    }}
                                                </pre>
                                                <pre class="lesson-slide-console-error">
                                                    {move || outputs.get().get(step.id).map(|(_, error)| error.clone()).unwrap_or_default()}
                                                </pre>
                                            </div>
                                        </div>
                                    }.into_any());
                                }
                                _ => {}
                            }
                            // Immediate answer feedback.
                            let feedback_state = feedback.get();
                            let step_complete = progress.get().completed_step_ids.iter().any(|id| id == step.id);
                            if feedback_state.0 == step.id && !feedback_state.1.is_empty() {
                                let class = if feedback_state.2.is_empty() {
                                    "lesson-slide-feedback".to_string()
                                } else {
                                    format!("lesson-slide-feedback {}", feedback_state.2)
                                };
                                let message = feedback_state.1.clone();
                                let kind = feedback_state.2.clone();
                                let explanation_shown = kind == "success"
                                    && !step.explanation.is_empty()
                                    && !message.contains(step.explanation);
                                parts.push(view! {
                                    <div class=class role="status">
                                        <p>{message}</p>
                                        {if explanation_shown {
                                            view! { <p class="lesson-slide-explanation">{step.explanation}</p> }.into_any()
                                        } else {
                                            view! { <span></span> }.into_any()
                                        }}
                                    </div>
                                }.into_any());
                            } else if step_complete {
                                parts.push(view! {
                                    <p class="lesson-slide-feedback success" role="status">
                                        "You already passed this step. Continue when you are ready, or review it again."
                                    </p>
                                }.into_any());
                            }
                            // Hints, another explanation and the worked solution
                            // stay available but folded away.
                            let mut helps: Vec<AnyView> = Vec::new();
                            let revealed_hints = progress.get().hint_index.get(step.id).copied().unwrap_or(0).clamp(0, step.hints.len() as i64) as usize;
                            if !step.hints.is_empty() {
                                let hint_items: Vec<AnyView> = step.hints.iter().take(revealed_hints).map(|hint| view! { <li>{*hint}</li> }.into_any()).collect();
                                let step_id_hint = step.id;
                                helps.push(view! {
                                    <details class="lesson-slide-details">
                                        <summary>{format!("Hints ({revealed_hints} of {})", step.hints.len())}</summary>
                                        <div class="lesson-slide-details-body">
                                            {if revealed_hints == 0 {
                                                view! { <p class="caption">"Try the task first. Open one hint at a time when you need a nudge."</p> }.into_any()
                                            } else {
                                                view! { <ol class="lesson-slide-hint-list">{hint_items}</ol> }.into_any()
                                            }}
                                            {if revealed_hints < step.hints.len() {
                                                view! {
                                                    <button type="button" class="btn btn-outline btn-sm" on:click=move |_| {
                                                        progress.update(|saved| {
                                                            let next = saved.hint_index.get(step_id_hint).copied().unwrap_or(0) + 1;
                                                            saved.hint_index.insert(step_id_hint.to_string(), next);
                                                        });
                                                        persist_now();
                                                    }>
                                                        {format!("Show hint {}", revealed_hints + 1)}
                                                    </button>
                                                }.into_any()
                                            } else {
                                                view! { <p class="caption">"All hints for this step are visible."</p> }.into_any()
                                            }}
                                        </div>
                                    </details>
                                }.into_any());
                            }
                            if !step.support_simpler.is_empty() || !step.support_example.is_empty() || !step.support_steps.is_empty() {
                                helps.push(view! {
                                    <details class="lesson-slide-details">
                                        <summary>"Another explanation"</summary>
                                        <div class="lesson-slide-details-body">
                                            {(!step.support_simpler.is_empty()).then(|| view! {
                                                <div class="lesson-slide-support-item"><h4>"Explain it more simply"</h4><p>{step.support_simpler}</p></div>
                                            }).into_any()}
                                            {(!step.support_example.is_empty()).then(|| view! {
                                                <div class="lesson-slide-support-item"><h4>"Show another example"</h4><p>{step.support_example}</p></div>
                                            }).into_any()}
                                            {(!step.support_steps.is_empty()).then(|| view! {
                                                <div class="lesson-slide-support-item"><h4>"Walk me through it step by step"</h4><p>{step.support_steps}</p></div>
                                            }).into_any()}
                                        </div>
                                    </details>
                                }.into_any());
                            }
                            if !step.solution_code.is_empty()
                                || !step.solution_answer.is_empty()
                                || !step.solution_explanation.is_empty()
                                || !step.solution_summary.is_empty()
                            {
                                let revealed = progress.get().solution_revealed.get(step.id).copied().unwrap_or(false);
                                let step_id_solution = step.id;
                                helps.push(view! {
                                    <details class="lesson-slide-details">
                                        <summary>"Worked solution"</summary>
                                        <div class="lesson-slide-details-body">
                                            {if revealed {
                                                view! {
                                                    <>
                                                        {(!step.solution_code.is_empty()).then(|| view! { <pre class="lesson-slide-solution-code"><code class="language-python">{highlight_python_view(step.solution_code)}</code></pre> }).into_any()}
                                                        {(!step.solution_answer.is_empty()).then(|| view! { <p>{step.solution_answer}</p> }).into_any()}
                                                        {(!step.solution_explanation.is_empty()).then(|| view! { <p>{step.solution_explanation}</p> }).into_any()}
                                                        {(!step.solution_summary.is_empty()).then(|| view! { <p>{step.solution_summary}</p> }).into_any()}
                                                    </>
                                                }.into_any()
                                            } else {
                                                view! {
                                                    <>
                                                        <p class="caption">"A worked solution is available, but try the hints first. You learn more by attempting the step before reading the answer."</p>
                                                        <button type="button" class="btn btn-outline btn-sm" on:click=move |_| {
                                                            progress.update(|saved| { saved.solution_revealed.insert(step_id_solution.to_string(), true); });
                                                            persist_now();
                                                        }>"Reveal worked solution"</button>
                                                    </>
                                                }.into_any()
                                            }}
                                        </div>
                                    </details>
                                }.into_any());
                            }
                            if !helps.is_empty() {
                                parts.push(view! { <div class="lesson-slide-helps">{helps}</div> }.into_any());
                            }
                        }
                        if spec.kind == SlideKind::Completion {
                            if !guided_lesson_is_complete(lesson, &progress.get()) {
                                parts.push(view! {
                                    <section class="lesson-slide-complete">
                                        <p class="lesson-slide-complete-copy">"Finish the remaining steps before marking the lesson complete."</p>
                                    </section>
                                }.into_any());
                            } else if server_completed_sig.get() {
                                parts.push(view! {
                                    <section class="lesson-slide-complete">
                                        <p class="lesson-slide-complete-copy">"Your lesson completion is saved to your EduNexa account. You can still review any step or clear your local answers."</p>
                                        <p class="lesson-slide-feedback success" role="status">"Lesson completed and saved."</p>
                                    </section>
                                }.into_any());
                            } else {
                                let busy_now = completion_busy.get();
                                let error = completion_error.get();
                                parts.push(view! {
                                    <section class="lesson-slide-complete">
                                        <p class="lesson-slide-complete-copy">"Your answers and code drafts are saved in this browser. Mark the lesson complete to save your progress to your EduNexa account."</p>
                                        {(!error.is_empty()).then(|| view! { <p class="lesson-slide-feedback error" role="alert">{error.clone()}</p> }).into_any()}
                                        <button type="button" class="btn btn-primary" disabled=busy_now on:click=finish_lesson>
                                            {if busy_now { "Saving completion..." } else { "Mark lesson as complete" }}
                                        </button>
                                    </section>
                                }.into_any());
                            }
                        }
                        view! { <>{parts}</> }.into_any()
                    }}
                </section>
            </main>
            <footer class="lesson-slides-footer">
                <div class="lesson-slides-footer-inner">
                    <button
                        type="button"
                        class="btn btn-outline"
                        on:click=move |_| go_back()
                        disabled=move || active_slide.get() == 0 || busy.get()
                    >
                        "Back"
                    </button>
                    <p class="lesson-slides-footer-meta">
                        {move || format!("{} of {} steps complete", progress.get().completed_step_ids.len(), lesson.steps.len())}
                    </p>
                    {move || {
                        let is_completion = slides_store.with_value(|slides| {
                            slides
                                .get(active_slide.get())
                                .map(|slide| slide.kind == SlideKind::Completion)
                                .unwrap_or(false)
                        });
                        if is_completion {
                            view! { <span class="lesson-slides-footer-spacer"></span> }.into_any()
                        } else {
                            view! {
                                <button type="button" class="btn btn-primary" on:click=move |_| primary_action() disabled=move || primary_disabled()>
                                    {move || primary_label()}
                                </button>
                            }.into_any()
                        }
                    }}
                </div>
            </footer>
            {move || {
                if playground_open.get() {
                    view! {
                        <button type="button" class="lesson-slides-playground-backdrop" aria-label="Close Python playground" on:click=move |_| playground_open.set(false)></button>
                    }.into_any()
                } else {
                    view! { <span></span> }.into_any()
                }
            }}
            <aside
                class=move || if playground_open.get() { "lesson-slides-playground open" } else { "lesson-slides-playground" }
                aria-label="Python playground"
                aria-hidden=move || if playground_open.get() { "false" } else { "true" }
            >
                <div class="lesson-slides-playground-header">
                    <h3 class="lesson-slides-playground-title">"Python playground"</h3>
                    <button type="button" class="lesson-slides-icon-btn" aria-label="Close playground" on:click=move |_| playground_open.set(false)>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                            <path d="M6 6l12 12M18 6L6 18" />
                        </svg>
                    </button>
                </div>
                <p class="lesson-slides-playground-note">
                    "Runs the same beginner-safe Python as the lessons: values, assignments, arithmetic, conditionals, loops, functions, lists, dictionaries and the safe built-ins introduced in the course. Imports and unsafe operations are not supported here. Your playground draft is saved in this browser."
                </p>
                <div class="lesson-slides-playground-body">
                    <div class="lesson-slides-playground-actions">
                        <span class="lesson-slide-code-label">"playground.py"</span>
                        <span class="caption">"Python - EduNexa sandbox"</span>
                        <button type="button" class="btn btn-outline btn-sm" disabled=move || playground_busy.get() on:click=playground_run>
                            {move || if playground_busy.get() { "Running..." } else { "Run Code" }}
                        </button>
                        <button type="button" class="btn btn-outline btn-sm" on:click=playground_clear>"Clear"</button>
                    </div>
                    <div class="python-editor-shell lesson-slides-playground-editor">
                        <pre class="python-editor-highlight" id="slidePlaygroundHighlight" aria-hidden="true">
                            <code class="language-python">
                                {move || highlight_python_view(&playground_source.get())}
                            </code>
                        </pre>
                        <textarea
                            id="slidePlaygroundEditor"
                            class="python-editor-input"
                            aria-label="Python playground editor"
                            spellcheck="false"
                            autocapitalize="off"
                            autocomplete="off"
                            wrap="off"
                            placeholder="Write Python, then press Run Code"
                            prop:value=move || playground_source.get()
                            on:input=move |ev| {
                                let value = event_target_value(&ev);
                                let truncated: String = value.chars().take(MAX_STUDENT_CODE_LENGTH).collect();
                                playground_source.set(truncated.clone());
                                playground_key_val.with_value(|k| {
                                    if let Some(k) = k {
                                        guided_storage_set(k, &truncated);
                                    }
                                });
                            }
                            on:keydown=move |ev| {
                                if ev.key() == "Tab" {
                                    ev.prevent_default();
                                    if let Some(value) = guided_insert_tab() {
                                        let truncated: String = value.chars().take(MAX_STUDENT_CODE_LENGTH).collect();
                                        playground_source.set(truncated.clone());
                                        playground_key_val.with_value(|k| {
                                            if let Some(k) = k {
                                                guided_storage_set(k, &truncated);
                                            }
                                        });
                                    }
                                }
                            }
                            on:scroll=move |_| guided_sync_editor_scroll("slidePlaygroundEditor", "slidePlaygroundHighlight")
                        ></textarea>
                    </div>
                    <div class="lesson-slides-playground-console">
                        <p class="lesson-slide-panel-label">"OUTPUT"</p>
                        <pre class="lesson-slide-console-output" role="log" aria-live="polite">
                            {move || {
                                let out = playground_output.get().0;
                                if out.is_empty() { "Run your code to see output.".to_string() } else { out }
                            }}
                        </pre>
                        <pre class="lesson-slide-console-error" role="alert">{move || playground_output.get().1}</pre>
                    </div>
                </div>
            </aside>
        </div>
    }
}

#[cfg(feature = "hydrate")]
thread_local! {
    static SLIDE_KEYS: std::cell::RefCell<Option<(web_sys::Document, wasm_bindgen::closure::Closure<dyn FnMut(web_sys::KeyboardEvent)>)>> =
        std::cell::RefCell::new(None);
}

#[cfg(feature = "hydrate")]
fn guided_slides_keyboard_stop() {
    use wasm_bindgen::JsCast;
    let taken = SLIDE_KEYS.with(|slot| slot.borrow_mut().take());
    if let Some((document, callback)) = taken {
        let _ = document.remove_event_listener_with_callback("keydown", callback.as_ref().unchecked_ref());
        drop(callback);
    }
}

#[cfg(not(feature = "hydrate"))]
fn guided_slides_keyboard_stop() {}

#[cfg(feature = "hydrate")]
thread_local! {
    static SLIDE_FS: std::cell::RefCell<Option<(web_sys::Document, wasm_bindgen::closure::Closure<dyn FnMut()>)>> =
        std::cell::RefCell::new(None);
}

#[cfg(feature = "hydrate")]
fn guided_toggle_slides_fullscreen() {
    // requestFullscreen targets the standalone lesson experience itself
    // (header, progress, slides, coding workspace and footer all stay
    // inside it). Called synchronously from the click handler to preserve
    // transient user activation; state syncs from fullscreenchange.
    let Some(window) = web_sys::window() else { return };
    let Some(document) = window.document() else { return };
    if document.fullscreen_element().is_some() {
        document.exit_fullscreen();
        return;
    }
    let Some(el) = document.get_element_by_id("lessonSlidesExperience") else {
        return;
    };
    if let Err(err) = el.request_fullscreen() {
        web_sys::console::error_1(&err);
    }
}
#[cfg(not(feature = "hydrate"))]
fn guided_toggle_slides_fullscreen() {}

#[cfg(feature = "hydrate")]
fn guided_slides_fullscreen_stop() {
    use wasm_bindgen::JsCast;
    let taken = SLIDE_FS.with(|slot| slot.borrow_mut().take());
    if let Some((document, callback)) = taken {
        let _ = document.remove_event_listener_with_callback("fullscreenchange", callback.as_ref().unchecked_ref());
        drop(callback);
    }
}

#[cfg(not(feature = "hydrate"))]
fn guided_slides_fullscreen_stop() {}

#[cfg(feature = "hydrate")]
fn guided_slides_install_fullscreen_sync(sig: RwSignal<bool>) {
    use wasm_bindgen::JsCast;
    guided_slides_fullscreen_stop();
    let Some(window) = web_sys::window() else { return };
    let Some(document) = window.document() else { return };
    let cb = wasm_bindgen::closure::Closure::wrap(Box::new(move || {
        if let Some(document) = web_sys::window().and_then(|w| w.document()) {
            sig.set(document.fullscreen_element().is_some());
        }
    }) as Box<dyn FnMut()>);
    let _ = window.add_event_listener_with_callback("fullscreenchange", cb.as_ref().unchecked_ref());
    SLIDE_FS.with(|slot| *slot.borrow_mut() = Some((document, cb)));
}

#[cfg(not(feature = "hydrate"))]
#[allow(dead_code)]
fn guided_slides_install_fullscreen_sync(_sig: RwSignal<bool>) {}

#[cfg(feature = "hydrate")]
fn guided_slides_install_keyboard<F: Fn(&str) + 'static>(handler: F) {
    use wasm_bindgen::JsCast;
    guided_slides_keyboard_stop();
    let Some(window) = web_sys::window() else { return };
    let Some(document) = window.document() else { return };
    let callback = wasm_bindgen::closure::Closure::wrap(Box::new(move |event: web_sys::KeyboardEvent| {
        if event.default_prevented() || event.meta_key() || event.ctrl_key() || event.alt_key() {
            return;
        }
        if event.key() == "Escape" {
            handler("escape");
            return;
        }
        let Some(target) = event.target() else { return };
        let Ok(element) = target.dyn_into::<web_sys::Element>() else { return };
        let tag = element.tag_name();
        let editable = matches!(tag.as_str(), "INPUT" | "TEXTAREA" | "SELECT" | "BUTTON")
            || element.get_attribute("contenteditable").is_some();
        if editable {
            return;
        }
        match event.key().as_str() {
            "ArrowRight" => {
                event.prevent_default();
                handler("next");
            }
            "ArrowLeft" => {
                event.prevent_default();
                handler("back");
            }
            _ => {}
        }
    }) as Box<dyn FnMut(web_sys::KeyboardEvent)>);
    let _ = document.add_event_listener_with_callback("keydown", callback.as_ref().unchecked_ref());
    SLIDE_KEYS.with(|slot| *slot.borrow_mut() = Some((document, callback)));
}

// ---------- standalone guided lesson page ----------

/// The lesson a course route selects, resolved exactly like the course
/// dialog does: by lesson slug, or the first incomplete lesson for ?resume=1.
fn selected_lesson_for_route<'a>(
    detail: &'a CourseDetail,
    lesson_slug: Option<&str>,
    resume: bool,
) -> Option<(&'a ModuleData, &'a LessonData)> {
    let all: Vec<(&ModuleData, &LessonData)> = detail
        .modules
        .iter()
        .flat_map(|module| module.lessons.iter().map(move |lesson| (module, lesson)))
        .collect();
    if let Some(slug) = lesson_slug {
        return all
            .into_iter()
            .find(|(_, lesson)| slugify_rust(&lesson.title) == slug);
    }
    if resume {
        return all
            .iter()
            .find(|(_, lesson)| !detail.completed_ids.contains(&lesson.id))
            .copied()
            .or_else(|| all.first().copied());
    }
    None
}

/// Resolves a course route to a guided lesson, if the selected lesson is one.
pub fn guided_lesson_for_selection<'a>(
    course: &Course,
    detail: &'a CourseDetail,
    lesson_slug: Option<&str>,
    resume: bool,
) -> Option<(&'a ModuleData, &'a LessonData, &'static GuidedLesson)> {
    let course_slug = course_slug_of(course);
    if !is_guided_course_slug(Some(&course_slug)) {
        return None;
    }
    let (module, lesson) = selected_lesson_for_route(detail, lesson_slug, resume)?;
    let module_sort = u32::try_from(module.sort_order).ok()?;
    let lesson_sort = u32::try_from(lesson.sort_order).ok()?;
    let guided = guided_lesson_for_course(Some(&course_slug), module_sort, lesson_sort)?;
    Some((module, lesson, guided))
}

/// Pure route check used before course data loads: does this URL name a
/// guided lesson? Keeps the guided shell (and its loading state) free of the
/// dashboard chrome even when the lesson cannot be resolved.
pub fn guided_lesson_for_route(
    course_slug: Option<&str>,
    lesson_slug: Option<&str>,
) -> Option<&'static GuidedLesson> {
    if !is_guided_course_slug(course_slug) {
        return None;
    }
    let lesson_slug = lesson_slug?;
    guided_lesson_by_route_slug(course_slug?, lesson_slug)
}

/// Full standalone lesson page: no dashboard sidebar, topbar or dialog.
pub fn build_guided_lesson_page(
    course: &Course,
    detail: &CourseDetail,
    module: &ModuleData,
    lesson_row: &LessonData,
    guided: &'static GuidedLesson,
) -> AnyView {
    let course_slug = course_slug_of(course);
    // Lessons authored for the V2 experience render there; the rest keep the
    // legacy player until every lesson is rebuilt. Authored V2 scenes are
    // course-scoped so Intermediate lessons never borrow Beginner scenes.
    if let Some(spec) =
        learn_v2::lesson_spec_for(Some(&course_slug), guided.module_sort_order, guided.sort_order)
    {
        return learn_v2::build_lesson_page(spec, course, detail, lesson_row, guided);
    }
    let course_title = course.title.clone().unwrap_or_else(|| "Course".to_string());
    let completion = CourseCompletion(RwSignal::new(detail.completed_ids.iter().cloned().collect()));
    let server_completed = detail.completed_ids.contains(&lesson_row.id);
    let guided_url = lesson_url(&course_slug, lesson_row);
    view! {
        <GuidedLessonView
            module_sort=guided.module_sort_order
            lesson_sort=guided.sort_order
            lesson_id=lesson_row.id.clone()
            student_id=current_student_id()
            module_title=module.title.clone()
            course_title=course_title
            course_slug=course_slug
            server_completed=server_completed
            completion=completion
            complete_url=format!("{guided_url}/complete")
            endpoint_url=format!("{guided_url}/guided-run")
            state_url=format!("{guided_url}/learning-state")
        />
    }
    .into_any()
}

/// Standalone fallback for a guided lesson URL that cannot be resolved (signed
/// out, unpublished or removed lesson). Never falls back to the old dialog.
pub fn guided_lesson_unavailable_page(back_href: &str) -> AnyView {
    view! {
        <section class="lesson-slides lesson-slides--message" aria-label="Guided lesson">
            <div class="lesson-slides-message">
                <p class="lesson-slide-eyebrow">"GUIDED LESSON"</p>
                <h1 class="lesson-slide-heading" id="slideHeading" tabindex="-1">"This lesson is not available right now"</h1>
                <p class="body-sm">
                    "The lesson could not be loaded. It may have been unpublished, or your session may have expired. Sign in again or return to the course to continue."
                </p>
                <a class="btn btn-primary btn-sm" href=back_href.to_string()>"Back to course"</a>
            </div>
        </section>
    }
    .into_any()
}