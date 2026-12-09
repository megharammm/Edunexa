/* TiltedCard (React Bits, JS-CSS variant) - vanilla port for EduNexa.
   Source idea: @react-bits/TiltedCard-JS-CSS (registry) - tilt-only subset:
   pointer tilt, hover scale and smooth return. No flip, gyroscope or tooltip.
   Disabled for touch and prefers-reduced-motion. */
(function () {
  "use strict";
  var MAX_DEG = 8;
  var SCALE = 1.02;
  var PERSPECTIVE = 900;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var coarse = window.matchMedia("(hover: none), (pointer: coarse)");
  if (reduced.matches || coarse.matches) return;

  var clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };

  Array.prototype.forEach.call(document.querySelectorAll("[data-tilt]"), function (card) {
    var frame = 0;
    var last = null;

    function apply() {
      frame = 0;
      if (!last) return;
      var rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var nx = clamp((last.clientX - rect.left) / rect.width, 0, 1) - 0.5;
      var ny = clamp((last.clientY - rect.top) / rect.height, 0, 1) - 0.5;
      card.style.transform =
        "perspective(" + PERSPECTIVE + "px) rotateX(" + (-ny * MAX_DEG).toFixed(2) + "deg) rotateY(" +
        (nx * MAX_DEG).toFixed(2) + "deg) scale(" + SCALE + ")";
    }

    card.addEventListener("pointermove", function (event) {
      if (event.pointerType !== "mouse") return;
      last = event;
      card.classList.add("is-tilting");
      if (!frame) frame = window.requestAnimationFrame(apply);
    });

    card.addEventListener("pointerleave", function () {
      last = null;
      card.classList.remove("is-tilting");
      card.style.transform = "";
      if (frame) { window.cancelAnimationFrame(frame); frame = 0; }
    });
  });
})();
