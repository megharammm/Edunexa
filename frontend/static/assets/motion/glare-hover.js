/* GlareHover (React Bits, JS-CSS variant) - vanilla port for EduNexa.
   Source: https://reactbits.dev/r/GlareHover-JS-CSS.json (GlareHover.jsx).
   A glossy light streak follows the pointer and turns with its movement.
   Options: [data-glare-hover], data-glare-color (default rgba(255,255,255,.55)),
   data-glare-size (streak width in px, default 180).
   Touch pointers and prefers-reduced-motion are ignored. */
(function () {
  "use strict";

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  function init(el) {
    if (el.dataset.glareReady || reduced.matches) return;
    el.dataset.glareReady = "true";
    el.classList.add("glare-hover");
    el.style.setProperty("--gh-color", el.getAttribute("data-glare-color") || "rgba(255,255,255,.55)");
    var size = parseFloat(el.getAttribute("data-glare-size"));
    el.style.setProperty("--gh-size", (isFinite(size) && size > 0 ? size : 180) + "px");

    var s = { x: 0, y: 0, tx: 0, ty: 0, a: 0, ta: 0, o: 0, to: 0 };
    var raf = 0;

    function write() {
      el.style.setProperty("--gh-x", s.x.toFixed(1) + "px");
      el.style.setProperty("--gh-y", s.y.toFixed(1) + "px");
      el.style.setProperty("--gh-angle", s.a.toFixed(1) + "deg");
      el.style.setProperty("--gh-opacity", s.o.toFixed(3));
    }

    function frame() {
      raf = 0;
      s.x += (s.tx - s.x) * 0.18;
      s.y += (s.ty - s.y) * 0.18;
      s.o += (s.to - s.o) * 0.2;
      var turn = (((s.ta - s.a + 540) % 360) - 180) * 0.15;
      s.a += turn;
      write();
      if (Math.abs(s.tx - s.x) > 0.1 || Math.abs(s.ty - s.y) > 0.1 ||
          Math.abs(s.to - s.o) > 0.005 || Math.abs(turn) > 0.1) {
        raf = requestAnimationFrame(frame);
      }
    }

    function wake() {
      if (!raf) raf = requestAnimationFrame(frame);
    }

    function track(event, radial) {
      var rect = el.getBoundingClientRect();
      var x = event.clientX - rect.left - rect.width / 2;
      var y = event.clientY - rect.top - rect.height / 2;
      var dx = x - s.tx;
      var dy = y - s.ty;
      if (radial || dx * dx + dy * dy > 9) {
        s.ta = Math.atan2(dy, dx) * (180 / Math.PI) + 90;
      }
      s.tx = x;
      s.ty = y;
    }

    el.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "touch") return;
      track(event, true);
      if (s.o < 0.02) { s.x = s.tx; s.y = s.ty; s.a = s.ta; }
      s.to = 1;
      wake();
    });

    el.addEventListener("pointermove", function (event) {
      if (event.pointerType === "touch") return;
      track(event, false);
      wake();
    });

    el.addEventListener("pointerleave", function () {
      s.to = 0;
      wake();
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-glare-hover]"), init);
})();
