import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  PROJECT_STEPS,
  createProjectProgress,
  getPythonProjectLesson,
  getPythonPractice,
  isProjectComplete,
  isPythonProjectLesson,
  loadProjectProgress,
  projectCompletedInStorage,
  projectStorageKey,
  saveProjectProgress,
  stripEmbeddedPythonProject,
  validatePractice,
  validateProjectStep
} from "../static/assets/python-learning.mjs";

class MemoryStorage {
  values = new Map();

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, value);
  }
}

test("project checks reject missing output and Python errors", () => {
  assert.equal(validateProjectStep(0, 'print("Other")', "Other").passed, false);
  assert.equal(validateProjectStep(0, "", "", "SyntaxError: invalid syntax").passed, false);
  assert.match(validateProjectStep(0, 'print("MY INTRODUCTION")', "MY INTRODUCTION").feedback, /Step 1 passed/);
});

test("project checks enforce each cumulative requirement", () => {
  const source = [
    "# Explain the program",
    "# Group the profile details",
    'print("====================")',
    'print("MY INTRODUCTION")',
    'print("--------------------")',
    'print("Name: A Student")',
    'print("Course: Python")',
    'print("College: EduNexa")',
    'print("My Goal: Build useful programs")',
    'print("Favourite subject: Science")',
    'print("Languages I want to learn:")',
    'print("Python", "Java", "C", sep=", ")',
    'print("You can learn this too!")'
  ].join("\n");
  const output = [
    "====================",
    "MY INTRODUCTION",
    "--------------------",
    "Name: A Student",
    "Course: Python",
    "College: EduNexa",
    "My Goal: Build useful programs",
    "Favourite subject: Science",
    "Languages I want to learn:",
    "Python, Java, C",
    "You can learn this too!"
  ].join("\n");

  for (let stepIndex = 0; stepIndex < PROJECT_STEPS.length; stepIndex += 1) {
    assert.equal(validateProjectStep(stepIndex, source, output).passed, true, `step ${stepIndex + 1}`);
  }
  assert.match(
    validateProjectStep(4, source, output.replace("Python, Java, C", "Python Java C")).feedback,
    /at least three languages/
  );
  assert.match(
    validateProjectStep(4, source.replace('sep=", "', 'end=""'), output).feedback,
    /sep=/
  );
  assert.match(
    validateProjectStep(
      4,
      source.replace(
        'print("Python", "Java", "C", sep=", ")',
        'print("Python, Java, C")\nprint("A", "B", sep=", ")'
      ),
      output
    ).feedback,
    /sep=/
  );
  assert.match(
    validateProjectStep(4, source, output.replace("Python, Java, C", "Python,,")).feedback,
    /at least three languages/
  );
  assert.match(
    validateProjectStep(6, source, output.replace("Name: A Student", "Missing")).feedback,
    /Name:, Course:, and College:/
  );
});

test("project step five ignores comma-heavy earlier lines", () => {
  const source = [
    "# Explain the program",
    "# Group the profile details",
    'print("====================")',
    'print("MY INTRODUCTION")',
    'print("--------------------")',
    'print("Name: A Student")',
    'print("Course: Python")',
    'print("College: Green Valley College, Main Campus, Block C")',
    'print("My Goal: Learn Python, build projects, and help others")',
    'print("Favourite subject: Science")',
    'print("Languages I want to learn:")',
    'print("Python", "Java", "C", sep=", ")',
    'print("Keep learning!")'
  ].join("\n");
  const output = [
    "====================",
    "MY INTRODUCTION",
    "--------------------",
    "Name: A Student",
    "Course: Python",
    "College: Green Valley College, Main Campus, Block C",
    "My Goal: Learn Python, build projects, and help others",
    "Favourite subject: Science",
    "Languages I want to learn:",
    "Python, Java, C",
    "Keep learning!"
  ].join("\n");

  assert.equal(validateProjectStep(4, source, output).passed, true);
  const wrongOrder = output.replace(
    "Languages I want to learn:\nPython, Java, C",
    "Languages I want to learn:\nExtra line\nPython, Java, C"
  );
  assert.equal(validateProjectStep(4, source, wrongOrder).passed, false);
});

