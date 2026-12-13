import { getPythonGuidedLesson } from "./python-curriculum/index.mjs";
import { validateActivity } from "./python-curriculum/validation.mjs";
import { highlightPythonCode, renderLessonMarkdown } from "./lesson-markdown.js";

export { getPythonGuidedLesson };

export const GUIDED_STORAGE_VERSION = 1;
export const MAX_GUIDED_ANSWER_LENGTH = 5000;
export const MAX_GUIDED_DRAFT_LENGTH = 20000;

const PYTHON_COURSE_SLUG = "python-programming-basic";

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className = "btn btn-outline btn-sm") {
  const node = element("button", className, text);
  node.type = "button";
  return node;
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function stepIds(lesson) {
  return new Set((lesson?.steps || []).map((step) => step.id));
}

function requiredSteps(lesson) {
  return (lesson?.steps || []).filter((step) => step.required !== false);
}

export function isPythonGuidedLesson(course, module, lesson) {
  return course?.slug === PYTHON_COURSE_SLUG
    && Number(module?.sort_order) === 1
    && Boolean(lesson && getPythonGuidedLesson(Number(lesson.sort_order)));
}

export function guidedStorageKey(studentId, lessonId) {
  if (!studentId || !lessonId) {
    throw new Error("A signed-in student and lesson are required to store guided progress.");
  }
  return `edunexa:python-guided:v${GUIDED_STORAGE_VERSION}:${studentId}:${lessonId}`;
}

function defaultRandom() {
  const cryptoObject = globalThis.crypto;
  if (cryptoObject?.getRandomValues) {
    const values = new Uint32Array(1);
    cryptoObject.getRandomValues(values);
    return values[0] / 4294967296;
  }
  return Math.random();
}

export function mulberry32(seed) {
  let state = Number(seed) >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRandom(values, random = defaultRandom) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const held = result[index];
    result[index] = result[swapIndex];
    result[swapIndex] = held;
  }
  return result;
}

export function planChoiceOptionOrders(lesson, random = defaultRandom) {
  const choiceSteps = (lesson?.steps || []).filter(
    (step) => step.kind === "choice" && Array.isArray(step.options) && step.options.length >= 2
  );
  if (!choiceSteps.length) return {};
  const maxOptions = Math.max(...choiceSteps.map((step) => step.options.length));
  const fullCycles = Math.floor(choiceSteps.length / maxOptions);
  const remainder = choiceSteps.length % maxOptions;
  const positionCounts = Array.from({ length: maxOptions }, () => fullCycles);
  for (const position of shuffleWithRandom(
    Array.from({ length: maxOptions }, (_, index) => index),
    random
  ).slice(0, remainder)) {
    positionCounts[position] += 1;
  }
  const targetPool = [];
  positionCounts.forEach((count, position) => {
    for (let index = 0; index < count; index += 1) targetPool.push(position);
  });
  const targets = shuffleWithRandom(targetPool, random);
  const orders = {};
  choiceSteps.forEach((step, stepIndex) => {
    const values = step.options.map((option) => option.value);
    if (!values.includes(step.correct)) return;
    const distractors = shuffleWithRandom(
      values.filter((value) => value !== step.correct),
      random
    );
    const ordered = new Array(values.length);
    const target = targets[stepIndex] % values.length;
    ordered[target] = step.correct;
    let distractorIndex = 0;
    for (let index = 0; index < ordered.length; index += 1) {
      if (index === target) continue;
      ordered[index] = distractors[distractorIndex];
      distractorIndex += 1;
    }
    orders[step.id] = ordered;
  });
  return orders;
}

export function orderedOptions(step, orderValues) {
  const options = step?.options || [];
  if (!Array.isArray(orderValues) || !orderValues.length) return [...options];
  const byValue = new Map(options.map((option) => [option.value, option]));
  const ordered = orderValues.map((value) => byValue.get(value)).filter(Boolean);
  for (const option of options) {
    if (!ordered.includes(option)) ordered.push(option);
  }
  return ordered;
}

export function ensureChoiceOptionOrders(lesson, progress, random = defaultRandom) {
  if (!progress || typeof progress !== "object") return progress;
  if (!isPlainObject(progress.optionOrders)) progress.optionOrders = {};
  const missing = (lesson?.steps || []).filter(
    (step) => step.kind === "choice"
      && Array.isArray(step.options)
      && step.options.length >= 2
      && !Array.isArray(progress.optionOrders[step.id])
  );
  if (missing.length) {
    const planned = planChoiceOptionOrders({ steps: missing }, random);
    Object.assign(progress.optionOrders, planned);
  }
  return progress;
}

export function createGuidedProgress(lesson, random = defaultRandom) {
  const first = lesson?.steps?.[0];
  return {
    version: GUIDED_STORAGE_VERSION,
    activeStepId: first?.id || "",
    completedStepIds: [],
    answers: {},
    drafts: {},
    hintIndex: {},
    solutionRevealed: {},
    optionOrders: planChoiceOptionOrders(lesson, random)
  };
}

export function guidedLessonIsComplete(lesson, progress) {
  const completed = new Set(progress?.completedStepIds || []);
  return requiredSteps(lesson).every((step) => completed.has(step.id));
}

