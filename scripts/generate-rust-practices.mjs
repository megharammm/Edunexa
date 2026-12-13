// Generates Rust Practice match arms from the Python Module 1 curriculum.
// Run: node scripts/generate-rust-practices.mjs > arms.txt, then splice into python_practice() in app.rs between the match arms markers.
// Selection: one capstone interactive step per lesson (the Rust UI shows a single practice per lesson).
import { writeFileSync } from "node:fs";
import { PYTHON_MODULE_ONE_LESSONS } from "../frontend/static/assets/python-curriculum/index.mjs";

const outLines = [];

const SELECTION = { 1: "review", 2: "independent", 3: "review", 4: "review", 5: "guided-version", 6: "guided-extension", 7: "independent", 8: "independent", 9: "independent", 10: "guided" };
const SOURCE_REQUIRES = {
  "8:independent": ['end=" "', 'sep=", "'],
  "10:guided": ["score=80", "if score >= 50:"],
};
const KINDS = { choice: "PracticeKind::Choice", text: "PracticeKind::Text", code: "PracticeKind::Code" };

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

for (const lesson of PYTHON_MODULE_ONE_LESSONS) {
  const stepId = SELECTION[lesson.sortOrder];
  const step = lesson.steps.find((s) => s.id === stepId);
  if (!step) throw new Error("Lesson " + lesson.sortOrder + " has no step " + stepId);
  if (!KINDS[step.kind]) throw new Error("Lesson " + lesson.sortOrder + " step " + stepId + " kind " + step.kind + " not convertible");
  const options = (step.options || []).map((o) =>
    "PracticeOption { value: " + rustStr(o.value) + ", label: " + rustStr(o.label) + ", feedback: " + rustStr(o.feedback || "") + " }"
  );
  const accepted = (step.accepted || []).map(rustStr);
  const requires = SOURCE_REQUIRES[lesson.sortOrder + ":" + stepId] || [];
  const hint = Array.isArray(step.hints) ? (step.hints[0] || "") : "";
  const failure = step.kind === "code" ? (step.check?.failure || "") : (step.wrongFeedback || "");
  const parts = [
    "Practice { id: " + rustStr("l" + lesson.sortOrder + "-" + step.id),
    "lesson_order: " + lesson.sortOrder,
    "title: " + rustStr(step.title || ""),
    "kind: " + KINDS[step.kind],
    "prompt: " + rustStr(step.prompt || ""),
    "options: &[" + options.join(", ") + "]",
    "answer: " + rustStr(step.correct || ""),
    "accepted: &[" + accepted.join(", ") + "]",
    "hint: " + rustStr(hint),
    "explanation: " + rustStr(step.explanation || ""),
    "starter_code: " + rustStr(step.starterCode || ""),
    "failure: " + rustStr(failure),
    "expected_output: " + rustStr(step.check?.exactOutput || ""),
    "min_print_calls: " + String(step.check?.minPrintCalls || 0),
    "min_comments: " + String(step.check?.minComments || 0),
    "min_output_lines: " + String(step.check?.minOutputLines || 0),
    "source_requires: &[" + requires.map(rustStr).join(", ") + "]",
  ];
  outLines.push("        " + lesson.sortOrder + " => " + parts.join(", ") + " },");
}

const output = outLines.join("\n") + "\n";
if (process.argv[2]) {
  writeFileSync(process.argv[2], output);
} else {
  process.stdout.write(output);
}
