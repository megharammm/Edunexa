(function () {
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function fmtCountdown(rem) {
    if (rem <= 0) return "Ended";
    var h = Math.floor(rem / 3600000);
    var m = Math.floor((rem % 3600000) / 60000);
    var s = Math.floor((rem % 60000) / 1000);
    return h > 0 ? h + "h : " + pad(m) + "m : " + pad(s) + "s" : m + "m : " + pad(s) + "s";
  }
  var refreshing = false;
  function tick() {
    document.querySelectorAll("[data-start]").forEach(function (el) {
      var start = Date.parse(el.getAttribute("data-start"));
      if (isNaN(start)) return;
      var remaining = start - Date.now();
      if (remaining > 0) {
        el.textContent = "in " + fmtCountdown(Math.ceil(remaining / 1000) * 1000) + " • ";
        return;
      }
      if (refreshing) return;
      // A fast device clock can reach zero before the server does.
      try {
        var storage = window.sessionStorage;
        if (storage.getItem("competitionStart") === String(start) &&
            Date.now() - Number(storage.getItem("competitionStartRefresh")) < 15000) return;
        storage.setItem("competitionStart", String(start));
        storage.setItem("competitionStartRefresh", String(Date.now()));
      } catch (_) {
        // Storage may be disabled; still allow the scheduled refresh.
      }
      refreshing = true;
      // Recheck eligibility on the server, including when the Live tab was empty.
      var query = new URLSearchParams(window.location.search);
      if (query.get("tab") === "upcoming") {
        query.set("tab", "live");
        window.location.replace("/competitions?" + query);
      } else {
        window.location.reload();
      }
    });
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
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    });
  }
  function start() {
    document.querySelectorAll(".comp-local-time[data-local-time]").forEach(localTime);
    tick();
    document.querySelectorAll(".podium-score").forEach(function (score) {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var finalText = score.textContent;
      var total = Number(finalText.replace(/,/g, ""));
      if (!Number.isFinite(total) || !total) return;
      function animate() {
        var startTime;
        function draw(now) {
          if (startTime === undefined) startTime = now;
          var t = Math.min(1, (now - startTime) / 850);
          score.textContent = t === 1 ? finalText :
            Math.round(total * (1 - Math.pow(1 - t, 3))).toLocaleString("en-IN");
          if (t < 1) requestAnimationFrame(draw);
        }
        requestAnimationFrame(draw);
      }
      if (!window.IntersectionObserver) return animate();
      var observer = new window.IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting; })) {
          observer.disconnect();
          animate();
        }
      });
      observer.observe(score);
    });
    setInterval(tick, 1000);
  }
  // Mutating text during hydration causes tachys mismatches; window
  // load fires after the wasm module has hydrated the page.
  if (document.readyState === "complete") start();
  else window.addEventListener("load", start);
})();
