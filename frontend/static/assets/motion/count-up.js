/* CountUp (React Bits, JS-CSS variant) - vanilla port for EduNexa.
   Source: https://reactbits.dev/r/CountUp-JS-CSS.json (CountUp.jsx).
   Counts from a start value to a target with an ease-out curve, once, when
   the element scrolls into view.
   API: [data-count-up], data-count-to (required),
     data-count-from (default 0), data-count-decimals (default 0),
     data-count-duration (default 1600 ms), data-count-prefix, data-count-suffix.
   Under prefers-reduced-motion the final value is shown immediately. */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };

  function read(node, name, fallback) {
    var value = parseFloat(node.getAttribute(name));
    return isFinite(value) ? value : fallback;
  }

  function setup(node) {
    var to = read(node, "data-count-to", NaN);
    if (!isFinite(to)) return;
    var from = read(node, "data-count-from", 0);
    var decimals = Math.max(0, Math.round(read(node, "data-count-decimals", 0)));
    var duration = Math.max(0, read(node, "data-count-duration", 1600));
    var prefix = node.getAttribute("data-count-prefix") || "";
    var suffix = node.getAttribute("data-count-suffix") || "";

    var format = function (value) { return prefix + value.toFixed(decimals) + suffix; };

    if (reduced.matches) { node.textContent = format(to); return; }

    node.textContent = format(from);

    var run = function () {
      var start = 0;
      var step = function (now) {
        if (!start) start = now;
        var t = duration ? Math.min(1, (now - start) / duration) : 1;
        node.textContent = format(t < 1 ? from + (to - from) * easeOut(t) : to);
        if (t < 1) window.requestAnimationFrame(step);
      };
      window.requestAnimationFrame(step);
    };

    if (!("IntersectionObserver" in window)) { run(); return; }

    var observer = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      run();
    }, { threshold: 0.1 });
    observer.observe(node);
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-count-up]"), setup);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
