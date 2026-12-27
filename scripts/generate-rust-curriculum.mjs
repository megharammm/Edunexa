// Generates frontend/leptos-app/src/python_curriculum.rs from the Python Beginner curriculum (Modules 1-3).
// Run: node scripts/generate-rust-curriculum.mjs [output-path]
// Source of truth: frontend/static/assets/python-curriculum/*.mjs (static reference, untouched).
import { writeFileSync } from "node:fs";
import {
  PYTHON_MODULE_ONE_LESSONS,
  PYTHON_MODULE_TWO_LESSONS,
  PYTHON_MODULE_THREE_LESSONS,
  PYTHON_BEGINNER_COURSE_SLUG,
  MODULE_OUTCOMES,
  MODULE_TWO_OUTCOMES,
  MODULE_THREE_OUTCOMES,
  MODULE_REVISION,
  MODULE_TWO_REVISION,
  BEGINNER_REVISION,
  FINAL_PROJECT_BRIEF,
  MODULE_TWO_PROJECT_BRIEF,
  BEGINNER_FINAL_PROJECT_BRIEF,
} from "../frontend/static/assets/python-curriculum/index.mjs";
import {
  PYTHON_INTERMEDIATE_COURSE_SLUG,
  PYTHON_INTERMEDIATE_MODULE_ONE_LESSONS,
  PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS,
  PYTHON_INTERMEDIATE_MODULE_THREE_LESSONS,
  PYTHON_INTERMEDIATE_MODULE_FOUR_LESSONS,
  PYTHON_INTERMEDIATE_MODULE_FIVE_LESSONS,
  PYTHON_INTERMEDIATE_MODULE_SIX_LESSONS,
} from "../frontend/static/assets/python-intermediate-curriculum/index.mjs";
import {
  C_BASIC_COURSE_SLUG,
  C_BASIC_MODULE_ONE_LESSONS,
  C_BASIC_MODULE_TWO_LESSONS,
  C_BASIC_MODULE_THREE_LESSONS,
  C_BASIC_MODULE_FOUR_LESSONS,
} from "../frontend/static/assets/c-basic-curriculum/index.mjs";
import {
  C_INTERMEDIATE_COURSE_SLUG,
  C_INTERMEDIATE_MODULE_ONE_LESSONS,
  C_INTERMEDIATE_MODULE_TWO_LESSONS,
  C_INTERMEDIATE_MODULE_THREE_LESSONS,
  C_INTERMEDIATE_MODULE_FOUR_LESSONS,
} from "../frontend/static/assets/c-intermediate-curriculum/index.mjs";
import {
  C_ADVANCED_COURSE_SLUG,
  C_ADVANCED_MODULE_ONE_LESSONS,
  C_ADVANCED_MODULE_TWO_LESSONS,
  C_ADVANCED_MODULE_THREE_LESSONS,
  C_ADVANCED_MODULE_FOUR_LESSONS,
} from "../frontend/static/assets/c-advanced-curriculum/index.mjs";
import {
  JAVA_BASIC_COURSE_SLUG,
  JAVA_BASIC_MODULE_ONE_LESSONS,
  JAVA_BASIC_MODULE_TWO_LESSONS,
  JAVA_BASIC_MODULE_THREE_LESSONS,
  JAVA_BASIC_MODULE_FOUR_LESSONS,
} from "../frontend/static/assets/java-basic-curriculum/index.mjs";
import {
  JAVA_INTERMEDIATE_COURSE_SLUG,
  JAVA_INTERMEDIATE_MODULE_ONE_LESSONS,
  JAVA_INTERMEDIATE_MODULE_TWO_LESSONS,
  JAVA_INTERMEDIATE_MODULE_THREE_LESSONS,
  JAVA_INTERMEDIATE_MODULE_FOUR_LESSONS,
} from "../frontend/static/assets/java-intermediate-curriculum/index.mjs";
import {
  JAVA_ADVANCED_COURSE_SLUG,
  JAVA_ADVANCED_MODULE_ONE_LESSONS,
  JAVA_ADVANCED_MODULE_TWO_LESSONS,
  JAVA_ADVANCED_MODULE_THREE_LESSONS,
  JAVA_ADVANCED_MODULE_FOUR_LESSONS,
} from "../frontend/static/assets/java-advanced-curriculum/index.mjs";
import {
  PYTHON_ADVANCED_COURSE_SLUG,
  PYTHON_ADVANCED_MODULE_ONE_LESSONS,
  PYTHON_ADVANCED_MODULE_TWO_LESSONS,
  PYTHON_ADVANCED_MODULE_THREE_LESSONS,
  PYTHON_ADVANCED_MODULE_FOUR_LESSONS,
  PYTHON_ADVANCED_MODULE_FIVE_LESSONS,
  PYTHON_ADVANCED_MODULE_SIX_LESSONS,
} from "../frontend/static/assets/python-advanced-curriculum/index.mjs";

