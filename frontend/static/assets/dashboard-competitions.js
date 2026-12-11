import {
  getCompetitionQuestions,
  getLeaderboard,
  getMyCompetitionAttempts,
  listCompetitions,
  registerForCompetition,
  submitCompetitionAttempt
} from "/assets/learning-data.js";

const $ = (selector) => document.querySelector(selector);
const compTabs = $("#compTabs");
const compSearch = $("#compSearch");
const compSort = $("#compSort");
const compGrid = $("#compGrid");
const compEmpty = $("#compEmpty");
const compLoading = $("#compLoading");
const toast = $("#toast");
const leaderboardBody = $("#leaderboardBody");
const leaderboardStatus = $("#leaderboardStatus");
const leaderboardNote = $("#leaderboardNote");
const dialog = $("#competitionDialog");
const examTitle = $("#examTitle");
const examBody = $("#examBody");

const state = {
  query: "",
  filter: "all",
  sort: "default",
  competitions: [],
  attempts: [],
  questions: [],
  answers: {},
  questionIndex: 0,
  activeCompetition: null,
  toastTimer: 0
};

const initialQuery = new URLSearchParams(location.search).get("q") || "";
state.query = initialQuery;
if (compSearch) compSearch.value = initialQuery;
const globalSearch = document.querySelector("#globalSearch");
if (globalSearch) globalSearch.value = initialQuery;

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

function button(text, className, action, competitionId, disabled = false) {
  const node = element("button", className, text);
  node.type = "button";
  node.dataset.compAction = action;
  node.dataset.competitionId = competitionId;
  node.disabled = disabled;
  return node;
}

function getAttempt(competitionId) {
  return state.attempts.find((attempt) => attempt.competition_id === competitionId);
}

function isRegistrationOpen(competition) {
  return competition.status === "upcoming"
    && Date.parse(competition.registration_deadline) >= Date.now()
    && Date.parse(competition.start_at) > Date.now();
}

function isCompetitionLive(competition) {
  const now = Date.now();
  return competition.status === "live"
    && Date.parse(competition.start_at) <= now
    && Date.parse(competition.end_at) > now;
}

function displayDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not available";
  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function createCompetitionCard(competition) {
  const card = element("article", "comp-card");
  card.dataset.competitionId = competition.id;
  card.dataset.status = competition.status;
  card.dataset.points = String(competition.points_available);
  card.dataset.participants = String(competition.registered_count);
  card.dataset.title = competition.title;

  const top = element("div", "comp-top");
  const statusClass = competition.status === "live"
    ? "status status-live"
    : competition.status === "completed"
      ? "badge comp-done"
      : "status status-done";
  const statusLabel = competition.status === "live"
    ? "Live now"
    : competition.status === "completed"
      ? "Completed"
      : "Upcoming";
  top.append(
    element("span", statusClass, statusLabel),
    element("span", "comp-prize", `${Number(competition.points_available).toLocaleString("en-IN")} points`)
  );

  const title = element("h3", "comp-title", competition.title);
  const description = element("p", "comp-meta", competition.description || "Competition details will be announced soon.");
  const time = element(
    "p",
    "comp-time",
    competition.status === "upcoming"
      ? `Starts ${displayDate(competition.start_at)}`
      : competition.status === "live"
        ? `Ends ${displayDate(competition.end_at)}`
        : `Ended ${displayDate(competition.end_at)}`
  );
  const registrationDeadline = element(
    "p",
    "comp-time",
    competition.status === "upcoming"
      ? `Registration closes ${displayDate(competition.registration_deadline)}`
      : ""
  );

  const footer = element("div", "comp-foot");
  footer.append(element(
    "span",
    "caption",
    `${Number(competition.registered_count).toLocaleString("en-IN")} registered`
  ));

  const attempt = getAttempt(competition.id);
  if (attempt) {
    footer.append(button("View result", "btn btn-outline btn-sm", "view-result", competition.id));
  } else if (isCompetitionLive(competition) && competition.is_registered) {
    footer.append(button("Start exam", "btn btn-primary btn-sm", "start-exam", competition.id));
  } else if (competition.status === "upcoming" && competition.is_registered) {
    footer.append(button("Registered", "btn btn-outline btn-sm", "registered", competition.id, true));
  } else if (isRegistrationOpen(competition)) {
    footer.append(button("Register", "btn btn-primary btn-sm", "register", competition.id));
  } else {
    footer.append(button("Unavailable", "btn btn-outline btn-sm", "unavailable", competition.id, true));
  }

  card.append(top, title, description, time);
  if (registrationDeadline.textContent) card.append(registrationDeadline);
  card.append(footer);
  return card;
}

function matches(competition) {
  const query = state.query.trim().toLowerCase();
  const text = `${competition.title} ${competition.description}`.toLowerCase();
  const statusMatch = state.filter === "all"
    || (state.filter === "past" ? competition.status === "completed" : competition.status === state.filter);
  return statusMatch && (!query || text.includes(query));
}

