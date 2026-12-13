/* EduNexa home - motion: scroll reveals and nav scroll state. */
function initMotion() {
  "use strict";

  var reduceMotion = false;
  if (typeof window.matchMedia === "function") {
    reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  var revealables = document.querySelectorAll("[data-reveal]");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealables.forEach(function (el) {
      el.classList.add("is-visible");
    });
  } else {
    document.documentElement.classList.add("motion-ready");
    try {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.15, rootMargin: "0px 0px -40px" });

      revealables.forEach(function (el) {
        observer.observe(el);
      });
    } catch (err) {
      document.documentElement.classList.remove("motion-ready");
      revealables.forEach(function (el) {
        el.classList.add("is-visible");
      });
    }
  }

  var head = document.querySelector("[data-site-head]");
  if (!head) return;

  var frame = 0;
  var updateNav = function () {
    frame = 0;
    if (window.scrollY > 8) {
      head.setAttribute("data-scrolled", "");
    } else {
      head.removeAttribute("data-scrolled");
    }
  };
  var scheduleNav = function () {
    if (frame) return;
    frame = window.requestAnimationFrame(updateNav);
  };

  window.addEventListener("scroll", scheduleNav, { passive: true });
  window.addEventListener("pagehide", function () {
    if (!frame) return;
    window.cancelAnimationFrame(frame);
    frame = 0;
  });
  updateNav();
}

if (window.__edunexaHydrated) { initMotion(); } else { window.addEventListener('edunexa:hydrated', function () { initMotion(); }, { once: true }); setTimeout(function () { if (!window.__edunexaHydrated) initMotion(); }, 3000); }