test("project field labels are exact and beginner-friendly", () => {
  const source = 'print("MY INTRODUCTION")\nprint("Name: A")\nprint("Course: B")\nprint("College: C")';
  assert.equal(validateProjectStep(1, source, "MY INTRODUCTION\nName: A\nCourse: B\nCollege: C").passed, true);
  assert.equal(
    validateProjectStep(1, source, "MY INTRODUCTION\nname: A\nCourse: B\nCollege: C").passed,
    false
  );
  assert.equal(
    validateProjectStep(1, source, "MY INTRODUCTION\nName : A\nCourse: B\nCollege: C").passed,
    false
  );
});

test("project closing message accepts any reasonable encouraging sentence", () => {
  const source = [
    "# Comment one",
    "# Comment two",
    'print("MY INTRODUCTION")',
    'print("Name: A Student")',
    'print("Course: Python")',
    'print("College: EduNexa")',
    'print("My Goal: Build useful programs")',
    'print("Favourite subject: Science")',
    'print("Languages I want to learn:")',
    'print("Python", "Java", "C", sep=", ")',
    'print("Great work, keep learning!")'
  ].join("\n");
  const output = [
    "MY INTRODUCTION",
    "Name: A Student",
    "Course: Python",
    "College: EduNexa",
    "My Goal: Build useful programs",
    "Favourite subject: Science",
    "Languages I want to learn:",
    "Python, Java, C",
    "Great work, keep learning!"
  ].join("\n");

  assert.equal(validateProjectStep(5, source, output).passed, true);
  assert.equal(validateProjectStep(5, source, output.replace(/!$/, "")).passed, false);
  assert.equal(
    validateProjectStep(5, source, output.replace("Great work, keep learning!", "My Goal: Learn Python.")).passed,
    false
  );
});

test("project separators must sit directly around the heading and use = or -", () => {
  const source = [
    "# Comment one",
    "# Comment two",
    'print("MY INTRODUCTION")',
    'print("Name: A Student")',
    'print("Course: Python")',
    'print("College: EduNexa")',
    'print("My Goal: Build useful programs")',
    'print("Favourite subject: Science")',
    'print("Languages I want to learn:")',
    'print("Python", "Java", "C", sep=", ")',
    'print("Keep learning!")'
  ].join("\n");
  const rest = [
    "Name: A Student",
    "Course: Python",
    "College: EduNexa",
    "My Goal: Build useful programs",
    "Favourite subject: Science",
    "Languages I want to learn:",
    "Python, Java, C",
    "Keep learning!"
  ];
  const valid = ["====================", "MY INTRODUCTION", "--------------------", ...rest].join("\n");
  assert.equal(validateProjectStep(6, source, valid).passed, true);

  const movedBottom = ["====================", "MY INTRODUCTION", ...rest, "--------------------"].join("\n");
  assert.equal(validateProjectStep(6, source, movedBottom).passed, false);

  const stars = valid.replace("--------------------", "********************");
  assert.equal(validateProjectStep(6, source, stars).passed, false);

  const tooShort = valid.replace("--------------------", "-------");
  assert.equal(validateProjectStep(6, source, tooShort).passed, false);
});

test("every project step has three progressive hints", () => {
  for (const step of PROJECT_STEPS) {
    assert.equal(step.hints.length, 3, step.title);
    assert.equal(new Set(step.hints).size, 3, step.title);
  }
});

test("project closing message must be the final line", () => {
  const source = [
    "# Comment one",
    "# Comment two",
    'print("MY INTRODUCTION")',
    'print("Name: A Student")',
    'print("Course: Python")',
    'print("College: EduNexa")',
    'print("My Goal: Build useful programs")',
    'print("Favourite subject: Science")',
    'print("Languages I want to learn:")',
    'print("Python", "Java", "C", sep=", ")',
    'print("You can learn this too!")'
  ].join("\n");
  const closingLast = [
    "MY INTRODUCTION",
    "Name: A Student",
    "Course: Python",
    "College: EduNexa",
    "My Goal: Build useful programs",
    "Favourite subject: Science",
    "Languages I want to learn:",
    "Python, Java, C",
    "You can learn this too!"
  ].join("\n");
  assert.equal(validateProjectStep(5, source, closingLast).passed, true);
  const closingMid = closingLast.replace("Name: A Student\n", "You can learn this too!\nName: A Student\n").replace(/You can learn this too!\nName: A Student\n([\s\S]*?)You can learn this too!$/, "You can learn this too!\nName: A Student\n$1");
  assert.equal(validateProjectStep(5, source, closingMid).passed, false);
  assert.match(validateProjectStep(5, source, closingMid).feedback, /final encouraging line/);
});

