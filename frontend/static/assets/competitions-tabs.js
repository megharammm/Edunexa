// Liquid-glass segmented tabs (vanilla port of liquidglass GlassTabs demo):
// sliding lens on click/drag/keys, rolling digit counter. Re-binds if the
// competitions tabs DOM node is replaced (Leptos Suspense stream swap).
(function () {
  var SPRING_MS = 450;
  function parseCount(label) {
    var i = label.indexOf("("), j = label.indexOf(")", i);
    if (i < 0 || j < 0) return 0;
    var n = parseInt(label.slice(i + 1, j), 10);
    return isNaN(n) ? 0 : n;
  }
  function tabName(label) {
    var i = label.indexOf("(");
    return (i >= 0 ? label.slice(0, i) : label).replace(/\s+$/, "");
  }
  function captionFor(label) {
    var n = tabName(label);
    return n.charAt(0).toUpperCase() + n.slice(1) + " competitions";
  }
  function renderCounter(value, animate) {
    var holder = document.getElementById("compCounter");
    if (!holder) return;
    var str = String(value);
    var prev = holder.getAttribute("data-value") || "";
    holder.setAttribute("data-value", str);
    holder.innerHTML = "";
    var prevDigits = prev.split("");
    var cols = [];
    for (var k = str.length - 1, pos = 0; k >= 0; k--, pos++) {
      var col = document.createElement("span");
      col.className = "digit-col";
      var strip = document.createElement("span");
      strip.className = "digit-strip";
      for (var d = 0; d <= 9; d++) {
        var sp = document.createElement("span");
        sp.textContent = String(d);
        strip.appendChild(sp);
      }
      col.appendChild(strip);
      cols.unshift(col);
      var from = animate && prevDigits.length ? Number(prevDigits[prevDigits.length - 1 - pos] || "0") : 0;
      var to = Number(str[k]);
      strip.style.transitionDelay = ((str.length - 1 - pos) * 0.06) + "s";
      strip.style.transform = "translateY(-" + from + "em)";
      (function (s2, t2) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            s2.style.transform = "translateY(-" + t2 + "em)";
          });
        });
      })(strip, to);
    }
    cols.forEach(function (c) { holder.appendChild(c); });
  }
  function bind(box) {
    if (box.getAttribute("data-glass-bound") === "1") return;
    var thumb = box.querySelector(".seg-thumb");
    if (!thumb) return;
    box.setAttribute("data-glass-bound", "1");
    var tabs = Array.prototype.slice.call(box.querySelectorAll(".seg-tab"));
    if (!tabs.length) return;
    var active = tabs.filter(function (t) { return t.classList.contains("active"); })[0] ||
      tabs.filter(function (t) { return t.getAttribute("aria-pressed") === "true"; })[0] || tabs[0];
    var current = active;
    var dragging = false, startX = 0, lastX = 4, curX = 0, curW = 0, raf = 0, suppressClick = false;
    function markOn(tab) {
      tabs.forEach(function (t) { t.classList.toggle("thumb-on", t === tab); });
    }
    function place(tab, animate) {
      if (!animate) box.classList.remove("thumb-anim");
      curX = tab.offsetLeft; curW = tab.offsetWidth; lastX = curX;
      thumb.style.width = curW + "px";
      thumb.style.height = tab.offsetHeight + "px";
      thumb.style.transform = "translate(" + curX + "px," + tab.offsetTop + "px)";
      markOn(tab);
      if (!animate) { void thumb.offsetWidth; box.classList.add("thumb-anim"); }
      box.classList.add("thumb-ready");
    }
    function nearestTab(cx) {
      var best = null, bd = 1e9;
      tabs.forEach(function (t) {
        var dd = Math.abs(t.offsetLeft + t.offsetWidth / 2 - cx);
        if (dd < bd) { bd = dd; best = t; }
      });
      return best;
    }
    function commitSelection(tab) {
      renderCounter(parseCount(tab.innerText), true);
      var cap = document.getElementById("compCounterCaption");
      if (cap) cap.textContent = captionFor(tab.innerText);
    }
    function loop() {
      if (!dragging) { raf = 0; return; }
      curX += (lastX - curX) * 0.22;
      var t = nearestTab(curX + curW / 2);
      if (t) { curW += (t.offsetWidth - curW) * 0.22; markOn(t); }
      thumb.style.width = curW + "px";
      thumb.style.transform = "translate(" + curX + "px," + (tabs[0] ? tabs[0].offsetTop : 4) + "px)";
      raf = requestAnimationFrame(loop);
    }
    function startDrag(e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; startX = e.clientX;
      box.classList.remove("thumb-anim");
      try { box.setPointerCapture(e.pointerId); } catch (err) {}
      if (!raf) raf = requestAnimationFrame(loop);
    }
    function moveDrag(e) {
      if (!dragging) return;
      var rect = box.getBoundingClientRect();
      var x = e.clientX - rect.left - curW / 2;
      var maxX = box.clientWidth - curW - 4;
      lastX = Math.max(4, Math.min(maxX, x));
    }
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      var t = nearestTab(curX + curW / 2) || active;
      current = t;
      box.classList.add("thumb-anim");
      place(t, true);
      commitSelection(t);
      if (t !== active) {
        suppressClick = true;
        setTimeout(function () { window.location.href = t.getAttribute("href"); }, SPRING_MS);
        setTimeout(function () { suppressClick = false; }, SPRING_MS + 80);
      }
    }
    function back() { current = active; place(active, true); }
    box.addEventListener("pointerdown", startDrag);
    box.addEventListener("pointermove", moveDrag);
    box.addEventListener("pointerup", endDrag);
    box.addEventListener("pointercancel", endDrag);
    tabs.forEach(function (t) {
      t.addEventListener("mouseenter", function () { if (!dragging) { current = t; place(t, true); } });
      t.addEventListener("focus", function () { if (!dragging) { current = t; place(t, true); } });
      t.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        if (suppressClick) { e.preventDefault(); return; }
        e.preventDefault();
        current = t; place(t, true); commitSelection(t);
        if (t !== active) setTimeout(function () { window.location.href = t.getAttribute("href"); }, SPRING_MS);
      });
    });
    box.addEventListener("mouseleave", function () { if (!dragging) back(); });
    box.addEventListener("focusout", function (e) {
      if (!dragging && !box.contains(e.relatedTarget)) back();
    });
    box.addEventListener("keydown", function (e) {
      var idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      var target = null;
      if (e.key === "ArrowRight") target = tabs[Math.min(tabs.length - 1, idx + 1)];
      else if (e.key === "ArrowLeft") target = tabs[Math.max(0, idx - 1)];
      else if (e.key === "Home") target = tabs[0];
      else if (e.key === "End") target = tabs[tabs.length - 1];
      if (target) { e.preventDefault(); current = target; place(target, true); target.focus(); }
    });
    place(active, false);
    commitSelection(active);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { place(current, false); });
    }
    window.addEventListener("resize", function () {
      if (document.getElementById("compTabs") === box) place(current, false);
    });
  }
  var queued = false;
  function ensure() {
    var box = document.getElementById("compTabs");
    if (box) bind(box);
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; ensure(); });
  }
  function init() {
    ensure();
    if (document.body) {
      new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "complete") init();
  else window.addEventListener("load", init);
})();
