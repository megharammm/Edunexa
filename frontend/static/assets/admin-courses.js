import {
  approveCoursePrice,
  getCourseAdminAccess,
  loadAdminCourseContent,
  loadAdminCourses,
  setCoursePrice,
  setCoursePublished,
  updateCourseLesson,
  updateCourseModule
} from "/assets/admin-course-data.js";

const $ = (selector, root = document) => root.querySelector(selector);
const adminState = $("#adminState");
const adminApp = $("#adminApp");
const adminDenied = $("#adminDenied");
const adminDeniedMessage = $("#adminDeniedMessage");
const adminLoading = $("#adminLoading");
const adminCourseGrid = $("#adminCourseGrid");
const adminEmpty = $("#adminEmpty");
const adminError = $("#adminError");
const adminErrorMessage = $("#adminErrorMessage");
const adminRetry = $("#adminRetry");
const searchInput = $("#adminCourseSearch");
const dialog = $("#courseContentDialog");
const dialogTitle = $("#courseContentTitle");
const contentLoading = $("#contentLoading");
const contentError = $("#contentError");
const moduleEditorList = $("#moduleEditorList");
const toast = $("#toast");

const state = {
  courses: [],
  query: "",
  activeCourse: null,
  toastTimer: 0
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, action, className = "btn btn-outline btn-sm", disabled = false) {
  const node = element("button", className, text);
  node.type = "button";
  node.dataset.adminAction = action;
  node.disabled = disabled;
  return node;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(state.toastTimer);
  state.toastTimer = window.setTimeout(() => {
    toast.classList.remove("show");
    toast.textContent = "";
  }, 3200);
}

function formatPrice(value) {
  return `₹${Number(value).toLocaleString("en-IN")}`;
}

function formatDate(value) {
  if (!value) return "date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "date unavailable"
    : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}

function makeField(labelText, value, type = "text", attributes = {}) {
  const wrapper = element("label", "admin-field");
  wrapper.append(element("span", "caption", labelText));
  const control = element("div", "control");
  const input = document.createElement("input");
  input.type = type;
  input.value = value ?? "";
  for (const [name, attributeValue] of Object.entries(attributes)) {
    input.setAttribute(name, String(attributeValue));
  }
  control.append(input);
  wrapper.append(control);
  return { wrapper, input };
}

function makeTextarea(labelText, value) {
  const wrapper = element("label", "admin-field admin-content-field");
  wrapper.append(element("span", "caption", labelText));
  const control = element("div", "control");
  const textarea = document.createElement("textarea");
  textarea.value = value ?? "";
  control.append(textarea);
  wrapper.append(control);
  return { wrapper, input: textarea };
}

function createCourseCard(course) {
  const card = element("article", "admin-course-card");
  card.dataset.courseId = course.id;

  const header = element("div", "admin-course-head");
  const identity = element("div");
  identity.append(
    element("h3", "admin-course-title", course.title),
    element("p", "admin-course-subtitle", `${course.programming_language} · ${course.level}`)
  );
  const statuses = element("div", "admin-statuses");
  statuses.append(
    element("span", `admin-status${course.price_approved ? " approved" : ""}`,
      course.price_approved ? "Price approved" : "Price not approved"),
    element("span", `admin-status${course.is_published ? " published" : ""}`,
      course.is_published ? "Published" : "Unpublished")
  );
  header.append(identity, statuses);

  const facts = element("div", "admin-course-facts");
  for (const [label, value] of [
    ["Current price", formatPrice(course.price_inr)],
    ["Modules", course.module_count],
    ["Lessons", course.lesson_count]
  ]) {
    const fact = element("div", "admin-course-fact", label);
    fact.append(element("strong", "", String(value)));
    facts.append(fact);
  }

  const priceSection = element("div", "admin-price-section");
  const priceRow = element("div", "admin-price-row");
  const priceField = makeField(
    "Price in INR",
    course.price_inr,
    "number",
    { min: 0, max: 2147483647, step: 1, inputmode: "numeric" }
  );
  priceField.input.classList.add("admin-price-input");
  priceField.input.dataset.field = "price";
  priceRow.append(priceField.wrapper);
  const priceActions = element("div", "admin-price-actions");
  priceActions.append(button("Save price", "save-price", "btn btn-outline btn-sm"));
  const approveText = Number(course.price_inr) === 0
    ? "Approve ₹0 as free"
    : `Approve ${formatPrice(course.price_inr)}`;
  priceActions.append(button(
    course.price_approved ? "Price approved" : approveText,
    "approve-price",
    "btn btn-primary btn-sm",
    course.price_approved
  ));
  priceRow.append(priceActions);

  const approvalNote = element(
    "p",
    "admin-approval-note",
    course.price_approved
      ? `Approved by ${course.price_approved_by_name || "Administrator"} (${course.price_approved_by}) on ${formatDate(course.price_approved_at)}.`
      : Number(course.price_inr) === 0
        ? "₹0 is not treated as free pricing until an administrator explicitly approves it."
        : "This price must be explicitly approved before the course can be published."
  );
  priceSection.append(priceRow, approvalNote);

  const footer = element("div", "admin-course-foot");
  const actions = element("div", "admin-course-actions");
  actions.append(button("Manage modules and lessons", "manage-content"));
  if (course.is_published) {
    actions.append(button("Unpublish course", "unpublish-course", "btn btn-outline btn-sm"));
  } else {
    actions.append(button("Publish course", "publish-course", "btn btn-primary btn-sm"));
  }
  footer.append(actions);
  card.append(header, facts, priceSection, footer);
  return card;
}