test("project separators must surround the heading", () => {
  const source = [
    "# Comment one",
    "# Comment two",
    'print("MY INTRODUCTION")',
    'print("Name: A Student")',
    'print("Course: Python")',
    'print("College: EduNexa")',
    'print("My Goal: Build useful programs")',
    'print("Favourite subject: Science")',
    'print("Languages I want to learn:")',
    'print("Python", "Java", "C", sep=", ")',
    'print("You can learn this too!")'
  ].join("\n");
  const rest = [
    "Name: A Student",
    "Course: Python",
    "College: EduNexa",
    "My Goal: Build useful programs",
    "Favourite subject: Science",
    "Languages I want to learn:",
    "Python, Java, C"
  ];
  const surrounded = ["====================", "MY INTRODUCTION", "--------------------", ...rest, "You can learn this too!"].join("\n");
  assert.equal(validateProjectStep(6, source, surrounded).passed, true);
  const bothAfter = ["MY INTRODUCTION", ...rest, "====================", "--------------------", "You can learn this too!"].join("\n");
  assert.equal(validateProjectStep(6, source, bothAfter).passed, false);
  assert.match(validateProjectStep(6, source, bothAfter).feedback, /separator line/);
});

test("comment practice requires the student's own comment", () => {
  const practice = getPythonPractice(9);
  const starterOnly = '# Explain what the greeting is for\nprint("Welcome to Python!")';
  assert.equal(validatePractice(practice, { source: starterOnly, output: "Welcome to Python!" }).passed, false);
  const own = '# Greet the reader\nprint("Welcome to Python!")';
  assert.equal(validatePractice(practice, { source: own, output: "Welcome to Python!" }).passed, true);
});

test("project progress is isolated by student and rejects invalid stored steps", () => {
  const storage = new MemoryStorage();
  const progress = createProjectProgress();
  progress.activeStep = 1;
  progress.completedCode = ['print("MY INTRODUCTION")'];
  progress.draft = 'print("MY INTRODUCTION")\n';
  saveProjectProgress(storage, "student-a", "lesson-10", progress);

  assert.equal(loadProjectProgress(storage, "student-a", "lesson-10").activeStep, 1);
  assert.equal(loadProjectProgress(storage, "student-b", "lesson-10").completedCode.length, 0);
  assert.notEqual(
    projectStorageKey("student-a", "lesson-10"),
    projectStorageKey("student-b", "lesson-10")
  );

  storage.setItem(projectStorageKey("student-a", "lesson-10"), JSON.stringify({
    ...progress,
    activeStep: 3
  }));
  assert.throws(() => loadProjectProgress(storage, "student-a", "lesson-10"), /invalid/);
  assert.throws(() => saveProjectProgress(storage, "student-a", "lesson-10", {
    ...progress,
    activeStep: 3
  }), /invalid/);
});

test("Module 1 practice gives immediate, requirement-specific checks", () => {
  const algorithm = getPythonPractice(1);
  assert.equal(validatePractice(algorithm, { answer: "display" }).passed, true);
  assert.equal(validatePractice(algorithm, { answer: "restart" }).passed, false);

  const codePractice = getPythonPractice(7);
  assert.equal(validatePractice(codePractice, {
    source: 'print("Hello, Python!")',
    output: "Hello, Python!\n"
  }).passed, true);
  assert.equal(validatePractice(codePractice, {
    source: 'print("Hello, Python!")',
    output: "",
    error: "NameError: name 'Print' is not defined"
  }).passed, false);
});

test("the project launch is scoped to the published Python Module 1 final-project lesson", () => {
  const course = { slug: "python-programming-basic" };
  const module = { sort_order: 1 };
  const lesson = {
    sort_order: 10,
    content: "# Final Project -- Personal Introduction Generator"
  };
  assert.equal(isPythonProjectLesson(course, module, lesson), true);
  assert.equal(isPythonProjectLesson(course, { sort_order: 2 }, lesson), false);
  assert.equal(isPythonProjectLesson({ slug: "other-course" }, module, lesson), false);
  assert.equal(isPythonProjectLesson(course, module, { ...lesson, content: "normal lesson" }), false);
});

