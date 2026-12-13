import {
  enrollInFreeCourse,
  loadCourseModules,
  loadCoursesPage,
  markLessonComplete
} from "/assets/learning-data.js";
import { renderLessonMarkdown } from "/assets/lesson-markdown.js";
import {
  getPythonProjectLesson,
  getPythonPractice,
  isPythonProjectLesson,
  projectCompletedInStorage,
  PYTHON_COURSE_SLUG,
  stripEmbeddedPythonProject,
  validatePractice
} from "/assets/python-learning.mjs";
import { createPythonRunner } from "/assets/python-runner.mjs";
import { mountPythonProject } from "/assets/python-project.mjs";
import {
  getPythonGuidedLesson,
  isPythonGuidedLesson,
  mountPythonGuidedLesson
} from "/assets/python-guided.mjs";

const $ = (selector) => document.querySelector(selector);
const courseSearch = $("#courseSearch");
const globalSearch = $("#globalSearch");
const filterDifficulty = $("#filterDifficulty");
const filterLanguage = $("#filterLanguage");
const sortBy = $("#sortBy");
const topicChips = $("#topicChips");
const courseGrid = $("#courseGrid");
const courseEmpty = $("#courseEmpty");
const courseLoading = $("#courseLoading");
const myCourseGrid = $("#myCourseGrid");
const myCourseEmpty = $("#myCourseEmpty");
const myCourseLoading = $("#myCourseLoading");
const toast = $("#toast");
const dialog = $("#courseDialog");
const dialogTitle = $("#courseDialogTitle");
const dialogBody = $("#courseDialogBody");
const courseLearningProgress = $("#courseLearningProgress");
const courseSidebarToggle = $("#courseSidebarToggle");

const state = {
  query: "",
  language: "all",
  level: "all",
  sort: "title",
  data: null,
  toastTimer: 0,
  courseLoadId: 0,
  learning: null,
  pythonRunner: null,
  pythonProject: null,
  guidedLesson: null
};

const initialQuery = new URLSearchParams(location.search).get("q") || "";
state.query = initialQuery;
if (courseSearch) courseSearch.value = initialQuery;
if (globalSearch) globalSearch.value = initialQuery;

const levelOrder = { Basic: 0, Intermediate: 1, Advanced: 2 };
const languageClass = (language) => {
  const value = String(language || "").toLowerCase();
  if (value.includes("python")) return "media-python";
  if (value.includes("java")) return "media-java";
  if (value.includes("c++") || value === "c") return "media-c";
  return "media-dsa";
};

