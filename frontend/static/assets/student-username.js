// Progressive enhancement: the database still resolves simultaneous claims.
(() => {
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