function rustStr(value) {
  let out = '"';
  for (const ch of String(value ?? "")) {
    if (ch === "\\") out += "\\\\";
    else if (ch === '"') out += '\\"';
    else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (ch === "\t") out += "\\t";
    else if (ch < " ") out += "\\u{" + ch.codePointAt(0).toString(16) + "}";
    else out += ch;
  }
  return out + '"';
}
function strArray(values) {
  return "&[" + (values || []).map(rustStr).join(", ") + "]";
}
function ruleArray(rules) {
  const items = (rules || []).map((r) => {
    return (
      "SourceRule { pattern: " + rustStr(r.pattern.source) +
      ", flags: " + rustStr(r.pattern.flags) +
      ", message: " + rustStr(r.message || "") + " }"
    );
  });
  return "&[" + items.join(", ") + "]";
}
const KIND_RUST = {
  read: "GuidedKind::Read",
  choice: "GuidedKind::Choice",
  text: "GuidedKind::Text",
  code: "GuidedKind::Code",
  debug: "GuidedKind::Debug",
  summary: "GuidedKind::Summary",
};

function stepRust(step) {
  const check = step.check;
  const checkCode = check
    ? "Some(CodeCheck { " +
      "exact_output: " + (check.exactOutput !== undefined ? "Some(" + rustStr(check.exactOutput) + ")" : "None") +
      ", example_output: " + rustStr(check.exampleOutput || "") +
      ", output_pattern: " + rustStr(check.outputPattern ? check.outputPattern.source : "") +
      ", output_pattern_flags: " + rustStr(check.outputPattern ? check.outputPattern.flags : "") +
      ", pattern_message: " + rustStr(check.patternMessage || "") +
      ", min_output_lines: " + String(check.minOutputLines || 0) +
      ", min_comments: " + String(check.minComments || 0) +
      ", min_print_calls: " + String(check.minPrintCalls || 0) +
      ", source_requires: " + ruleArray(check.sourceRequires) +
      ", source_forbids: " + ruleArray(check.sourceForbids) +
      ", failure: " + rustStr(check.failure || "") +
      " })"
    : "None";
  const instructions = Array.isArray(step.instructions)
    ? step.instructions
    : step.instructions
      ? [step.instructions]
      : [];
  const options = (step.options || []).map((o) => {
    return (
      "GuidedOption { value: " + rustStr(o.value) +
      ", label: " + rustStr(o.label) +
      ", feedback: " + rustStr(o.feedback || "") + " }"
    );
  });
  const parts = [
    "id: " + rustStr(step.id),
    "kind: " + KIND_RUST[step.kind],
    "title: " + rustStr(step.title || ""),
    "body: " + rustStr(step.body || ""),
    "prompt: " + rustStr(step.prompt || ""),
    "instructions: " + strArray(instructions),
    "options: &[" + options.join(", ") + "]",
    "correct: " + rustStr(step.correct || ""),
    "accepted: " + strArray(step.accepted || []),
    "custom_validator: " + (typeof step.validateAnswer === "function" ? "true" : "false"),
    "placeholder: " + rustStr(step.placeholder || ""),
    "multiline: " + (step.multiline === true || (step.minLength || 0) >= 60 ? "true" : "false"),
    "min_length: " + String(step.minLength || 0),
    "starter_code: " + rustStr(step.starterCode || ""),
    "expected_output: " + (step.expectedOutput !== undefined ? "Some(" + rustStr(step.expectedOutput) + ")" : "None"),
    "expected_behaviour: " + rustStr(step.expectedBehaviour || ""),
    "support_simpler: " + rustStr(step.support?.simpler || ""),
    "support_example: " + rustStr(step.support?.example || ""),
    "support_steps: " + rustStr(step.support?.steps || ""),
    "hints: " + strArray(step.hints || []),
    "solution_code: " + rustStr(step.solution?.code || ""),
    "solution_answer: " + rustStr(step.solution?.answer || ""),
    "solution_explanation: " + rustStr(step.solution?.explanation || ""),
    "solution_summary: " + rustStr(step.solution?.answerSummary || step.answerSummary || ""),
    "explanation: " + rustStr(step.explanation || ""),
    "wrong_feedback: " + rustStr(step.wrongFeedback || ""),
    "empty_feedback: " + rustStr(step.emptyFeedback || ""),
    "custom_check: " + (check && typeof check.custom === "function" ? "true" : "false"),
    "check: " + checkCode,
  ];
  return "GuidedStep { " + parts.join(", ") + " }";
}

