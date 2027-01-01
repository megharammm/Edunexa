// Progressive enhancement: the database still resolves simultaneous claims.
(() => {
  let unlockTimer;
  function syncUsernameLock() {
    clearTimeout(unlockTimer);
    const form = document.querySelector(".username-form[data-unlock]");
    const until = Number(form?.dataset.unlock);
    if (!Number.isFinite(until) || until <= 0) return;
    const remaining = until - Date.now();
    const locked = remaining > 0;
    form.elements.username.disabled = locked;
    form.querySelector("button").disabled = locked;
    form.querySelector("#username-guide").hidden = locked;
    const status = form.querySelector("#username-lock");
    status.hidden = !locked;
    if (locked) {
      const when = new Date(until).toLocaleString(undefined, {
        dateStyle: "long", timeStyle: "medium"
      });
      const minutes = Math.ceil(remaining / 60000);
      const parts = [[Math.floor(minutes / 1440), "day"], [Math.floor(minutes / 60) % 24, "hour"], [minutes % 60, "minute"]];
      const left = remaining < 60000 ? "Less than a minute" : parts
        .filter(([count]) => count > 0)
        .map(([count, unit]) => `${count} ${unit}${count === 1 ? "" : "s"}`)
        .join(", ");
      status.textContent = `Username changes unlock on ${when}. ${left} remaining.`;
      unlockTimer = setTimeout(syncUsernameLock, Math.min(remaining, remaining % 60000 || 60000));
    }
  }
  window.addEventListener("pageshow", syncUsernameLock);
  document.addEventListener("visibilitychange", syncUsernameLock);
  window.addEventListener("edunexa:hydrated", syncUsernameLock);
  // Settings can mount after client-side navigation, without a new page load.
  if (Number(document.getElementById("student-identity")?.dataset.unlock) > 0) {
    const observer = new MutationObserver(records => {
      for (const { addedNodes } of records) {
        for (const node of addedNodes) {
          if (node.nodeType === 1 && (node.matches(".username-form") || node.querySelector(".username-form"))) {
            syncUsernameLock();
            return;
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  syncUsernameLock();

  let pending, timer;
  document.addEventListener("input", ({ target: input }) => {
    if (input.id !== "student-username") return;
    clearTimeout(timer);
    pending?.abort();
    const status = document.getElementById("username-status");
    const value = input.value.toLowerCase();
    const update = (message, state) => {
      status.textContent = message;
      status.dataset.state = state;
    };
    if (!/^[a-z0-9_.]{3,30}$/.test(value)) {
      update(value ? "Use 3–30 letters, numbers, periods or underscores." : "", "error");
      return;
    }
    if (value === document.getElementById("student-identity")?.dataset.name) {
      update("Your current username", "current");
      return;
    }
    update("Checking availability…", "checking");
    const controller = new AbortController();
    pending = controller;
    timer = setTimeout(async () => {
      try {
        const response = await fetch("/username/check", {
          method: "POST",
          body: new URLSearchParams({ username: value }),
          signal: controller.signal
        });
        if (!response.ok) throw new Error();
        const available = await response.json();
        if (controller.signal.aborted) return;
        if (available === true) update("@" + value + " is available", "available");
        else update("That username is taken. Try another.", "error");
      } catch {
        if (!controller.signal.aborted) update("Couldn’t check availability. Try saving.", "error");
      }
    }, 300);
  });
  function highlightSection() {
    const links = document.querySelectorAll(".settings-nav-link");
    const active = Array.from(links).find(link => link.hash === location.hash) || links[0];
    for (const link of links) link.classList.toggle("active", link === active);
  }
  window.addEventListener("hashchange", highlightSection);
  window.addEventListener("popstate", highlightSection);
  document.addEventListener("click", event => {
    if (event.target.closest(".settings-nav-link")) requestAnimationFrame(highlightSection);
  });
  highlightSection();
})();
