import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  FINAL_PROJECT_BRIEF,
  MODULE_OUTCOMES,
  PYTHON_MODULE_ONE_LESSONS,
  PYTHON_PROJECT_LESSON_SORT_ORDER,
  lessonToMarkdown
} from "../static/assets/python-curriculum/index.mjs";
import {
  validateChoice,
  validateCode,
  validateText
} from "../static/assets/python-curriculum/validation.mjs";

const EXPECTED_TITLES = [
  "Understanding Programming and Algorithms",
  "Introduction to Python and Its Applications",
  "Installing and Running Python",
  "Print, Comments and Clean Output",
  "Variables, Values and Comparisons",
  "Indentation, Decisions and Errors",
  "Putting It All Together"
];

test("Module 1 keeps seven strong lessons in their required order", () => {
  assert.equal(PYTHON_MODULE_ONE_LESSONS.length, 7);
  assert.equal(MODULE_OUTCOMES.length >= 6, true);
  PYTHON_MODULE_ONE_LESSONS.forEach((lesson, index) => {
    assert.equal(lesson.sortOrder, index + 1);
    assert.equal(lesson.title, EXPECTED_TITLES[index]);
    assert.equal(lesson.minutes > 0, true);
    assert.equal(lesson.objectives.length >= 3, true);
    assert.equal(lesson.commonMistakes.length >= 3, true);
    assert.equal(lesson.summary.length >= 3, true);
  });
});

test("every lesson teaches objectives, practice, debugging, and review", () => {
  for (const lesson of PYTHON_MODULE_ONE_LESSONS) {
    const ids = lesson.steps.map((step) => step.id);
    assert.equal(new Set(ids).size, ids.length, `Lesson ${lesson.sortOrder} has duplicate step ids`);
    assert.equal(lesson.steps.some((step) => step.kind === "read"), true, `Lesson ${lesson.sortOrder} has no reading step`);
    assert.equal(lesson.steps.some((step) => step.kind === "summary"), true, `Lesson ${lesson.sortOrder} has no summary step`);
    assert.equal(
      lesson.steps.some((step) => step.kind === "debug" || /^debug(?:-|$)/.test(step.id)),
      true,
      `Lesson ${lesson.sortOrder} has no debugging activity`
    );
    assert.equal(
      lesson.steps.some((step) => /predict/.test(step.id)),
      true,
      `Lesson ${lesson.sortOrder} has no prediction challenge`
    );
    assert.equal(
      lesson.steps.some(
        (step) =>
          step.kind === "code" ||
          step.kind === "text" ||
          (step.kind === "choice" && /guided|practice|independent/.test(step.id))
      ),
      true,
      `Lesson ${lesson.sortOrder} has no hands-on activity`
    );
    assert.equal(
      lesson.steps.some((step) => step.kind === "choice"),
      true,
      `Lesson ${lesson.sortOrder} has no knowledge check`
    );
  }
});

test("lesson prose is original student-ready content without placeholders", () => {
  for (const lesson of PYTHON_MODULE_ONE_LESSONS) {
    assert.match(lesson.title, /\S/);
    const markdown = lessonToMarkdown(lesson);
    assert.doesNotMatch(markdown, /\b(?:TODO|TBD|Lorem ipsum|placeholder text)\b/i);
    assert.doesNotMatch(markdown, /\[(?:insert|add|your text)\]/i);
    assert.doesNotMatch(markdown, /Ananya/);
    for (const objective of lesson.objectives) {
      assert.equal(objective.trim().length >= 20, true, `Lesson ${lesson.sortOrder} has a thin objective`);
    }
    for (const step of lesson.steps) {
      assert.equal(step.title.trim().length > 3, true, `Lesson ${lesson.sortOrder}/${step.id} has no clear title`);
      if (step.kind === "read" || step.kind === "summary") {
        assert.equal((step.body || "").trim().length >= 80, true, `Lesson ${lesson.sortOrder}/${step.id} has a thin explanation`);
      }
      if (step.kind === "choice") {
        assert.equal(step.options.length >= 2, true);
        assert.equal(step.options.some((option) => option.value === step.correct), true);
        assert.equal(step.explanation.trim().length >= 20, true);
        for (const option of step.options) {
          assert.equal(option.feedback.trim().length >= 10, true, `Lesson ${lesson.sortOrder}/${step.id} option lacks feedback`);
        }
      }
      if (step.kind === "text" || step.kind === "code" || step.kind === "debug") {
        assert.equal(step.explanation.trim().length >= 20, true);
        assert.equal(step.hints.length >= 2, true, `Lesson ${lesson.sortOrder}/${step.id} needs progressive hints`);
        assert.equal(Boolean(step.solution), true, `Lesson ${lesson.sortOrder}/${step.id} needs a hidden solution`);
      }
    }
  }
});