function lessonRust(lesson, moduleSortOrder, courseSlug) {
  const mistakes = (lesson.commonMistakes || []).map((m) => {
    return "CommonMistake { mistake: " + rustStr(m.mistake) + ", fix: " + rustStr(m.fix) + " }";
  });
  return (
    "GuidedLesson { sort_order: " + lesson.sortOrder +
    ", module_sort_order: " + moduleSortOrder +
    ", course_slug: " + rustStr(courseSlug) +
    ", prerequisites: " + strArray(lesson.prerequisites || []) +
    ", title: " + rustStr(lesson.title) +
    ", minutes: " + String(lesson.minutes || 0) +
    ", objectives: " + strArray(lesson.objectives || []) +
    ", steps: &[" + lesson.steps.map(stepRust).join(", ") + "]" +
    ", common_mistakes: &[" + mistakes.join(", ") + "]" +
    ", summary: " + strArray(lesson.summary || []) +
    " }"
  );
}

const beginnerLessons = [
  ...PYTHON_MODULE_ONE_LESSONS,
  ...PYTHON_MODULE_TWO_LESSONS,
  ...PYTHON_MODULE_THREE_LESSONS,
];
const allSteps = beginnerLessons.flatMap((l) => l.steps);
const guidedSteps = allSteps.filter((s) => s.kind !== "summary");
const moduleOneSteps = PYTHON_MODULE_ONE_LESSONS.flatMap((l) => l.steps);
if (PYTHON_MODULE_ONE_LESSONS.length !== 7) throw new Error("expected 7 Module 1 lessons");
if (moduleOneSteps.length !== 88) {
  throw new Error("expected 88 Module 1 steps, got " + moduleOneSteps.length);
}
// Beginner confusion recovery: every hands-on Module 1 step must offer a
// simpler explanation, a second example and a step-by-step walkthrough.
for (const step of moduleOneSteps.filter((entry) => entry.kind === "code" || entry.kind === "debug")) {
  const support = step.support || {};
  if (!support.simpler || !support.example || !support.steps) {
    throw new Error("Module 1 step without support content: " + step.id);
  }
}
for (const [name, lessons, expectedLessons, expectedSteps] of [
  ["Module 2", PYTHON_MODULE_TWO_LESSONS, 5, 49],
  // Module 3 is being rebuilt from 5 to 8 lessons phase by phase. Update the
  // expected pair only after a phase's lesson is complete and tested.
  ["Module 3", PYTHON_MODULE_THREE_LESSONS, 8, 100],
]) {
  const steps = lessons.flatMap((l) => l.steps).length;
  if (lessons.length !== expectedLessons || steps !== expectedSteps) {
    throw new Error(`expected ${expectedLessons} ${name} lessons with ${expectedSteps} steps, got ${lessons.length}/${steps}`);
  }
}

{
  const steps = PYTHON_INTERMEDIATE_MODULE_ONE_LESSONS.flatMap((lesson) => lesson.steps).length;
  if (PYTHON_INTERMEDIATE_MODULE_ONE_LESSONS.length !== 7 || steps !== 70) {
    throw new Error(
      "expected 7 Intermediate Module 1 lessons with 70 steps, got " +
        PYTHON_INTERMEDIATE_MODULE_ONE_LESSONS.length +
        "/" +
        steps
    );
  }
}