test("student reading removes only the embedded project and its checklist entries", () => {
  const content = [
    "# Python Syntax and Indentation",
    "Keep this lesson summary.",
    "# Final Project -- Personal Introduction Generator",
    "## Objective",
    "Remove the project brief and solution.",
    "```python",
    "# Personal Introduction Generator",
    'print("complete solution")',
    "```",
    "## Complete sample solution",
    "Hidden solution content.",
    "# Module 1 -- Final Revision",
    "Keep the normal module summary.",
    "- [ ] Lesson 10 -- Python Syntax and Indentation",
    "- [ ] Personal Introduction Generator completed",
    "- [ ] Project rubric reviewed",
    "- [ ] Final code tested successfully"
  ].join("\n");
  const reading = stripEmbeddedPythonProject(content);

  assert.match(reading, /Keep this lesson summary/);
  assert.match(reading, /# Module 1 -- Final Revision/);
  assert.match(reading, /Keep the normal module summary/);
  assert.match(reading, /Lesson 10 -- Python Syntax and Indentation/);
  assert.doesNotMatch(reading, /Personal Introduction Generator|Final Project/);
  assert.doesNotMatch(reading, /complete solution|Hidden solution content|Project rubric reviewed/);
  assert.match(content, /complete solution/);
  assert.equal(stripEmbeddedPythonProject("A normal lesson."), "A normal lesson.");
});

test("the actual Lesson 10 curriculum keeps its revision and hides the embedded project brief", () => {
  const curriculum = readFileSync(
    new URL("../../supabase/content/python_beginner_module_1.sql", import.meta.url),
    "utf8"
  );
  const marker = "$edunexa_lesson_10$";
  const contentStart = curriculum.indexOf(marker);
  const contentEnd = curriculum.indexOf(marker, contentStart + marker.length);
  assert.notEqual(contentStart, -1);
  assert.notEqual(contentEnd, -1);
  const originalContent = curriculum.slice(contentStart + marker.length, contentEnd);
  const reading = stripEmbeddedPythonProject(originalContent);

  assert.match(reading, /Python Syntax and Indentation/);
  assert.match(reading, /# Module 1 -- Final Revision/);
  assert.doesNotMatch(
    reading,
    /## Guided milestones|## Assessment rubric|personal_introduction\.py|Project rubric reviewed|Final code tested successfully/
  );
  assert.match(originalContent, /# Final Project -- Personal Introduction Generator/);
  assert.match(originalContent, /## Self-review checklist -- not automatically graded/);
  assert.match(originalContent, /## Sample output/);
  assert.doesNotMatch(originalContent, /Assessment rubric|Grading rubric|Complete sample solution|Ananya/);
});

test("the separate project entry resolves to the existing Lesson 10 without adding a lesson", () => {
  const course = { slug: "python-programming-basic" };
  const lessons = Array.from({ length: 10 }, (_, index) => ({
    id: `lesson-${index + 1}`,
    sort_order: index + 1,
    content: `Lesson ${index + 1}`
  }));
  const projectLesson = {
    id: "lesson-10",
    sort_order: 10,
    content: "# Final Project -- Personal Introduction Generator"
  };
  lessons[9] = projectLesson;
  const module = { sort_order: 1, lessons };

  assert.equal(getPythonProjectLesson(course, module), projectLesson);
  assert.deepEqual(
    module.lessons.map((lesson) => lesson.sort_order),
    Array.from({ length: 10 }, (_, index) => index + 1)
  );
  assert.equal(module.lessons.length, 10);
  assert.equal(getPythonProjectLesson(course, { ...module, sort_order: 2 }), null);
});

test("project completion comes from local checkpoints, not lesson progress", () => {
  const storage = new MemoryStorage();
  const incomplete = createProjectProgress();
  incomplete.activeStep = PROJECT_STEPS.length - 2;
  incomplete.completedCode = Array.from(
    { length: PROJECT_STEPS.length - 1 },
    () => 'print("step")'
  );
  saveProjectProgress(storage, "student-a", "lesson-10", incomplete);
  assert.equal(isProjectComplete(incomplete), false);
  assert.equal(projectCompletedInStorage(storage, "student-a", "lesson-10"), false);

  const complete = createProjectProgress();
  complete.activeStep = PROJECT_STEPS.length - 1;
  complete.completedCode = Array.from(
    { length: PROJECT_STEPS.length },
    () => 'print("step")'
  );
  saveProjectProgress(storage, "student-a", "lesson-10", complete);
  assert.equal(isProjectComplete(complete), true);
  assert.equal(projectCompletedInStorage(storage, "student-a", "lesson-10"), true);
  assert.equal(projectCompletedInStorage(storage, "student-b", "lesson-10"), false);

  storage.setItem(projectStorageKey("student-a", "lesson-10"), "{not valid json");
  assert.equal(projectCompletedInStorage(storage, "student-a", "lesson-10"), false);
});
