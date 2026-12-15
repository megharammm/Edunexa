import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  FINAL_PROJECT_BRIEF,
  MODULE_OUTCOMES,
  PYTHON_MODULE_ONE_LESSONS,
  PYTHON_MODULE_THREE_LESSONS,
  PYTHON_MODULE_TWO_LESSONS,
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
  assert.equal(reviewed, 32, "expected 32 audited MCQs across Module 1");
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


test("module 2 and 3 prerequisites resolve after the Module 1 redesign", () => {
  const modules = new Map([
    [1, PYTHON_MODULE_ONE_LESSONS],
    [2, PYTHON_MODULE_TWO_LESSONS],
    [3, PYTHON_MODULE_THREE_LESSONS]
  ]);
  for (const lesson of [...PYTHON_MODULE_TWO_LESSONS, ...PYTHON_MODULE_THREE_LESSONS]) {
    const where = `Module ${lesson.moduleSortOrder} Lesson ${lesson.sortOrder}`;
    for (const line of lesson.prerequisites || []) {
      assert.equal(
        /Module 1 Lessons? (?:8|9|10)\b/.test(line),
        false,
        `${where} still points at a removed Module 1 lesson: ${line}`
      );
      for (const match of line.matchAll(/Module (\d+) Lessons? (\d+)(?: (?:and|to) (\d+))?/g)) {
        const targetModule = Number(match[1]);
        const first = Number(match[2]);
        const last = match[3] === undefined ? first : Number(match[3]);
        const lessons = modules.get(targetModule);
        assert.notEqual(lessons, undefined, `${where} references an unknown module: ${line}`);
        for (let order = Math.min(first, last); order <= Math.max(first, last); order += 1) {
          assert.notEqual(
            lessons.find((entry) => entry.sortOrder === order),
            undefined,
            `${where} references Module ${targetModule} Lesson ${order}, which does not exist`
          );
        }
      }
    }
  }
  const firstLesson = PYTHON_MODULE_TWO_LESSONS.find((lesson) => lesson.sortOrder === 1);
  const prereqs = firstLesson.prerequisites.join(" ");
  assert.match(prereqs, /Module 1 Lesson 4/, "print() now lives in Module 1 Lesson 4");
  assert.match(prereqs, /Module 1 Lessons 5 and 6/, "variables and indentation now live in Lessons 5 and 6");
});

test("the setup lesson runs a first program before installing Python", () => {
  const lesson = PYTHON_MODULE_ONE_LESSONS.find((entry) => entry.sortOrder === 3);
  const ids = lesson.steps.map((step) => step.id);
  const firstProgram = ids.indexOf("guided");
  const installation = ids.indexOf("what-install");
  assert.notEqual(firstProgram, -1, "the setup lesson lost its first-program activity");
  assert.notEqual(installation, -1, "the setup lesson lost its installation explanation");
  assert.equal(
    firstProgram < installation,
    true,
    `the first program must come before installation, got ${ids.join(" -> ")}`
  );
});

test("every Module 1 hands-on step offers three confusion-recovery actions", () => {
  const handsOn = PYTHON_MODULE_ONE_LESSONS.flatMap((lesson) =>
    lesson.steps.filter((step) => step.kind === "code" || step.kind === "debug")
  );
  assert.equal(handsOn.length >= 10, true, "expected at least ten hands-on Module 1 steps");
  for (const step of handsOn) {
    assert.equal(typeof step.support, "object", `${step.id} has no support content`);
    for (const key of ["simpler", "example", "steps"]) {
      const value = step.support?.[key] || "";
      assert.equal(value.trim().length >= 20, true, `${step.id} support.${key} is too thin`);
    }
  }
});


test("loop and dictionary debug steps in later modules offer confusion recovery", () => {
  const wanted = ["debug-range", "debug-indent-loop", "debug-keyerror"];
  const steps = [...PYTHON_MODULE_TWO_LESSONS, ...PYTHON_MODULE_THREE_LESSONS]
    .flatMap((lesson) => lesson.steps)
    .filter((step) => wanted.includes(step.id));
  assert.equal(steps.length, wanted.length, "expected one debug step per concept");
  for (const step of steps) {
    for (const key of ["simpler", "example", "steps"]) {
      assert.equal(
        (step.support?.[key] || "").trim().length >= 20,
        true,
        `${step.id} support.${key} is too thin`
      );
    }
  }
});

test("curriculum keeps exactly 237 steps across 20 lessons", () => {
  const all = [...PYTHON_MODULE_ONE_LESSONS, ...PYTHON_MODULE_TWO_LESSONS, ...PYTHON_MODULE_THREE_LESSONS];
  assert.equal(all.length, 20);
  assert.equal(all.reduce((sum, lesson) => sum + lesson.steps.length, 0), 237);
});

test("modulo is taught before Module 2 Lesson 4 uses it", () => {
  const lesson4 = PYTHON_MODULE_TWO_LESSONS.find((lesson) => lesson.sortOrder === 4);
  assert.match(lesson4.objectives.join(" "), /% remainder/);
  const whileSyntax = lesson4.steps.find((step) => step.id === "while-syntax");
  const breakContinue = lesson4.steps.find((step) => step.id === "break-continue");
  assert.match(whileSyntax.body, /7 % 2/, "remainder examples must be taught in while-syntax");
  assert.match(whileSyntax.body, /10 % 3/);
  assert.match(breakContinue.body, /n % 2 == 1/, "break-continue reminder must restate the even/odd test");
  const taughtAt = whileSyntax.body.indexOf("remainder");
  const usedAt = breakContinue.body.indexOf("n % 2 == 1");
  assert.equal(taughtAt > -1 && usedAt > -1, true);
  assert.equal(lesson4.steps.indexOf(whileSyntax) < lesson4.steps.indexOf(breakContinue), true);
});

