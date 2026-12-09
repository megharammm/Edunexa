// Dashboard competitions section: tabs, search, sorting, countdowns and demo actions.

const $ = (selector) => document.querySelector(selector);

const compTabs = $("#compTabs");
const compSearch = $("#compSearch");
const compSort = $("#compSort");
const compGrid = $("#compGrid");
const compEmpty = $("#compEmpty");
const toast = $("#toast");

const cards = [...document.querySelectorAll(".comp-card")];
const originalIndex = new Map(cards.map((card, index) => [card, index]));

const state = {
  q: "",
  filter: "all",
  sort: "default",
};

const number = (value) => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

function matches(card) {
  const q = state.q.trim().toLowerCase();
  if (q) {
    const haystack = `${card.dataset.title || ""} ${card.getAttribute("title") || ""} ${card.textContent || ""}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  if (state.filter !== "all" && card.dataset.status !== state.filter) return false;

  return true;
}

function compareCards(a, b) {
  switch (state.sort) {
    case "prize":
      return number(b.dataset.prize) - number(a.dataset.prize);
    case "participants":
      return number(b.dataset.participants) - number(a.dataset.participants);
    default:
      return (originalIndex.get(a) ?? 0) - (originalIndex.get(b) ?? 0);
  }
}

function apply() {
  let visibleCount = 0;

  [...cards].sort(compareCards).forEach((card) => {
    const match = matches(card);
    card.hidden = !match;
    if (match) visibleCount += 1;
    compGrid?.append(card);
  });

  if (compEmpty) compEmpty.hidden = visibleCount > 0;
}

const initialTab = compTabs?.querySelector('.seg-tab[aria-selected="true"]');
if (initialTab?.dataset.filter) state.filter = initialTab.dataset.filter;

compTabs?.addEventListener("click", (event) => {
  const tab = event.target instanceof Element ? event.target.closest(".seg-tab") : null;
  if (!tab || !compTabs.contains(tab)) return;

  compTabs.querySelectorAll(".seg-tab").forEach((other) => {
    const active = other === tab;
    other.classList.toggle("active", active);
    other.setAttribute("aria-selected", active ? "true" : "false");
  });

  state.filter = tab.dataset.filter || "all";
  apply();
});

compSearch?.addEventListener("input", () => {
  state.q = compSearch.value;
  apply();
});

if (compSort) {
  state.sort = compSort.value || "default";
  compSort.addEventListener("change", () => {
    state.sort = compSort.value;
    apply();
  });
}

const countdowns = [...document.querySelectorAll("[data-countdown]")];
const pad = (value) => String(value).padStart(2, "0");

function tickCountdowns() {
  const now = Date.now();

  countdowns.forEach((element) => {
    const target = Date.parse(element.dataset.countdown || "");
    if (!Number.isFinite(target)) return;

    const remaining = target - now;
    if (remaining <= 0) {
      element.textContent = "Started";
      return;
    }

    const days = Math.floor(remaining / 86400000);
    const hours = Math.floor((remaining % 86400000) / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);
    element.textContent = `${pad(days)}d ${pad(hours)}h ${pad(minutes)}m`;
  });
}

if (countdowns.length) {
  tickCountdowns();
  window.setInterval(tickCountdowns, 30000);
}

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

compGrid?.addEventListener("click", (event) => {
  const target =
    event.target instanceof Element ? event.target.closest("[data-join], [data-view]") : null;
  if (!target || !compGrid.contains(target)) return;

  if (target.hasAttribute("data-join")) {
    showToast("You're registered! Check your email for details.");
  } else if (target.hasAttribute("data-view")) {
    showToast("Results will open in a new page.");
  }
});

apply();
