import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const script = new Script(readFileSync(new URL("../static/assets/student-username.js", import.meta.url), "utf8"));

test("username lock shows expiry, counts down and enables both controls at seven days", () => {
  const end = Date.UTC(2027, 0, 8, 12);
  let now = end - 7 * 86400000;
  let tick;
  const status = {}, guide = {}, button = {}, username = {};
  const form = {
    dataset: { unlock: String(end) }, elements: { username },
    querySelector: s => ({ "#username-guide": guide, "#username-lock": status, button })[s],
  };
  script.runInNewContext({
    Date: class extends Date { static now() { return now; } },
    clearTimeout() {}, setTimeout(fn) { tick = fn; },
    window: { addEventListener() {} },
    document: { querySelector: () => form, querySelectorAll: () => [], addEventListener() {}, getElementById() {} }
  });
  assert.match(status.textContent, /2027/);
  assert.match(status.textContent, /7 days/);
  assert.ok(username.disabled && button.disabled);
  now = end - 1;
  tick();
  assert.match(status.textContent, /less than a minute/i);
  assert.ok(username.disabled && button.disabled);
  now = end;
  tick();
  assert.equal(username.disabled, false);
  assert.equal(button.disabled, false);
  assert.equal(guide.hidden, false);
  assert.equal(status.hidden, true);
});