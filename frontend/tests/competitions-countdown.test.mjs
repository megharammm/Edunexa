import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { Script } from "node:vm";

const script = new Script(readFileSync(new URL("../static/assets/competitions-countdown.js", import.meta.url), "utf8"));
const start = Date.parse("2026-12-28T09:32:43.660Z");

function page(search = "") {
  const timer = { getAttribute: () => new Date(start).toISOString() };
  const storage = new Map();
  const events = [];
  let tick, now;
  const location = { search, reload: () => events.push("reload"), replace: url => events.push(url) };
  function load(time) {
    now = time;
    script.runInNewContext({
      URLSearchParams, Date: { now: () => now, parse: Date.parse },
      setInterval: callback => { tick = callback; },
      document: {
        readyState: "complete",
        querySelectorAll: selector => selector.includes("[data-start]") ? [timer] : []
      },
      window: {
        location,
        sessionStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) }
      }
    });
  }
  return { load, timer, events, advance(time) { now = time; tick(); } };
}

test("countdown rounds up to seconds and refreshes once at start", () => {
  const p = page();
  p.load(start - 3661000);
  assert.equal(p.timer.textContent, "in 1h : 01m : 01s • ");
  p.advance(start - 119500);
  assert.equal(p.timer.textContent, "in 2m : 00s • ");
  p.advance(start - 1);
  assert.equal(p.timer.textContent, "in 0m : 01s • ");
  assert.deepEqual(p.events, []);
  p.advance(start);
  p.advance(start + 1000);
  p.load(start + 2000);
  assert.deepEqual(p.events, ["reload"]);
});

test("Upcoming switches to Live without losing search or sorting", () => {
  const p = page("?tab=upcoming&q=python&sort=points");
  p.load(start - 500);
  p.advance(start + 3000);
  assert.deepEqual(p.events, ["/competitions?tab=live&q=python&sort=points"]);
});
test("podium counters preserve the final grouped points and respect reduced motion", () => {
  for (const reduced of [false, true]) {
    const points = { textContent: "1,23,456" };
    let frame;
    script.runInNewContext({
      document: { readyState: "complete", querySelectorAll: s => s === ".podium-score" ? [points] : [] },
      window: { matchMedia: () => ({ matches: reduced }) },
      setInterval() {}, requestAnimationFrame: fn => { frame = fn; },
    });
    if (!reduced) {
      assert.ok(frame);
      frame(0);
      frame(300);
      assert.ok(Number(points.textContent.replaceAll(",", "")) < 123456);
      frame(1200);
    } else assert.equal(frame, undefined);
    assert.equal(points.textContent, "1,23,456");
  }
});