{
  const steps = PYTHON_INTERMEDIATE_MODULE_THREE_LESSONS.flatMap((lesson) => lesson.steps).length;
  if (PYTHON_INTERMEDIATE_MODULE_THREE_LESSONS.length !== 6 || steps !== 53) {
    throw new Error(
      "expected 6 Intermediate Module 3 lessons with 53 steps, got " +
        PYTHON_INTERMEDIATE_MODULE_THREE_LESSONS.length +
        "/" +
        steps
    );
  }
}

{
  const steps = PYTHON_INTERMEDIATE_MODULE_FOUR_LESSONS.flatMap((lesson) => lesson.steps).length;
  if (PYTHON_INTERMEDIATE_MODULE_FOUR_LESSONS.length !== 5 || steps !== 44) {
    throw new Error(
      "expected 5 Intermediate Module 4 lessons with 44 steps, got " +
        PYTHON_INTERMEDIATE_MODULE_FOUR_LESSONS.length +
        "/" +
        steps
    );
  }
}

{
  const steps = PYTHON_INTERMEDIATE_MODULE_FIVE_LESSONS.flatMap((lesson) => lesson.steps).length;
  if (PYTHON_INTERMEDIATE_MODULE_FIVE_LESSONS.length !== 6 || steps !== 53) {
    throw new Error(
      "expected 6 Intermediate Module 5 lessons with 53 steps, got " +
        PYTHON_INTERMEDIATE_MODULE_FIVE_LESSONS.length +
        "/" +
        steps
    );
  }
}

{
  const steps = PYTHON_INTERMEDIATE_MODULE_SIX_LESSONS.flatMap((lesson) => lesson.steps).length;
  if (PYTHON_INTERMEDIATE_MODULE_SIX_LESSONS.length !== 6 || steps !== 53) {
    throw new Error(
      "expected 6 Intermediate Module 6 lessons with 53 steps, got " +
        PYTHON_INTERMEDIATE_MODULE_SIX_LESSONS.length +
        "/" +
        steps
    );
  }
}

{
  const steps = PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS.flatMap((lesson) => lesson.steps).length;
  if (PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS.length !== 6 || steps === 0) {
    throw new Error(
      "expected 6 Intermediate Module 2 lessons, got " + PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS.length
    );
  }
}