test("sep is taught before the print prediction that depends on it", () => {
  const lesson2 = PYTHON_MODULE_ONE_LESSONS.find((lesson) => lesson.sortOrder === 2);
  const predict = lesson2.steps.find((step) => step.id === "predict");
  assert.match(predict.body || "", /sep=' '/, "default separator must be taught before predicting");
  assert.match(predict.body || "", /sep='-'/, "a separator example must precede the question");
  assert.match(predict.prompt, /print\("is", "fun"\)/, "the original prediction question must be preserved");
  assert.equal(predict.correct, "two-lines", "the original answer must be preserved");
});

test("prediction prompts with programs are real multi-line Python, not flattened one-liners", () => {
  const all = [...PYTHON_MODULE_ONE_LESSONS, ...PYTHON_MODULE_TWO_LESSONS, ...PYTHON_MODULE_THREE_LESSONS];
  const flattened = [];
  for (const lesson of all) {
    for (const step of lesson.steps) {
      if (step.kind !== "choice" || !step.prompt) continue;
      if (/;\s+(for|while|if|print|total|count)\b/.test(step.prompt)) flattened.push(lesson.title + "/" + step.id);
    }
  }
  assert.deepEqual(flattened, []);
  const samples = [
    ["predict-sum", "for value in range(1, 5):\n    total += value"],
    ["predict-break", "while n < 10:\n    if n == 3:\n        break"],
    ["predict-scope", "def reset(marks):\n    marks = 0"],
    ["predict-dict", "record[\"score\"] = 90"],
    ["predict-average", "for value in values:\n    total += value"],
    ["predict-nested-update", "profile[\"scores\"].append(80)"],
    ["check-error-type", "print(data[\"a\"][2])"],
    ["predict-bug", "for n in [1, 2, 3]:\n    total = n"],
  ];
  const byId = new Map(all.flatMap((lesson) => lesson.steps.map((step) => [step.id, step])));
  for (const [id, fragment] of samples) {
    assert.match(byId.get(id).prompt, new RegExp(fragment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), id + " must show indented multi-line code");
  }
  const m2Assessment = PYTHON_MODULE_TWO_LESSONS.find((lesson) => lesson.sortOrder === 5).steps.find((step) => step.id === "predict-assessment");
  assert.match(m2Assessment.prompt, /for n in range\(1, 8\):\n    if n % 2 == 0:/);
  const m3Assessment = PYTHON_MODULE_THREE_LESSONS.find((lesson) => lesson.sortOrder === 8).steps.find((step) => step.id === "predict-assessment");
  assert.match(m3Assessment.prompt, /def count_big\(values\):\n    total = 0/);
});

test("code fences carry explicit semantics in exported markdown", () => {
  const allowed = new Set(["python", "output", "example-output", "pseudocode", "shell", "terminal", "error", "diagram", "example"]);
  const all = [...PYTHON_MODULE_ONE_LESSONS, ...PYTHON_MODULE_TWO_LESSONS, ...PYTHON_MODULE_THREE_LESSONS];
  let outputFences = 0;
  for (const lesson of all) {
    const markdown = lessonToMarkdown(lesson);
    assert.doesNotMatch(markdown, /```text\b/, lesson.title + " still hides a fence behind the generic text label");
    for (const match of markdown.matchAll(/```([a-z][a-z-]*)\n/g)) {
      assert.equal(allowed.has(match[1]), true, lesson.title + " uses unknown fence language " + match[1]);
      if (match[1] === "output") outputFences += 1;
    }
  }
  assert.equal(outputFences > 0, true, "expected-output fences must exist under the output label");
});

test("assessments describe themselves as practice and projects as already available", () => {
  const m2 = PYTHON_MODULE_TWO_LESSONS.find((lesson) => lesson.sortOrder === 5);
  const m2Brief = m2.steps.find((step) => step.id === "assessment-brief");
  assert.match(m2Brief.body, /practice assessment, not a graded exam/);
  assert.match(m2Brief.body, /already available in the course outline/);
  assert.doesNotMatch(m2Brief.body, /project opens in the course outline/);
  const m3 = PYTHON_MODULE_THREE_LESSONS.find((lesson) => lesson.sortOrder === 8);
  const m3Brief = m3.steps.find((step) => step.id === "assessment-brief");
  assert.match(m3Brief.body, /practice assessment, not a graded exam/);
  assert.match(m3Brief.body, /already includes the \*\*Study Progress Tracker\*\* capstone/);
  assert.doesNotMatch(m3Brief.body, /Immediately after this assessment, the course outline opens/);
});

test("JS mirror validators prefix correct feedback and explain output limits", () => {
  const choiceResult = validateChoice({ correct: "a", explanation: "The loop adds every value.", options: [] }, "a");
  assert.match(choiceResult.feedback, /^Correct\./);
  const lesson2 = PYTHON_MODULE_ONE_LESSONS.find((lesson) => lesson.sortOrder === 2);
  const predict = lesson2.steps.find((step) => step.id === "predict");
  assert.match(validateChoice(predict, predict.correct).feedback, /^Correct\./);
});