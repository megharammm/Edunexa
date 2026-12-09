/* ClickSpark (React Bits, JS-CSS variant) - vanilla port for EduNexa.
   Source: https://reactbits.dev/r/ClickSpark-JS-CSS.json (ClickSpark.jsx).
   Short spark lines burst from every click on a fixed canvas overlay that is
   removed once the sparks die. The click is never prevented.
   API: [data-click-spark] on <body>, data-spark-color (one color or a comma
   list), data-spark-count (default 8), data-spark-radius (default 26).
   Default colors: var(--primary), var(--status-working), var(--status-done).
   prefers-reduced-motion disables it. */
(function () {
  "use strict";

  var COUNT = 8, RADIUS = 26, DURATION = 420, LENGTH = 14, WIDTH = 2;
  var COLORS = ["var(--primary)", "var(--status-working)", "var(--status-done)"];
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canvas = null, ctx = null, dpr = 1, sparks = [], raf = 0;
  var count = COUNT, radius = RADIUS, colors = COLORS;

  function cssColor(value) {
    var match = /^var\(\s*(--[\w-]+)\s*\)$/.exec(value.trim());
    if (!match) return value.trim() || "#8a8a8a";
    var resolved = getComputedStyle(document.documentElement).getPropertyValue(match[1]).trim();
    return resolved || "#8a8a8a";
  }

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
  }

  function stop() {
    sparks = [];
    if (canvas) canvas.remove();
    canvas = null;
    ctx = null;
  }

  function draw(spark, now) {
    var p = Math.min((now - spark.start) / spark.life, 1);
    var distance = spark.radius * (1 - Math.pow(1 - p, 3));
    var length = spark.length * (1 - p * 0.6);
    var cos = Math.cos(spark.angle), sin = Math.sin(spark.angle);
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = spark.color;
    ctx.lineWidth = WIDTH;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(spark.x + cos * distance, spark.y + sin * distance);
    ctx.lineTo(spark.x + cos * (distance + length), spark.y + sin * (distance + length));
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    raf = 0;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    sparks = sparks.filter(function (spark) { return now - spark.start < spark.life; });
    for (var i = 0; i < sparks.length; i += 1) draw(sparks[i], now);
    if (sparks.length) raf = window.requestAnimationFrame(frame);
    else stop();
  }

  function spawn(x, y) {
    if (!canvas) {
      canvas = document.createElement("canvas");
      canvas.className = "click-spark";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      ctx = canvas.getContext("2d");
      if (!ctx) return stop();
      size();
    }
    var now = performance.now();
    for (var i = 0; i < count; i += 1) {
      sparks.push({
        x: x, y: y,
        angle: (Math.PI * 2 * i) / count + Math.random() * 0.4,
        radius: radius * (0.75 + Math.random() * 0.5),
        length: LENGTH * (0.7 + Math.random() * 0.6),
        life: DURATION * (0.8 + Math.random() * 0.4),
        color: colors[i % colors.length],
        start: now
      });
    }
    if (!raf) raf = window.requestAnimationFrame(frame);
  }

  function init() {
    var root = document.body;
    if (!root || !root.hasAttribute("data-click-spark") || reduced) return;
    var value = parseFloat(root.getAttribute("data-spark-count"));
    count = Math.min(64, Math.max(1, isFinite(value) ? Math.round(value) : COUNT));
    value = parseFloat(root.getAttribute("data-spark-radius"));
    radius = isFinite(value) && value >= 0 ? value : RADIUS;
    var custom = root.getAttribute("data-spark-color");
    colors = (custom ? custom.split(",") : COLORS).map(cssColor);
    window.addEventListener("click", function (event) { spawn(event.clientX, event.clientY); });
    window.addEventListener("resize", function () { if (canvas) size(); });
  }

  if (document.body) init();
  else document.addEventListener("DOMContentLoaded", init);
})();