// Additional authored courses (unpublished or published with empty DB
// content): the Rust GuidedLesson record is the curriculum-step registry the
// V2 player embeds by step id, so every authored lesson must be present and
// well formed before generation.
const ADDITIONAL_COURSES = [
  ["C_BASIC", C_BASIC_COURSE_SLUG, [C_BASIC_MODULE_ONE_LESSONS, C_BASIC_MODULE_TWO_LESSONS, C_BASIC_MODULE_THREE_LESSONS, C_BASIC_MODULE_FOUR_LESSONS]],
  ["C_INTERMEDIATE", C_INTERMEDIATE_COURSE_SLUG, [C_INTERMEDIATE_MODULE_ONE_LESSONS, C_INTERMEDIATE_MODULE_TWO_LESSONS, C_INTERMEDIATE_MODULE_THREE_LESSONS, C_INTERMEDIATE_MODULE_FOUR_LESSONS]],
  ["C_ADVANCED", C_ADVANCED_COURSE_SLUG, [C_ADVANCED_MODULE_ONE_LESSONS, C_ADVANCED_MODULE_TWO_LESSONS, C_ADVANCED_MODULE_THREE_LESSONS, C_ADVANCED_MODULE_FOUR_LESSONS]],
  ["JAVA_BASIC", JAVA_BASIC_COURSE_SLUG, [JAVA_BASIC_MODULE_ONE_LESSONS, JAVA_BASIC_MODULE_TWO_LESSONS, JAVA_BASIC_MODULE_THREE_LESSONS, JAVA_BASIC_MODULE_FOUR_LESSONS]],
  ["JAVA_INTERMEDIATE", JAVA_INTERMEDIATE_COURSE_SLUG, [JAVA_INTERMEDIATE_MODULE_ONE_LESSONS, JAVA_INTERMEDIATE_MODULE_TWO_LESSONS, JAVA_INTERMEDIATE_MODULE_THREE_LESSONS, JAVA_INTERMEDIATE_MODULE_FOUR_LESSONS]],
  ["JAVA_ADVANCED", JAVA_ADVANCED_COURSE_SLUG, [JAVA_ADVANCED_MODULE_ONE_LESSONS, JAVA_ADVANCED_MODULE_TWO_LESSONS, JAVA_ADVANCED_MODULE_THREE_LESSONS, JAVA_ADVANCED_MODULE_FOUR_LESSONS]],
  ["PYTHON_ADVANCED", PYTHON_ADVANCED_COURSE_SLUG, [PYTHON_ADVANCED_MODULE_ONE_LESSONS, PYTHON_ADVANCED_MODULE_TWO_LESSONS, PYTHON_ADVANCED_MODULE_THREE_LESSONS, PYTHON_ADVANCED_MODULE_FOUR_LESSONS, PYTHON_ADVANCED_MODULE_FIVE_LESSONS, PYTHON_ADVANCED_MODULE_SIX_LESSONS]],
];
for (const [prefix, slug, modules] of ADDITIONAL_COURSES) {
  if (!slug) throw new Error(prefix + " course slug missing");
  for (const [index, lessons] of modules.entries()) {
    if (!lessons.length) throw new Error(prefix + " module " + (index + 1) + " has no lessons");
    for (const [i, lesson] of lessons.entries()) {
      if (!lesson.title || !lesson.steps?.length) {
        throw new Error(prefix + " module " + (index + 1) + " lesson " + (i + 1) + " missing title or steps");
      }
      if (lesson.sortOrder !== i + 1) {
        throw new Error(prefix + " module " + (index + 1) + " lesson " + (i + 1) + " sortOrder " + lesson.sortOrder + " is not contiguous");
      }
    }
  }
}

