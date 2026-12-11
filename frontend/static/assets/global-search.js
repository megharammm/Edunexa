import { loadSearchCatalog } from "/assets/learning-data.js";

const input = document.querySelector("#globalSearch");
if (input) start(input);

const PAGES = [
  {
    title: "Dashboard",
    hint: "Overview, stats and recent activity",
    href: "/overview",
    terms: "dashboard overview home stats activity progress"
  },
  {
    title: "Courses",
    hint: "Course catalog and your learning",
    href: "/dashboard",
    terms: "courses course catalog lessons learning enroll modules"
  },
  {
    title: "Competitions",
    hint: "Contests, exams and leaderboard",
    href: "/competitions",
    terms: "competitions competition contests exams leaderboard ranking points"
  },
  {
    title: "Profile",
    hint: "Personal details, certificates and badges",
    href: "/profile",
    terms: "profile account certificates certificate badges achievements details"
  },
  {
    title: "Settings",
    hint: "Account, password and preferences",
    href: "/settings",
    terms: "settings account password preferences email security"
  }
];

const normalize = (value) => String(value || "").toLowerCase();

function matches(fields, query) {
  const haystack = normalize(fields.join(" "));
  return query
    .split(/\s+/)
    .filter(Boolean)
    .every((token) => haystack.includes(token));
}

function rank(fields, query) {
  const title = normalize(fields[0]);
  if (title.startsWith(query)) return 3;
  if (title.includes(query)) return 2;
  return 1;
}

function start(input) {
  const localSearch =
    document.querySelector("#courseSearch") ||
    document.querySelector("#compSearch");

  /* Pages with their own catalog search: the topbar field drives that list. */
  if (localSearch) {
    input.addEventListener("input", () => {
      if (localSearch.value === input.value) return;
      localSearch.value = input.value;
      localSearch.dispatchEvent(new Event("input", { bubbles: true }));
    });
    localSearch.addEventListener("input", () => {
      if (input.value !== localSearch.value) input.value = localSearch.value;
    });
    return;
  }

  const host = input.closest(".global-search") || input.parentElement;
  const panel = document.createElement("div");
  panel.className = "search-panel";
  panel.dataset.glass = "panel";
  panel.id = "globalSearchPanel";
  panel.setAttribute("aria-label", "Search results");
  panel.hidden = true;
  host.append(panel);

  input.setAttribute("aria-controls", panel.id);
  input.setAttribute("aria-expanded", "false");
  input.setAttribute("aria-autocomplete", "list");

  let catalog = null;
  let catalogState = "idle";
  let activeIndex = -1;

  function loadCatalog() {
    if (catalogState !== "idle") return;
    catalogState = "loading";
    loadSearchCatalog()
      .then((data) => {
        catalog = data;
        catalogState = "ready";
      })
      .catch(() => {
        catalogState = "failed";
      })
      .finally(() => {
        if (!panel.hidden) render();
      });
  }

  function pageHits(query) {
    return PAGES
      .filter((page) => matches([page.title, page.hint, page.terms], query))
      .sort((a, b) => rank([b.title], query) - rank([a.title], query))
      .map((page) => ({
        group: "Pages",
        title: page.title,
        hint: page.hint,
        href: page.href
      }));
  }

  function catalogHits(query) {
    if (catalogState !== "ready" || !catalog) return [];
    const hits = [];

    const courses = catalog.courses
      .filter((course) =>
        matches(
          [course.title, course.description, course.level, course.programming_language],
          query
        )
      )
      .sort((a, b) => rank([b.title], query) - rank([a.title], query))
      .slice(0, 4);

    for (const course of courses) {
      const meta = [course.level, course.programming_language]
        .filter(Boolean)
        .join(" \u00b7 ");
      hits.push({
        group: "Courses",
        title: course.title,
        hint: meta || "Course",
        href: `/dashboard?course=${encodeURIComponent(course.id)}&q=${encodeURIComponent(course.title)}`
      });
    }

    const competitions = catalog.competitions
      .filter((competition) =>
        matches(
          [competition.title, competition.description, competition.status],
          query
        )
      )
      .sort((a, b) => rank([b.title], query) - rank([a.title], query))
      .slice(0, 3);

    for (const competition of competitions) {
      hits.push({
        group: "Competitions",
        title: competition.title,
        hint: competition.status ? `Competition \u00b7 ${competition.status}` : "Competition",
        href: `/competitions?q=${encodeURIComponent(competition.title)}`
      });
    }

    return hits;
  }

  function hitLink(hit) {
    const link = document.createElement("a");
    link.className = "search-hit";
    link.href = hit.href;

    const copy = document.createElement("span");
    copy.className = "search-hit-copy";

    const title = document.createElement("b");
    title.textContent = hit.title;
    copy.append(title);

    if (hit.hint) {
      const hint = document.createElement("small");
      hint.textContent = hit.hint;
      copy.append(hint);
    }

    link.append(copy);
    return link;
  }

  function render() {
    const query = normalize(input.value.trim());
    activeIndex = -1;

    const hits = query
      ? [...pageHits(query), ...catalogHits(query)]
      : PAGES.map((page) => ({
          group: "Jump to",
          title: page.title,
          hint: page.hint,
          href: page.href
        }));

    panel.replaceChildren();

    if (!hits.length) {
      const empty = document.createElement("p");
      empty.className = "search-empty";
      empty.textContent =
        catalogState === "loading"
          ? "Searching\u2026"
          : `No matches for \u201c${input.value.trim()}\u201d`;
      panel.append(empty);
      openPanel();
      return;
    }

    let group = "";
    for (const hit of hits) {
      if (hit.group !== group) {
        group = hit.group;
        const label = document.createElement("p");
        label.className = "search-label";
        label.textContent = group;
        panel.append(label);
      }
      panel.append(hitLink(hit));
    }

    openPanel();
  }

  function openPanel() {
    panel.hidden = false;
    input.setAttribute("aria-expanded", "true");
  }

  function closePanel() {
    panel.hidden = true;
    input.setAttribute("aria-expanded", "false");
    activeIndex = -1;
  }

  input.addEventListener("focus", () => {
    render();
    loadCatalog();
  });

  input.addEventListener("input", render);

  input.addEventListener("keydown", (event) => {
    const links = [...panel.querySelectorAll(".search-hit")];

    if (event.key === "Escape") {
      closePanel();
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!links.length) return;
      event.preventDefault();
      if (panel.hidden) render();
      const step = event.key === "ArrowDown" ? 1 : -1;
      activeIndex = (activeIndex + step + links.length) % links.length;
      links.forEach((link, index) => {
        link.classList.toggle("active", index === activeIndex);
      });
      links[activeIndex].scrollIntoView({ block: "nearest" });
      return;
    }

    if (event.key === "Enter") {
      if (panel.hidden) {
        render();
        return;
      }
      const link = links[activeIndex] || links[0];
      if (link) {
        event.preventDefault();
        link.click();
      }
    }
  });

  input.addEventListener("blur", () => {
    window.setTimeout(() => {
      if (!host.contains(document.activeElement)) closePanel();
    }, 140);
  });

  document.addEventListener("pointerdown", (event) => {
    if (!host.contains(event.target)) closePanel();
  });
}