function compareCompetitions(a, b) {
  if (state.sort === "points") return b.points_available - a.points_available;
  if (state.sort === "participants") return b.registered_count - a.registered_count;
  return Date.parse(a.start_at) - Date.parse(b.start_at);
}

function renderCompetitions() {
  const visible = state.competitions.filter(matches).sort(compareCompetitions);
  compGrid.replaceChildren(...visible.map(createCompetitionCard));
  compEmpty.textContent = state.competitions.length
    ? "No competitions match your filters."
    : "No competitions are scheduled yet. Check back soon.";
  compEmpty.hidden = visible.length > 0;
}

async function refreshCompetitions() {
  const [competitions, attempts] = await Promise.all([
    listCompetitions(),
    getMyCompetitionAttempts()
  ]);
  state.competitions = competitions;
  state.attempts = attempts;
  renderCompetitions();
}

function renderLeaderboard(rows) {
  leaderboardBody.replaceChildren();
  const visibleRows = rows.filter((row) => row.rank <= 10 || row.is_you);
  for (const row of visibleRows) {
    const tr = document.createElement("tr");
    if (row.is_you) tr.className = "me";
    const rank = element("td", "", String(row.rank));
    const name = element("td", "", row.full_name || "Student");
    const points = element("td", "", Number(row.total_points).toLocaleString("en-IN"));
    tr.append(rank, name, points);
    leaderboardBody.append(tr);
  }

  const own = rows.find((row) => row.is_you);
  leaderboardStatus.textContent = "Current competition standings";
  leaderboardNote.textContent = own
    ? `Your rank: #${own.rank} · ${Number(own.total_points).toLocaleString("en-IN")} points`
    : "Take part in a competition to appear on the leaderboard.";
}

function openDialog(title) {
  examTitle.textContent = title;
  if (!dialog.open) dialog.showModal();
}

function optionValue(option) {
  if (typeof option === "string" || typeof option === "number") return String(option);
  if (!option || typeof option !== "object") return "";
  return String(option.value ?? option.id ?? "");
}

function optionLabel(option) {
  if (typeof option === "string" || typeof option === "number") return String(option);
  if (!option || typeof option !== "object") return "";
  return String(option.label ?? option.text ?? option.value ?? option.id ?? "");
}

function renderExamQuestion() {
  const question = state.questions[state.questionIndex];
  if (!question) {
    examBody.replaceChildren(element("p", "empty-state", "No questions are available for this competition."));
    return;
  }

  const wrapper = element("div", "exam-question");
  wrapper.append(
    element("p", "caption", `Question ${state.questionIndex + 1} of ${state.questions.length}`),
    element("h3", "heading-sm", question.question_text)
  );
  const options = element("div", "exam-options");
  for (const option of Array.isArray(question.options) ? question.options : []) {
    const value = optionValue(option);
    if (!value) continue;
    const label = element("label", "exam-option");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "exam-answer";
    input.value = value;
    input.checked = state.answers[question.id] === value;
    input.addEventListener("change", () => {
      state.answers[question.id] = value;
      renderQuestionNavigation();
    });
    label.append(input, element("span", "", optionLabel(option)));
    options.append(label);
  }
  wrapper.append(options);

  const controls = element("div", "exam-controls");
  const previous = button(
    "Previous",
    "btn btn-outline btn-sm",
    "previous-question",
    state.activeCompetition.id,
    state.questionIndex === 0
  );
  const next = button(
    "Next",
    "btn btn-outline btn-sm",
    "next-question",
    state.activeCompetition.id,
    state.questionIndex === state.questions.length - 1
  );
  const submit = button(
    "Submit exam",
    "btn btn-primary btn-sm",
    "submit-exam",
    state.activeCompetition.id
  );
  controls.append(previous, next, submit);
  wrapper.append(controls);
  examBody.replaceChildren(wrapper);
  renderQuestionNavigation();
}

function renderQuestionNavigation() {
  const old = examBody.querySelector(".exam-question-nav");
  if (old) old.remove();
  const nav = element("div", "exam-question-nav");
  nav.setAttribute("aria-label", "Question navigation");
  state.questions.forEach((question, index) => {
    const item = button(
      String(index + 1),
      `btn btn-outline btn-sm${index === state.questionIndex ? " active" : ""}`,
      "go-question",
      state.activeCompetition.id
    );
    item.dataset.questionIndex = String(index);
    item.setAttribute("aria-label", `Go to question ${index + 1}`);
    item.setAttribute("aria-pressed", String(index === state.questionIndex));
    if (state.answers[question.id]) item.classList.add("answered");
    nav.append(item);
  });
  examBody.append(nav);
}

function renderResult(attempt) {
  const result = element("section", "exam-result");
  result.append(
    element("h3", "heading-sm", "Competition result"),
    element("p", "body-sm", `Score: ${Number(attempt.score).toLocaleString("en-IN")}`),
    element("p", "body-sm", `Correct answers: ${attempt.correct_answers} of ${attempt.total_questions}`),
    element("p", "body-sm", `Points earned: ${Number(attempt.points_awarded).toLocaleString("en-IN")}`),
    element("p", "caption", `Submitted ${displayDate(attempt.submitted_at)}`)
  );
  examBody.replaceChildren(result);
}

