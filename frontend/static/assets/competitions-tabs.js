// Liquid-glass segmented tabs (vanilla port of liquidglass GlassTabs demo):
// sliding lens on click/drag/keys, rolling digit counter. Re-binds if the
// competitions tabs DOM node is replaced (Leptos Suspense stream swap).
(function () {
  // Navigation is immediate; the sliding thumb is CSS-driven (and the
  // stylesheet disables its transition under prefers-reduced-motion).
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
    function commitSelection(tab) {}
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
        window.location.href = t.getAttribute("href");
        setTimeout(function () { suppressClick = false; }, 80);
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
        if (t !== active) window.location.href = t.getAttribute("href");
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
    // The featured row can arrive after hydration or be replaced by a tab change.
    var row = document.querySelector('.comp-featured[data-competition-id="0c98a63e-5f46-4f70-9bdc-4837936bba75"]');
    if (!row || row.querySelector(".comp-python-card")) return;
    var frame = document.createElement("iframe");
    frame.className = "comp-python-card";
    frame.title = "Python Basics Sprint — hover or swipe to rotate, select for details";
    frame.setAttribute("sandbox", "allow-scripts allow-top-navigation-by-user-activation");
    frame.src = "/assets/qa-python-card-preview.html";
    row.appendChild(frame);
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