test("choice activities pass only for the correct answer", () => {
  for (const lesson of PYTHON_MODULE_ONE_LESSONS) {
    for (const step of lesson.steps.filter((entry) => entry.kind === "choice")) {
      assert.equal(validateChoice(step, step.correct).passed, true, `Lesson ${lesson.sortOrder}/${step.id} rejects its answer`);
      for (const option of step.options.filter((entry) => entry.value !== step.correct)) {
        assert.equal(validateChoice(step, option.value).passed, false, `Lesson ${lesson.sortOrder}/${step.id} accepts a wrong answer`);
      }
      assert.equal(validateChoice(step, "").passed, false);
    }
  }
});

test("written solutions satisfy their own validators", () => {
  for (const lesson of PYTHON_MODULE_ONE_LESSONS) {
    for (const step of lesson.steps.filter((entry) => entry.kind === "text")) {
      const result = validateText(step, step.solution.answer);
      assert.equal(result.passed, true, `Lesson ${lesson.sortOrder}/${step.id}: ${result.feedback}`);
      assert.equal(validateText(step, "definitely not a valid answer").passed, false);
    }
  }
});

test("code and debug solutions satisfy their own checkers", () => {
  for (const lesson of PYTHON_MODULE_ONE_LESSONS) {
    for (const step of lesson.steps.filter((entry) => entry.kind === "code" || entry.kind === "debug")) {
      assert.equal(Boolean(step.check), true, `Lesson ${lesson.sortOrder}/${step.id} has no checker`);
      const sampleOutput = step.expectedOutput ?? step.check.exampleOutput;
      assert.notEqual(sampleOutput, undefined, `Lesson ${lesson.sortOrder}/${step.id} has no sample output`);
      const pass = validateCode(step, {
        source: step.solution.code,
        output: sampleOutput
      });
      assert.equal(pass.passed, true, `Lesson ${lesson.sortOrder}/${step.id}: ${pass.feedback}`);
      const wrong = validateCode(step, { source: 'print("nope")', output: "nope" });
      assert.equal(wrong.passed, false, `Lesson ${lesson.sortOrder}/${step.id} accepts wrong work`);
    }
  }
});

