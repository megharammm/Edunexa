import {
  enrollInFreeCourse,
  loadCourseModules,
  loadCoursesPage,
  markLessonComplete
} from "/assets/learning-data.js";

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

const state = {
  query: "",
  language: "all",
  level: "all",
  sort: "title",
  data: null,
  toastTimer: 0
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

function createCourseCard(course) {
  const enrollment = enrollmentFor(course.id);
  const progress = progressFor(course.id);
  const card = element("article", "course-card");
  card.dataset.courseId = course.id;
  card.dataset.title = course.title;
  card.dataset.level = course.level;
  card.dataset.language = course.programming_language;
  card.dataset.price = String(course.price_inr);

  const media = element("div", `course-media ${languageClass(course.programming_language)}`);
  media.setAttribute("aria-hidden", "true");
  media.append(
    element("span", "media-glyph", course.programming_language.slice(0, 3)),
    element("span", "media-code", "</>")
  );

  const body = element("div", "course-body");
  const row = element("div", "course-row");
  row.append(
    element("span", `badge level-badge level-${course.level.toLowerCase()}`, course.level),
    element("span", "course-hours", course.programming_language)
  );
  const title = element("h3", "course-title", course.title);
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
  const title = element("h3", "my-title", course.title);
  const status = element("div", "my-status");
  status.append(
    element("span", "status status-done-soft", complete ? "Completed" : "In Progress"),
    element("span", "body-sm", `• ${progress.percent}% completed`)
  );
  copy.append(title, status);
  head.append(media, copy);

  const track = element("div", "progress");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-label", `${course.title} progress`);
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
}

function matches(course) {
  const query = state.query.trim().toLowerCase();
  const text = `${course.title} ${course.description} ${course.programming_language}`.toLowerCase();
  return (!query || text.includes(query))
    && (state.language === "all" || course.programming_language === state.language)
    && (state.level === "all" || course.level === state.level);
}

function compareCourses(a, b) {
  if (state.sort === "price") return Number(a.price_inr) - Number(b.price_inr);
  if (state.sort === "level") return levelOrder[a.level] - levelOrder[b.level];
  return a.title.localeCompare(b.title);
}

function render() {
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

function appendModuleList(modules, courseId) {
  const progress = progressFor(courseId);
  const completed = new Set(progress.completedLessonIds);
  const enrolled = Boolean(enrollmentFor(courseId));
  const list = element("div", "course-module-list");

  if (!modules.length) {
    list.append(element("p", "empty-state", "No modules have been published for this course yet."));
    return list;
  }

  for (const module of modules) {
    const section = element("section", "course-module");
    section.append(
      element("h3", "heading-sm", module.title),
      element("p", "body-sm", module.description || "")
    );
    if (!enrolled) {
      section.append(element("p", "caption", "Enroll to access lesson content."));
    } else if (!module.lessons.length) {
      section.append(element("p", "caption", "No published lessons in this module yet."));
    } else {
      const lessons = element("div", "course-lesson-list");
      for (const lesson of module.lessons) {
        const row = element("div", "course-lesson-row");
        const label = completed.has(lesson.id) ? `${lesson.title} · Completed` : lesson.title;
        row.append(element("span", "body-sm", label));
        row.append(createButton("Open lesson", "btn btn-outline btn-sm", "open-lesson"));
        row.lastElementChild.dataset.lessonId = lesson.id;
        row.lastElementChild.dataset.courseId = courseId;
        lessons.append(row);
      }
      section.append(lessons);
    }
    list.append(section);
  }
  return list;
}

async function openCourse(courseId, lessonId = null) {
  const course = state.data.courses.find((item) => item.id === courseId);
  if (!course) return;

  dialogTitle.textContent = course.title;
  dialogBody.replaceChildren(element("p", "body-sm", "Loading course content…"));
  if (!dialog.open) dialog.showModal();

  try {
    const modules = await loadCourseModules(courseId);
    if (!lessonId) {
      dialogBody.replaceChildren(appendModuleList(modules, courseId));
      return;
    }

    const lesson = modules.flatMap((module) => module.lessons).find((item) => item.id === lessonId);
    if (!lesson) throw new Error("This lesson is unavailable. Refresh the course and try again.");
    const wrapper = element("article", "course-lesson-content");
    const backButton = createButton("Back to modules", "btn btn-outline btn-sm", "back-to-modules");
    backButton.dataset.courseId = courseId;
    wrapper.append(
      backButton,
      element("h3", "heading-sm", lesson.title),
      element("div", "course-lesson-text body-sm", lesson.content || "No lesson content is available yet.")
    );
    wrapper.lastElementChild.style.whiteSpace = "pre-wrap";
    if (!progressFor(courseId).completedLessonIds.includes(lesson.id)) {
      const completeButton = createButton("Mark as complete", "btn btn-primary btn-sm", "complete-lesson");
      completeButton.dataset.lessonId = lesson.id;
      completeButton.dataset.courseId = courseId;
      wrapper.append(completeButton);
    } else {
      wrapper.append(element("p", "caption", "Lesson completed."));
    }
    dialogBody.replaceChildren(wrapper);
  } catch (error) {
    dialogBody.replaceChildren(element("p", "empty-state", error.message || "Unable to load course content."));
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
      const modules = await loadCourseModules(courseId);
      const progress = progressFor(courseId);
      const completed = new Set(progress.completedLessonIds);
      const lesson = modules
        .flatMap((module) => module.lessons)
        .find((item) => !completed.has(item.id));
      await openCourse(courseId, lesson?.id || null);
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

dialogBody.addEventListener("click", async (event) => {
  const button = event.target instanceof Element
    ? event.target.closest("[data-course-action]")
    : null;
  if (!button) return;

  const courseId = button.dataset.courseId || state.data.courses
    .find((course) => course.title === dialogTitle.textContent)?.id;
  if (!courseId) return;

  if (button.dataset.courseAction === "open-lesson") {
    await openCourse(courseId, button.dataset.lessonId);
  } else if (button.dataset.courseAction === "back-to-modules") {
    await openCourse(courseId);
  } else if (button.dataset.courseAction === "complete-lesson") {
    button.disabled = true;
    try {
      await markLessonComplete(button.dataset.lessonId);
      await refresh();
      showToast("Lesson completion saved.");
      await openCourse(courseId, button.dataset.lessonId);
    } catch (error) {
      button.disabled = false;
      showToast(error.message || "Could not save lesson progress.");
    }
  }
});

dialog.querySelector("[data-close-course-dialog]")?.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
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
  state.language = filterLanguage.value;
  render();
});

sortBy?.addEventListener("change", () => {
  state.sort = sortBy.value;
  render();
});

topicChips?.addEventListener("click", (event) => {
  const chip = event.target instanceof Element ? event.target.closest(".chip") : null;
  if (!chip || !topicChips.contains(chip)) return;
  topicChips.querySelectorAll(".chip").forEach((item) => {
    const active = item === chip;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  state.language = chip.dataset.topic || "all";
  filterLanguage.value = state.language;
  render();
});

async function init() {
  try {
    await refresh();
    const requestedCourse = new URLSearchParams(location.search).get("course");
    if (
      requestedCourse &&
      state.data.enrollments.some((enrollment) => enrollment.course_id === requestedCourse)
    ) {
      await openCourse(requestedCourse);
    }
  } catch (error) {
    showToast(error.message || "Unable to load courses.");
    courseLoading.textContent = "Courses could not be loaded. Please try again later.";
    myCourseLoading.textContent = "Your enrollments could not be loaded.";
    return;
  }
  courseLoading.hidden = true;
  myCourseLoading.hidden = true;
}

init();
