import {
  PROJECT_INITIAL_CODE,
  PROJECT_STEPS,
  MAX_STUDENT_CODE_LENGTH,
  createProjectProgress,
  loadProjectProgress,
  projectStorageKey,
  saveProjectProgress,
  validateProjectStep
} from "./python-learning.mjs";
import { FINAL_PROJECT_BRIEF } from "./python-curriculum/index.mjs";
import { highlightPythonCode } from "./lesson-markdown.js";

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, action, className = "btn btn-outline btn-sm") {
  const node = element("button", className, text);
  node.type = "button";
  node.dataset.projectAction = action;
  return node;
}

function createEditor() {
  const editor = element("div", "python-editor-shell");
  const highlight = document.createElement("pre");
  highlight.className = "python-editor-highlight";
  highlight.setAttribute("aria-hidden", "true");
  const highlightCode = document.createElement("code");
  highlightCode.className = "language-python";
  highlight.append(highlightCode);

  const input = document.createElement("textarea");
  input.className = "python-editor-input";
  input.setAttribute("aria-label", "Python code editor");
  input.setAttribute("spellcheck", "false");
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("autocomplete", "off");
  input.setAttribute("autocorrect", "off");
  input.wrap = "off";
  editor.append(highlight, input);

  function updateHighlight() {
    highlightPythonCode(highlightCode, input.value);
  }

  input.addEventListener("input", updateHighlight);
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

  return { editor, input, updateHighlight };
}