test("the final project stays separate and has no copyable complete solution", () => {
  assert.equal(FINAL_PROJECT_BRIEF.requirements.length >= 8, true);
  assert.equal(FINAL_PROJECT_BRIEF.milestones.length >= 6, true);
  assert.equal(FINAL_PROJECT_BRIEF.selfReview.length >= 4, true);
  assert.equal(FINAL_PROJECT_BRIEF.sampleOutput.includes("MY INTRODUCTION"), true);
  assert.match(FINAL_PROJECT_BRIEF.noSolutionNote, /No complete solution/i);

  // The project belongs to its own host row (sort order 10), never to a
  // normal lesson. Attaching it to lesson 7 would make it an eighth lesson.
  assert.equal(PYTHON_PROJECT_LESSON_SORT_ORDER, 10);
  for (const lesson of PYTHON_MODULE_ONE_LESSONS) {
    const markdown = lessonToMarkdown(lesson);
    assert.doesNotMatch(
      markdown,
      /# Final Project -- Personal Introduction Generator/,
      `Lesson ${lesson.sortOrder} must not host the final project`
    );
  }
  const projectHostMarkdown = lessonToMarkdown({
    ...PYTHON_MODULE_ONE_LESSONS[0],
    sortOrder: PYTHON_PROJECT_LESSON_SORT_ORDER
  });
  assert.equal((projectHostMarkdown.match(/# Final Project -- Personal Introduction Generator/g) || []).length, 1);
  assert.match(projectHostMarkdown, /## Requirements/);
  assert.match(projectHostMarkdown, /## Sample output/);
  assert.match(projectHostMarkdown, /## Self-review checklist -- not automatically graded/);
  assert.doesNotMatch(projectHostMarkdown, /Assessment rubric|Grading rubric|Complete sample solution/);

  const curriculum = readFileSync(
    new URL("../../supabase/content/python_beginner_module_1.sql", import.meta.url),
    "utf8"
  );
  assert.doesNotMatch(curriculum, /Complete sample solution/);
  assert.match(curriculum, /# Final Project -- Personal Introduction Generator/);
  assert.match(curriculum, /## Self-review checklist -- not automatically graded/);
  assert.doesNotMatch(curriculum, /Assessment rubric|Grading rubric/);
  assert.match(curriculum, /is_published = false/);
  assert.doesNotMatch(curriculum, /(?:^|\n)\s*(?:CREATE|ALTER|DROP|GRANT|REVOKE)\b/i);
  assert.doesNotMatch(curriculum, /service_role/i);
});
function normalizeLabel(label) {
  return String(label).trim().replace(/[ \t]+/g, " ");
}

test("every MCQ has four valid options, one correct answer, and specific feedback", () => {
  const prompts = new Set();
  const optionSets = new Set();
  let reviewed = 0;
  for (const lesson of PYTHON_MODULE_ONE_LESSONS) {
    for (const step of lesson.steps.filter((entry) => entry.kind === "choice")) {
      reviewed += 1;
      const where = `Lesson ${lesson.sortOrder}/${step.id}`;
      assert.equal(step.options.length, 4, `${where} must have four options`);
      assert.equal(step.prompt.trim().length >= 20, true, `${where} prompt is too thin`);
      const values = step.options.map((option) => option.value);
      assert.equal(new Set(values).size, values.length, `${where} has duplicate option values`);
      const labels = step.options.map((option) => normalizeLabel(option.label));
      assert.equal(new Set(labels).size, labels.length, `${where} has duplicate option text`);
      assert.equal(
        step.options.filter((option) => option.value === step.correct).length,
        1,
        `${where} must have exactly one correct option`
      );
      assert.equal(step.explanation.trim().length >= 30, true, `${where} explanation is too thin`);
      for (const option of step.options) {
        assert.equal(option.label.trim().length >= 1, true, `${where} has an empty option`);
        assert.equal(
          option.feedback.trim().length >= 20,
          true,
          `${where} option ${option.value} lacks specific feedback`
        );
      }
      const promptKey = step.prompt.trim().toLowerCase().replace(/\s+/g, " ");
      assert.equal(prompts.has(promptKey), false, `${where} duplicates another question prompt`);
      prompts.add(promptKey);
      const setKey = [...labels].sort().join("|");
      assert.equal(optionSets.has(setKey), false, `${where} repeats another question's option set`);
      optionSets.add(setKey);
    }
  }
  assert.equal(reviewed, 31, "expected 31 audited MCQs across Module 1");
});

test("the language-choice task accepts any well-reasoned choice, not only Python", () => {
  const step = PYTHON_MODULE_ONE_LESSONS
    .flatMap((lesson) => lesson.steps)
    .find((entry) => entry.id === "independent-language");
  assert.notEqual(step, undefined, "the language-choice activity must survive consolidation");
  const accepted = [
    "I would choose Java because its CSV and chart libraries are mature and its tooling is strong for large projects. A trade-off is that Java needs more boilerplate than Python.",
    "I would choose C because it gives direct performance control for very large files and has no runtime overhead. A trade-off is that CSV parsing and chart code take more work to write safely.",
    "I would choose JavaScript because it runs in the browser for interactive charts and has a large ecosystem of chart packages. A trade-off is that heavy data processing can be slower and less controlled."
  ];
  for (const answer of accepted) {
    assert.equal(validateText(step, answer).passed, true, `rejected valid answer: ${answer.slice(0, 40)}`);
  }
  assert.equal(
    validateText(step, "I would choose Java because it is commonly taught in colleges everywhere around the world today.").passed,
    false,
    "accepted an answer without two task-specific reasons"
  );
  assert.equal(
    validateText(step, "I would choose Python because its pandas library handles CSV files and its charts are easy to build.").passed,
    false,
    "accepted an answer with no trade-off"
  );
});

test("the setup lesson accepts Windows, macOS, and Linux command forms", () => {
  const allSteps = PYTHON_MODULE_ONE_LESSONS.flatMap((lesson) => lesson.steps);
  const version = allSteps.find((entry) => entry.id === "guided-version");
  const run = allSteps.find((entry) => entry.id === "guided-run");
  assert.notEqual(version, undefined);
  assert.notEqual(run, undefined);
  for (const answer of ["python --version", "py --version", "python3 --version"]) {
    assert.equal(validateText(version, answer).passed, true, `rejected ${answer}`);
  }
  for (const answer of ["py hello.py", "python hello.py", "python3 hello.py"]) {
    assert.equal(validateText(run, answer).passed, true, `rejected ${answer}`);
  }
  assert.equal(validateText(version, "python -v").passed, false);
  assert.equal(validateText(run, "hello.py").passed, false);
});

test("the comments lesson requires an original meaningful comment", () => {
  const lesson = PYTHON_MODULE_ONE_LESSONS.find((entry) =>
    entry.steps.some((step) => step.id === "debug-comment")
  );
  assert.notEqual(lesson, undefined);
  const guided = lesson.steps.find((entry) => entry.id === "guided");
  const independent = lesson.steps.find((entry) => entry.id === "independent");
  assert.notEqual(guided, undefined);
  assert.notEqual(independent, undefined);
  const noComment = validateCode(guided, {
    source: 'print("Welcome to Python!")',
    output: "Welcome to Python!"
  });
  assert.equal(noComment.passed, false, "accepted exact output with no comment at all");
  const trivialComment = validateCode(guided, {
    source: '# hi\nprint("Welcome to Python!")',
    output: "Welcome to Python!"
  });
  assert.equal(trivialComment.passed, false, "accepted a one-word comment as meaningful");
  const meaningfulComment = validateCode(guided, {
    source: '# Greet the learner at the start\nprint("Welcome to Python!")',
    output: "Welcome to Python!"
  });
  assert.equal(meaningfulComment.passed, true, "rejected a meaningful purpose comment written by the student");
  const thinIndependent = validateCode(independent, {
    source: '# one\n# two\nprint("MY PROFILE")\nprint("Name: Ravi")\nprint("Goal: Learn Python")',
    output: "MY PROFILE\nName: Ravi\nGoal: Learn Python"
  });
  assert.equal(thinIndependent.passed, false, "accepted two one-word comments as meaningful");
});

test("Lessons 2 and 7 exercises are distinct and no longer repeat Hello World", () => {
  const lessonTwo = PYTHON_MODULE_ONE_LESSONS[1];
  const lessonSeven = PYTHON_MODULE_ONE_LESSONS[6];
  assert.match(lessonSeven.objectives.join(" "), /combine|practice/i);
  const exerciseText = (lesson) => lesson.steps
    .filter((step) => step.kind === "code" || step.kind === "debug")
    .map((step) => `${step.expectedOutput ?? ""} ${step.solution?.code ?? ""}`)
    .join("\n");
  assert.doesNotMatch(exerciseText(lessonTwo), /Hello, World!/);
  assert.doesNotMatch(exerciseText(lessonSeven), /Hello, World!/);
  assert.notEqual(
    lessonTwo.steps.find((step) => step.kind === "code").expectedOutput,
    lessonSeven.steps.find((step) => step.kind === "code").expectedOutput
  );
});

test("Python applications are practised with scenarios rather than copy-typing", () => {
  const step = PYTHON_MODULE_ONE_LESSONS
    .flatMap((lesson) => lesson.steps)
    .find((entry) => entry.id === "applications-scenario");
  assert.notEqual(step, undefined);
  assert.equal(step.kind, "choice");
  assert.match(step.prompt, /attendance/i);
  assert.equal(validateChoice(step, step.correct).passed, true);
  for (const option of step.options.filter((entry) => entry.value !== step.correct)) {
    assert.equal(validateChoice(step, option.value).passed, false);
  }
});

test("variables, Booleans and conditions are taught before they are used", () => {
  const variablesLesson = PYTHON_MODULE_ONE_LESSONS.find((lesson) =>
    lesson.steps.some((step) => step.id === "variables")
  );
  const indentationLesson = PYTHON_MODULE_ONE_LESSONS.find((lesson) =>
    lesson.steps.some((step) => step.id === "indentation")
  );
  assert.notEqual(variablesLesson, undefined);
  assert.notEqual(indentationLesson, undefined);
  assert.equal(variablesLesson.sortOrder < indentationLesson.sortOrder, true);
  const variables = variablesLesson.steps.find((step) => step.id === "variables");
  const booleans = variablesLesson.steps.find((step) => step.id === "booleans");
  const indentation = indentationLesson.steps.find((step) => step.id === "indentation");
  assert.match(variables.body, /assignment/i);
  assert.match(booleans.body, /True/);
  assert.match(booleans.body, />=/);
  assert.match(booleans.body, /condition/i);
  assert.match(indentation.body, /condition/i);
  assert.match(indentation.body, /False/);
  const guidedIndex = indentationLesson.steps.findIndex((step) => step.id === "guided");
  assert.equal(indentationLesson.steps.indexOf(indentation) < guidedIndex, true);
});