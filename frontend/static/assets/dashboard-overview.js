// Dashboard overview: greeting, countdowns, progress bars and demo actions.

const $ = (selector) => document.querySelector(selector);

let toastTimer;

function showToast(message) {
  const toast = $("#toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("show");
    toast.textContent = "";
  }, 2600);
}

function displayName() {
  const el = $("#userName");
  const raw = (el?.textContent || "").replace(/\S+@\S+/g, " ").trim();
  return raw.split(/\s+/)[0] || "Student";
}

function renderGreeting() {
  const el = $("#greeting");
  if (!el) return;
  const hour = new Date().getHours();
  const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  el.textContent = `Good ${part}, ${displayName()}`;
}

const pad = (value) => String(value).padStart(2, "0");

function formatRemaining(ms) {
  if (ms <= 0) return "Started";
  const minutes = Math.floor(ms / 60000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const rest = minutes % 60;
  return `${days ? `${pad(days)}d ` : ""}${pad(hours)}h ${pad(rest)}m`;
}

function renderCountdowns() {
  document.querySelectorAll("[data-countdown]").forEach((el) => {
    const target = Date.parse(el.getAttribute("data-countdown") || "");
    if (Number.isNaN(target)) return;
    el.textContent = formatRemaining(target - Date.now());
  });
}

function progressValue(bar, track) {
  const own = Number.parseFloat(bar.getAttribute("data-progress-bar") || "");
  if (Number.isFinite(own)) return own;

  const holder = bar.closest("[data-progress]");
  const held = holder ? Number.parseFloat(holder.getAttribute("data-progress") || "") : NaN;
  if (Number.isFinite(held)) return held;

  return track ? Number.parseFloat(track.getAttribute("aria-valuenow") || "") : NaN;
}

function renderProgress() {
  document.querySelectorAll("[data-progress-bar], [data-progress]").forEach((bar) => {
    const track = bar.closest('[role="progressbar"], .progress');
    const raw = progressValue(bar, track);
    const value = Math.min(100, Math.max(0, Number.isFinite(raw) ? raw : 0));
    bar.style.width = `${value}%`;
    if (track) track.setAttribute("aria-valuenow", String(Math.round(value)));
  });
}

document.addEventListener("click", (event) => {
  const target =
    event.target instanceof Element
      ? event.target.closest("[data-continue], [data-view-cert]")
      : null;
  if (!target) return;

  showToast(
    target.hasAttribute("data-continue")
      ? "Resuming your course …"
      : "Certificates are coming soon."
  );
});

renderGreeting();
renderCountdowns();
renderProgress();

window.setInterval(() => {
  renderGreeting();
  renderCountdowns();
}, 30000);