const lines = [];
lines.push("// @generated by scripts/generate-rust-curriculum.mjs — do not edit by hand.");
lines.push("// Source of truth: frontend/static/assets/python-curriculum/*.mjs");
lines.push("// Python Intermediate: frontend/static/assets/python-intermediate-curriculum/*.mjs");
lines.push("// Additional courses: frontend/static/assets/*-{basic,intermediate,advanced}-curriculum/*.mjs");
lines.push("");
lines.push("#[derive(Clone, Copy, Debug, PartialEq, Eq)]");
lines.push("pub enum GuidedKind { Read, Choice, Text, Code, Debug, Summary }");
lines.push("");
lines.push("#[derive(Clone, Copy, Debug)]");
lines.push("pub struct GuidedOption { pub value: &'static str, pub label: &'static str, pub feedback: &'static str }");
lines.push("");
lines.push("#[derive(Clone, Copy, Debug)]");
lines.push("pub struct SourceRule { pub pattern: &'static str, pub flags: &'static str, pub message: &'static str }");
lines.push("");
lines.push("#[derive(Clone, Copy, Debug)]");
lines.push("pub struct CodeCheck {");
lines.push("    pub exact_output: Option<&'static str>,");
lines.push("    pub example_output: &'static str,");
lines.push("    pub output_pattern: &'static str,");
lines.push("    pub output_pattern_flags: &'static str,");
lines.push("    pub pattern_message: &'static str,");
lines.push("    pub min_output_lines: usize,");
lines.push("    pub min_comments: usize,");
lines.push("    pub min_print_calls: usize,");
lines.push("    pub source_requires: &'static [SourceRule],");
lines.push("    pub source_forbids: &'static [SourceRule],");
lines.push("    pub failure: &'static str,");
lines.push("}");
lines.push("");
lines.push("#[derive(Clone, Copy, Debug)]");
lines.push("pub struct GuidedStep {");
lines.push("    pub id: &'static str,");
lines.push("    pub kind: GuidedKind,");
lines.push("    pub title: &'static str,");
lines.push("    pub body: &'static str,");
lines.push("    pub prompt: &'static str,");
lines.push("    pub instructions: &'static [&'static str],");
lines.push("    pub options: &'static [GuidedOption],");
lines.push("    pub correct: &'static str,");
lines.push("    pub accepted: &'static [&'static str],");
lines.push("    pub custom_validator: bool,");
lines.push("    pub placeholder: &'static str,");
lines.push("    pub multiline: bool,");
lines.push("    pub min_length: usize,");
lines.push("    pub starter_code: &'static str,");
lines.push("    pub expected_output: Option<&'static str>,");
lines.push("    pub expected_behaviour: &'static str,");
lines.push("    pub support_simpler: &'static str,");
lines.push("    pub support_example: &'static str,");
lines.push("    pub support_steps: &'static str,");
lines.push("    pub hints: &'static [&'static str],");
lines.push("    pub solution_code: &'static str,");
lines.push("    pub solution_answer: &'static str,");
lines.push("    pub solution_explanation: &'static str,");
lines.push("    pub solution_summary: &'static str,");
lines.push("    pub explanation: &'static str,");
lines.push("    pub wrong_feedback: &'static str,");
lines.push("    pub empty_feedback: &'static str,");
lines.push("    pub custom_check: bool,");
lines.push("    pub check: Option<CodeCheck>,");
lines.push("}");
lines.push("");
lines.push("#[derive(Clone, Copy, Debug)]");
lines.push("pub struct CommonMistake { pub mistake: &'static str, pub fix: &'static str }");
lines.push("");
lines.push("#[derive(Clone, Copy, Debug)]");
lines.push("pub struct GuidedLesson {");
lines.push("    pub sort_order: u32,");
lines.push("    pub module_sort_order: u32,");
lines.push("    pub course_slug: &'static str,");
lines.push("    pub prerequisites: &'static [&'static str],");
lines.push("    pub title: &'static str,");
lines.push("    pub minutes: u32,");
lines.push("    pub objectives: &'static [&'static str],");
lines.push("    pub steps: &'static [GuidedStep],");
lines.push("    pub common_mistakes: &'static [CommonMistake],");
lines.push("    pub summary: &'static [&'static str],");
lines.push("}");
lines.push("");
lines.push("#[derive(Clone, Copy, Debug)]");
lines.push("pub struct FinalProjectBrief {");
lines.push("    pub title: &'static str,");
lines.push("    pub objective: &'static str,");
lines.push("    pub scenario: &'static str,");
lines.push("    pub sample_output: &'static str,");
lines.push("    pub requirements: &'static [&'static str],");
lines.push("    pub milestones: &'static [&'static str],");
lines.push("    pub self_review: &'static [&'static str],");
lines.push("    pub no_solution_note: &'static str,");
lines.push("}");
lines.push("");
lines.push("pub const PYTHON_GUIDED_COURSE_SLUG: &str = \"python-programming-basic\";");
lines.push("pub const PYTHON_GUIDED_MODULE_SORT_ORDER: i64 = 1;");
lines.push("pub const PYTHON_GUIDED_MODULE_TWO_SORT_ORDER: i64 = 2;");
lines.push("pub const PYTHON_GUIDED_MODULE_THREE_SORT_ORDER: i64 = 3;");
lines.push("");
lines.push("pub const MODULE_OUTCOMES: &[&str] = " + strArray(MODULE_OUTCOMES) + ";");
lines.push("pub const MODULE_TWO_OUTCOMES: &[&str] = " + strArray(MODULE_TWO_OUTCOMES) + ";");
lines.push("pub const MODULE_THREE_OUTCOMES: &[&str] = " + strArray(MODULE_THREE_OUTCOMES) + ";");
lines.push("pub const MODULE_REVISION: &str = " + rustStr(MODULE_REVISION) + ";");
lines.push("pub const MODULE_TWO_REVISION: &str = " + rustStr(MODULE_TWO_REVISION) + ";");
lines.push("pub const BEGINNER_REVISION: &str = " + rustStr(BEGINNER_REVISION) + ";");
function briefRust(name, brief) {
  return (
    "pub const " + name + ": FinalProjectBrief = FinalProjectBrief { " +
    "title: " + rustStr(brief.title) +
    ", objective: " + rustStr(brief.objective) +
    ", scenario: " + rustStr(brief.scenario) +
    ", sample_output: " + rustStr(brief.sampleOutput || "") +
    ", requirements: " + strArray(brief.requirements || []) +
    ", milestones: " + strArray(brief.milestones || []) +
    ", self_review: " + strArray(brief.selfReview || []) +
    ", no_solution_note: " + rustStr(brief.noSolutionNote || "") +
    " };"
  );
}
lines.push(briefRust("FINAL_PROJECT_BRIEF", FINAL_PROJECT_BRIEF));
lines.push(briefRust("MODULE_TWO_PROJECT_BRIEF", MODULE_TWO_PROJECT_BRIEF));
lines.push(briefRust("BEGINNER_FINAL_PROJECT_BRIEF", BEGINNER_FINAL_PROJECT_BRIEF));
lines.push("");
lines.push("pub const PYTHON_MODULE_ONE_LESSONS: &[GuidedLesson] = &[");
for (const lesson of PYTHON_MODULE_ONE_LESSONS) lines.push("    " + lessonRust(lesson, 1, PYTHON_BEGINNER_COURSE_SLUG) + ",");
lines.push("];");
lines.push("");
lines.push("pub const PYTHON_MODULE_TWO_LESSONS: &[GuidedLesson] = &[");
for (const lesson of PYTHON_MODULE_TWO_LESSONS) lines.push("    " + lessonRust(lesson, 2, PYTHON_BEGINNER_COURSE_SLUG) + ",");
lines.push("];");
lines.push("");
lines.push("pub const PYTHON_MODULE_THREE_LESSONS: &[GuidedLesson] = &[");
for (const lesson of PYTHON_MODULE_THREE_LESSONS) lines.push("    " + lessonRust(lesson, 3, PYTHON_BEGINNER_COURSE_SLUG) + ",");
lines.push("];");
lines.push("");
lines.push("pub const PYTHON_INTERMEDIATE_COURSE_SLUG: &str = \"" + PYTHON_INTERMEDIATE_COURSE_SLUG + "\";");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_ONE_SORT_ORDER: i64 = 1;");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_TWO_SORT_ORDER: i64 = 2;");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_THREE_SORT_ORDER: i64 = 3;");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_FOUR_SORT_ORDER: i64 = 4;");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_FIVE_SORT_ORDER: i64 = 5;");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_SIX_SORT_ORDER: i64 = 6;");
lines.push("");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_ONE_LESSONS: &[GuidedLesson] = &[");
for (const lesson of PYTHON_INTERMEDIATE_MODULE_ONE_LESSONS) lines.push("    " + lessonRust(lesson, 1, PYTHON_INTERMEDIATE_COURSE_SLUG) + ",");
lines.push("];");
lines.push("");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS: &[GuidedLesson] = &[");
for (const lesson of PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS) lines.push("    " + lessonRust(lesson, 2, PYTHON_INTERMEDIATE_COURSE_SLUG) + ",");
lines.push("];");
lines.push("");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_THREE_LESSONS: &[GuidedLesson] = &[");
for (const lesson of PYTHON_INTERMEDIATE_MODULE_THREE_LESSONS) lines.push("    " + lessonRust(lesson, 3, PYTHON_INTERMEDIATE_COURSE_SLUG) + ",");
lines.push("];");
lines.push("");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_FOUR_LESSONS: &[GuidedLesson] = &[");
for (const lesson of PYTHON_INTERMEDIATE_MODULE_FOUR_LESSONS) lines.push("    " + lessonRust(lesson, 4, PYTHON_INTERMEDIATE_COURSE_SLUG) + ",");
lines.push("];");
lines.push("");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_FIVE_LESSONS: &[GuidedLesson] = &[");
for (const lesson of PYTHON_INTERMEDIATE_MODULE_FIVE_LESSONS) lines.push("    " + lessonRust(lesson, 5, PYTHON_INTERMEDIATE_COURSE_SLUG) + ",");
lines.push("];");
lines.push("");
lines.push("pub const PYTHON_INTERMEDIATE_MODULE_SIX_LESSONS: &[GuidedLesson] = &[");
for (const lesson of PYTHON_INTERMEDIATE_MODULE_SIX_LESSONS) lines.push("    " + lessonRust(lesson, 6, PYTHON_INTERMEDIATE_COURSE_SLUG) + ",");
lines.push("];");
lines.push("");

for (const [prefix, slug, modules] of ADDITIONAL_COURSES) {
  lines.push("pub const " + prefix + "_COURSE_SLUG: &str = \"" + slug + "\";");
  lines.push("");
  for (const [index, lessons] of modules.entries()) {
    const word = ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX"][index];
    lines.push("pub const " + prefix + "_MODULE_" + word + "_LESSONS: &[GuidedLesson] = &[");
    for (const lesson of lessons) lines.push("    " + lessonRust(lesson, index + 1, slug) + ",");
    lines.push("];");
    lines.push("");
  }
}
lines.push("pub fn lesson_by_sort_order(sort_order: u32) -> Option<&'static GuidedLesson> {");
lines.push("    PYTHON_MODULE_ONE_LESSONS.iter().find(|l| l.sort_order == sort_order)");
lines.push("}");
lines.push("");
lines.push("pub fn lesson_by_module(module_sort_order: u32, sort_order: u32) -> Option<&'static GuidedLesson> {");
lines.push("    match module_sort_order {");
lines.push("        1 => PYTHON_MODULE_ONE_LESSONS.iter().find(|l| l.sort_order == sort_order),");
lines.push("        2 => PYTHON_MODULE_TWO_LESSONS.iter().find(|l| l.sort_order == sort_order),");
lines.push("        3 => PYTHON_MODULE_THREE_LESSONS.iter().find(|l| l.sort_order == sort_order),");
lines.push("        _ => None,");
lines.push("    }");
lines.push("}");
lines.push("");
lines.push("/// Course-aware guided curriculum lookup. Each course owns its own");
lines.push("/// module and lesson numbers, so callers must always pass the course slug.");
lines.push("pub fn lesson_by_course_module(course_slug: &str, module_sort_order: u32, sort_order: u32) -> Option<&'static GuidedLesson> {");
lines.push("    match course_slug {");
lines.push("        PYTHON_GUIDED_COURSE_SLUG => lesson_by_module(module_sort_order, sort_order),");
lines.push("        PYTHON_INTERMEDIATE_COURSE_SLUG => match module_sort_order {");
lines.push("            1 => PYTHON_INTERMEDIATE_MODULE_ONE_LESSONS");
lines.push("                .iter()");
lines.push("                .find(|l| l.sort_order == sort_order),");
lines.push("            6 => PYTHON_INTERMEDIATE_MODULE_SIX_LESSONS");
lines.push("                .iter()");
lines.push("                .find(|l| l.sort_order == sort_order),");
lines.push("            5 => PYTHON_INTERMEDIATE_MODULE_FIVE_LESSONS");
lines.push("                .iter()");
lines.push("                .find(|l| l.sort_order == sort_order),");
lines.push("            4 => PYTHON_INTERMEDIATE_MODULE_FOUR_LESSONS");
lines.push("                .iter()");
lines.push("                .find(|l| l.sort_order == sort_order),");
lines.push("            3 => PYTHON_INTERMEDIATE_MODULE_THREE_LESSONS");
lines.push("                .iter()");
lines.push("                .find(|l| l.sort_order == sort_order),");
lines.push("            2 => PYTHON_INTERMEDIATE_MODULE_TWO_LESSONS");
lines.push("                .iter()");
lines.push("                .find(|l| l.sort_order == sort_order),");
lines.push("            _ => None,");
lines.push("        },");
for (const [prefix, slug, modules] of ADDITIONAL_COURSES) {
  lines.push("        " + prefix + "_COURSE_SLUG => match module_sort_order {");
  for (const [index] of modules.entries()) {
    const word = ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX"][index];
    lines.push("            " + (index + 1) + " => " + prefix + "_MODULE_" + word + "_LESSONS");
    lines.push("                .iter()");
    lines.push("                .find(|l| l.sort_order == sort_order),");
  }
  lines.push("            _ => None,");
  lines.push("        },");
}
lines.push("        _ => None,");
lines.push("    }");
lines.push("}");
lines.push("");


const output = lines.join("\n") + "\n";
if (process.argv[2]) {
  writeFileSync(process.argv[2], output);
  console.error("wrote " + process.argv[2] + " (" + output.length + " bytes, " + allSteps.length + " steps)");
} else {
  process.stdout.write(output);
}