// Dashboard course section: search, filters, sorting, progress bars and demo actions.

const $ = (selector) => document.querySelector(selector);

const courseSearch = $("#courseSearch");
const globalSearch = $("#globalSearch");
const filterDifficulty = $("#filterDifficulty");
const filterDuration = $("#filterDuration");
const sortBy = $("#sortBy");
const topicChips = $("#topicChips");
const courseGrid = $("#courseGrid");
const courseEmpty = $("#courseEmpty");
const toast = $("#toast");

const cards = [...document.querySelectorAll(".course-card")];
const originalIndex = new Map(cards.map((card, index) => [card, index]));

const state = {
  q: "",
  topic: "all",
  difficulty: "all",
  duration: "all",
  sort: "popular",
};

const number = (value) => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

function matches(card) {
  const q = state.q.trim().toLowerCase();
  const haystack = `${card.dataset.title || ""} ${card.textContent || ""}`.toLowerCase();
  if (q && !haystack.includes(q)) return false;

  if (state.topic !== "all" && card.dataset.topic !== state.topic) return false;
  if (state.difficulty !== "all" && card.dataset.level !== state.difficulty) return false;

  const hours = number(card.dataset.hours);
  if (state.duration === "short" && hours > 40) return false;
  if (state.duration === "long" && hours <= 40) return false;

  return true;
}

function compareCards(a, b) {
  switch (state.sort) {
    case "rating":
      return number(b.dataset.rating) - number(a.dataset.rating);
    case "duration":
      return number(a.dataset.hours) - number(b.dataset.hours);
    case "price":
      return number(a.dataset.price) - number(b.dataset.price);
    default:
      return (originalIndex.get(a) ?? 0) - (originalIndex.get(b) ?? 0);
  }
}

function apply() {
  const visible = [];

  cards.forEach((card) => {
    const match = matches(card);
    card.hidden = !match;
    if (match) visible.push(card);
  });

  if (courseGrid) {
    visible.sort(compareCards).forEach((card) => courseGrid.append(card));
  }

  if (courseEmpty) courseEmpty.hidden = visible.length > 0;
}

courseSearch?.addEventListener("input", () => {
  state.q = courseSearch.value;
  apply();
});

globalSearch?.addEventListener("input", () => {
  state.q = globalSearch.value;
  if (courseSearch) courseSearch.value = globalSearch.value;
  apply();
});

filterDifficulty?.addEventListener("change", () => {
  state.difficulty = filterDifficulty.value;
  apply();
});

filterDuration?.addEventListener("change", () => {
  state.duration = filterDuration.value;
  apply();
});

sortBy?.addEventListener("change", () => {
  state.sort = sortBy.value;
  apply();
});

topicChips?.addEventListener("click", (event) => {
  const chip = event.target instanceof Element ? event.target.closest(".chip") : null;
  if (!chip || !topicChips.contains(chip)) return;

  topicChips.querySelectorAll(".chip").forEach((other) => {
    const active = other === chip;
    other.classList.toggle("active", active);
    other.setAttribute("aria-pressed", String(active));
  });

  state.topic = chip.dataset.topic || "all";
  apply();
});

document.querySelectorAll(".my-card").forEach((card) => {
  const bar = card.querySelector("[data-progress-bar]");
  if (bar) bar.style.width = `${card.dataset.progress || "0"}%`;
});

let toastTimer;

function showToast(message) {
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

document.addEventListener("click", (event) => {
  const target =
    event.target instanceof Element
      ? event.target.closest("[data-enroll], [data-details], [data-continue]")
      : null;
  if (!target) return;

  if (target.hasAttribute("data-enroll")) {
    showToast("Enrollment is a demo in this static build.");
  } else if (target.hasAttribute("data-details")) {
    showToast("Course details are coming soon.");
  } else if (target.hasAttribute("data-continue")) {
    showToast("Resuming your course …");
  }
});

apply();