export function guidedStepUnlocked(lesson, index, completedStepIds) {
  if (!Number.isInteger(index) || index < 0 || index >= (lesson?.steps || []).length) return false;
  const completed = completedStepIds instanceof Set ? completedStepIds : new Set(completedStepIds || []);
  return lesson.steps.slice(0, index)
    .filter((step) => step.required !== false)
    .every((step) => completed.has(step.id));
}

function validProgressShape(lesson, saved) {
  if (!isPlainObject(saved) || saved.version !== GUIDED_STORAGE_VERSION) return false;
  const steps = lesson?.steps || [];
  const ids = stepIds(lesson);
  if (!ids.size || !ids.has(saved.activeStepId)) return false;

  if (!Array.isArray(saved.completedStepIds)) return false;
  if (new Set(saved.completedStepIds).size !== saved.completedStepIds.length) return false;
  if (!saved.completedStepIds.every((id) => ids.has(id))) return false;

  const completed = new Set(saved.completedStepIds);
  for (let index = 0; index < steps.length; index += 1) {
    if (!completed.has(steps[index].id)) continue;
    const previousRequiredComplete = steps.slice(0, index)
      .filter((step) => step.required !== false)
      .every((step) => completed.has(step.id));
    if (!previousRequiredComplete) return false;
  }

  for (const key of ["answers", "drafts", "hintIndex", "solutionRevealed"]) {
    if (!isPlainObject(saved[key])) return false;
    if (Object.keys(saved[key]).some((id) => !ids.has(id))) return false;
  }

  for (const [id, value] of Object.entries(saved.answers)) {
    if (typeof value !== "string" || value.length > MAX_GUIDED_ANSWER_LENGTH) return false;
    const step = steps.find((entry) => entry.id === id);
    if (step && step.kind !== "choice" && step.kind !== "text") return false;
  }
  for (const [id, value] of Object.entries(saved.drafts)) {
    if (typeof value !== "string" || value.length > MAX_GUIDED_DRAFT_LENGTH) return false;
    const step = steps.find((entry) => entry.id === id);
    if (step && step.kind !== "code" && step.kind !== "debug") return false;
  }
  for (const [id, value] of Object.entries(saved.hintIndex)) {
    const step = steps.find((entry) => entry.id === id);
    const hintCount = step?.hints?.length || 0;
    if (!Number.isInteger(value) || value < 0 || value > hintCount) return false;
  }
  for (const value of Object.values(saved.solutionRevealed)) {
    if (typeof value !== "boolean") return false;
  }
  if (saved.optionOrders !== undefined) {
    if (!isPlainObject(saved.optionOrders)) return false;
    for (const [id, value] of Object.entries(saved.optionOrders)) {
      const step = steps.find((entry) => entry.id === id);
      if (!step || step.kind !== "choice" || !Array.isArray(value)) return false;
      const expected = (step.options || []).map((option) => option.value);
      if (value.length !== expected.length) return false;
      if (!value.every((entry) => typeof entry === "string")) return false;
      const remaining = [...expected];
      for (const entry of value) {
        const at = remaining.indexOf(entry);
        if (at === -1) return false;
        remaining.splice(at, 1);
      }
      if (remaining.length) return false;
    }
  }
  return true;
}

export function loadGuidedProgress(storage, studentId, lessonId, lesson) {
  const key = guidedStorageKey(studentId, lessonId);
  const raw = storage.getItem(key);
  if (raw === null) return createGuidedProgress(lesson);
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {
    throw new Error("Saved lesson progress is unreadable. Reset it to start this lesson again.");
  }
  if (!validProgressShape(lesson, saved)) {
    throw new Error("Saved lesson progress is invalid. Reset it to start this lesson again.");
  }
  return ensureChoiceOptionOrders(lesson, saved);
}

export function saveGuidedProgress(storage, studentId, lessonId, lesson, progress) {
  if (!validProgressShape(lesson, progress)) {
    throw new Error("Lesson progress cannot be saved because its data is invalid.");
  }
  storage.setItem(guidedStorageKey(studentId, lessonId), JSON.stringify(progress));
}

function markdownNode(source) {
  try {
    return renderLessonMarkdown(String(source || ""));
  } catch {
    const fallback = element("div", "lesson-markdown");
    const pre = document.createElement("pre");
    pre.textContent = String(source || "");
    fallback.append(pre);
    return fallback;
  }
}

function clampHintIndex(progress, step) {
  const count = step.hints?.length || 0;
  const value = progress.hintIndex[step.id];
  return Number.isInteger(value) ? Math.min(Math.max(value, 0), count) : 0;
}

function supportsEditor(step) {
  return step.kind === "code" || step.kind === "debug";
}

