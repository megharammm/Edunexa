/* Magnet (React Bits, JS-CSS variant) - vanilla port for EduNexa.
   Source: https://reactbits.dev/r/Magnet-JS-CSS.json (Magnet.jsx).
   Elements ease toward the pointer inside their activation area and
   spring back to rest when it leaves. Transform only; clicks pass through.
   API: [data-magnet], data-magnet-strength (default 16, max px offset),
   data-magnet-padding (default 60, px beyond the element bounds).
   Touch pointers and prefers-reduced-motion are ignored. */
(function () {
  "use strict";

  var STRENGTH = 16;
  var PADDING = 60;
  var STIFFNESS = 170;
  var DAMPING = 16;
  var MASS = 1;
  var EPSILON = 0.05;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var clamp = function (value, min, max) { return Math.min(max, Math.max(min, value)); };
  var smoothstep = function (from, to, value) {
    var t = clamp((value - from) / (to - from), 0, 1);
    return t * t * (3 - 2 * t);
  };
  var option = function (node, name, fallback) {
    var value = parseFloat(node.getAttribute(name));
    return isFinite(value) && value >= 0 ? value : fallback;
  };

  Array.prototype.forEach.call(document.querySelectorAll("[data-magnet]"), function (node) {
    var strength = option(node, "data-magnet-strength", STRENGTH);
    var padding = option(node, "data-magnet-padding", PADDING);
    var pointer = null;
    var x = 0, y = 0, vx = 0, vy = 0;
    var frame = 0, last = 0;

    function goal() {
      if (!pointer) return { x: 0, y: 0 };
      var rect = node.getBoundingClientRect();
      var halfW = Math.max(rect.width / 2, 1);
      var halfH = Math.max(rect.height / 2, 1);
      var dx = pointer.x - rect.left - halfW;
      var dy = pointer.y - rect.top - halfH;
      var outside = Math.hypot(Math.max(0, Math.abs(dx) - halfW), Math.max(0, Math.abs(dy) - halfH));
      if (outside > padding) return { x: 0, y: 0 };
      var pull = padding > 0 ? 1 - smoothstep(padding / 2, padding, outside) : 1;
      var ox = clamp(dx / halfW, -1, 1) * strength * pull;
      var oy = clamp(dy / halfH, -1, 1) * strength * pull;
      var length = Math.hypot(ox, oy);
      if (length > strength) {
        ox *= strength / length;
        oy *= strength / length;
      }
      return { x: ox, y: oy };
    }

    function tick(now) {
      frame = 0;
      var dt = Math.min(last ? (now - last) / 1000 : 1 / 60, 1 / 30);
      last = now;
      var to = goal();
      var steps = Math.ceil(dt * 120) || 1;
      var h = dt / steps;
      for (var i = 0; i < steps; i += 1) {
        vx += ((STIFFNESS * (to.x - x) - DAMPING * vx) / MASS) * h;
        vy += ((STIFFNESS * (to.y - y) - DAMPING * vy) / MASS) * h;
        x += vx * h;
        y += vy * h;
      }
      var settled = Math.abs(to.x - x) < EPSILON && Math.abs(to.y - y) < EPSILON &&
        Math.abs(vx) < EPSILON && Math.abs(vy) < EPSILON;
      if (settled) { x = to.x; y = to.y; vx = 0; vy = 0; }
      node.style.transform = x || y ? "translate3d(" + x.toFixed(2) + "px, " + y.toFixed(2) + "px, 0)" : "";
      if (settled) last = 0;
      else frame = window.requestAnimationFrame(tick);
    }

    function wake() {
      if (!frame) frame = window.requestAnimationFrame(tick);
    }

    window.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      pointer = { x: event.clientX, y: event.clientY };
      wake();
    }, { passive: true });

    window.addEventListener("scroll", wake, { passive: true });

    var release = function () { pointer = null; wake(); };
    document.documentElement.addEventListener("pointerleave", release);
    window.addEventListener("blur", release);
  });
})();
