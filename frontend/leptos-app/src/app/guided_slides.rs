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
            SlideVisualKind::Overview,
        );
        overview.overview = true;
        overview.aside = Some(format!("{} minutes", lesson.minutes));
        slides.push(overview);
    }
    for (step_index, step) in lesson.steps.iter().enumerate() {
        let eyebrow = format!("STEP {} OF {}", step_index + 1, step_count);
        let visual = slide_visual_for_step(step);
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
                        SlideVisualKind::Recap,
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
                        SlideVisualKind::Recap,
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
        SlideVisualKind::Recap,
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

pub fn slide_visual_for_step(step: &GuidedStep) -> SlideVisualKind {
    match step.kind {
        GuidedKind::Choice | GuidedKind::Text => return SlideVisualKind::Question,
        GuidedKind::Code | GuidedKind::Debug => return SlideVisualKind::Task,
        GuidedKind::Summary => return SlideVisualKind::Recap,
        GuidedKind::Read => {}
    }
    let haystack = format!("{} {} {}", step.title, step.body, step.prompt).to_lowercase();
    slide_visual_for_text(&haystack)
}

/// The explorer that matches a slide's diagram, when one exists.
fn visual_kind_for_slide(kind: SlideVisualKind) -> Option<VisualKind> {
    match kind {
        SlideVisualKind::DataTypes => Some(VisualKind::DataType),
        SlideVisualKind::Variable => Some(VisualKind::Variable),
        SlideVisualKind::Condition => Some(VisualKind::Condition),
        SlideVisualKind::Loop | SlideVisualKind::WhileLoop => Some(VisualKind::Loop),
        SlideVisualKind::Function => Some(VisualKind::Function),
        SlideVisualKind::List => Some(VisualKind::List),
        SlideVisualKind::Dictionary => Some(VisualKind::Dict),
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
        }
    }

    #[test]
    fn guided_lesson_page_renders_a_standalone_slide_shell() {
        let course = python_course();
        let guided = &PYTHON_MODULE_ONE_LESSONS[0];
        let lesson_row = LessonData {
            id: "db-lesson-1".to_string(),
            title: guided.title.to_string(),
            content: String::new(),
            sort_order: guided.sort_order as i64,
            is_published: true,
        };
        let module = ModuleData {
            id: "db-module-1".to_string(),
            title: "Introduction to Python and Programming".to_string(),
            description: None,
            sort_order: guided.module_sort_order as i64,
            lessons: vec![lesson_row.clone()],
        };
        let detail = CourseDetail {
            modules: vec![module],
            completed_ids: Default::default(),
        };
        let lesson_slug = slugify_rust(&lesson_row.title);
        let (module_ref, lesson_ref, guided_ref) =
            guided_lesson_for_selection(&course, &detail, Some(&lesson_slug), false)
                .expect("guided lesson route");
        assert_eq!(guided_ref.title, guided.title);
        // Component state (signals, stored values) lives in the reactive
        // arena, which the real renderer installs per request.
        let html = Owner::new().with(|| {
            leptos::tachys::view::RenderHtml::to_html(build_guided_lesson_page(
                &course,
                &detail,
                module_ref,
                lesson_ref,
                guided_ref,
            ))
        });
        assert!(html.contains("lesson-slides"), "{}", html);
        assert!(html.contains("lesson-slide-heading"));
        assert!(html.contains("LESSON OVERVIEW"));
        assert!(html.contains("BY THE END OF THIS LESSON"));
        assert!(html.contains(guided.objectives[0]));
        assert!(html.contains(&format!("{} minutes", guided.minutes)));
        assert!(html.contains("lesson-slides-progress"));
        assert!(html.contains("lesson-slide-illustration"));
        for forbidden in [
            "course-dialog",
            "course-learning-topbar",
            "course-learning-sidebar",
            "course-outline",
            "dash-layout",
            "python-guided",
            "guided-playground",
        ] {
            assert!(
                !html.contains(forbidden),
                "guided page must not contain {forbidden}"
            );
        }
        // Non-guided lessons stay on the dashboard path.
        // Module 1 lesson 10 is the project host: not part of the guided
        // curriculum, so it keeps the ordinary dashboard lesson path.
        let other = LessonData {
            sort_order: 10,
            title: "Personal Introduction Generator".to_string(),
            ..lesson_row.clone()
        };
        let detail_other = CourseDetail {
            modules: vec![ModuleData {
                lessons: vec![other.clone()],
                ..detail.modules[0].clone()
            }],
            completed_ids: Default::default(),
        };
        assert!(guided_lesson_for_selection(
            &course,
            &detail_other,
            Some(&slugify_rust(&other.title)),
            false
        )
        .is_none());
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
}

// ---------- slide illustrations ----------
// One quiet line drawing per slide idea, drawn with the current text color so
// it inherits the shared tokens. Existing diagrams are reused where they
// already match the concept; the rest are simple structural sketches.

pub fn slide_visual_view(kind: SlideVisualKind) -> AnyView {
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
    let lesson: &'static GuidedLesson = guided_lesson_in_module(module_sort, lesson_sort)
        .expect("guided lesson must exist for GuidedLessonView");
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
        let (passed, message) =
            validate_guided_activity(lesson_sort, step, &answer, "", &RunResult::default());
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
                    let (_passed, message) = validate_guided_code(lesson_sort, step, &source_async, &run);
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
                    let (_passed, message) = validate_guided_code(lesson_sort, step, &source_async, &run);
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
            guided_slides_install_keyboard(move |direction: &str| match direction {
                "next" => advance(),
                "back" => go_back(),
                _ => {}
            });
        }
    });
    on_cleanup(move || guided_slides_keyboard_stop());

    view! {
        <div class="lesson-slides" aria-label=format!("Guided lesson: {}", lesson.title)>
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
                                                <button type="button" class="btn btn-outline btn-sm" disabled=move || busy.get() on:click=move |_| run_code(false)>
                                                    "Run code"
                                                </button>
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
fn guided_slides_install_keyboard<F: Fn(&str) + 'static>(handler: F) {
    use wasm_bindgen::JsCast;
    guided_slides_keyboard_stop();
    let Some(window) = web_sys::window() else { return };
    let Some(document) = window.document() else { return };
    let callback = wasm_bindgen::closure::Closure::wrap(Box::new(move |event: web_sys::KeyboardEvent| {
        if event.default_prevented() || event.meta_key() || event.ctrl_key() || event.alt_key() {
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
    if course_slug_of(course) != PYTHON_GUIDED_COURSE_SLUG {
        return None;
    }
    let (module, lesson) = selected_lesson_for_route(detail, lesson_slug, resume)?;
    let guided = guided_lesson_in_module(module.sort_order as u32, lesson.sort_order as u32)?;
    Some((module, lesson, guided))
}

/// Pure route check used before course data loads: does this URL name a
/// guided lesson? Keeps the guided shell (and its loading state) free of the
/// dashboard chrome even when the lesson cannot be resolved.
pub fn guided_lesson_for_route(
    course_slug: Option<&str>,
    lesson_slug: Option<&str>,
) -> Option<&'static GuidedLesson> {
    if course_slug? != PYTHON_GUIDED_COURSE_SLUG {
        return None;
    }
    let lesson_slug = lesson_slug?;
    PYTHON_MODULE_ONE_LESSONS
        .iter()
        .chain(PYTHON_MODULE_TWO_LESSONS.iter())
        .chain(PYTHON_MODULE_THREE_LESSONS.iter())
        .find(|lesson| slugify_rust(lesson.title) == lesson_slug)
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