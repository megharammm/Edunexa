import assert from "node:assert/strict";
import test from "node:test";

import {
  GUIDED_STORAGE_VERSION,
  MAX_GUIDED_ANSWER_LENGTH,
  MAX_GUIDED_DRAFT_LENGTH,
  createGuidedProgress,
  getPythonGuidedLesson,
  guidedLessonIsComplete,
  guidedStepUnlocked,
  guidedStorageKey,
  isPythonGuidedLesson,
  loadGuidedProgress,
  mulberry32,
  orderedOptions,
  planChoiceOptionOrders,
  saveGuidedProgress,
  shuffleWithRandom
} from "../static/assets/python-guided.mjs";
import { PYTHON_MODULE_ONE_LESSONS } from "../static/assets/python-curriculum/index.mjs";
import { validateChoice } from "../static/assets/python-curriculum/validation.mjs";

class MemoryStorage {
  values = new Map();

  getItem(key) {
    return this.values.get(key) ?? null;
  }

  setItem(key, value) {
    this.values.set(key, value);
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

function makeLesson() {
  return {
    sortOrder: 1,
    title: "Guided test lesson",
    steps: [
      { id: "read-one", kind: "read", title: "Read", body: "Explanation" },
      {
        id: "choose-one",
        kind: "choice",
        title: "Choose",
        prompt: "Pick one",
        hints: ["Hint one", "Hint two"],
        solution: { answer: "Yes" },
        options: [
          { value: "yes", label: "Yes", feedback: "Correct" },
          { value: "no", label: "No", feedback: "Not quite" }
        ],
        correct: "yes",
        explanation: "Yes is correct."
      },
      {
        id: "code-one",
        kind: "code",
        title: "Code",
        prompt: "Print hello",
        hints: ["Use print"],
        starterCode: "",
        expectedOutput: "hello",
        check: { exactOutput: "hello" },
        solution: { code: "print(\"hello\")" }
      },
      {
        id: "write-one",
        kind: "text",
        title: "Write",
        prompt: "Explain",
        hints: ["Hint one"],
        solution: { answer: "A complete sentence answer." }
      },
      { id: "recap", kind: "summary", title: "Recap" }
    ]
  };
}

function complete(progress, ...ids) {
  progress.completedStepIds = ids;
  return progress;
}

test("the guided experience is scoped to Python Module 1 lessons", () => {
  const course = { slug: "python-programming-basic" };
  assert.equal(isPythonGuidedLesson(course, { sort_order: 1 }, { sort_order: 1 }), true);
  assert.equal(isPythonGuidedLesson(course, { sort_order: 1 }, { sort_order: 7 }), true);
  assert.equal(isPythonGuidedLesson(course, { sort_order: 1 }, { sort_order: 10 }), false);
  assert.equal(isPythonGuidedLesson(course, { sort_order: 2 }, { sort_order: 1 }), false);
  assert.equal(isPythonGuidedLesson({ slug: "other" }, { sort_order: 1 }, { sort_order: 1 }), false);
  assert.equal(isPythonGuidedLesson(course, { sort_order: 1 }, { sort_order: 11 }), false);
  assert.equal(isPythonGuidedLesson(course, { sort_order: 1 }, null), false);
  assert.equal(getPythonGuidedLesson(7).title, "Putting It All Together");
  assert.equal(getPythonGuidedLesson(10), null);
  assert.equal(getPythonGuidedLesson(0), null);
});

test("guided storage keys are isolated by student and lesson", () => {
  const one = guidedStorageKey("student-a", "lesson-1");
  const two = guidedStorageKey("student-b", "lesson-1");
  const three = guidedStorageKey("student-a", "lesson-2");
  assert.notEqual(one, two);
  assert.notEqual(one, three);
  assert.match(one, /^edunexa:python-guided:v1:/);
  assert.throws(() => guidedStorageKey("", "lesson-1"), /signed-in student/);
  assert.throws(() => guidedStorageKey("student-a", ""), /signed-in student/);
});

test("steps unlock in order and only after the previous required step passes", () => {
  const lesson = makeLesson();
  assert.equal(guidedStepUnlocked(lesson, 0, new Set()), true);
  assert.equal(guidedStepUnlocked(lesson, 1, new Set()), false);
  assert.equal(guidedStepUnlocked(lesson, 2, new Set(["read-one"])), false);
  assert.equal(guidedStepUnlocked(lesson, 2, new Set(["read-one", "choose-one"])), true);
  assert.equal(guidedStepUnlocked(lesson, 4, new Set(["read-one", "choose-one", "code-one", "write-one"])), true);
  assert.equal(guidedStepUnlocked(lesson, 5, new Set()), false);
  assert.equal(guidedStepUnlocked(lesson, -1, new Set()), false);

  const optional = makeLesson();
  optional.steps[1].required = false;
  assert.equal(guidedStepUnlocked(optional, 2, new Set(["read-one"])), true);
});

test("lesson completion requires every required step, not merely opening the lesson", () => {
  const lesson = makeLesson();
  const progress = createGuidedProgress(lesson);
  assert.equal(progress.activeStepId, "read-one");
  assert.equal(guidedLessonIsComplete(lesson, progress), false);
  complete(progress, "read-one", "choose-one");
  assert.equal(guidedLessonIsComplete(lesson, progress), false);
  complete(progress, "read-one", "choose-one", "code-one", "write-one", "recap");
  assert.equal(guidedLessonIsComplete(lesson, progress), true);

  const optional = makeLesson();
  optional.steps[4].required = false;
  const optionalProgress = createGuidedProgress(optional);
  complete(optionalProgress, "read-one", "choose-one", "code-one", "write-one");
  assert.equal(guidedLessonIsComplete(optional, optionalProgress), true);
});

test("guided progress round-trips through storage", () => {
  const lesson = makeLesson();
  const storage = new MemoryStorage();
  const progress = createGuidedProgress(lesson);
  progress.completedStepIds = ["read-one"];
  progress.activeStepId = "choose-one";
  progress.answers["choose-one"] = "yes";
  progress.drafts["code-one"] = "print('hello')";
  progress.hintIndex["choose-one"] = 2;
  progress.solutionRevealed["choose-one"] = true;

  saveGuidedProgress(storage, "student-a", "lesson-1", lesson, progress);
  const loaded = loadGuidedProgress(storage, "student-a", "lesson-1", lesson);
  assert.deepEqual(loaded, progress);
  assert.equal(loadGuidedProgress(new MemoryStorage(), "student-a", "lesson-1", lesson).activeStepId, "read-one");
});

test("invalid or out-of-order saved progress is rejected", () => {
  const lesson = makeLesson();
  const storage = new MemoryStorage();
  const key = guidedStorageKey("student-a", "lesson-1");
  const valid = createGuidedProgress(lesson);
  const check = (mutate, pattern) => {
    const value = structuredClone(valid);
    mutate(value);
    storage.values.set(key, JSON.stringify(value));
    assert.throws(() => loadGuidedProgress(storage, "student-a", "lesson-1", lesson), pattern);
  };

  check((value) => { value.version = GUIDED_STORAGE_VERSION + 1; }, /invalid/);
  check((value) => { value.activeStepId = "missing"; }, /invalid/);
  check((value) => { value.completedStepIds = ["choose-one"]; }, /invalid/);
  check((value) => { value.completedStepIds = ["read-one", "read-one"]; }, /invalid/);
  check((value) => { value.completedStepIds = ["unknown"]; }, /invalid/);
  check((value) => { value.answers["recap"] = "not allowed"; }, /invalid/);
  check((value) => { value.answers["choose-one"] = "x".repeat(MAX_GUIDED_ANSWER_LENGTH + 1); }, /invalid/);
  check((value) => { value.drafts["choose-one"] = "print('x')"; }, /invalid/);
  check((value) => { value.drafts["code-one"] = "x".repeat(MAX_GUIDED_DRAFT_LENGTH + 1); }, /invalid/);
  check((value) => { value.hintIndex["choose-one"] = 3; }, /invalid/);
  check((value) => { value.hintIndex["choose-one"] = -1; }, /invalid/);
  check((value) => { value.solutionRevealed["choose-one"] = "yes"; }, /invalid/);

  storage.values.set(key, "{not json");
  assert.throws(() => loadGuidedProgress(storage, "student-a", "lesson-1", lesson), /unreadable/);
  storage.values.set(key, "null");
  assert.throws(() => loadGuidedProgress(storage, "student-a", "lesson-1", lesson), /invalid/);
});

test("saving refuses invalid progress", () => {
  const lesson = makeLesson();
  const storage = new MemoryStorage();
  const progress = createGuidedProgress(lesson);
  progress.completedStepIds = ["choose-one"];
  assert.throws(
    () => saveGuidedProgress(storage, "student-a", "lesson-1", lesson, progress),
    /cannot be saved/
  );
  assert.equal(storage.getItem(guidedStorageKey("student-a", "lesson-1")), null);
});
test("shuffleWithRandom returns a reproducible permutation without loss or duplication", () => {
  const values = ["a", "b", "c", "d", "e", "f", "g", "h"];
  const first = shuffleWithRandom(values, mulberry32(42));
  const second = shuffleWithRandom(values, mulberry32(42));
  assert.deepEqual(first, second);
  assert.deepEqual([...first].sort(), [...values].sort());
  assert.deepEqual([...values], ["a", "b", "c", "d", "e", "f", "g", "h"]);
  const other = shuffleWithRandom(values, mulberry32(7));
  assert.notDeepEqual(other, first);
});

test("planned option orders are permutations and keep the correct answer valid", () => {
  const random = mulberry32(12345);
  for (const lesson of PYTHON_MODULE_ONE_LESSONS) {
    const orders = planChoiceOptionOrders(lesson, random);
    for (const step of lesson.steps.filter((entry) => entry.kind === "choice")) {
      const order = orders[step.id];
      assert.equal(Array.isArray(order), true, `Lesson ${lesson.sortOrder}/${step.id} has no order`);
      assert.deepEqual(
        [...order].sort(),
        step.options.map((option) => option.value).sort(),
        `Lesson ${lesson.sortOrder}/${step.id} order is not a permutation`
      );
      const displayed = orderedOptions(step, order);
      const correctOption = displayed.find((option) => option.value === step.correct);
      const sourceCorrect = step.options.find((option) => option.value === step.correct);
      assert.equal(correctOption.label, sourceCorrect.label);
      assert.equal(validateChoice(step, correctOption.value).passed, true);
      for (const option of displayed.filter((entry) => entry.value !== step.correct)) {
        assert.equal(validateChoice(step, option.value).passed, false);
      }
    }
  }
});

test("correct-answer positions are balanced across the module and within each lesson", () => {
  const random = mulberry32(12345);
  const moduleCounts = [0, 0, 0, 0];
  const sequence = [];
  for (const lesson of PYTHON_MODULE_ONE_LESSONS) {
    const orders = planChoiceOptionOrders(lesson, random);
    const lessonCounts = [0, 0, 0, 0];
    for (const step of lesson.steps.filter((entry) => entry.kind === "choice")) {
      const position = orders[step.id].indexOf(step.correct);
      assert.notEqual(position, -1);
      lessonCounts[position] += 1;
      moduleCounts[position] += 1;
      sequence.push(position);
    }
    const present = lessonCounts.filter((count) => count > 0);
    assert.equal(
      Math.max(...present) - Math.min(...present) <= 1,
      true,
      `Lesson ${lesson.sortOrder} positions are unbalanced: ${lessonCounts}`
    );
  }
  for (const count of moduleCounts) {
    assert.equal(count >= 5, true, `position counts ${moduleCounts} leave a letter unused or rare`);
  }
  assert.equal(Math.max(...moduleCounts) - Math.min(...moduleCounts) <= 4, true, `module position counts ${moduleCounts} are unbalanced`);
  const cyclic = sequence.every((position, index) => position === index % 4);
  assert.equal(cyclic, false, "correct positions follow a predictable A,B,C,D cycle");
  assert.equal(new Set(sequence).size, 4, "not all four positions are used");
});

test("option orders persist across save, load, and reload without reshuffling", () => {
  const lesson = getPythonGuidedLesson(1);
  const storage = new MemoryStorage();
  const progress = createGuidedProgress(lesson, mulberry32(7));
  const expected = structuredClone(progress.optionOrders);
  saveGuidedProgress(storage, "student-a", "lesson-1", lesson, progress);
  const loaded = loadGuidedProgress(storage, "student-a", "lesson-1", lesson);
  assert.deepEqual(loaded.optionOrders, expected);
  const reloaded = loadGuidedProgress(storage, "student-a", "lesson-1", lesson);
  assert.deepEqual(reloaded.optionOrders, expected);
});

test("legacy saved progress without option orders gains valid orders on load", () => {
  const lesson = getPythonGuidedLesson(2);
  const storage = new MemoryStorage();
  const progress = createGuidedProgress(lesson, mulberry32(11));
  delete progress.optionOrders;
  saveGuidedProgress(storage, "student-a", "lesson-2", lesson, progress);
  const loaded = loadGuidedProgress(storage, "student-a", "lesson-2", lesson);
  for (const step of lesson.steps.filter((entry) => entry.kind === "choice")) {
    assert.deepEqual(
      [...loaded.optionOrders[step.id]].sort(),
      step.options.map((option) => option.value).sort()
    );
  }
});

test("a new attempt receives a different option order", () => {
  const lesson = getPythonGuidedLesson(6);
  const first = planChoiceOptionOrders(lesson, mulberry32(7));
  const second = planChoiceOptionOrders(lesson, mulberry32(99));
  const differs = Object.keys(first).some(
    (stepId) => JSON.stringify(first[stepId]) !== JSON.stringify(second[stepId])
  );
  assert.equal(differs, true, "two seeded attempts produced identical orders for every question");
  const attemptA = createGuidedProgress(lesson, mulberry32(7));
  const attemptB = createGuidedProgress(lesson, mulberry32(99));
  assert.notDeepEqual(attemptA.optionOrders, attemptB.optionOrders);
});

test("invalid option orders are rejected by saving and loading", () => {
  const lesson = getPythonGuidedLesson(1);
  const storage = new MemoryStorage();
  const key = guidedStorageKey("student-a", "lesson-1");
  const valid = createGuidedProgress(lesson, mulberry32(3));
  const firstChoiceId = lesson.steps.find((step) => step.kind === "choice").id;
  const checkLoad = (mutate) => {
    const value = structuredClone(valid);
    mutate(value);
    storage.values.set(key, JSON.stringify(value));
    assert.throws(() => loadGuidedProgress(storage, "student-a", "lesson-1", lesson), /invalid/);
  };
  checkLoad((value) => { value.optionOrders[firstChoiceId] = [value.optionOrders[firstChoiceId][0]]; });
  checkLoad((value) => {
    const order = value.optionOrders[firstChoiceId];
    order[1] = order[0];
  });
  checkLoad((value) => { value.optionOrders["unknown-step"] = ["x"]; });
  checkLoad((value) => { value.optionOrders["hook"] = ["x"]; });
  const broken = structuredClone(valid);
  broken.optionOrders[firstChoiceId] = ["only-one", "only-two"];
  assert.throws(
    () => saveGuidedProgress(new MemoryStorage(), "student-a", "lesson-1", lesson, broken),
    /cannot be saved/
  );
});