function renderCourses() {
  const query = state.query.trim().toLowerCase();
  const visible = state.courses.filter((course) => (
    `${course.title} ${course.programming_language} ${course.level}`.toLowerCase().includes(query)
  ));

  adminCourseGrid.replaceChildren(...visible.map(createCourseCard));
  adminEmpty.textContent = state.courses.length
    ? "No courses match your search."
    : "No courses are available to manage.";
  adminEmpty.hidden = visible.length > 0;
}

function showLoadError(error) {
  adminLoading.hidden = true;
  adminCourseGrid.replaceChildren();
  adminEmpty.hidden = true;
  adminErrorMessage.textContent = error.message || "Could not load courses.";
  adminError.hidden = false;
}

async function refreshCourses() {
  adminLoading.hidden = false;
  adminError.hidden = true;
  adminEmpty.hidden = true;
  try {
    const courses = await loadAdminCourses();
    state.courses = Array.isArray(courses) ? courses : [];
    renderCourses();
    adminLoading.hidden = true;
  } catch (error) {
    showLoadError(error);
    throw error;
  }
}

function groupContent(rows) {
  const modules = new Map();
  for (const row of rows || []) {
    let module = modules.get(row.module_id);
    if (!module) {
      module = {
        id: row.module_id,
        title: row.module_title,
        description: row.module_description,
        sortOrder: row.module_sort_order,
        lessons: []
      };
      modules.set(row.module_id, module);
    }

    if (row.lesson_id) {
      module.lessons.push({
        id: row.lesson_id,
        title: row.lesson_title,
        content: row.lesson_content,
        sortOrder: row.lesson_sort_order,
        isPublished: row.lesson_is_published
      });
    }
  }
  return [...modules.values()];
}

function createLessonEditor(lesson) {
  const editor = element("section", "admin-lesson");
  editor.dataset.lessonId = lesson.id;
  const header = element("div", "admin-lesson-head");
  header.append(element("h4", "heading-sm", lesson.title));

  const fields = element("div", "admin-lesson-fields");
  const titleField = makeField("Lesson title", lesson.title);
  titleField.input.dataset.field = "title";
  const orderField = makeField(
    "Order",
    lesson.sortOrder,
    "number",
    { min: 0, step: 1, inputmode: "numeric" }
  );
  orderField.input.dataset.field = "sort-order";
  fields.append(titleField.wrapper, orderField.wrapper);

  const contentField = makeTextarea("Lesson content", lesson.content);
  contentField.input.dataset.field = "content";

  const preview = element("pre", "admin-lesson-preview");
  preview.hidden = true;
  preview.dataset.lessonPreview = "";
  const publishedLabel = element("label", "admin-published-toggle");
  const publishedInput = document.createElement("input");
  publishedInput.type = "checkbox";
  publishedInput.checked = lesson.isPublished;
  publishedInput.dataset.field = "published";
  publishedLabel.append(publishedInput, element("span", "", "Lesson is published"));

  const controls = element("div", "admin-editor-actions");
  controls.append(
    button("Save lesson", "save-lesson", "btn btn-primary btn-sm"),
    button("Preview content", "preview-lesson")
  );

  editor.append(header, fields, contentField.wrapper, publishedLabel, controls, preview);
  return editor;
}

