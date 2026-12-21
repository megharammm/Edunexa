/* Lesson switching without a page reload.
   Clicks on lesson links inside the course dialog (sidebar, Prev/Next,
   project) fetch the target lesson and swap the dialog in place, pushing
   a history entry so Back/Forward work too. Marking a lesson complete
   reports to the server and refreshes the dialog the same way. Anything
   else (modified clicks, external links, non-lesson URLs) keeps native
   behaviour, and a failed request falls back to a normal navigation. */
(() => {
  "use strict";
  // The Leptos course page hydrates the dialog and owns its event handling.
  // Replacing that dialog with raw server HTML removes every Leptos listener,
  // leaving visible buttons unresponsive. Leave navigation to the browser.
  if (document.querySelector("dialog.course-learning-dialog [data-hydration-gate]")) return;
  let navigating = false;
  let pendingSwap = null;

  function lessonUrl(a) {
    if (!a || a.target === "_blank" || a.hasAttribute("download")) return null;
    let url;
    try { url = new URL(a.getAttribute("href"), location.href); } catch { return null; }
    if (url.origin !== location.origin) return null;
    const seg = url.pathname.split("/").filter(Boolean);
    if (seg[0] !== "courses") return null;
    const isLesson = seg.length === 3;
    const isCourseQuery = seg.length === 2 && (url.searchParams.has("project") || url.searchParams.has("resume"));
    return isLesson || isCourseQuery ? url : null;
  }

  // Warm the server caches for lessons the user is likely to open next:
  // neighbouring lessons after each swap, plus any lesson link hovered or
  // focused. Responses are discarded; the click fetch then hits warm caches.
  const prefetched = new Set();
  function prefetch(url) {
    if (!url || prefetched.has(url.href)) return;
    prefetched.add(url.href);
    fetch(url, { credentials: "same-origin", headers: { Accept: "text/html" } })
      .then((r) => r.text())
      .catch(() => prefetched.delete(url.href));
  }
  function prefetchAnchor(a) {
    const url = lessonUrl(a);
    if (url) prefetch(url);
  }
  function prefetchNeighbors() {
    const links = [...document.querySelectorAll("dialog.course-learning-dialog .course-learning-lessons a[href]")];
    const idx = links.findIndex((a) => a.getAttribute("aria-current") === "page");
    if (idx < 0) return;
    [idx - 1, idx + 1].forEach((i) => {
      if (links[i]) prefetchAnchor(links[i]);
    });
  }
  let neighborTimer = null;
  function scheduleNeighbors() {
    clearTimeout(neighborTimer);
    neighborTimer = setTimeout(prefetchNeighbors, 800);
  }
  document.addEventListener("mouseover", (event) => {
    const a = event.target.closest("dialog.course-learning-dialog a[href]");
    if (a) prefetchAnchor(a);
  }, true);
  document.addEventListener("focusin", (event) => {
    const a = event.target.closest("dialog.course-learning-dialog a[href]");
    if (a) prefetchAnchor(a);
  }, true);

  // Leptos streaming puts resolved fragments inside <template> elements,
  // which a parsed document cannot reach with a plain querySelector.
  function findDialog(doc) {
    const direct = doc.querySelector("dialog.course-learning-dialog");
    if (direct) return direct;
    for (const template of doc.querySelectorAll("template")) {
      const inTemplate = template.content.querySelector("dialog.course-learning-dialog");
      if (inTemplate) return inTemplate;
    }
    return null;
  }

  async function swapTo(url, push, opts) {
    opts = opts || {};
    if (navigating) {
      // Rapid click during an in-flight swap: queue the latest target
      // instead of falling back to a full page navigation.
      pendingSwap = { url, push };
      return true;
    }
    navigating = true;
    const currentDialog = document.querySelector("dialog.course-learning-dialog");
    const prevMain = currentDialog ? currentDialog.querySelector(".course-learning-main") : null;
    const savedScroll = prevMain ? prevMain.scrollTop : 0;
    if (currentDialog) currentDialog.setAttribute("aria-busy", "true");
    try {
      const res = await fetch(url, { credentials: "same-origin", headers: { Accept: "text/html" } });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const doc = new DOMParser().parseFromString(await res.text(), "text/html");
      const nextDialog = findDialog(doc);
      const liveDialog = document.querySelector("dialog.course-learning-dialog");
      if (!nextDialog || !liveDialog) throw new Error("no dialog in response");
      if (push) history.pushState({}, "", url);
      document.title = doc.title;
      liveDialog.replaceWith(document.importNode(nextDialog, true));
      const swapped = document.querySelector("dialog.course-learning-dialog");
      swapped.removeAttribute("aria-busy");
      const main = swapped.querySelector(".course-learning-main");
      if (main) main.scrollTop = opts.restoreScroll ? savedScroll : 0;
      if (opts.focusSaved) {
        const msg = swapped.querySelector(".course-learning-complete");
        if (msg) { msg.setAttribute("tabindex", "-1"); msg.focus({ preventScroll: true }); }
      } else {
        const heading = swapped.querySelector(".course-learning-lesson-heading, .course-learning-welcome");
        if (heading) heading.focus({ preventScroll: true });
      }
      window.dispatchEvent(new CustomEvent("edunexa:lesson-swapped"));
      scheduleNeighbors();
      return true;
    } catch {
      return false;
    } finally {
      navigating = false;
      const d = document.querySelector("dialog.course-learning-dialog");
      if (d) d.removeAttribute("aria-busy");
      if (pendingSwap) {
        const pending = pendingSwap;
        pendingSwap = null;
        void swapTo(pending.url, pending.push);
      }
    }
  }

  document.addEventListener("click", async (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const a = event.target.closest("dialog.course-learning-dialog a[href]");
    if (!a) return;
    const url = lessonUrl(a);
    if (!url) return;
    event.preventDefault();
    // Keep the hydrate-time internal-link interceptor (app.rs) from also
    // forcing a full reload for this click; it checks defaultPrevented too.
    event.stopImmediatePropagation();
    if (!(await swapTo(url, true))) location.assign(url);
  }, true);

  document.addEventListener("submit", async (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !form.classList.contains("course-learning-complete-action")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const btn = form.querySelector("button[type=submit]");
    if (btn) btn.disabled = true;
    try {
      const body = new URLSearchParams(new FormData(form));
      body.set("format", "json");
      const res = await fetch(form.getAttribute("action"), {
        method: "POST",
        body,
        headers: { Accept: "application/json" },
        credentials: "same-origin",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || !data.ok) throw new Error("complete failed");
      // Refresh the dialog in place (progress, Done states) at the same
      // scroll position instead of reloading the whole page.
      const ok = await swapTo(new URL(location.href), false, { restoreScroll: true, focusSaved: true });
      if (!ok) form.submit();
    } catch {
      form.submit();
    }
  }, true);

  window.addEventListener("popstate", async (event) => {
    // Only entries this script pushed (lesson swaps) are ours to handle;
    // anything else keeps the normal router/back behaviour.
    if (!document.querySelector("dialog.course-learning-dialog")) return;
    event.stopImmediatePropagation();
    if (!(await swapTo(new URL(location.href), false))) location.reload();
  }, true);

  if (document.querySelector("dialog.course-learning-dialog")) scheduleNeighbors();
})();