function slugify(value) {
  return String(value || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function coursePath(course, lesson) {
  const base = `/courses/${slugify(course?.slug || course?.title) || "course"}`;
  return lesson ? `${base}/${slugify(lesson.title)}` : base;
}

let suppressUrlPush = false;

function syncCourseUrl(course, lesson, mode) {
  const url = course ? coursePath(course, lesson) : "/courses";
  if (location.pathname === url) return;
  if (mode === "push") history.pushState({}, "", url);
  else history.replaceState({}, "", url);
}

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2800);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createButton(text, className, action, disabled = false) {
  const button = element("button", className, text);
  button.type = "button";
  button.dataset.courseAction = action;
  button.disabled = disabled;
  return button;
}

function getPythonRunner() {
  if (!state.pythonRunner) state.pythonRunner = createPythonRunner();
  return state.pythonRunner;
}

function renderPythonPractice(practice) {
  const section = element("section", "python-practice");
  section.dataset.practiceId = practice.id;
  section.dataset.lessonOrder = String(practice.lessonOrder);
  section.append(
    element("p", "course-learning-eyebrow", "QUICK PRACTICE"),
    element("h2", "python-practice-title", practice.title),
    element("p", "python-practice-prompt", practice.prompt)
  );

  if (practice.kind === "choice") {
    const options = document.createElement("fieldset");
    options.className = "python-practice-options";
    options.append(element("legend", "", "Choose one answer"));
    for (const option of practice.options) {
      const label = element("label", "python-practice-option");
      const input = document.createElement("input");
      input.type = "radio";
      input.name = practice.id;
      input.value = option.value;
      label.append(input, element("span", "", option.label));
      options.append(label);
    }
    section.append(options);
  } else if (practice.kind === "text") {
    const answer = document.createElement("input");
    answer.className = "python-practice-answer";
    answer.type = "text";
    answer.autocomplete = "off";
    answer.setAttribute("aria-label", "Your answer");
    answer.placeholder = "Type your answer";
    section.append(answer);
  } else {
    const editorLabel = element("label", "python-practice-editor-label", "Your Python code");
    const editor = document.createElement("textarea");
    editor.className = "python-practice-editor";
    editor.setAttribute("aria-label", "Python practice code");
    editor.setAttribute("spellcheck", "false");
    editor.value = practice.starterCode;
    section.append(editorLabel, editor);
  }

  const actions = element("div", "python-practice-actions");
  if (practice.kind === "code") {
    actions.append(
      createButton("Run Code", "btn btn-outline btn-sm", "run-python-practice"),
      createButton("Check Answer", "btn btn-primary btn-sm", "check-python-practice"),
      createButton("Reset Code", "btn btn-outline btn-sm", "reset-python-practice")
    );
  } else {
    actions.append(createButton("Check Answer", "btn btn-primary btn-sm", "check-python-practice"));
  }
  const hint = document.createElement("details");
  hint.className = "python-practice-hint";
  hint.append(
    element("summary", "", "Show hint"),
    element("p", "", practice.hint)
  );
  const output = element("pre", "python-practice-output");
  output.setAttribute("aria-label", "Python practice output");
  output.hidden = true;
  const feedback = element("p", "python-practice-feedback");
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  section.append(actions, hint, output, feedback);
  return section;
}

function formatPrice(price) {
  return Number(price) === 0
    ? "Free"
    : `₹${Number(price).toLocaleString("en-IN")}`;
}

function enrollmentFor(courseId) {
  return state.data.enrollments.find((enrollment) => enrollment.course_id === courseId);
}

function progressFor(courseId) {
  return state.data.progressByCourse.get(courseId) || {
    completed: 0,
    total: 0,
    percent: 0,
    completedLessonIds: []
  };
}

function addCompletedLesson(courseId, lessonId) {
  const current = progressFor(courseId);
  if (current.completedLessonIds.includes(lessonId)) return;
  const completedLessonIds = [...current.completedLessonIds, lessonId];
  const completed = Math.min(current.total, current.completed + 1);
  state.data.progressByCourse.set(courseId, {
    ...current,
    completed,
    percent: current.total ? Math.round((completed / current.total) * 100) : 0,
    completedLessonIds
  });
}

function projectCompletedFor(lessonId) {
  if (!state.data?.user?.id || !lessonId) return false;
  try {
    return projectCompletedInStorage(window.localStorage, state.data.user.id, lessonId);
  } catch {
    return false;
  }
}

function applyProjectState(projectButton, completed, active) {
  if (!projectButton) return;
  const icon = projectButton.querySelector(".course-learning-project-icon");
  if (icon) {
    icon.classList.toggle("completed", completed);
    icon.textContent = completed ? "✓" : "✦";
  }
  const stateLabel = projectButton.querySelector(".course-learning-project-state");
  if (stateLabel) {
    stateLabel.textContent = completed
      ? "Completed on this device"
      : "Start Final Project · 7 coding steps";
  }
  projectButton.classList.toggle("active", active);
  if (active) projectButton.setAttribute("aria-current", "page");
  else projectButton.removeAttribute("aria-current");
  projectButton.setAttribute(
    "aria-label",
    `Final Project: Personal Introduction Generator${completed ? ", completed on this device" : ""}${active ? ", current activity" : ""}`
  );
}

function progressWidget(progress, label, className) {
  const widget = element("div", className);
  const copy = element("div", "course-learning-progress-copy");
  copy.append(
    element("span", "", label),
    element(
      "span",
      "course-learning-progress-value",
      progress.total
        ? `${progress.completed} of ${progress.total} · ${progress.percent}%`
        : "No published lessons"
    )
  );
  const track = element("div", "course-learning-progress-track");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-label", `${label} completion`);
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", "100");
  track.setAttribute("aria-valuenow", String(progress.percent));
  const bar = element("span", "course-learning-progress-bar");
  bar.style.width = `${progress.percent}%`;
  track.append(bar);
  widget.append(copy, track);
  return widget;
}

function createCourseCard(course) {
  const enrollment = enrollmentFor(course.id);
  const progress = progressFor(course.id);
  const language = String(course.programming_language || "");
  const level = String(course.level || "");
  const card = element("article", "course-card");
  card.dataset.courseId = course.id;
  card.dataset.title = course.title || "";
  card.dataset.level = level;
  card.dataset.language = language;
  card.dataset.price = String(course.price_inr);

  const media = element("div", `course-media ${languageClass(language)}`);
  media.setAttribute("aria-hidden", "true");
  media.append(
    element("span", "media-glyph", language.slice(0, 3)),
    element("span", "media-code", "</>")
  );

  const body = element("div", "course-body");
  const row = element("div", "course-row");
  row.append(
    element("span", `badge level-badge level-${level.toLowerCase()}`, level),
    element("span", "course-hours", language)
  );
  const title = element("h3", "course-title", course.title || "");
  const description = element("p", "course-desc", course.description || "Explore the course curriculum and lessons.");
  const meta = element("div", "course-meta", enrollment
    ? `${progress.completed} of ${progress.total} lessons completed`
    : "Structured modules and lessons");
  const footer = element("div", "course-foot");
  footer.append(element("span", "price", formatPrice(course.price_inr)));

  if (enrollment) {
    footer.append(createButton(
      progress.total > 0 && progress.percent >= 100 ? "Review course" : "Continue",
      "btn btn-primary btn-sm",
      "continue"
    ));
  } else if (Number(course.price_inr) === 0) {
    footer.append(createButton("Enroll", "btn btn-primary btn-sm", "enroll"));
  } else {
    footer.append(createButton("Paid enrollment unavailable", "btn btn-outline btn-sm", "paid", true));
  }
  footer.append(createButton("View curriculum", "btn btn-outline btn-sm", "details"));
  body.append(row, title, description, meta, footer);
  card.append(media, body);
  return card;
}

function createMyCourseCard(enrollment) {
  const course = state.data.courses.find((item) => item.id === enrollment.course_id);
  if (!course) return null;

  const progress = progressFor(course.id);
  const complete = progress.total > 0 && progress.percent === 100;
  const card = element("article", "my-card");
  card.dataset.courseId = course.id;
  const head = element("div", "my-head");
  const media = element("div", `my-media ${languageClass(course.programming_language)}-sm`);
  media.setAttribute("aria-hidden", "true");
  const copy = element("div", "my-copy");
  const title = element("h3", "my-title", course.title || "");
  const status = element("div", "my-status");
  status.append(
    element("span", "status status-done-soft", complete ? "Completed" : "In Progress"),
    element("span", "body-sm", `• ${progress.percent}% completed`)
  );
  copy.append(title, status);
  head.append(media, copy);

  const track = element("div", "progress");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-label", `${course.title || ""} progress`);
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", "100");
  track.setAttribute("aria-valuenow", String(progress.percent));
  const bar = element("span", "progress-bar");
  bar.style.width = `${progress.percent}%`;
  track.append(bar);

  const details = element(
    "p",
    "my-meta body-sm",
    progress.total
      ? `${progress.completed} of ${progress.total} lessons complete`
      : "No published lessons yet"
  );
  const footer = element("div", "my-foot");
  footer.append(createButton(
    complete ? "Review course" : "Continue learning",
    "btn btn-primary btn-sm",
    "continue",
    progress.total === 0
  ));
  card.append(head, track, details, footer);
  return card;
}

function populateLanguageFilters(courses) {
  const languages = [...new Set(courses.map((course) => course.programming_language))]
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  filterLanguage.replaceChildren(new Option("Language: All", "all"));
  for (const language of languages) {
    filterLanguage.add(new Option(language, language));
  }

  const allChip = topicChips.querySelector('[data-topic="all"]');
  topicChips.replaceChildren(allChip);
  for (const language of languages) {
    const chip = element("button", "chip", language);
    chip.type = "button";
    chip.dataset.topic = language;
    chip.setAttribute("aria-pressed", "false");
    topicChips.append(chip);
  }
  if (state.language !== "all" && !languages.includes(state.language)) state.language = "all";
  setLanguage(state.language);
}

function setLanguage(value) {
  state.language = value || "all";
  if (filterLanguage) filterLanguage.value = state.language;
  topicChips?.querySelectorAll(".chip").forEach((chip) => {
    const active = (chip.dataset.topic || "all") === state.language;
    chip.classList.toggle("active", active);
    chip.setAttribute("aria-pressed", String(active));
  });
}

function matches(course) {
  const query = state.query.trim().toLowerCase();
  const text = `${course.title || ""} ${course.description || ""} ${course.programming_language || ""}`.toLowerCase();
  return (!query || text.includes(query))
    && (state.language === "all" || course.programming_language === state.language)
    && (state.level === "all" || course.level === state.level);
}

function compareCourses(a, b) {
  if (state.sort === "price") return Number(a.price_inr) - Number(b.price_inr);
  if (state.sort === "level") return (levelOrder[a.level] ?? 99) - (levelOrder[b.level] ?? 99);
  return String(a.title || "").localeCompare(String(b.title || ""));
}

function render() {
  if (window.__edunexaSsrCatalogue) return;
  if (!state.data) return;
  const visible = state.data.courses.filter(matches).sort(compareCourses);
  courseGrid.replaceChildren(...visible.map(createCourseCard));
  courseEmpty.textContent = state.data.courses.length
    ? "No courses match your filters."
    : "No published courses are available yet.";
  courseEmpty.hidden = visible.length > 0;

  const enrolled = state.data.enrollments
    .map(createMyCourseCard)
    .filter(Boolean);
  myCourseGrid.replaceChildren(...enrolled);
  myCourseEmpty.hidden = enrolled.length > 0;
}

async function refresh() {
  state.data = await loadCoursesPage();
  populateLanguageFilters(state.data.courses);
  render();
}

function setSidebarOpen(open) {
  const layout = dialogBody.querySelector(".course-learning-layout");
  if (!layout) return;
  layout.classList.toggle("sidebar-open", open);
  courseSidebarToggle.setAttribute("aria-expanded", String(open));
}

function courseLessonList(modules) {
  return modules.flatMap((module) => module.lessons);
}

function renderCourseSidebar(courseId, modules, activeLessonId) {
  const enrolled = Boolean(enrollmentFor(courseId));
  const completed = new Set(progressFor(courseId).completedLessonIds);
  const course = state.data.courses.find((item) => item.id === courseId);
  const sidebar = element("aside", "course-learning-sidebar");
  sidebar.id = "courseLearningSidebar";
  sidebar.append(
    element("p", "course-learning-sidebar-label", "COURSE OUTLINE"),
    progressWidget(progressFor(courseId), "Course progress", "course-learning-sidebar-progress")
  );
  const nav = element("nav", "course-learning-modules");
  nav.setAttribute("aria-label", "Course modules and lessons");

  if (!modules.length) {
    nav.append(element("p", "course-learning-empty", "No modules are available for this course yet."));
    sidebar.append(nav);
    return sidebar;
  }

  const firstModuleWithLessons = modules.find((module) => module.lessons.length);
  for (const module of modules) {
    const section = document.createElement("details");
    section.className = "course-learning-module";
    section.dataset.moduleId = module.id;
    section.open = module.lessons.some((lesson) => lesson.id === activeLessonId)
      || (!activeLessonId && module === firstModuleWithLessons);
    const summary = document.createElement("summary");
    summary.append(
      element("span", "course-learning-module-title", module.title),
      element(
        "span",
        "course-learning-module-count",
        enrolled ? `${module.lessons.length} ${module.lessons.length === 1 ? "lesson" : "lessons"}` : "Locked"
      )
    );
    section.append(summary);
    if (module.description) {
      section.append(element("p", "course-learning-module-description", module.description));
    }

    if (!enrolled) {
      section.append(element("p", "course-learning-empty", "Enroll to access lesson content."));
    } else if (!module.lessons.length) {
      section.append(element("p", "course-learning-empty", "No published lessons in this module yet."));
    } else {
      const completedCount = module.lessons.filter((lesson) => completed.has(lesson.id)).length;
      const moduleProgress = {
        completed: completedCount,
        total: module.lessons.length,
        percent: Math.round((completedCount / module.lessons.length) * 100)
      };
      section.append(progressWidget(moduleProgress, "Module progress", "course-learning-module-progress"));
      const lessons = element("div", "course-learning-lessons");
      for (const lesson of module.lessons) {
        const isCompleted = completed.has(lesson.id);
        const button = createButton(
          "",
          "course-learning-lesson",
          "open-lesson"
        );
        button.dataset.lessonId = lesson.id;
        button.dataset.courseId = courseId;
        if (lesson.id === activeLessonId) {
          button.classList.add("active");
          button.setAttribute("aria-current", "page");
        }
        button.setAttribute(
          "aria-label",
          `${lesson.title}${isCompleted ? ", completed" : ""}${lesson.id === activeLessonId ? ", current lesson" : ""}`
        );
        button.append(
          element("span", `course-learning-lesson-indicator${isCompleted ? " completed" : ""}`,
            isCompleted ? "Done" : String(lesson.sort_order)),
          element("span", "course-learning-lesson-title", lesson.title),
          element("span", "course-learning-lesson-state", isCompleted ? "Completed" : "")
        );
        lessons.append(button);
      }
      section.append(lessons);

      const projectLesson = getPythonProjectLesson(course, module);
      if (projectLesson) {
        const isActive = Boolean(
          state.learning?.projectOpen
          && state.learning.courseId === courseId
          && state.learning.lessonId === projectLesson.id
        );
        const projectSection = element("section", "course-learning-project-section");
        projectSection.append(element("p", "course-learning-project-label", "FINAL PROJECT"));
        const projectButton = createButton(
          "",
          "course-learning-project",
          "start-python-project"
        );
        projectButton.dataset.lessonId = projectLesson.id;
        projectButton.dataset.courseId = courseId;
        projectButton.append(
          element("span", "course-learning-project-icon"),
          element("span", "course-learning-project-title", "Personal Introduction Generator"),
          element("span", "course-learning-project-state")
        );
        applyProjectState(projectButton, projectCompletedFor(projectLesson.id), isActive);
        projectSection.append(projectButton);
        section.append(projectSection);
      }
    }
    nav.append(section);
  }
  sidebar.append(nav);
  return sidebar;
}

function renderLessonArea(courseId, modules, lessonId) {
  const main = element("main", "course-learning-main");
  const reading = element("div", "course-learning-reading");
  const course = state.data.courses.find((item) => item.id === courseId);
  const lessons = courseLessonList(modules);
  const lessonIndex = lessons.findIndex((lesson) => lesson.id === lessonId);
  const lesson = lessons[lessonIndex];

  if (!lesson) {
    reading.append(
      element("p", "course-learning-eyebrow", "YOUR COURSE"),
      element("h1", "course-learning-welcome", course?.title || "Course learning"),
      element("p", "course-learning-description",
        course?.description || "Choose a lesson from the course outline to begin.")
    );
    const firstLesson = enrolledForCourse(courseId) ? lessons[0] : null;
    if (firstLesson) {
      const start = createButton("Start course", "btn btn-primary", "open-lesson");
      start.dataset.lessonId = firstLesson.id;
      start.dataset.courseId = courseId;
      reading.append(start);
    } else if (!enrolledForCourse(courseId)) {
      reading.append(element("p", "course-learning-empty", "Enroll in this course to access lesson content."));
    } else if (modules.length && modules.every((module) => !module.lessons.length)) {
      reading.append(element("p", "course-learning-empty", "No published lessons are available in this course yet."));
    }
    main.append(reading);
    return main;
  }

  const module = modules.find((item) => item.lessons.some((entry) => entry.id === lesson.id));
  const guidedCurriculum = isPythonGuidedLesson(course, module, lesson)
    ? getPythonGuidedLesson(Number(lesson.sort_order))
    : null;

  if (guidedCurriculum) {
    const completedInCourse = progressFor(courseId).completedLessonIds.includes(lesson.id);
    try {
      const guided = mountPythonGuidedLesson({
        lesson: guidedCurriculum,
        lessonId: lesson.id,
        studentId: state.data.user.id,
        moduleTitle: module?.title || "Python Module 1",
        runner: getPythonRunner(),
        completed: completedInCourse,
        async onComplete() {
          await markLessonComplete(lesson.id);
          addCompletedLesson(courseId, lesson.id);
          updateLessonCompletionDisplay(courseId, lesson.id);
          render();
          showToast("Lesson completion saved.");
        }
      });
      state.guidedLesson = guided;
      main.classList.add("course-learning-main--guided");
      main.append(guided.element);
      return main;
    } catch (error) {
      main.classList.add("course-learning-main--guided");
      main.append(element(
        "p",
        "course-learning-empty",
        `The guided lesson workspace could not be opened: ${error.message || "unexpected error"}. The lesson text is shown below as a fallback.`
      ));
    }
  }

  const isProject = isPythonProjectLesson(course, module, lesson);
  const lessonContent = isProject
    ? stripEmbeddedPythonProject(lesson.content || "")
    : lesson.content || "No lesson content is available yet.";
  let lessonBody;
  try {
    lessonBody = renderLessonMarkdown(lessonContent || "No lesson content is available yet.");
  } catch {
    lessonBody = element("pre", "lesson-markdown", lessonContent || "");
  }
  reading.append(
    element("p", "course-learning-breadcrumb", `${module?.title || "Course"} · Lesson ${lesson.sort_order}`),
    element("h1", "course-learning-lesson-heading", lesson.title),
    lessonBody
  );
  if (course.slug === PYTHON_COURSE_SLUG && module?.sort_order === 1) {
    const practice = getPythonPractice(lesson.sort_order);
    if (practice) reading.append(renderPythonPractice(practice));
  }

  const controls = element("nav", "course-learning-controls");
  controls.setAttribute("aria-label", "Lesson navigation");
  const previous = createButton(
    "Previous lesson",
    "btn btn-outline btn-sm",
    "open-lesson",
    lessonIndex === 0
  );
  const next = createButton(
    lessonIndex === lessons.length - 1 ? "End of course" : "Next lesson",
    "btn btn-primary btn-sm",
    "open-lesson",
    lessonIndex === lessons.length - 1
  );
  for (const button of [previous, next]) {
    button.dataset.courseId = courseId;
  }
  if (lessonIndex > 0) previous.dataset.lessonId = lessons[lessonIndex - 1].id;
  if (lessonIndex + 1 < lessons.length) next.dataset.lessonId = lessons[lessonIndex + 1].id;
  controls.append(previous, next);
  reading.append(controls);

  if (progressFor(courseId).completedLessonIds.includes(lesson.id)) {
    reading.append(element("p", "course-learning-complete", "Lesson completed and saved."));
  } else {
    const complete = createButton("Mark lesson as complete", "btn btn-primary", "complete-lesson");
    complete.dataset.courseId = courseId;
    complete.dataset.lessonId = lesson.id;
    reading.append(complete);
  }
  main.append(reading);
  return main;
}

function enrolledForCourse(courseId) {
  return Boolean(enrollmentFor(courseId));
}

function updateProgressWidget(widget, progress) {
  if (!widget) return;
  const value = widget.querySelector(".course-learning-progress-value");
  if (value) {
    value.textContent = progress.total
      ? `${progress.completed} of ${progress.total} · ${progress.percent}%`
      : "No published lessons";
  }
  const track = widget.querySelector(".course-learning-progress-track");
  if (track) track.setAttribute("aria-valuenow", String(progress.percent));
  const bar = widget.querySelector(".course-learning-progress-bar");
  if (bar) bar.style.width = `${progress.percent}%`;
}

function updateLessonCompletionDisplay(courseId, lessonId) {
  const layout = dialogBody.querySelector(".course-learning-layout");
  if (!layout) return;
  const courseProgress = progressFor(courseId);
  updateProgressWidget(
    courseLearningProgress.querySelector(".course-learning-overall-progress"),
    courseProgress
  );
  updateProgressWidget(
    layout.querySelector(".course-learning-sidebar-progress"),
    courseProgress
  );

  const lessonButton = [...layout.querySelectorAll(".course-learning-lesson")]
    .find((button) => button.dataset.lessonId === lessonId);
  if (!lessonButton) return;
  const indicator = lessonButton.querySelector(".course-learning-lesson-indicator");
  if (indicator) {
    indicator.classList.add("completed");
    indicator.textContent = "Done";
  }
  const stateLabel = lessonButton.querySelector(".course-learning-lesson-state");
  if (stateLabel) stateLabel.textContent = "Completed";
  const title = lessonButton.querySelector(".course-learning-lesson-title")?.textContent || "";
  lessonButton.setAttribute(
    "aria-label",
    `${title}, completed${lessonButton.classList.contains("active") ? ", current lesson" : ""}`
  );

  const section = lessonButton.closest(".course-learning-module");
  const module = state.learning?.modules?.find((entry) => entry.id === section?.dataset.moduleId);
  if (!module) return;
  const completed = new Set(courseProgress.completedLessonIds);
  const completedCount = module.lessons.filter((entry) => completed.has(entry.id)).length;
  updateProgressWidget(section.querySelector(".course-learning-module-progress"), {
    completed: completedCount,
    total: module.lessons.length,
    percent: module.lessons.length ? Math.round((completedCount / module.lessons.length) * 100) : 0
  });
}

function renderLearningWorkspace(courseId, modules, lessonId, focusHeading = false) {
  if (state.pythonProject) {
    state.pythonProject.destroy();
    state.pythonProject = null;
  }
  if (state.guidedLesson) {
    state.guidedLesson.destroy();
    state.guidedLesson = null;
  }
  state.learning = { courseId, modules, lessonId, projectOpen: false };
  dialogTitle.textContent = state.data.courses.find((course) => course.id === courseId)?.title || "Course learning";
  courseLearningProgress.replaceChildren(
    progressWidget(progressFor(courseId), "Course progress", "course-learning-overall-progress")
  );

  const layout = element("div", "course-learning-layout");
  const sidebar = renderCourseSidebar(courseId, modules, lessonId);
  const backdrop = createButton("", "course-learning-backdrop", "close-sidebar");
  backdrop.setAttribute("aria-label", "Close course outline");
  layout.append(sidebar, backdrop, renderLessonArea(courseId, modules, lessonId));
  dialogBody.replaceChildren(layout);
  setSidebarOpen(false);
  syncCourseUrl(
    state.data.courses.find((course) => course.id === courseId),
    courseLessonList(modules).find((lesson) => lesson.id === lessonId) || null
  );

  if (focusHeading) {
    const heading = dialogBody.querySelector(".course-learning-lesson-heading, .course-learning-welcome");
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }
}

function updateSidebarSelection(sidebar, lessonId, projectOpen = false) {
  sidebar.querySelectorAll(".course-learning-lesson").forEach((button) => {
    const active = !projectOpen && button.dataset.lessonId === lessonId;
    const completed = button.querySelector(".course-learning-lesson-indicator")
      ?.classList.contains("completed");
    const title = button.querySelector(".course-learning-lesson-title")?.textContent || "";
    button.classList.toggle("active", active);
    if (active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
    button.setAttribute(
      "aria-label",
      `${title}${completed ? ", completed" : ""}${active ? ", current lesson" : ""}`
    );
  });

  const projectButton = sidebar.querySelector(".course-learning-project");
  if (!projectButton) return;
  const active = projectOpen && projectButton.dataset.lessonId === lessonId;
  applyProjectState(projectButton, projectCompletedFor(projectButton.dataset.lessonId), active);
}

function updateLearningLesson(courseId, modules, lessonId) {
  const layout = dialogBody.querySelector(".course-learning-layout");
  const sidebar = layout?.querySelector(".course-learning-sidebar");
  const main = layout?.querySelector(".course-learning-main");
  const selected = sidebar && [...sidebar.querySelectorAll(".course-learning-lesson")]
    .find((button) => button.dataset.lessonId === lessonId);
  if (!sidebar || !main || !selected) {
    renderLearningWorkspace(courseId, modules, lessonId, true);
    return;
  }

  state.learning = { courseId, modules, lessonId, projectOpen: false };
  updateSidebarSelection(sidebar, lessonId);

  const selectedModule = selected.closest("details");
  if (selectedModule) selectedModule.open = true;
  const sidebarBounds = sidebar.getBoundingClientRect();
  const selectedBounds = selected.getBoundingClientRect();
  if (selectedBounds.top < sidebarBounds.top) {
    sidebar.scrollTop -= sidebarBounds.top - selectedBounds.top;
  } else if (selectedBounds.bottom > sidebarBounds.bottom) {
    sidebar.scrollTop += selectedBounds.bottom - sidebarBounds.bottom;
  }

  if (state.guidedLesson) {
    state.guidedLesson.destroy();
    state.guidedLesson = null;
  }
  main.replaceWith(renderLessonArea(courseId, modules, lessonId));
  const heading = dialogBody.querySelector(".course-learning-lesson-heading");
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

function renderCourseLoadError(courseId, lessonId, resume, error) {
  const content = element("div", "course-learning-error");
  content.append(
    element("h3", "course-learning-error-title", "Course content could not be loaded"),
    element("p", "course-learning-error-message", error.message || "Check your connection and try again.")
  );
  const retry = createButton("Try again", "btn btn-primary btn-sm", "retry-course");
  retry.dataset.courseId = courseId;
  retry.dataset.lessonId = lessonId || "";
  retry.dataset.resume = String(resume);
  content.append(retry);
  dialogBody.replaceChildren(content);
}

async function openCourse(courseId, lessonId = null, resume = false, lessonSlug = null) {
  const requestId = ++state.courseLoadId;
  const course = state.data.courses.find((item) => item.id === courseId);
  if (!course) return;

  dialogTitle.textContent = course.title;
  const loading = element("p", "course-learning-loading", "Loading course content…");
  loading.setAttribute("role", "status");
  dialogBody.replaceChildren(loading);
  if (!dialog.open) {
    dialog.showModal();
    document.body.classList.add("course-learning-open");
  }
  if (!suppressUrlPush && !location.pathname.startsWith("/courses/")) syncCourseUrl(course, null, "push");

  try {
    const modules = await loadCourseModules(courseId);
    if (requestId !== state.courseLoadId) return;
    const lessons = courseLessonList(modules);
    let activeLessonId = lessons.some((lesson) => lesson.id === lessonId) ? lessonId : null;
    if (lessonSlug) {
      activeLessonId = lessons.find((lesson) => slugify(lesson.title) === lessonSlug)?.id || activeLessonId;
    }
    if (resume) {
      const completed = new Set(progressFor(courseId).completedLessonIds);
      activeLessonId = lessons.find((lesson) => !completed.has(lesson.id))?.id
        || lessons[0]?.id
        || null;
    }
    renderLearningWorkspace(courseId, modules, activeLessonId, true);
  } catch (error) {
    if (requestId !== state.courseLoadId) return;
    renderCourseLoadError(courseId, lessonId, resume, error);
  }
}

async function handleCourseAction(button) {
  const card = button.closest("[data-course-id]");
  const courseId = button.dataset.courseId || card?.dataset.courseId;
  if (!courseId) return;

  if (button.dataset.courseAction === "paid") return;
  button.disabled = true;
  try {
    if (button.dataset.courseAction === "enroll") {
      try {
        await enrollInFreeCourse(courseId);
        showToast("Enrollment confirmed.");
      } catch (error) {
        if (error.code !== "23505") throw error;
        await refresh();
        if (!enrollmentFor(courseId)) throw error;
        showToast("You are already enrolled in this course.");
      }
      await refresh();
    } else if (button.dataset.courseAction === "continue") {
      await openCourse(courseId, null, true);
    } else {
      await openCourse(courseId);
    }
  } catch (error) {
    showToast(error.message || "Could not complete that course action.");
  } finally {
    button.disabled = false;
  }
}

courseGrid.addEventListener("click", (event) => {
  const button = event.target instanceof Element
    ? event.target.closest("[data-course-action]")
    : null;
  if (button) void handleCourseAction(button);
});

myCourseGrid.addEventListener("click", (event) => {
  const button = event.target instanceof Element
    ? event.target.closest("[data-course-action]")
    : null;
  if (button) void handleCourseAction(button);
});

function startPythonProject(courseId, lessonId) {
  const learning = state.learning;
  const layout = dialogBody.querySelector(".course-learning-layout");
  if (!learning || learning.courseId !== courseId || !layout) return;
  const lesson = courseLessonList(learning.modules).find((item) => item.id === lessonId);
  const module = learning.modules.find((item) => item.lessons.some((item) => item.id === lessonId));
  const course = state.data.courses.find((item) => item.id === courseId);
  const main = layout.querySelector(".course-learning-main");
  if (!lesson || !module || !isPythonProjectLesson(course, module, lesson) || !main) return;

  const returnLessonId = learning.lessonId;
  state.learning = { courseId, modules: learning.modules, lessonId, projectOpen: true };
  const sidebar = layout.querySelector(".course-learning-sidebar");
  if (sidebar) updateSidebarSelection(sidebar, lessonId, true);
  layout.classList.add("python-project-open");
  let project;
  try {
    project = mountPythonProject({
      courseTitle: course.title,
      lessonId,
      studentId: state.data.user.id,
      runner: getPythonRunner(),
      onExit() {
        if (state.pythonProject !== project) return;
        project.destroy();
        state.pythonProject = null;
        state.learning = { courseId, modules: learning.modules, lessonId, projectOpen: false };
        layout.classList.remove("python-project-open");
        const workspace = layout.querySelector(".python-project-workspace");
        if (workspace) workspace.replaceWith(renderLessonArea(courseId, learning.modules, lessonId));
        updateLearningLesson(courseId, learning.modules, lessonId);
      }
    });
  } catch (error) {
    layout.classList.remove("python-project-open");
    state.learning = {
      courseId,
      modules: learning.modules,
      lessonId: returnLessonId,
      projectOpen: false
    };
    if (sidebar) updateSidebarSelection(sidebar, returnLessonId);
    showToast(error.message || "The guided project could not be opened.");
    return;
  }
  state.pythonProject = project;
  if (state.guidedLesson) {
    state.guidedLesson.destroy();
    state.guidedLesson = null;
  }
  main.replaceWith(project.element);
  const heading = project.element.querySelector(".python-project-heading");
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

async function handlePythonPractice(button, checkAnswer) {
  const practiceNode = button.closest(".python-practice");
  const practice = practiceNode && getPythonPractice(Number(practiceNode.dataset.lessonOrder));
  if (!practiceNode || !practice) return;
  const feedback = practiceNode.querySelector(".python-practice-feedback");
  const output = practiceNode.querySelector(".python-practice-output");
  const actionButtons = [...practiceNode.querySelectorAll(".python-practice-actions button")];
  actionButtons.forEach((actionButton) => {
    actionButton.disabled = true;
  });
  try {
    let result;
    let answer = "";
    let source = "";
    if (practice.kind === "choice") {
      answer = practiceNode.querySelector(`input[name="${practice.id}"]:checked`)?.value || "";
    } else if (practice.kind === "text") {
      answer = practiceNode.querySelector(".python-practice-answer").value;
    } else {
      source = practiceNode.querySelector(".python-practice-editor").value;
      result = await getPythonRunner().run(source);
      output.hidden = false;
      output.textContent = [result.stdout, result.stderr, checkAnswer ? "" : result.error]
        .filter(Boolean)
        .join("\n") || (result.ok ? "(No output)" : "");
      if (!checkAnswer) {
        feedback.textContent = result.ok
          ? "Code ran in your browser. Review the output, then check your answer."
          : "Your code reported an error. Read the output above and fix it.";
        feedback.className = `python-practice-feedback ${result.ok ? "" : "error"}`;
        return;
      }
    }

    const validation = validatePractice(practice, {
      answer,
      source,
      output: result?.stdout || "",
      error: result && !result.ok ? result.error : ""
    });
    feedback.textContent = validation.feedback;
    feedback.className = `python-practice-feedback ${validation.passed ? "success" : "error"}`;
  } catch (error) {
    feedback.textContent = error.message || "The practice could not be checked.";
    feedback.className = "python-practice-feedback error";
  } finally {
    actionButtons.forEach((actionButton) => {
      actionButton.disabled = false;
    });
  }
}

dialogBody.addEventListener("click", async (event) => {
  const button = event.target instanceof Element
    ? event.target.closest("[data-course-action]")
    : null;
  if (!button) return;

  const courseId = button.dataset.courseId || state.learning?.courseId;
  if (!courseId) return;

  if (button.dataset.courseAction === "start-python-project") {
    startPythonProject(courseId, button.dataset.lessonId);
  } else if (button.dataset.courseAction === "reset-python-practice") {
    const practiceNode = button.closest(".python-practice");
    const practice = practiceNode && getPythonPractice(Number(practiceNode.dataset.lessonOrder));
    const editor = practiceNode?.querySelector(".python-practice-editor");
    if (practice && editor) {
      editor.value = practice.starterCode;
      editor.focus();
    }
    const output = practiceNode?.querySelector(".python-practice-output");
    if (output) { output.hidden = true; output.textContent = ""; }
    const feedback = practiceNode?.querySelector(".python-practice-feedback");
    if (feedback) { feedback.textContent = ""; feedback.className = "python-practice-feedback"; }
  } else if (button.dataset.courseAction === "run-python-practice") {
    await handlePythonPractice(button, false);
  } else if (button.dataset.courseAction === "check-python-practice") {
    await handlePythonPractice(button, true);
  } else if (button.dataset.courseAction === "open-lesson") {
    const learning = state.learning;
    const lessonId = button.dataset.lessonId;
    if (!learning || learning.courseId !== courseId) {
      await openCourse(courseId, lessonId);
      return;
    }
    if (!courseLessonList(learning.modules).some((lesson) => lesson.id === lessonId)) {
      await openCourse(courseId, lessonId);
      return;
    }
    syncCourseUrl(
      state.data.courses.find((course) => course.id === courseId),
      courseLessonList(learning.modules).find((lesson) => lesson.id === lessonId) || null,
      "push"
    );
    updateLearningLesson(courseId, learning.modules, lessonId);
  } else if (button.dataset.courseAction === "retry-course") {
    await openCourse(
      courseId,
      button.dataset.lessonId || null,
      button.dataset.resume === "true"
    );
  } else if (button.dataset.courseAction === "close-sidebar") {
    setSidebarOpen(false);
  } else if (button.dataset.courseAction === "complete-lesson") {
    const lessonId = button.dataset.lessonId;
    button.disabled = true;
    try {
      await markLessonComplete(lessonId);
      addCompletedLesson(courseId, lessonId);
      render();
      showToast("Lesson completion saved.");
      if (state.learning?.courseId === courseId && state.learning?.lessonId === lessonId) {
        const scrollTop = dialogBody.querySelector(".course-learning-main")?.scrollTop || 0;
        renderLearningWorkspace(courseId, state.learning.modules, lessonId, true);
        const restored = dialogBody.querySelector(".course-learning-main");
        if (restored) restored.scrollTop = scrollTop;
      }
    } catch (error) {
      button.disabled = false;
      showToast(error.message || "Could not save lesson progress.");
    }
  }
});

courseSidebarToggle.addEventListener("click", () => {
  const isOpen = dialogBody.querySelector(".course-learning-layout")?.classList
    .contains("sidebar-open");
  setSidebarOpen(!isOpen);
});

const sidebarQuery = window.matchMedia("(max-width: 900px)");
sidebarQuery.addEventListener("change", () => {
  if (!sidebarQuery.matches) setSidebarOpen(false);
});

dialog.querySelector("[data-close-course-dialog]")?.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("cancel", (event) => {
  const layout = dialogBody.querySelector(".course-learning-layout");
  if (layout?.classList.contains("sidebar-open")) {
    event.preventDefault();
    setSidebarOpen(false);
  }
});
dialog.addEventListener("close", () => {
  if (!suppressUrlPush) syncCourseUrl(null, null, "push");
  document.body.classList.remove("course-learning-open");
  state.pythonProject?.destroy();
  state.pythonProject = null;
  state.guidedLesson?.destroy();
  state.guidedLesson = null;
  state.pythonRunner?.dispose();
  state.pythonRunner = null;
  state.courseLoadId += 1;
  state.learning = null;
  courseLearningProgress.replaceChildren();
  courseSidebarToggle.setAttribute("aria-expanded", "false");
});

window.addEventListener("popstate", () => {
  const match = location.pathname.match(/^\/courses\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/?$/);
  suppressUrlPush = true;
  try {
    if (!match) {
      if (dialog.open) dialog.close();
      return;
    }
    const course = state.data?.courses.find((item) => slugify(item.slug || item.title) === match[1]);
    if (!course) {
      if (dialog.open) dialog.close();
      showToast("That course could not be opened.");
      return;
    }
    if (dialog.open && state.learning?.courseId === course.id) {
      const lesson = courseLessonList(state.learning.modules)
        .find((item) => slugify(item.title) === match[2]);
      renderLearningWorkspace(course.id, state.learning.modules, lesson?.id || null, true);
      return;
    }
    void openCourse(course.id, null, false, match[2] || null);
  } finally {
    suppressUrlPush = false;
  }
});

courseSearch?.addEventListener("input", () => {
  state.query = courseSearch.value;
  render();
});

filterDifficulty?.addEventListener("change", () => {
  state.level = filterDifficulty.value;
  render();
});

filterLanguage?.addEventListener("change", () => {
  setLanguage(filterLanguage.value);
  render();
});

sortBy?.addEventListener("change", () => {
  state.sort = sortBy.value;
  render();
});

topicChips?.addEventListener("click", (event) => {
  const chip = event.target instanceof Element ? event.target.closest(".chip") : null;
  if (!chip || !topicChips.contains(chip)) return;
  setLanguage(chip.dataset.topic || "all");
  render();
});

async function init() {
  try {
    const hasDeepLink =
      location.pathname.startsWith("/courses/") ||
      new URLSearchParams(location.search).has("course");
    if (!window.__edunexaSsrCatalogue || hasDeepLink) {
      await refresh();
    }
    const pathMatch = location.pathname.match(/^\/courses\/([a-z0-9-]+)(?:\/([a-z0-9-]+))?\/?$/);
    const requestedCourse = new URLSearchParams(location.search).get("course");
    if (pathMatch) {
      const course = state.data.courses.find((item) => slugify(item.slug || item.title) === pathMatch[1]);
      if (course) {
        await openCourse(course.id, null, new URLSearchParams(location.search).get("resume") === "1", pathMatch[2] || null);
      } else {
        showToast("That course could not be opened.");
      }
    } else if (requestedCourse) {
      if (state.data.courses.some((course) => course.id === requestedCourse)) {
        await openCourse(requestedCourse);
      } else {
        showToast("That course could not be opened.");
      }
    }
  } catch (error) {
    showToast(error.message || "Unable to load courses.");
    if (courseLoading) courseLoading.textContent = "Courses could not be loaded. Please try again later.";
    if (myCourseLoading) myCourseLoading.textContent = "Your enrollments could not be loaded.";
    return;
  }
  window.__edunexaDashboardReady = true;
  if (courseLoading) courseLoading.hidden = true;
  if (myCourseLoading) myCourseLoading.hidden = true;
}

init();
