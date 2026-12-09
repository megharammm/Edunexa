/* StarBorder (React Bits, JS-CSS variant) - vanilla port for EduNexa.
   Source: https://reactbits.dev/r/StarBorder-JS-CSS.json (StarBorder.jsx/.css).
   A twinkling star travels the exact outline of the host element, trailing
   light and stardust. The outline is measured into a rounded-rect path and
   handed to CSS (offset-path), so the motion stays on the compositor.
   Options: [data-star-border], data-star-speed (seconds, default 6),
   data-star-color (default var(--primary)).
   prefers-reduced-motion shows a static border instead. */
(function () {
  "use strict";

  var canvas = document.createElement("canvas");
  var ctx = canvas.getContext && canvas.getContext("2d");

  function toRgb(color) {
    if (!ctx) return "97, 97, 255";
    ctx.fillStyle = "#000";
    ctx.fillStyle = color;
    var value = String(ctx.fillStyle);
    if (value.charAt(0) === "#") {
      var hex = parseInt(value.slice(1), 16);
      return ((hex >> 16) & 255) + ", " + ((hex >> 8) & 255) + ", " + (hex & 255);
    }
    var parts = value.match(/[\d.]+/g) || [];
    return Math.round(parts[0] || 0) + ", " + Math.round(parts[1] || 0) + ", " + Math.round(parts[2] || 0);
  }

  function outline(width, height, radius) {
    var w = Math.max(1, width - 1);
    var h = Math.max(1, height - 1);
    var r = Math.max(0, Math.min(radius, w / 2, h / 2));
    if (!r) return 'path("M0 0 H' + w + " V" + h + ' H0 Z")';
    return 'path("M' + r + " 0 H" + (w - r) + " A" + r + " " + r + " 0 0 1 " + w + " " + r +
      " V" + (h - r) + " A" + r + " " + r + " 0 0 1 " + (w - r) + " " + h +
      " H" + r + " A" + r + " " + r + " 0 0 1 0 " + (h - r) + " V" + r +
      " A" + r + " " + r + " 0 0 1 " + r + ' 0 Z")';
  }

  function init(el) {
    if (el.dataset.starReady) return;
    el.dataset.starReady = "true";
    el.classList.add("star-border");

    var style = getComputedStyle(el);
    var speed = parseFloat(el.getAttribute("data-star-speed"));
    var color = el.getAttribute("data-star-color") || style.getPropertyValue("--primary").trim() || "#6161ff";
    el.style.setProperty("--star-speed", (isFinite(speed) && speed > 0 ? speed : 6) + "s");
    el.style.setProperty("--star-rgb", toRgb(color));
    if (style.position === "static") el.style.position = "relative";

    var fx = document.createElement("span");
    fx.className = "star-border__fx";
    fx.setAttribute("aria-hidden", "true");
    var markup = '<span class="star-border__ring"></span>';
    for (var i = 1; i <= 5; i++) markup += '<span class="star-border__trail" style="--i:' + i + '"></span>';
    fx.innerHTML = markup + '<span class="star-border__star"></span>';
    el.appendChild(fx);

    function resize() {
      var rect = el.getBoundingClientRect();
      var radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      el.style.setProperty("--star-path", outline(el.clientWidth || rect.width, el.clientHeight || rect.height, radius));
    }

    if (window.ResizeObserver) new ResizeObserver(resize).observe(el);
    else window.addEventListener("resize", resize);
    resize();
    el.classList.add("star-border--ready");
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-star-border]"), init);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
