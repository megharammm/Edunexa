/* BranchedMenu (React Bits) vanilla port for the course outline.
   Draws per-module SVG branch lines from a trunk to each lesson row, an
   accent reach line that draws to the active lesson, and glides a marker
   along the trunk to the active module head. Rebuilds after lesson swaps
   (edunexa:lesson-swapped), on resize, and when modules fold/unfold. */
(() => {
  "use strict";
  const TRUNK = 14;
  const RADIUS = 10;
  const END_X = 32;
  const PAD = 6;
  const MARK = 16;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  function buildLines(details) {
    const container = details.querySelector(":scope > .course-learning-lessons");
    if (!container) return;
    const stale = container.querySelector(":scope > .branched-menu__lines");
    if (stale) stale.remove();
    if (!details.open) return;
    const rows = [...container.querySelectorAll(":scope > a.course-learning-lesson")];
    if (!rows.length) return;
    const r = Math.min(RADIUS, Math.min(...rows.map((row) => row.offsetHeight)) / 2 - 2);
    const y = (row) => row.offsetTop + row.offsetHeight / 2;
    const height = rows[rows.length - 1].offsetTop + rows[rows.length - 1].offsetHeight + PAD;
    const branch = (row) => "M " + TRUNK + " " + (y(row) - r) + " A " + r + " " + r + " 0 0 0 " + (TRUNK + r) + " " + y(row) + " H " + END_X;
    let d = "M " + TRUNK + " 0 V " + (y(rows[rows.length - 1]) - r) + " ";
    rows.forEach((row) => { d += branch(row) + " "; });
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "branched-menu__lines");
    svg.setAttribute("width", END_X);
    svg.setAttribute("height", height);
    svg.setAttribute("aria-hidden", "true");
    let inner = '<path class="branched-menu__base" d="' + d + '"/>';
    const activeIdx = rows.findIndex((row) => row.classList.contains("active"));
    if (activeIdx >= 0) {
      const reach = "M " + TRUNK + " 0 V " + (y(rows[activeIdx]) - r) + " A " + r + " " + r + " 0 0 0 " + (TRUNK + r) + " " + y(rows[activeIdx]) + " H " + END_X;
      const len = y(rows[activeIdx]) - r + (Math.PI * r) / 2 + (END_X - TRUNK - r);
      inner += '<path class="branched-menu__reach" d="' + reach + '" stroke-dasharray="' + len + '" stroke-dashoffset="' + len + '"/>';
    }
    svg.innerHTML = inner;
    container.prepend(svg);
    const reachEl = svg.querySelector(".branched-menu__reach");
    if (reachEl) {
      // Next frame: transition the dash offset so the line draws to the pick.
      requestAnimationFrame(() => requestAnimationFrame(() => { reachEl.style.strokeDashoffset = "0"; }));
    }
  }

  function placeMarker(nav) {
    let marker = nav.querySelector(":scope > .branched-menu__marker");
    if (!marker) {
      marker = document.createElement("span");
      marker.className = "branched-menu__marker";
      marker.setAttribute("aria-hidden", "true");
      nav.prepend(marker);
    }
    const active = nav.querySelector("a.course-learning-lesson.active");
    const details = active ? active.closest("details.course-learning-module") : null;
    const head = details ? details.querySelector(":scope > summary") : null;
    if (!details || !details.open || !head) {
      marker.removeAttribute("data-on");
      return;
    }
    marker.style.top = (head.offsetTop + (head.offsetHeight - MARK) / 2) + "px";
    marker.setAttribute("data-on", "");
  }

  function rebuild() {
    const nav = document.querySelector("nav.course-learning-modules.branched-menu");
    if (!nav) return;
    // On the Leptos course page this script is still loaded by the page shell,
    // but it must not prepend SVG/marker nodes until hydration has finished.
    // Leptos expects the server-rendered children and panics on extra nodes.
    // Legacy static pages do not carry the gate and keep their old behavior.
    if (nav.hasAttribute("data-hydration-gate") && window.__edunexaHydrated !== true) return;
    nav.querySelectorAll("details.course-learning-module").forEach(buildLines);
    placeMarker(nav);
  }

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(rebuild, 120);
  });

  window.addEventListener("edunexa:lesson-swapped", rebuild);
  window.addEventListener("edunexa:hydrated", rebuild);

  document.addEventListener("toggle", (event) => {
    if (event.target.classList && event.target.classList.contains("course-learning-module")) {
      // Native toggle already flipped; let layout settle then rebuild.
      setTimeout(rebuild, 30);
    }
  }, true);

  function init() {
    rebuild();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(rebuild);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
