/* SpotlightCard (React Bits, JS-CSS variant) - vanilla port for EduNexa.
   Source: https://reactbits.dev/r/SpotlightCard-JS-CSS.json (SpotlightCard.jsx).
   A soft spotlight follows the pointer inside the card, lights its edge and
   reaches neighbouring cards. The light is painted by ::before/::after from
   --spot-x/--spot-y in CSS, so this script only drives those variables.
   API: [data-spotlight-card], data-spotlight-color (default var(--primary)),
   data-spotlight-radius (default 260, px). Proximity is fixed at 80px.
   Touch pointers and prefers-reduced-motion are ignored. */
(function () {
  "use strict";

  var PROXIMITY = 80;

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;

  var nodes = document.querySelectorAll("[data-spotlight-card]");
  if (!nodes.length) return;

  var items = [];
  Array.prototype.forEach.call(nodes, function (node) {
    var radius = parseFloat(node.getAttribute("data-spotlight-radius"));
    node.classList.add("spotlight-card");
    node.style.setProperty("--spot-color", node.getAttribute("data-spotlight-color") || "var(--primary)");
    node.style.setProperty("--spot-r", (isFinite(radius) && radius > 0 ? radius : 260) + "px");
    items.push({ node: node, x: 0, y: 0, tx: 0, ty: 0, presence: 0, frame: 0, last: 0 });
  });

  var pointer = null;

  function tick(item, now) {
    item.frame = 0;
    var dt = Math.min(0.05, Math.max(0.001, (now - item.last) / 1000));
    item.last = now;
    var rect = item.node.getBoundingClientRect();
    var target = 0;
    if (pointer) {
      item.tx = pointer.x - rect.left;
      item.ty = pointer.y - rect.top;
      var gap = Math.hypot(
        Math.max(0, -item.tx, item.tx - rect.width),
        Math.max(0, -item.ty, item.ty - rect.height)
      );
      if (gap === 0) target = 1;
      else if (gap < PROXIMITY) {
        var pull = 1 - gap / PROXIMITY;
        target = pull * pull;
      }
    }
    if (item.presence < 0.02 && target > 0) {
      item.x = item.tx;
      item.y = item.ty;
    }
    var follow = 1 - Math.exp(-dt / 0.081);
    item.x += (item.tx - item.x) * follow;
    item.y += (item.ty - item.y) * follow;
    var fade = 1 - Math.exp(-dt / (target > item.presence ? 0.1 : 0.32));
    item.presence += (target - item.presence) * fade;
    if (Math.abs(target - item.presence) < 0.002) item.presence = target;
    var style = item.node.style;
    style.setProperty("--spot-x", item.x.toFixed(1) + "px");
    style.setProperty("--spot-y", item.y.toFixed(1) + "px");
    style.setProperty("--spot-a", item.presence.toFixed(3));
    var moving = Math.abs(item.tx - item.x) > 0.1 || Math.abs(item.ty - item.y) > 0.1;
    if (moving || item.presence !== target) {
      item.frame = window.requestAnimationFrame(function (time) { tick(item, time); });
    }
  }

  function wake(item) {
    if (item.frame) return;
    item.last = performance.now();
    item.frame = window.requestAnimationFrame(function (time) { tick(item, time); });
  }

  window.addEventListener("pointermove", function (event) {
    if (event.pointerType === "touch") return;
    pointer = { x: event.clientX, y: event.clientY };
    for (var i = 0; i < items.length; i += 1) wake(items[i]);
  }, { passive: true });

  document.documentElement.addEventListener("pointerleave", function () {
    pointer = null;
    for (var i = 0; i < items.length; i += 1) wake(items[i]);
  });

  window.addEventListener("scroll", function () {
    for (var i = 0; i < items.length; i += 1) {
      if (pointer || items[i].presence > 0) wake(items[i]);
    }
  }, { passive: true });
})();