function renderModules(rows) {
  const modules = groupContent(rows);
  moduleEditorList.replaceChildren();
  if (!modules.length) {
    moduleEditorList.append(element(
      "p",
      "empty-state",
      "This course has no modules yet. Module creation is not available in this admin version."
    ));
    return;
  }

  for (const module of modules) {
    const section = element("section", "admin-module");
    section.dataset.moduleId = module.id;
    const header = element("div", "admin-module-head");
    header.append(element("h3", "heading-sm", module.title));

    const fields = element("div", "admin-module-fields");
    const titleField = makeField("Module title", module.title);
    titleField.input.dataset.field = "title";
    const descriptionField = makeField("Description", module.description);
    descriptionField.input.dataset.field = "description";
    const orderField = makeField(
      "Order",
      module.sortOrder,
      "number",
      { min: 0, step: 1, inputmode: "numeric" }
    );
    orderField.input.dataset.field = "sort-order";
    fields.append(titleField.wrapper, descriptionField.wrapper, orderField.wrapper);

    const moduleActions = element("div", "admin-editor-actions");
    moduleActions.append(button("Save module", "save-module", "btn btn-outline btn-sm"));
    section.append(header, fields, moduleActions);

    if (module.lessons.length) {
      for (const lesson of module.lessons) {
        section.append(createLessonEditor(lesson));
      }
    } else {
      section.append(element("p", "caption", "No lessons are in this module."));
    }
    moduleEditorList.append(section);
  }
}

async function refreshContent() {
  contentLoading.hidden = false;
  contentError.hidden = true;
  moduleEditorList.replaceChildren();
  try {
    const rows = await loadAdminCourseContent(state.activeCourse.id);
    renderModules(Array.isArray(rows) ? rows : []);
    contentLoading.hidden = true;
    return true;
  } catch (error) {
    contentLoading.hidden = true;
    contentError.textContent = error.message || "Could not load course content.";
    contentError.hidden = false;
    return false;
  }
}

async function openContent(course) {
  state.activeCourse = course;
  dialogTitle.textContent = course.title;
  if (!dialog.open) dialog.showModal();
  await refreshContent();
}

function readInteger(input, fieldName) {
  if (!input.value.trim()) {
    throw new Error(`${fieldName} is required.`);
  }
  const value = Number(input.value);
  if (!Number.isSafeInteger(value) || value < 0 || value > 2147483647) {
    throw new Error(`${fieldName} must be a non-negative whole number.`);
  }
  return value;
}

async function runCourseAction(buttonNode, operation, successMessage) {
  buttonNode.disabled = true;
  try {
    await operation();
    showToast(successMessage);
    try {
      await refreshCourses();
    } catch (error) {
      showToast(`Action saved, but the course list could not refresh: ${error.message || "Please retry."}`);
    }
  } catch (error) {
    showToast(error.message || "The administrator action failed.");
  } finally {
    buttonNode.disabled = false;
  }
}

async function handleCourseAction(actionButton) {
  const card = actionButton.closest("[data-course-id]");
  const course = state.courses.find((item) => item.id === card?.dataset.courseId);
  if (!course) return;

  const action = actionButton.dataset.adminAction;
  if (action === "manage-content") {
    await openContent(course);
    return;
  }

  if (action === "save-price") {
    const input = $('[data-field="price"]', card);
    let price;
    try {
      price = readInteger(input, "Price");
    } catch (error) {
      showToast(error.message);
      return;
    }
    const changed = price !== Number(course.price_inr);
    await runCourseAction(
      actionButton,
      () => setCoursePrice(course.id, price),
      changed
        ? "Price updated. Prior approval was cleared and the course unpublished."
        : "Price saved. Approval is still required if it has not been approved."
    );
  } else if (action === "approve-price") {
    const input = $('[data-field="price"]', card);
    let price;
    try {
      price = readInteger(input, "Price");
    } catch (error) {
      showToast(error.message);
      return;
    }
    if (price !== Number(course.price_inr)) {
      showToast("Save the changed price before approving it.");
      return;
    }
    await runCourseAction(
      actionButton,
      () => approveCoursePrice(course.id),
      `Explicit approval recorded for ${formatPrice(price)}.`
    );
  } else if (action === "publish-course" || action === "unpublish-course") {
    const publish = action === "publish-course";
    if (publish && !course.price_approved) {
      showToast("Approve the course price before publishing.");
      return;
    }

    await runCourseAction(
      actionButton,
      () => setCoursePublished(course.id, publish),
      publish ? "Course published." : "Course unpublished."
    );
  }
}