async function startExam(competition) {
  state.activeCompetition = competition;
  state.answers = {};
  state.questionIndex = 0;
  state.questions = [];
  openDialog(competition.title);
  examBody.replaceChildren(element("p", "body-sm", "Loading exam questions…"));
  try {
    state.questions = await getCompetitionQuestions(competition.id);
    if (!state.questions.length) {
      examBody.replaceChildren(element("p", "empty-state", "No questions are available for this competition yet."));
      return;
    }
    renderExamQuestion();
  } catch (error) {
    examBody.replaceChildren(element("p", "empty-state", error.message || "Unable to load the exam."));
  }
}

async function handleCompetitionAction(actionButton) {
  const competition = state.competitions.find(
    (item) => item.id === actionButton.dataset.competitionId
  );
  if (!competition) return;

  if (actionButton.dataset.compAction === "register") {
    actionButton.disabled = true;
    try {
      const registration = await registerForCompetition(competition.id);
      if (!registration?.id) throw new Error("The database did not confirm the registration.");
      showToast("Competition registration confirmed.");
      try {
        await refreshCompetitions();
      } catch (refreshError) {
        showToast(refreshError.message || "Registration was saved, but the list could not refresh.");
      }
    } catch (error) {
      if (error.code === "23505") {
        try {
          await refreshCompetitions();
          const refreshed = state.competitions.find((item) => item.id === competition.id);
          if (refreshed?.is_registered) {
            showToast("You are already registered for this competition.");
            return;
          }
        } catch (refreshError) {
          showToast(refreshError.message || "Could not verify your competition registration.");
          return;
        }
      }
      showToast(error.message || "Could not register for this competition.");
    } finally {
      actionButton.disabled = false;
    }
  } else if (actionButton.dataset.compAction === "start-exam") {
    await startExam(competition);
  } else if (actionButton.dataset.compAction === "view-result") {
    const attempt = getAttempt(competition.id);
    if (attempt) {
      state.activeCompetition = competition;
      openDialog(competition.title);
      renderResult(attempt);
    }
  }
}

compGrid.addEventListener("click", (event) => {
  const target = event.target instanceof Element
    ? event.target.closest("[data-comp-action]")
    : null;
  if (target) void handleCompetitionAction(target);
});

examBody.addEventListener("click", async (event) => {
  const target = event.target instanceof Element
    ? event.target.closest("[data-comp-action]")
    : null;
  if (!target || !state.activeCompetition) return;

  const action = target.dataset.compAction;
  if (action === "previous-question" && state.questionIndex > 0) {
    state.questionIndex -= 1;
    renderExamQuestion();
  } else if (action === "next-question" && state.questionIndex < state.questions.length - 1) {
    state.questionIndex += 1;
    renderExamQuestion();
  } else if (action === "go-question") {
    state.questionIndex = Number(target.dataset.questionIndex);
    renderExamQuestion();
  } else if (action === "submit-exam") {
    target.disabled = true;
    try {
      const result = await submitCompetitionAttempt(state.activeCompetition.id, state.answers);
      showToast("Your exam was submitted and scored.");
      renderResult(result);
      try {
        await refreshCompetitions();
      } catch (refreshError) {
        showToast(refreshError.message || "Your result was saved, but the competition list could not refresh.");
      }
      try {
        renderLeaderboard(await getLeaderboard(10));
      } catch (leaderboardError) {
        leaderboardStatus.textContent = "Leaderboard unavailable";
        leaderboardNote.textContent = leaderboardError.message || "Could not refresh leaderboard data.";
      }
    } catch (error) {
      target.disabled = false;
      showToast(error.message || "The exam could not be submitted.");
    }
  }
});

dialog.querySelector("[data-close-exam]")?.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

const initialTab = compTabs?.querySelector('.seg-tab[aria-pressed="true"]');
if (initialTab?.dataset.filter) state.filter = initialTab.dataset.filter;

compTabs?.addEventListener("click", (event) => {
  const tab = event.target instanceof Element ? event.target.closest(".seg-tab") : null;
  if (!tab || !compTabs.contains(tab)) return;
  compTabs.querySelectorAll(".seg-tab").forEach((item) => {
    const active = item === tab;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  state.filter = tab.dataset.filter || "all";
  renderCompetitions();
});

compSearch?.addEventListener("input", () => {
  state.query = compSearch.value;
  renderCompetitions();
});

compSort?.addEventListener("change", () => {
  state.sort = compSort.value;
  renderCompetitions();
});

async function init() {
  try {
    await refreshCompetitions();
    compLoading.hidden = true;
  } catch (error) {
    compLoading.textContent = error.message || "Competitions could not be loaded.";
    showToast("Unable to load competitions.");
  }

  try {
    renderLeaderboard(await getLeaderboard(10));
  } catch (error) {
    leaderboardStatus.textContent = "Leaderboard unavailable";
    leaderboardNote.textContent = error.message || "Could not load leaderboard data.";
  }
}

init();
