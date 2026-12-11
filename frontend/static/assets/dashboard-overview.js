import { loadDashboardSnapshot } from "/assets/learning-data.js";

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
  }, 2800);
}

function greeting(name) {
  const hour = new Date().getHours();
  const part = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const el = $("#greeting");
  if (el) el.textContent = `Good ${part}, ${name || "Student"}`;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setStat(id, value) {
  const node = document.getElementById(id);
  if (node) node.textContent = Number(value).toLocaleString("en-IN");
}

function displayDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function renderCourseProgress(snapshot) {
  const container = $("#courseProgressList");
  const courses = snapshot.enrollments
    .map((enrollment) => {
      const course = snapshot.coursesById.get(enrollment.course_id);
      const progress = snapshot.progressByCourse.get(enrollment.course_id);
      return course && progress ? { course, progress } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.progress.percent - b.progress.percent)
    .slice(0, 3);

  container.replaceChildren();
  if (!courses.length) {
    container.append(el("p", "caption", "You have no enrolled courses yet. Explore courses to get started."));
    return;
  }

  for (const { course, progress } of courses) {
    const row = el("div", "resume-row");
    const media = el("div", "resume-media media-python-sm");
    media.setAttribute("aria-hidden", "true");
    const copy = el("div", "resume-copy");
    copy.append(
      el("h3", "", course.title),
      el("p", "caption", `${progress.completed} of ${progress.total} lessons · ${progress.percent}% complete`)
    );
    const track = el("div", "progress");
    track.setAttribute("role", "progressbar");
    track.setAttribute("aria-valuemin", "0");
    track.setAttribute("aria-valuemax", "100");
    track.setAttribute("aria-valuenow", String(progress.percent));
    track.setAttribute("aria-label", `${course.title} progress`);
    const bar = el("span", "progress-bar");
    bar.style.width = `${progress.percent}%`;
    track.append(bar);
    copy.append(track);
    const continueButton = el("a", "btn btn-primary btn-sm", "Continue");
    continueButton.href = `/dashboard?course=${encodeURIComponent(course.id)}`;
    row.append(media, copy, continueButton);
    container.append(row);
  }
}

function renderUpcomingCompetitions(snapshot) {
  const container = $("#upcomingCompetitionList");
  const upcoming = snapshot.competitions
    .filter((competition) => competition.status === "upcoming")
    .sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at))
    .slice(0, 3);

  container.replaceChildren();
  if (!upcoming.length) {
    container.append(el("p", "caption", "There are no upcoming competitions right now."));
    return;
  }

  for (const competition of upcoming) {
    const row = el("div", "event-row");
    const details = el("div");
    details.append(
      el("h3", "", competition.title),
      el("p", "caption", `Starts ${displayDate(competition.start_at)} · Registration closes ${displayDate(competition.registration_deadline)}`)
    );
    row.append(details, el("span", "status status-done", competition.is_registered ? "Registered" : "Upcoming"));
    container.append(row);
  }
}

function initials(name) {
  return String(name || "Student")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function renderLeaderboard(snapshot) {
  const container = $("#overviewLeaderboard");
  const rows = snapshot.leaderboard
    .filter((row) => row.rank <= 5 || row.is_you)
    .sort((a, b) => a.rank - b.rank);

  container.replaceChildren();
  if (!rows.length) {
    container.append(el("p", "caption", "The leaderboard will appear after students complete a competition."));
    return;
  }

  for (const row of rows) {
    const item = el("div", `lb-row${row.is_you ? " me" : ""}`);
    const avatar = el("span", "avatar avatar-sm", initials(row.full_name));
    avatar.setAttribute("aria-hidden", "true");
    item.append(
      el("span", "lb-rank", String(row.rank)),
      avatar,
      el("span", "lb-name", row.full_name || "Student"),
      el("span", "lb-pts", `${Number(row.total_points).toLocaleString("en-IN")} pts`)
    );
    container.append(item);
  }
}

function renderRecentResults(snapshot) {
  const container = $("#recentCompetitionResults");
  const competitionsById = new Map(snapshot.competitions.map((item) => [item.id, item]));
  const attempts = snapshot.attempts.slice(0, 5);
  container.replaceChildren();

  if (!attempts.length) {
    container.append(el("p", "caption", "Your submitted competition results will appear here."));
    return;
  }

  for (const attempt of attempts) {
    const competition = competitionsById.get(attempt.competition_id);
    const row = el("div", "event-row");
    const details = el("div");
    details.append(
      el("h3", "", competition?.title || "Competition"),
      el("p", "caption", `Submitted ${displayDate(attempt.submitted_at)} · ${attempt.correct_answers} of ${attempt.total_questions} correct`)
    );
    row.append(details, el("span", "status status-done-soft", `${Number(attempt.points_awarded).toLocaleString("en-IN")} pts`));
    container.append(row);
  }
}

function render(snapshot) {
  const name =
    snapshot.profile?.full_name ||
    snapshot.user.user_metadata?.full_name ||
    snapshot.user.email?.split("@")[0] ||
    "Student";
  greeting(name);

  const activeCourses = snapshot.enrollments.filter((enrollment) => {
    const progress = snapshot.progressByCourse.get(enrollment.course_id);
    return enrollment.status === "active" && (!progress || progress.percent < 100);
  });
  const completeCourses = snapshot.enrollments.filter((enrollment) => {
    const progress = snapshot.progressByCourse.get(enrollment.course_id);
    return progress?.total > 0 && progress.percent === 100;
  });
  const participated = snapshot.competitions.filter((competition) => competition.is_registered).length;
  const earnedPoints = snapshot.attempts.reduce(
    (total, attempt) => total + Number(attempt.points_awarded || 0),
    0
  );

  setStat("coursesInProgress", activeCourses.length);
  setStat("coursesCompleted", completeCourses.length);
  setStat("competitionsParticipated", participated);
  setStat("competitionPoints", earnedPoints);
  renderCourseProgress(snapshot);
  renderUpcomingCompetitions(snapshot);
  renderLeaderboard(snapshot);
  renderRecentResults(snapshot);
}

async function init() {
  try {
    render(await loadDashboardSnapshot());
  } catch (error) {
    showToast(error.message || "Could not load your dashboard data.");
    for (const id of ["courseProgressList", "upcomingCompetitionList", "overviewLeaderboard", "recentCompetitionResults"]) {
      const container = document.getElementById(id);
      if (container) container.replaceChildren(el("p", "caption", "This information is temporarily unavailable."));
    }
    for (const id of ["coursesInProgress", "coursesCompleted", "competitionsParticipated", "competitionPoints"]) {
      const value = document.getElementById(id);
      if (value) value.textContent = "—";
    }
  }
}

document.addEventListener("click", (event) => {
  const link = event.target instanceof Element
    ? event.target.closest("a[href^=\"/dashboard?course=\"]")
    : null;
  if (link) link.setAttribute("aria-label", `Continue learning ${link.closest(".resume-row")?.querySelector("h3")?.textContent || ""}`);
});

init();