async function handleContentAction(actionButton) {
  const action = actionButton.dataset.adminAction;
  const moduleEditor = actionButton.closest("[data-module-id]");
  const lessonEditor = actionButton.closest("[data-lesson-id]");

  if (action === "preview-lesson" && lessonEditor) {
    const preview = $("[data-lesson-preview]", lessonEditor);
    preview.textContent = $('[data-field="content"]', lessonEditor).value;
    preview.hidden = !preview.hidden;
    actionButton.textContent = preview.hidden ? "Preview content" : "Hide preview";
    return;
  }

  if (action === "save-module" && moduleEditor) {
    const title = $('[data-field="title"]', moduleEditor).value.trim();
    const description = $('[data-field="description"]', moduleEditor).value.trim();
    let sortOrder;
    try {
      sortOrder = readInteger($('[data-field="sort-order"]', moduleEditor), "Module order");
    } catch (error) {
      showToast(error.message);
      return;
    }
    actionButton.disabled = true;
    try {
      await updateCourseModule(moduleEditor.dataset.moduleId, title, description, sortOrder);
      showToast("Module changes saved.");
      const contentRefreshed = await refreshContent();
      if (contentRefreshed) {
        try {
          await refreshCourses();
        } catch (error) {
          showToast(`Module changes saved, but the course list could not refresh: ${error.message || "Please retry."}`);
        }
      } else {
        showToast("Module changes saved, but the module list could not refresh.");
      }
    } catch (error) {
      showToast(error.message || "Could not save module changes.");
    } finally {
      actionButton.disabled = false;
    }
    return;
  }

  if (action === "save-lesson" && lessonEditor) {
    const title = $('[data-field="title"]', lessonEditor).value.trim();
    const content = $('[data-field="content"]', lessonEditor).value;
    const published = $('[data-field="published"]', lessonEditor).checked;
    let sortOrder;
    try {
      sortOrder = readInteger($('[data-field="sort-order"]', lessonEditor), "Lesson order");
    } catch (error) {
      showToast(error.message);
      return;
    }
    actionButton.disabled = true;
    try {
      await updateCourseLesson(
        lessonEditor.dataset.lessonId,
        title,
        content,
        sortOrder,
        published
      );
      showToast(published ? "Lesson changes saved and published." : "Lesson changes saved.");
      const contentRefreshed = await refreshContent();
      if (contentRefreshed) {
        try {
          await refreshCourses();
        } catch (error) {
          showToast(`Lesson changes saved, but the course list could not refresh: ${error.message || "Please retry."}`);
        }
      } else {
        showToast("Lesson changes saved, but the lesson list could not refresh.");
      }
    } catch (error) {
      showToast(error.message || "Could not save lesson changes.");
    } finally {
      actionButton.disabled = false;
    }
  }
}

adminCourseGrid.addEventListener("click", (event) => {
  const target = event.target instanceof Element
    ? event.target.closest("[data-admin-action]")
    : null;
  if (target) void handleCourseAction(target);
});

moduleEditorList.addEventListener("click", (event) => {
  const target = event.target instanceof Element
    ? event.target.closest("[data-admin-action]")
    : null;
  if (target) void handleContentAction(target);
});

searchInput.addEventListener("input", () => {
  state.query = searchInput.value;
  renderCourses();
});

adminRetry.addEventListener("click", () => {
  void refreshCourses();
});

$("#courseContentDialog [data-close-content]").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

async function init() {
  try {
    const { session, authorized } = await getCourseAdminAccess();
    if (!session) {
      const returnTo = location.pathname + location.search + location.hash;
      location.replace(`/login?redirect=${encodeURIComponent(returnTo)}`);
      return;
    }

    if (!authorized) {
      adminState.hidden = true;
      adminDeniedMessage.textContent =
        `This signed-in account does not have course administrator access. Account ID: ${session.user.id}`;
      adminDenied.hidden = false;
      return;
    }

    adminState.hidden = true;
    adminApp.hidden = false;
    await refreshCourses();
  } catch (error) {
    adminState.textContent = `Could not verify administrator access: ${error.message || "Unknown error."}`;
    adminState.setAttribute("role", "alert");
  }
}

init();
