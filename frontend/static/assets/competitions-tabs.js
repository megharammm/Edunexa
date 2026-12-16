// Liquid-glass segmented tabs (vanilla port of liquidglass GlassTabs):
// slides a glass pill to the active/hovered tab inside #compTabs.
(function () {
  function init() {
    var box = document.getElementById("compTabs");
    if (!box) return;
    var thumb = box.querySelector(".seg-thumb");
    if (!thumb) return;
    var tabs = Array.prototype.slice.call(box.querySelectorAll(".seg-tab"));
    if (!tabs.length) return;
    var active =
      tabs.filter(function (t) { return t.classList.contains("active"); })[0] ||
      tabs.filter(function (t) { return t.getAttribute("aria-pressed") === "true"; })[0] ||
      tabs[0];
    var current = active;
    function place(tab, animate) {
      if (!animate) box.classList.remove("thumb-anim");
      thumb.style.width = tab.offsetWidth + "px";
      thumb.style.height = tab.offsetHeight + "px";
      thumb.style.transform = "translate(" + tab.offsetLeft + "px," + tab.offsetTop + "px)";
      tabs.forEach(function (t) { t.classList.toggle("thumb-on", t === tab); });
      if (!animate) {
        void thumb.offsetWidth;
        box.classList.add("thumb-anim");
      }
      box.classList.add("thumb-ready");
    }
    function back() { current = active; place(active, true); }
    place(active, false);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { place(current, false); });
    }
    window.addEventListener("resize", function () { place(current, false); });
    tabs.forEach(function (t) {
      t.addEventListener("mouseenter", function () { current = t; place(t, true); });
      t.addEventListener("focus", function () { current = t; place(t, true); });
      t.addEventListener("click", function () { current = t; place(t, true); });
    });
    box.addEventListener("mouseleave", back);
    box.addEventListener("focusout", function (e) {
      if (!box.contains(e.relatedTarget)) back();
    });
  }
  if (document.readyState === "complete") init();
  else window.addEventListener("load", init);
})();
