/* AnimatedContent (React Bits, JS-CSS variant) - vanilla port for EduNexa.
   Scroll-triggered reveal with slide, blur, optional 3D tilt and staggered
   children. IntersectionObserver reveals once; the motion itself is CSS
   transitions driven by --ac-* custom properties.
   Options on the wrapper:
     data-animate-direction  up | down | left | right   (default up)
     data-animate-distance   px                         (default 24)
     data-animate-delay      ms                         (default 0)
     data-animate-duration   ms                         (default 700)
     data-animate-blur       px                         (default 6)
     data-animate-stagger    ms between direct children (default 0 = off)
     data-animate-tilt       deg of 3D tilt             (default 0 = off)
   Disabled when the user prefers reduced motion. */
(function () {
  "use strict";

  var SELECTOR = "[data-animated-content]";
  var AXES = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  function readNumber(el, name, fallback) {
    var value = parseFloat(el.getAttribute(name));
    return isFinite(value) ? value : fallback;
  }

  function setup(el) {
    var direction = (el.getAttribute("data-animate-direction") || "up").toLowerCase();
    var axis = AXES[direction] || AXES.up;
    var distance = readNumber(el, "data-animate-distance", 24);
    var delay = readNumber(el, "data-animate-delay", 0);
    var duration = readNumber(el, "data-animate-duration", 700);
    var blur = readNumber(el, "data-animate-blur", 6);
    var stagger = readNumber(el, "data-animate-stagger", 0);
    var tilt = readNumber(el, "data-animate-tilt", 0);

    el.style.setProperty("--ac-x", axis[0] * distance + "px");
    el.style.setProperty("--ac-y", axis[1] * distance + "px");
    el.style.setProperty("--ac-blur", blur + "px");
    el.style.setProperty("--ac-delay", delay + "ms");
    el.style.setProperty("--ac-duration", duration + "ms");
    el.style.setProperty(
      "--ac-rotate",
      tilt
        ? axis[0]
          ? "rotateY(" + -axis[0] * tilt + "deg)"
          : "rotateX(" + axis[1] * tilt + "deg)"
        : "rotateX(0deg)"
    );

    var targets = [el];
    var lastDelay = delay;
    if (stagger > 0 && el.children.length) {
      targets = Array.prototype.slice.call(el.children);
      el.classList.add("ac-stagger");
      targets.forEach(function (child, index) {
        child.style.setProperty("--ac-delay", delay + index * stagger + "ms");
      });
      lastDelay = delay + (targets.length - 1) * stagger;
    }

    if (reduced.matches) {
      el.classList.add("is-visible");
      return;
    }

    el.classList.add("ac-ready");

    if (!("IntersectionObserver" in window)) {
      el.classList.add("is-visible");
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        if (!entries[0].isIntersecting) return;
        el.classList.add("is-visible");
        observer.disconnect();
        window.setTimeout(function () {
          el.classList.add("ac-done");
        }, lastDelay + duration + 50);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll(SELECTOR), setup);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();