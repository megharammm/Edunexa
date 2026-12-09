/* BlurText (React Bits, JS-CSS variant) - vanilla port for EduNexa.
   Auto-inits on [data-blur-text]: wraps each word in a span and staggers a
   blur + fade + translate reveal once, when the element scrolls into view.
   Options: data-blur-delay = per-word stagger in ms (default 90),
            data-blur-duration = word animation in ms (default 700).
   Respects prefers-reduced-motion; text stays visible and readable without JS. */
(function () {
  "use strict";

  var DEFAULT_DELAY = 90;
  var DEFAULT_DURATION = 700;
  var WORD = "blur-text__word";
  var ROOT = "blur-text";

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  function ms(value, fallback) {
    var n = parseFloat(value);
    return isFinite(n) && n >= 0 ? n : fallback;
  }

  function wrapWords(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    var textNodes = [];
    var node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue.trim()) textNodes.push(node);
    }
    var index = 0;
    textNodes.forEach(function (textNode) {
      var frag = document.createDocumentFragment();
      textNode.nodeValue.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        var word = document.createElement("span");
        word.className = WORD;
        word.style.setProperty("--blur-index", index++);
        word.textContent = part;
        frag.appendChild(word);
      });
      textNode.parentNode.replaceChild(frag, textNode);
    });
    return index > 0;
  }

  function reveal(el) {
    el.classList.remove(ROOT + "--pending");
    el.classList.add(ROOT + "--visible");
  }

  function init(el) {
    if (el.classList.contains(ROOT) || !wrapWords(el)) return;
    el.classList.add(ROOT, ROOT + "--pending");
    el.style.setProperty("--blur-delay", ms(el.getAttribute("data-blur-delay"), DEFAULT_DELAY) + "ms");
    el.style.setProperty("--blur-duration", ms(el.getAttribute("data-blur-duration"), DEFAULT_DURATION) + "ms");
    if (!("IntersectionObserver" in window)) { reveal(el); return; }
    var observer = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      reveal(el);
    }, { threshold: 0.1 });
    observer.observe(el);
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-blur-text]"), init);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