export function mountPythonGuidedLesson({
  lesson,
  lessonId,
  studentId,
  moduleTitle = "Module 1",
  runner,
  completed = false,
  onComplete = null
}) {
  let storage = null;
  let progress;
  let storageMessage = "";
  let needsStorageReset = false;
  let destroyed = false;
  let busy = false;
  let completionBusy = false;
  let completionError = "";
  let serverCompleted = Boolean(completed);
  let activeIndex = 0;
  let feedback = { stepId: "", message: "", kind: "" };
  const failedAttempts = new Map();
  const outputs = new Map();

  try {
    storage = window.localStorage;
    progress = loadGuidedProgress(storage, studentId, lessonId, lesson);
  } catch (error) {
    progress = createGuidedProgress(lesson);
    storageMessage = error.message || "Lesson progress could not be read from this browser.";
    needsStorageReset = Boolean(storage);
  }

  const completedSteps = new Set(progress.completedStepIds);
  const initialIndex = lesson.steps.findIndex((step) => step.id === progress.activeStepId);
  activeIndex = initialIndex >= 0 ? initialIndex : 0;
  if (!guidedStepUnlocked(lesson, activeIndex, completedSteps)) {
    activeIndex = lesson.steps.findIndex((step) => !completedSteps.has(step.id));
    if (activeIndex < 0) activeIndex = 0;
  }

  const root = element("div", "python-guided");
  root.setAttribute("aria-label", `Guided lesson: ${lesson.title}`);

  const header = element("header", "python-guided-header");
  const headerCopy = element("div", "python-guided-header-copy");
  const breadcrumb = element("p", "course-learning-eyebrow", `GUIDED LESSON · ${moduleTitle.toUpperCase()}`);
  const heading = element("h1", "course-learning-lesson-heading python-guided-heading", lesson.title);
  const subtitle = element("p", "python-guided-subtitle",
    "One idea at a time. Read the explanation, complete the task, and unlock the next step. Your answers and code drafts stay in this browser.");
  headerCopy.append(breadcrumb, heading, subtitle);

  const headerProgress = element("div", "python-guided-header-progress");
  const stepCount = element("p", "python-guided-step-count");
  const progressTrack = element("div", "python-guided-progress-track");
  progressTrack.setAttribute("role", "progressbar");
  progressTrack.setAttribute("aria-label", "Guided lesson steps completed");
  progressTrack.setAttribute("aria-valuemin", "0");
  progressTrack.setAttribute("aria-valuemax", String(requiredSteps(lesson).length));
  const progressBar = element("span", "python-guided-progress-bar");
  progressTrack.append(progressBar);
  const saveState = element("p", "python-guided-save-state", "Saved in this browser");
  headerProgress.append(stepCount, progressTrack, saveState);
  header.append(headerCopy, headerProgress);

  const layout = element("div", "python-guided-layout");
  const instructions = element("section", "python-guided-instructions");
  instructions.setAttribute("aria-label", "Lesson explanation and hints");
  const stepMap = document.createElement("details");
  stepMap.className = "python-guided-step-map";
  const stepMapSummary = document.createElement("summary");
  stepMapSummary.className = "python-guided-step-map-summary";
  const stepList = element("nav", "python-guided-step-list");
  stepList.setAttribute("aria-label", "Guided lesson steps");
  stepMap.append(stepMapSummary, stepList);
  const stepContent = element("div", "python-guided-step-content");
  const hintsPanel = element("div", "python-guided-hints");
  const solutionPanel = element("div", "python-guided-solution-panel");
  const storageNotice = element("p", "python-guided-storage-notice");
  storageNotice.setAttribute("role", "status");
  const resetStorage = button("Reset saved answers for this lesson", "python-guided-reset");
  resetStorage.hidden = true;
  const navigation = element("nav", "python-guided-navigation");
  navigation.setAttribute("aria-label", "Step navigation");
  const previous = button("Previous step", "btn btn-outline btn-sm");
  const continueButton = button("Continue", "btn btn-primary btn-sm");
  navigation.append(previous, continueButton);
  instructions.append(stepMap, stepContent, hintsPanel, solutionPanel, storageNotice, resetStorage, navigation);

  const work = element("section", "python-guided-work");
  work.setAttribute("aria-label", "Activity workspace");
  const workHeader = element("header", "python-guided-work-header");
  const workTitle = element("h2", "python-guided-work-title", "Your workspace");
  const workLabel = element("span", "python-guided-work-label");
  workHeader.append(workTitle, workLabel);
  const activity = element("div", "python-guided-activity");
  const feedbackNode = element("p", "python-guided-feedback");
  feedbackNode.setAttribute("role", "status");
  feedbackNode.setAttribute("aria-live", "polite");
  const completionPanel = element("section", "python-guided-completion");
  work.append(workHeader, activity, feedbackNode, completionPanel);
  layout.append(instructions, work);
  root.append(header, layout);

  function persist() {
    if (destroyed || !storage || needsStorageReset) return;
    progress.activeStepId = lesson.steps[activeIndex]?.id || lesson.steps[0]?.id || "";
    progress.completedStepIds = lesson.steps
      .filter((step) => completedSteps.has(step.id))
      .map((step) => step.id);
    try {
      saveGuidedProgress(storage, studentId, lessonId, lesson, progress);
      storageMessage = "";
    } catch (error) {
      storageMessage = error.message || "Lesson progress could not be saved in this browser.";
    }
  }

  function setFeedback(message, kind = "") {
    feedback = { stepId: lesson.steps[activeIndex]?.id || "", message: message || "", kind };
  }

  function captureFocus() {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || !root.contains(active)) return null;
    if (active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement) {
      return {
        field: active.dataset.guidedField || "",
        start: active.selectionStart,
        end: active.selectionEnd
      };
    }
    return { field: active.dataset.guidedFocus || "" };
  }

  function restoreFocus(saved) {
    if (!saved?.field) return;
    const target = [...root.querySelectorAll("[data-guided-field], [data-guided-focus]")]
      .find((node) => node.dataset.guidedField === saved.field || node.dataset.guidedFocus === saved.field);
    if (!target) return;
    target.focus({ preventScroll: true });
    if (Number.isInteger(saved.start) && typeof target.setSelectionRange === "function") {
      target.setSelectionRange(saved.start, saved.end ?? saved.start);
    }
  }

  function renderStepList() {
    stepList.replaceChildren();
    const completedCount = requiredSteps(lesson).filter((step) => completedSteps.has(step.id)).length;
    const total = requiredSteps(lesson).length;
    stepCount.textContent = `${completedCount} of ${total} steps complete · Step ${activeIndex + 1} of ${lesson.steps.length}`;
    stepMapSummary.textContent = `Lesson steps · ${completedCount} of ${total} complete`;
    progressTrack.setAttribute("aria-valuenow", String(completedCount));
    progressBar.style.width = `${total ? (completedCount / total) * 100 : 0}%`;
    saveState.textContent = storageMessage || "Saved in this browser";
    saveState.classList.toggle("error", Boolean(storageMessage));

    lesson.steps.forEach((step, index) => {
      const isComplete = completedSteps.has(step.id);
      const unlocked = isComplete || guidedStepUnlocked(lesson, index, completedSteps);
      const entry = button("", "python-guided-step-button");
      entry.disabled = !unlocked || busy;
      entry.classList.toggle("completed", isComplete);
      entry.classList.toggle("current", index === activeIndex);
      if (index === activeIndex) entry.setAttribute("aria-current", "step");
      entry.setAttribute(
        "aria-label",
        `Step ${index + 1}: ${step.title}${isComplete ? ", completed" : ""}${!unlocked ? ", locked" : ""}${index === activeIndex ? ", current step" : ""}`
      );
      entry.append(
        element("span", `python-guided-step-indicator${isComplete ? " completed" : ""}`, isComplete ? "✓" : unlocked ? String(index + 1) : "·"),
        element("span", "python-guided-step-title", step.title)
      );
      entry.addEventListener("click", () => {
        if (entry.disabled) return;
        goToStep(index);
      });
      stepList.append(entry);
    });
  }

  function renderStepContent(step) {
    stepContent.replaceChildren();
    stepContent.append(
      element("p", "python-guided-step-eyebrow", `STEP ${activeIndex + 1} OF ${lesson.steps.length}`),
      element("h2", "python-guided-step-heading", step.title)
    );
    stepContent.querySelector(".python-guided-step-heading").tabIndex = -1;

    if (step.body) stepContent.append(markdownNode(step.body));
    if (step.aside?.body) {
      const aside = element("aside", "python-guided-aside");
      aside.append(
        element("p", "python-guided-aside-title", step.aside.title || "Remember"),
        element("p", "", step.aside.body)
      );
      stepContent.append(aside);
    }
    if (step.prompt && step.kind !== "read" && step.kind !== "summary") {
      const task = element("div", "python-guided-task");
      task.append(element("p", "python-guided-task-label", "YOUR TASK"));
      const prompt = element("p", "python-guided-task-prompt", step.prompt);
      prompt.style.whiteSpace = "pre-wrap";
      task.append(prompt);
      if (step.instructions?.length) {
        const list = document.createElement("ol");
        list.className = "python-guided-task-list";
        for (const instruction of step.instructions) list.append(element("li", "", instruction));
        task.append(list);
      }
      stepContent.append(task);
    }
    if (step.kind === "summary") {
      const mistakes = element("div", "python-guided-recap");
      mistakes.append(element("h3", "", "Common mistakes and how to fix them"));
      const mistakeList = document.createElement("ul");
      for (const item of lesson.commonMistakes || []) {
        const li = document.createElement("li");
        const strong = element("strong", "", item.mistake);
        li.append(strong, document.createTextNode(` ${item.fix}`));
        mistakeList.append(li);
      }
      mistakes.append(mistakeList);
      mistakes.append(element("h3", "", "Lesson summary"));
      const summaryList = document.createElement("ul");
      for (const point of lesson.summary || []) summaryList.append(element("li", "", point));
      mistakes.append(summaryList);
      stepContent.append(mistakes);
    }
  }

  function renderHints(step) {
    hintsPanel.replaceChildren();
    const hints = step.hints || [];
    if (!hints.length) {
      hintsPanel.hidden = true;
      return;
    }
    hintsPanel.hidden = false;
    const revealed = clampHintIndex(progress, step);
    hintsPanel.append(element("h3", "python-guided-panel-title", "Hints"));
    if (!revealed) {
      hintsPanel.append(element("p", "python-guided-hint-copy", "Try the task first. Open one hint at a time when you need a nudge."));
    } else {
      const list = document.createElement("ol");
      list.className = "python-guided-hint-list";
      for (const hint of hints.slice(0, revealed)) list.append(element("li", "", hint));
      hintsPanel.append(list);
    }
    if (revealed < hints.length) {
      const nextHint = button(
        `Show hint ${revealed + 1} of ${hints.length}`,
        "python-guided-hint-button"
      );
      nextHint.addEventListener("click", () => {
        progress.hintIndex[step.id] = revealed + 1;
        persist();
        render();
      });
      hintsPanel.append(nextHint);
    } else {
      hintsPanel.append(element("p", "python-guided-hint-copy", "All hints for this step are visible."));
    }
  }

  function renderSolution(step) {
    solutionPanel.replaceChildren();
    if (!step.solution) {
      solutionPanel.hidden = true;
      return;
    }
    solutionPanel.hidden = false;
    const revealed = Boolean(progress.solutionRevealed[step.id]);
    if (!revealed) {
      solutionPanel.append(element("h3", "python-guided-panel-title", "Stuck?"));
      solutionPanel.append(element("p", "python-guided-solution-copy",
        "A worked solution is available, but try the hints first. You will learn more by attempting the step before reading the answer."));
      const reveal = button("Reveal worked solution", "python-guided-solution-button");
      reveal.addEventListener("click", () => {
        progress.solutionRevealed[step.id] = true;
        persist();
        render();
      });
      solutionPanel.append(reveal);
      return;
    }
    solutionPanel.append(element("h3", "python-guided-panel-title", "Worked solution"));
    if (step.solution.code) {
      const pre = element("pre", "python-guided-solution-code");
      const code = document.createElement("code");
      highlightPythonCode(code, step.solution.code);
      pre.append(code);
      solutionPanel.append(pre);
    }
    if (step.solution.answer) {
      solutionPanel.append(element("p", "python-guided-solution-answer", step.solution.answer));
    }
    if (step.solution.explanation) {
      solutionPanel.append(element("p", "python-guided-solution-explanation", step.solution.explanation));
    }
  }

  function renderFeedback(step) {
    feedbackNode.hidden = !feedback.message;
    feedbackNode.textContent = feedback.message;
    feedbackNode.className = "python-guided-feedback";
    if (feedback.kind) feedbackNode.classList.add(feedback.kind);
    if (!feedback.message && completedSteps.has(step.id)) {
      feedbackNode.hidden = false;
      feedbackNode.textContent = "You already passed this step. Continue when you are ready, or review it again.";
      feedbackNode.classList.add("success");
    }
  }

  function renderNavigation(step) {
    const stepComplete = completedSteps.has(step.id);
    const allComplete = guidedLessonIsComplete(lesson, progress);
    previous.disabled = activeIndex === 0 || busy;
    if (step.kind === "read" || step.kind === "summary") {
      continueButton.textContent = stepComplete ? (allComplete ? "Review completion" : "Continue") : "Continue";
      continueButton.disabled = busy;
    } else if (stepComplete) {
      continueButton.textContent = allComplete ? "Review completion" : "Continue";
      continueButton.disabled = busy;
    } else {
      continueButton.textContent = "Pass this step to continue";
      continueButton.disabled = true;
    }
  }

  function renderStorage() {
    storageNotice.hidden = !storageMessage;
    storageNotice.textContent = storageMessage;
    resetStorage.hidden = !needsStorageReset;
  }

  function readingActivity(step) {
    const card = element("div", "python-guided-reading-card");
    card.append(
      element("p", "python-guided-activity-eyebrow", step.kind === "summary" ? "REVIEW" : "READ & NOTICE"),
      element("h3", "python-guided-activity-heading", step.kind === "summary" ? "Check the recap, then finish" : "Take the idea in"),
      element("p", "python-guided-activity-copy",
        step.kind === "summary"
          ? "Make sure the common mistakes and summary points make sense. If one is unclear, use the course outline to revisit that step."
          : "Read the explanation on the left. When it makes sense, continue. If something is unclear, reveal a hint before moving on.")
    );
    if (activeIndex === 0 && lesson.objectives?.length) {
      const objectives = element("div", "python-guided-objectives");
      objectives.append(element("p", "python-guided-panel-label", "BY THE END OF THIS LESSON"));
      const list = document.createElement("ul");
      for (const objective of lesson.objectives) list.append(element("li", "", objective));
      objectives.append(list);
      card.append(objectives);
    }
    const action = button("Continue", "btn btn-primary btn-sm");
    action.addEventListener("click", advance);
    card.append(action);
    return card;
  }

  function choiceActivity(step) {
    const fieldset = document.createElement("fieldset");
    fieldset.className = "python-guided-choices";
    fieldset.append(element("legend", "", "Choose one answer"));
    const selected = progress.answers[step.id] || "";
    if (!Array.isArray(progress.optionOrders?.[step.id])) {
      ensureChoiceOptionOrders(lesson, progress);
      persist();
    }
    for (const option of orderedOptions(step, progress.optionOrders?.[step.id])) {
      const label = element("label", "python-guided-choice");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = `guided-${lessonId}-${step.id}`;
      input.value = option.value;
      input.checked = option.value === selected;
      input.dataset.guidedField = `choice-${step.id}-${option.value}`;
      const copy = element("span", "python-guided-choice-copy", option.label);
      label.append(input, copy);
      if (feedback.stepId === step.id && feedback.kind === "error" && selected === option.value) {
        label.classList.add("incorrect");
      }
      if (feedback.stepId === step.id && feedback.kind === "success" && selected === option.value) {
        label.classList.add("correct");
      }
      input.addEventListener("change", () => {
        if (!input.checked) return;
        progress.answers[step.id] = option.value;
        feedback = { stepId: step.id, message: "", kind: "" };
        setFeedback("");
        persist();
        renderFeedback(step);
        renderNavigation(step);
      });
      fieldset.append(label);
    }
    const check = button("Check answer", "btn btn-primary btn-sm");
    check.addEventListener("click", () => checkCurrentStep());
    fieldset.append(check);
    return fieldset;
  }

  function textActivity(step) {
    const wrap = element("div", "python-guided-text-activity");
    const multiline = step.multiline === true || (step.minLength || 0) >= 60;
    const input = multiline ? document.createElement("textarea") : document.createElement("input");
    if (!multiline) input.type = "text";
    input.className = "python-guided-text-input";
    input.value = progress.answers[step.id] || "";
    input.placeholder = step.placeholder || "Write your answer";
    input.autocomplete = "off";
    input.spellcheck = true;
    input.dataset.guidedField = `text-${step.id}`;
    if (multiline) input.rows = 6;
    input.setAttribute("aria-label", step.prompt || "Your answer");
    const meta = element("div", "python-guided-text-meta");
    const counter = element("span", "", `${input.value.trim().length} characters`);
    meta.append(counter);
    if (step.minLength) meta.append(element("span", "", `Minimum: ${step.minLength}`));
    input.addEventListener("input", () => {
      progress.answers[step.id] = input.value.slice(0, MAX_GUIDED_ANSWER_LENGTH);
      feedback = { stepId: step.id, message: "", kind: "" };
      counter.textContent = `${input.value.trim().length} characters`;
      setFeedback("");
      persist();
      renderFeedback(step);
    });
    const check = button("Check answer", "btn btn-primary btn-sm");
    check.addEventListener("click", () => checkCurrentStep());
    wrap.append(input, meta, check);
    return wrap;
  }

  function createEditor(step, source) {
    const shell = element("div", "python-editor-shell python-guided-editor");
    const highlight = document.createElement("pre");
    highlight.className = "python-editor-highlight";
    highlight.setAttribute("aria-hidden", "true");
    const highlightCode = document.createElement("code");
    highlightCode.className = "language-python";
    highlight.append(highlightCode);

    const input = document.createElement("textarea");
    input.className = "python-editor-input";
    input.setAttribute("aria-label", `Python code for step ${activeIndex + 1}`);
    input.setAttribute("spellcheck", "false");
    input.setAttribute("autocapitalize", "off");
    input.setAttribute("autocomplete", "off");
    input.setAttribute("autocorrect", "off");
    input.dataset.guidedField = `code-${step.id}`;
    input.wrap = "off";
    input.value = source;
    shell.append(highlight, input);

    const update = () => highlightPythonCode(highlightCode, input.value);
    input.addEventListener("input", () => {
      progress.drafts[step.id] = input.value.slice(0, MAX_GUIDED_DRAFT_LENGTH);
      feedback = { stepId: step.id, message: "", kind: "" };
      update();
      setFeedback("");
      persist();
      renderFeedback(step);
    });
    input.addEventListener("scroll", () => {
      highlight.scrollTop = input.scrollTop;
      highlight.scrollLeft = input.scrollLeft;
    });
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      event.preventDefault();
      input.setRangeText("    ", input.selectionStart, input.selectionEnd, "end");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    update();
    return { shell, input };
  }

  function codeActivity(step) {
    const wrap = element("div", "python-guided-code-activity");
    const actions = element("div", "python-guided-editor-actions");
    const editorHeader = element("div", "python-guided-editor-header");
    editorHeader.append(
      element("p", "python-guided-editor-label", `lesson_${lesson.sortOrder}_step_${activeIndex + 1}.py`),
      element("span", "python-guided-runtime", "Python · browser runtime")
    );
    const run = button("Run Code", "btn btn-outline btn-sm");
    const check = button("Check Solution", "btn btn-primary btn-sm");
    run.disabled = busy;
    check.disabled = busy;
    actions.append(run, check);

    const source = progress.drafts[step.id] ?? step.starterCode ?? "";
    const { shell, input } = createEditor(step, source);
    run.addEventListener("click", () => runCode(false));
    check.addEventListener("click", () => runCode(true));

    const expected = element("div", "python-guided-expected");
    expected.append(element("p", "python-guided-panel-label", "EXPECTED"));
    if (step.expectedOutput !== undefined) {
      const pre = element("pre", "python-guided-expected-output", String(step.expectedOutput));
      expected.append(pre);
    } else if (step.expectedBehaviour) {
      expected.append(element("p", "python-guided-expected-copy", step.expectedBehaviour));
    }

    const consolePanel = element("div", "python-guided-console");
    const consoleHeader = element("div", "python-guided-console-header");
    consoleHeader.append(
      element("p", "python-guided-panel-label", "YOUR OUTPUT"),
      element("span", "python-guided-console-state", outputs.has(step.id) ? "Last run" : "Not run yet")
    );
    const output = element("pre", "python-guided-console-output");
    output.setAttribute("role", "log");
    output.setAttribute("aria-live", "polite");
    const error = element("pre", "python-guided-console-error");
    error.setAttribute("role", "alert");
    const saved = outputs.get(step.id);
    if (saved) {
      output.textContent = saved.stdout || "(No output)";
      error.textContent = saved.error || "";
    } else {
      output.textContent = "Run your code to see output.";
    }
    consolePanel.append(consoleHeader, output, error);

    wrap.append(editorHeader, actions, shell, expected, consolePanel);
    return wrap;
  }

  function renderActivity(step) {
    activity.replaceChildren();
    workLabel.textContent = supportsEditor(step)
      ? "CODE"
      : step.kind === "choice"
        ? "KNOWLEDGE CHECK"
        : step.kind === "text"
          ? "WRITTEN ANSWER"
          : "READING";
    if (supportsEditor(step)) {
      activity.append(codeActivity(step));
    } else if (step.kind === "choice") {
      activity.append(choiceActivity(step));
    } else if (step.kind === "text") {
      activity.append(textActivity(step));
    } else {
      activity.append(readingActivity(step));
    }
  }

  function renderCompletion() {
    completionPanel.replaceChildren();
    const allComplete = guidedLessonIsComplete(lesson, progress);
    completionPanel.hidden = !allComplete;
    if (!allComplete) return;
    completionPanel.append(element("p", "python-guided-activity-eyebrow", "LESSON MILESTONE"));
    const title = element("h2", "python-guided-completion-title", "Every guided step is complete");
    title.tabIndex = -1;
    completionPanel.append(title);
    completionPanel.append(element("p", "python-guided-completion-copy",
      serverCompleted
        ? "Your lesson completion is saved to your EduNexa account. You can still review any step or reset your local answers."
        : "Your answers and code drafts are saved in this browser. Mark the lesson complete to save your progress to your EduNexa account."));
    if (serverCompleted) {
      completionPanel.append(element("p", "python-guided-completion-status success", "Lesson completed and saved."));
      return;
    }
    if (completionError) {
      completionPanel.append(element("p", "python-guided-completion-status error", completionError));
    }
    const finish = button(completionBusy ? "Saving completion…" : "Mark lesson as complete", "btn btn-primary");
    finish.disabled = completionBusy;
    finish.dataset.guidedFocus = "finish-lesson";
    finish.addEventListener("click", finishLesson);
    completionPanel.append(finish);
  }

  function render() {
    if (destroyed) return;
    const step = lesson.steps[activeIndex];
    if (!step) return;
    const focusState = captureFocus();
    renderStepList();
    renderStepContent(step);
    renderHints(step);
    renderSolution(step);
    renderFeedback(step);
    renderNavigation(step);
    renderStorage();
    renderActivity(step);
    renderCompletion();
    restoreFocus(focusState);
  }

  function goToStep(index) {
    if (busy || destroyed) return;
    if (index < 0 || index >= lesson.steps.length) return;
    if (!completedSteps.has(lesson.steps[index].id) && !guidedStepUnlocked(lesson, index, completedSteps)) return;
    activeIndex = index;
    feedback = { stepId: lesson.steps[index].id, message: "", kind: "" };
    persist();
    render();
    const stepHeading = stepContent.querySelector(".python-guided-step-heading");
    if (stepHeading) {
      if (instructions.scrollHeight > instructions.clientHeight + 1) {
        instructions.scrollTop = 0;
      } else {
        stepHeading.scrollIntoView({ block: "start", behavior: "auto" });
      }
      stepHeading.focus({ preventScroll: true });
    }
    work.scrollTop = 0;
  }

  function markStepComplete(step) {
    completedSteps.add(step.id);
    progress.completedStepIds = lesson.steps
      .filter((entry) => completedSteps.has(entry.id))
      .map((entry) => entry.id);
  }

  function advance() {
    if (busy || destroyed) return;
    const step = lesson.steps[activeIndex];
    if (!completedSteps.has(step.id)) {
      if (step.kind !== "read" && step.kind !== "summary") return;
      markStepComplete(step);
      persist();
    }
    const allComplete = guidedLessonIsComplete(lesson, progress);
    if (allComplete) {
      render();
      focusCompletion();
      return;
    }
    const nextIncomplete = lesson.steps.findIndex((entry, index) => (
      index > activeIndex
      && entry.required !== false
      && !completedSteps.has(entry.id)
    ));
    if (nextIncomplete !== -1) {
      goToStep(nextIncomplete);
      return;
    }
    if (activeIndex + 1 < lesson.steps.length) {
      goToStep(activeIndex + 1);
      return;
    }
    render();
    focusCompletion();
  }

  function focusCompletion() {
    const title = completionPanel.querySelector(".python-guided-completion-title");
    if (!title) return;
    completionPanel.scrollIntoView({ block: "nearest", behavior: "smooth" });
    title.focus({ preventScroll: true });
  }

  function failStep(step, validation) {
    const attempts = (failedAttempts.get(step.id) || 0) + 1;
    failedAttempts.set(step.id, attempts);
    let message = validation.feedback || "That answer does not pass yet. Review the explanation and try again.";
    if (attempts >= 3 && step.solution && !progress.solutionRevealed[step.id]) {
      progress.solutionRevealed[step.id] = true;
      message += " A worked solution is now available below the hints.";
    }
    setFeedback(message, "error");
  }

  async function checkCurrentStep() {
    if (busy || destroyed) return;
    const step = lesson.steps[activeIndex];
    if (!step) return;
    if (step.kind === "choice") {
      const answer = progress.answers[step.id] || "";
      if (!answer) {
        setFeedback("Choose one option before checking your answer.", "error");
        renderFeedback(step);
        return;
      }
      const validation = validateActivity(step, { answer });
      if (validation.passed) {
        markStepComplete(step);
        persist();
        setFeedback(validation.feedback, "success");
        render();
        focusCompletionIfDone();
      } else {
        failStep(step, validation);
        persist();
        render();
      }
      return;
    }
    if (step.kind === "text") {
      const answer = progress.answers[step.id] || "";
      if (!answer.trim()) {
        setFeedback("Write an answer before checking it.", "error");
        renderFeedback(step);
        return;
      }
      const validation = validateActivity(step, { answer });
      if (validation.passed) {
        markStepComplete(step);
        persist();
        setFeedback(validation.feedback, "success");
        render();
        focusCompletionIfDone();
      } else {
        failStep(step, validation);
        persist();
        render();
      }
    }
  }

  function focusCompletionIfDone() {
    if (guidedLessonIsComplete(lesson, progress)) {
      const title = completionPanel.querySelector(".python-guided-completion-title");
      if (title) title.focus({ preventScroll: true });
    }
  }

  async function runCode(checkSolution) {
    if (busy || destroyed || typeof runner?.run !== "function") return;
    const step = lesson.steps[activeIndex];
    const source = progress.drafts[step.id] ?? step.starterCode ?? "";
    if (!source.trim()) {
      setFeedback("Write some code before running it.", "error");
      renderFeedback(step);
      return;
    }
    busy = true;
    setFeedback(checkSolution ? "Running your code and checking the requirements…" : "Running your code in the browser…");
    render();
    let result;
    try {
      result = await runner.run(source);
    } catch (error) {
      result = {
        ok: false,
        stdout: "",
        stderr: "",
        error: error?.message || "Python could not run."
      };
    }
    if (destroyed) return;
    outputs.set(step.id, {
      stdout: result.stdout || "",
      error: [result.stderr, result.error].filter(Boolean).join("\n")
    });
    busy = false;

    if (!result.ok) {
      const validation = validateActivity(step, {
        source,
        output: result.stdout || "",
        error: result.error || result.stderr || "Python stopped with an error."
      });
      failStep(step, validation);
      persist();
      render();
      return;
    }

    if (!checkSolution) {
      setFeedback("Code ran. Compare your output with the expected output, then check your solution when you are ready.");
      persist();
      render();
      return;
    }

    const validation = validateActivity(step, {
      source,
      output: result.stdout || "",
      error: ""
    });
    if (validation.passed) {
      markStepComplete(step);
      persist();
      setFeedback(validation.feedback, "success");
      render();
      focusCompletionIfDone();
    } else {
      failStep(step, validation);
      persist();
      render();
    }
  }

  async function finishLesson() {
    if (completionBusy || destroyed) return;
    if (!guidedLessonIsComplete(lesson, progress)) return;
    completionBusy = true;
    completionError = "";
    render();
    try {
      if (typeof onComplete !== "function") {
        throw new Error("Lesson completion is not connected in this view.");
      }
      await onComplete();
      if (destroyed) return;
      serverCompleted = true;
    } catch (error) {
      completionError = error?.message || "Lesson completion could not be saved. Try again.";
    } finally {
      completionBusy = false;
      if (!destroyed) render();
    }
  }

  previous.addEventListener("click", () => {
    goToStep(activeIndex - 1);
  });
  continueButton.addEventListener("click", advance);
  resetStorage.addEventListener("click", () => {
    if (!storage) return;
    try {
      storage.removeItem(guidedStorageKey(studentId, lessonId));
    } catch {
      // The in-memory progress still resets below.
    }
    progress = createGuidedProgress(lesson);
    completedSteps.clear();
    for (const id of progress.completedStepIds) completedSteps.add(id);
    activeIndex = 0;
    storageMessage = "";
    needsStorageReset = false;
    feedback = { stepId: lesson.steps[0]?.id || "", message: "", kind: "" };
    persist();
    render();
  });

  render();

  return {
    element: root,
    destroy() {
      destroyed = true;
    },
    getProgress() {
      return progress;
    },
    isComplete() {
      return guidedLessonIsComplete(lesson, progress);
    }
  };
}