export function mountPythonProject({
  courseTitle,
  lessonId,
  studentId,
  runner,
  onExit
}) {
  let storage = null;
  let progress;
  let currentStep = 0;
  let code = PROJECT_INITIAL_CODE;
  let currentPass = false;
  let busy = false;
  let storageMessage = "";
  let needsStorageReset = false;

  try {
    storage = window.localStorage;
    progress = loadProjectProgress(storage, studentId, lessonId);
  } catch (error) {
    progress = createProjectProgress();
    storageMessage = error.message || "Project progress could not be read from this browser.";
    needsStorageReset = Boolean(storage);
  }
  currentStep = progress.activeStep;
  code = progress.draft;
  currentPass = progress.completedCode[currentStep] === code;

  const storageKey = projectStorageKey(studentId, lessonId);
  const root = element("div", "python-project-workspace");
  root.setAttribute("aria-label", "Personal Introduction Generator coding workspace");

  const instructionPane = element("section", "python-project-instructions");
  const instructionHeader = element("header", "python-project-instruction-header");
  const back = button("Back to lesson", "exit", "btn btn-outline btn-sm");
  instructionHeader.append(
    back,
    element("p", "course-learning-eyebrow", "GUIDED PROJECT"),
    element("p", "python-project-course-title", courseTitle || "Python Beginner")
  );
  const projectHeading = element("h1", "python-project-heading", "Personal Introduction Generator");
  const overview = element("section", "python-project-overview");
  overview.append(
    element("h2", "python-project-overview-title", "What you are building"),
    element("p", "python-project-brief-copy", FINAL_PROJECT_BRIEF.objective),
    element("p", "python-project-brief-copy", FINAL_PROJECT_BRIEF.scenario),
    element("h3", "python-project-section-title", "Sample output (example, not code)"),
    element("pre", "python-project-sample-output", FINAL_PROJECT_BRIEF.sampleOutput)
  );
  const stepCount = element("p", "python-project-step-count");
  const progressTrack = element("div", "python-project-progress-track");
  progressTrack.setAttribute("role", "progressbar");
  progressTrack.setAttribute("aria-label", "Project steps completed");
  progressTrack.setAttribute("aria-valuemin", "0");
  progressTrack.setAttribute("aria-valuemax", String(PROJECT_STEPS.length));
  const progressBar = element("span", "python-project-progress-bar");
  progressTrack.append(progressBar);
  const stepList = element("nav", "python-project-steps-top");
  stepList.setAttribute("aria-label", "Project steps");
  const stepHeading = element("h2", "python-project-step-title");
  const objective = element("p", "python-project-objective");
  const taskLabel = element("h3", "python-project-section-title", "Your task");
  const instructions = document.createElement("ol");
  instructions.className = "python-project-instructions-list";
  const expected = element("p", "python-project-expected");
  const hintButton = button("Show hint 1 of 3", "hint", "python-project-hint-button");
  hintButton.setAttribute("aria-expanded", "false");
  const hintCopy = element("p", "python-project-hint-copy", "Try the step first. Show one hint at a time when you need help.");
  const hintList = element("ol", "python-project-hint-list");
  hintList.hidden = true;
  const hints = element("div", "python-project-hints");
  hints.append(hintCopy, hintList, hintButton);
  let hintRevealed = 0;

  const brief = document.createElement("details");
  brief.className = "python-project-brief";
  const briefSummary = document.createElement("summary");
  briefSummary.textContent = "Project requirements and self-review checklist";
  brief.append(briefSummary);
  brief.append(element("h3", "python-project-section-title", "Requirements"));
  const requirementsList = document.createElement("ol");
  requirementsList.className = "python-project-brief-list";
  for (const requirement of FINAL_PROJECT_BRIEF.requirements) {
    requirementsList.append(element("li", "", requirement));
  }
  brief.append(requirementsList);
  brief.append(element("h3", "python-project-section-title", "Self-review checklist (not automatically graded)"));
  const selfReview = document.createElement("ul");
  selfReview.className = "python-project-brief-list";
  for (const item of FINAL_PROJECT_BRIEF.selfReview) {
    selfReview.append(element("li", "", item));
  }
  brief.append(selfReview, element("p", "python-project-brief-note", FINAL_PROJECT_BRIEF.noSolutionNote));
  const feedback = element("p", "python-project-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  const storageNotice = element("p", "python-project-storage-notice");
  storageNotice.setAttribute("role", "status");
  const resetSavedProgress = button("Reset saved project data", "reset-storage");
  resetSavedProgress.hidden = true;
  const stepNavigation = element("div", "python-project-step-navigation");
  const previous = button("Previous step", "previous");
  const next = button("Continue", "next", "btn btn-primary btn-sm");
  stepNavigation.append(previous, next);
  instructionPane.append(
    instructionHeader,
    projectHeading,
    overview,
    stepCount,
    progressTrack,
    brief,
    stepHeading,
    objective,
    taskLabel,
    instructions,
    expected,
    hints,
    feedback,
    storageNotice,
    resetSavedProgress,
    stepNavigation
  );

  const editorPane = element("section", "python-project-editor-pane");
  const editorHeader = element("header", "python-project-editor-header");
  editorHeader.append(
    element("p", "python-project-section-title", "Your code"),
    element("span", "python-project-filename", "personal_introduction.py")
  );
  const editorActions = element("div", "python-project-editor-actions");
  const run = button("Run Code", "run", "btn btn-outline btn-sm");
  const check = button("Check Solution", "check", "btn btn-primary btn-sm");
  const resetCode = button("Reset Code", "reset-code");
  editorActions.append(run, check, resetCode);
  const { editor, input, updateHighlight } = createEditor();

  const consolePanel = element("section", "python-project-console");
  const consoleHeader = element("header", "python-project-console-header");
  consoleHeader.append(
    element("p", "python-project-section-title", "Console"),
    element("span", "python-project-runtime-label", "Python · browser runtime")
  );
  const consoleOutput = element("pre", "python-project-console-output", "Run your code to see output.");
  consoleOutput.setAttribute("role", "log");
  consoleOutput.setAttribute("aria-live", "polite");
  const consoleError = element("pre", "python-project-console-error");
  consoleError.setAttribute("role", "alert");
  consolePanel.append(consoleHeader, consoleOutput, consoleError);
  editorPane.append(editorHeader, editorActions, editor, consolePanel);
  root.append(stepList, instructionPane, editorPane);

  function storeProgress() {
    progress.activeStep = currentStep;
    progress.draft = code;
    if (!storage || needsStorageReset) return false;
    try {
      saveProjectProgress(storage, studentId, lessonId, progress);
      storageMessage = "";
      needsStorageReset = false;
      return true;
    } catch (error) {
      storageMessage = error.message || "Project progress could not be saved.";
      return false;
    }
  }

  function setFeedback(message, kind = "") {
    feedback.textContent = message;
    feedback.className = `python-project-feedback${kind ? ` ${kind}` : ""}`;
  }

  function setOutput(result) {
    consoleOutput.textContent = result.stdout || (result.ok ? "(No output)" : "");
    consoleError.textContent = [result.stderr, result.error].filter(Boolean).join("\n");
  }

  function renderStepList() {
    stepList.replaceChildren(...PROJECT_STEPS.map((step, index) => {
      const completed = index < progress.completedCode.length;
      const stepButton = button(
        `${completed ? "✓" : index + 1}  ${step.title}`,
        "select-step",
        "python-project-step-button top"
      );
      stepButton.dataset.stepIndex = String(index);
      stepButton.disabled = index > progress.completedCode.length || busy;
      stepButton.classList.toggle("completed", completed);
      stepButton.classList.toggle("current", index === currentStep);
      if (index === currentStep) stepButton.setAttribute("aria-current", "step");
      stepButton.setAttribute(
        "aria-label",
        `Step ${index + 1}: ${step.title}${completed ? ", completed" : ""}${index > progress.completedCode.length ? ", locked" : ""}`
      );
      return stepButton;
    }));
  }

  function render() {
    const step = PROJECT_STEPS[currentStep];
    stepCount.textContent = `${progress.completedCode.length} of ${PROJECT_STEPS.length} steps complete · saved in this browser`;
    progressTrack.setAttribute("aria-valuenow", String(progress.completedCode.length));
    progressBar.style.width = `${(progress.completedCode.length / PROJECT_STEPS.length) * 100}%`;
    stepHeading.textContent = `Step ${currentStep + 1}: ${step.title}`;
    objective.textContent = step.objective;
    instructions.replaceChildren(...step.instructions.map((text) => element("li", "", text)));
    expected.textContent = `Expected behaviour: ${step.expected}`;
    hintRevealed = 0;
    hintList.replaceChildren();
    hintList.hidden = true;
    hintCopy.hidden = false;
    hintButton.hidden = false;
    hintButton.textContent = "Show hint 1 of 3";
    hintButton.setAttribute("aria-expanded", "false");
    storageNotice.textContent = storageMessage;
    storageNotice.hidden = !storageMessage;
    resetSavedProgress.hidden = !needsStorageReset;
    previous.disabled = currentStep === 0 || busy;
    next.disabled = !currentPass || currentStep === PROJECT_STEPS.length - 1 || busy;
    next.textContent = currentStep === PROJECT_STEPS.length - 1
      ? "All steps complete"
      : "Continue";
    run.disabled = busy;
    check.disabled = busy;
    resetCode.disabled = busy;
    input.disabled = busy;
    renderStepList();
    if (input.value !== code) input.value = code;
    updateHighlight();
  }

  function updateCode(nextCode) {
    code = nextCode.slice(0, MAX_STUDENT_CODE_LENGTH);
    currentPass = progress.completedCode[currentStep] === code;
    progress.draft = code;
    setFeedback("");
    storeProgress();
    next.disabled = !currentPass || currentStep === PROJECT_STEPS.length - 1 || busy;
    storageNotice.textContent = storageMessage;
    storageNotice.hidden = !storageMessage;
  }

  async function finishProject() {
    if (progress.completedCode.length !== PROJECT_STEPS.length) {
      setFeedback("Complete every project step before finishing the project.", "error");
      render();
      return;
    }

    busy = true;
    setFeedback("Rechecking every project step before marking the project complete…");
    render();
    try {
      for (let index = 0; index < PROJECT_STEPS.length; index += 1) {
        const savedCode = progress.completedCode[index];
        const result = await runner.run(savedCode);
        const validation = validateProjectStep(
          index,
          savedCode,
          result.stdout,
          result.ok ? "" : result.error
        );
        if (validation.passed) continue;

        progress.completedCode.length = index;
        currentStep = index;
        code = savedCode;
        currentPass = false;
        setOutput(result);
        storeProgress();
        setFeedback(
          `Step ${index + 1} needs another check before the project can be completed. ${validation.feedback}`,
          "error"
        );
        return;
      }

      if (storeProgress()) {
        setFeedback(
          "All project steps passed. You completed the Final Project. Its checkpoints are saved in this browser only; this does not change your course progress.",
          "success"
        );
      } else {
        setFeedback(
          `All project steps passed, but your checkpoints could not be saved in this browser: ${storageMessage || "storage is unavailable."}`,
          "error"
        );
      }
    } catch (error) {
      setFeedback(
        `Project checks passed, but project completion could not be saved in this browser: ${error.message || "Try again."}`,
        "error"
      );
    } finally {
      busy = false;
      render();
    }
  }

  async function runCode(checkSolution) {
    if (busy) return;
    code = input.value;
    progress.draft = code;
    storeProgress();
    busy = true;
    run.textContent = "Running…";
    check.textContent = checkSolution ? "Checking…" : "Check Solution";
    setFeedback("Starting the browser Python runtime…");
    render();
    let result;
    try {
      result = await runner.run(code);
    } catch (error) {
      result = { ok: false, stdout: "", stderr: "", error: error.message || "Python could not run." };
    }
    if (!root.isConnected) return;
    setOutput(result);
    run.textContent = "Run Code";
    check.textContent = "Check Solution";
    busy = false;

    if (!checkSolution) {
      if (!result.ok) {
        currentPass = false;
        setFeedback("Python reported an error. Read the console, correct the code, and run it again.", "error");
      } else {
        setFeedback("Code ran in your browser. Review the output, then check the requirements.");
      }
      render();
      return;
    }

    const validation = validateProjectStep(
      currentStep,
      code,
      result.stdout,
      result.ok ? "" : result.error
    );
    currentPass = validation.passed;
    if (validation.passed) {
      progress.completedCode[currentStep] = code;
      progress.completedCode.length = Math.max(progress.completedCode.length, currentStep + 1);
      setFeedback(validation.feedback, "success");
      storeProgress();
      render();
      if (currentStep === PROJECT_STEPS.length - 1) await finishProject();
    } else {
      setFeedback(validation.feedback, "error");
      storeProgress();
      render();
    }
  }

  function selectStep(index) {
    if (
      busy
      || !Number.isInteger(index)
      || index < 0
      || index > progress.completedCode.length
      || index >= PROJECT_STEPS.length
    ) return;
    currentStep = index;
    if (index < progress.completedCode.length) {
      code = progress.completedCode[index];
    }
    progress.activeStep = currentStep;
    progress.draft = code;
    currentPass = progress.completedCode[currentStep] === code;
    setFeedback("");
    setOutput({ ok: true, stdout: "", stderr: "", error: "" });
    storeProgress();
    render();
    input.focus({ preventScroll: true });
  }

  root.addEventListener("click", async (event) => {
    const target = event.target instanceof Element
      ? event.target.closest("[data-project-action]")
      : null;
    if (!target || target.disabled) return;
    const action = target.dataset.projectAction;

    if (action === "exit") {
      runner.cancel();
      onExit();
    } else if (action === "hint") {
      const step = PROJECT_STEPS[currentStep];
      if (hintRevealed < step.hints.length) {
        hintList.append(element("li", "", step.hints[hintRevealed]));
        hintRevealed += 1;
      }
      hintList.hidden = hintRevealed === 0;
      hintCopy.hidden = hintRevealed > 0;
      const allShown = hintRevealed >= step.hints.length;
      hintButton.hidden = allShown;
      hintButton.textContent = allShown ? "" : `Show hint ${hintRevealed + 1} of ${step.hints.length}`;
      hintButton.setAttribute("aria-expanded", String(hintRevealed > 0));
    } else if (action === "previous") {
      selectStep(currentStep - 1);
    } else if (action === "next") {
      selectStep(currentStep + 1);
    } else if (action === "select-step") {
      selectStep(Number(target.dataset.stepIndex));
    } else if (action === "run") {
      await runCode(false);
    } else if (action === "check") {
      await runCode(true);
    } else if (action === "reset-code") {
      code = currentStep > 0
        ? progress.completedCode[currentStep - 1] || PROJECT_INITIAL_CODE
        : PROJECT_INITIAL_CODE;
      input.value = code;
      updateHighlight();
      currentPass = progress.completedCode[currentStep] === code;
      setOutput({ ok: true, stdout: "", stderr: "", error: "" });
      setFeedback("Code reset to the previous checkpoint. Add this step’s changes and run it.");
      storeProgress();
      render();
      input.focus({ preventScroll: true });
    } else if (action === "reset-storage") {
      if (!storage || !window.confirm("Clear this student's saved project draft and step checkpoints?")) return;
      try {
        storage.removeItem(storageKey);
        progress = createProjectProgress();
        currentStep = 0;
        code = progress.draft;
        currentPass = false;
        storageMessage = "";
        needsStorageReset = false;
        storeProgress();
        setFeedback("Saved project data was reset. Start again with the first step.");
        render();
      } catch (error) {
        storageMessage = error.message || "Saved project data could not be reset.";
        render();
      }
    }
  });

  input.addEventListener("input", () => updateCode(input.value));
  render();
  storeProgress();
  if (progress.completedCode.length === PROJECT_STEPS.length) {
    setFeedback(
      "All seven steps are complete. This project's completion and checkpoints are saved in this browser only; this does not change your course progress.",
      "success"
    );
  }

  return {
    element: root,
    destroy() {
      runner.cancel();
    }
  };
}
