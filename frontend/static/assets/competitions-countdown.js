(function () {
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmtCountdown(rem) {
    if (rem <= 0) return "Ended";
    var h = Math.floor(rem / 3600000);
    var m = Math.floor((rem % 3600000) / 60000);
    var s = Math.floor((rem % 60000) / 1000);
    return h > 0 ? h + "h : " + pad(m) + "m : " + pad(s) + "s" : m + "m : " + pad(s) + "s";
  }
  function tick() {
    document.querySelectorAll(".comp-countdown[data-end]").forEach(function (el) {
      var end = Date.parse(el.getAttribute("data-end"));
      if (!isNaN(end)) el.textContent = fmtCountdown(end - Date.now());
    });
  }
  function localTime(el) {
    var d = new Date(el.getAttribute("data-local-time"));
    if (isNaN(d)) return;
    el.textContent = d.toLocaleString("en-GB", {
      day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    });
  }
  function start() {
    document.querySelectorAll(".comp-local-time[data-local-time]").forEach(localTime);
    tick();
    setInterval(tick, 1000);
  }
  // Mutating text during hydration causes tachys mismatches; window
  // load fires after the wasm module has hydrated the page.
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
