import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { departures, drain, matchesSave, reviewed } from "../static/assets/strict-exam.js";

test("denied entry costs nothing; signals group until explicit return", () => {
  const events = [];
  const watch = departures(event => events.push(event));
  watch.enter(false);
  watch.leave("blur");
  assert.equal(events.length, 0);
  watch.enter(true);
  for (const reason of ["blur", "hidden", "fullscreenexit"]) watch.leave(reason);
  assert.equal(events.length, 1);
  watch.enter(true);
  watch.leave("blur");
  assert.equal(events.length, 2);
  assert.notEqual(events[0].id, events[1].id);
});

test("lost acknowledgement survives reload and retries same incident before finish", async () => {
  const queue = [{type:"incident", id:"stable"}, {type:"finish"}];
  const sent = [];
  const send = async event => {
    sent.push(event.id ?? event.type);
    if (sent.length === 1) throw Error("offline");
    return { submitted: event.type === "finish" };
  };
  await assert.rejects(drain(queue, send, () => {}));
  await drain(structuredClone(queue), send, () => {});
  assert.deepEqual(sent, ["stable", "stable", "finish"]);
});

test("terminal response discards remaining edits", async () => {
  const queue = [{type:"incident"}, {type:"save"}];
  let calls = 0;
  await drain(queue, async () => { calls++; return {submitted:true}; }, () => {});
  assert.equal(calls, 1);
  assert.equal(queue.length, 0);
});
test("lost save acknowledgement must match the entire snapshot", () => {
  const event = {answers:{a:"2.00"}, flags:["a","b"]};
  assert.ok(matchesSave({answers:{a:"2.00"}, flags:["b","a"]}, event));
  assert.ok(!matchesSave({answers:{a:"2.0"}, flags:["a","b"]}, event));
  assert.ok(!matchesSave({answers:{a:"2.00"}, flags:["b"]}, event));
});

test("finish needs both the reviewed snapshot and its acknowledged revision", () => {
  const state = {revision:4, answers:{a:"Two"}, flags:["a"]};
  assert.ok(reviewed(state, {...state, type:"finish"}));
  assert.ok(!reviewed(state, {...state, revision:3}));
  assert.ok(!reviewed(state, {...state, answers:{a:"Three"}}));
  assert.ok(!reviewed(state, {...state, flags:[]}));
  assert.ok(!reviewed(state, {type:"finish"}));
});

test("fullscreen, mobile rail, incident during save, finish conflicts and independent deadline",
  {skip:!process.env.EXAM_PLAYWRIGHT}, async () => {
    const { chromium } = await import(process.env.EXAM_PLAYWRIGHT);
    const browser = await chromium.launch({executablePath:process.env.EXAM_CHROMIUM});
    try {
      const page = await browser.newPage({viewport:{width:420,height:800}});
      page.setDefaultTimeout(4000);
      await page.addInitScript(() => {
        const request = window.fetch;
        window.keepaliveIncidents = [];
        window.fetch = (url, init) => {
          const event = JSON.parse(init.body);
          if (event.type === "incident" && init.keepalive) window.keepaliveIncidents.push(event.id);
          return request(url, init);
        };
      });
      const state = {started:false, submitted:false, strikes:0, revision:0, answers:{}, flags:[],
        deadline:new Date(Date.now()+60000).toISOString()};
      const events = [];
      let dropFinish = true;
      let holdSave, rejectSave = false, changeOnFinish = false, holdFinish;
      const incidents = new Set();
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.route("**/*", async route => {
        const req = route.request();
        if (req.url().endsWith("/client.js")) return route.fulfill({
          path:fileURLToPath(new URL("../static/assets/strict-exam.js", import.meta.url)),
          contentType:"text/javascript"
        });
        if (req.method() !== "POST") return route.fulfill({contentType:"text/html", body:
          `<div id="strictExam" data-exam-id="exam" data-exam-user="student"></div>
           <script type="module" src="/client.js"></script>`});
        const event = req.postDataJSON();
        events.push(event);
        if (event.type === "save" && holdSave) await holdSave;
        if (event.type === "save" && rejectSave)
          return route.fulfill({status:400,json:{error:"invalid_event"}});
        if (event.type === "finish" && holdFinish) await holdFinish;
        state.stale = false;
        if (event.type === "start") state.started = true;
        if (event.type === "questions") return route.fulfill({json:[
          {id:"a",question_text:"<b>First</b>",options:[{value:"2.00",label:"Two"},"Three"]},
          {id:"b",question_text:"Second",options:["A","B"]}
        ]});
        if (event.type === "save") {
          state.stale = event.revision !== state.revision;
          if (!state.stale) {
            state.answers = event.answers;
            state.flags = event.flags;
            state.revision++;
          }
        }
        if (event.type === "incident" && !incidents.has(event.id)) {
          incidents.add(event.id);
          state.strikes++;
          state.revision++;
          state.submitted = state.strikes >= 2;
        }
        if (event.type === "finish") {
          if (changeOnFinish) {
            state.revision++;
            state.answers = {a:"2.00"};
            changeOnFinish = false;
          }
          state.stale = event.revision !== state.revision;
          state.submitted = !state.stale;
          if (dropFinish && state.submitted) {
            dropFinish = false;
            return route.abort();
          }
        }
        if (event.type === "deadline" && Date.now() >= Date.parse(state.deadline)) state.submitted = true;
        await route.fulfill({json:{...state,server_time:new Date().toISOString()}});
      });
      const start = async () => {
        await page.check("#examAck");
        await page.click("#examContinue");
        await page.waitForSelector('[data-phase="active"]');
      };
      await page.goto("https://exam.test/");
      await page.waitForSelector("#examRules");
      assert.ok(events.every(e => e.type === "state"));
      await start();
      assert.equal(await page.textContent("#examHeading"), "1. <b>First</b>");
      await page.getByText("Two").click();
      await page.click("#examFlag");
      await page.keyboard.press("PageDown");
      assert.equal(await page.textContent("#examHeading"), "2. Second");
      await page.click("#examToggle");
      await page.click(".exam-number:first-child");
      await page.waitForSelector("#examSave:text-is('Saved')");
      assert.equal(state.answers.a, "2.00");
      assert.deepEqual(state.flags, ["a"]);
      const held = Promise.withResolvers();
      holdSave = held.promise;
      await page.click("#examFlag");
      const immediate = page.waitForResponse(r => r.request().method() === "POST" && r.request().postDataJSON().type === "incident");
      await page.evaluate(() => { window.dispatchEvent(new Event("blur")); return document.exitFullscreen(); });
      const incident = (await immediate).request().postDataJSON();
      assert.deepEqual(await page.evaluate(() => window.keepaliveIncidents), [incident.id]);
      held.resolve();
      holdSave = null;
      await page.waitForSelector("#examReturn:enabled");
      assert.equal(state.strikes, 1);
      assert.deepEqual(state.flags, []);
      assert.equal(events.filter(e => e.type === "incident").length, 2);
      assert.ok(events.filter(e => e.type === "incident").every(e => e.id === incident.id));
      await page.reload();
      await start();
      assert.ok(await page.isChecked(".exam-option:first-child input"));
      await page.evaluate(() => window.dispatchEvent(new Event("blur")));
      await page.waitForSelector('[data-phase="submitted"]');
      assert.ok(await page.isHidden("#examWorkspace"));
      assert.equal(await page.getAttribute("#examResult", "rel"), "external");
      assert.equal(await page.getAttribute("#examResult", "href"), "/competitions/exam/result");
      assert.equal(state.strikes, 2);
      Object.assign(state, {started:false, submitted:false, strikes:0, revision:0, answers:{}, flags:[]});
      await page.reload();
      await start();
      await page.getByText("Three").click();
      assert.ok(await page.isHidden("#examFinish"));
      await page.click("#examNext");
      assert.ok(await page.isHidden("#examNext"));
      await page.click("#examFinish");
      await page.click("#examSubmit");
      await page.waitForSelector("#examRetry");
      assert.equal(await page.getAttribute("#strictExam", "data-phase"), "pending");
      assert.ok(await page.isHidden("#examResult"));
      assert.equal(state.answers.a, "Three");
      await page.click("#examRetry");
      await page.waitForSelector('[data-phase="submitted"]');
      assert.deepEqual(events.filter(e => e.type === "finish").at(-1), {type:"finish",revision:1});
      Object.assign(state, {submitted:false, revision:2, answers:{a:"2.00"}});
      const before = events.length;
      await page.evaluate(() => sessionStorage.setItem("exam:student:exam",
        JSON.stringify([{type:"finish",revision:1,answers:{a:"Three"},flags:[]}])));
      await page.reload();
      await page.waitForSelector("#examRules");
      assert.ok(!events.slice(before).some(e => e.type === "finish"));
      await start();
      await page.getByText("Three").click();
      changeOnFinish = true;
      assert.ok(await page.isHidden("#examFinish"));
      await page.click("#examNext");
      assert.ok(await page.isHidden("#examNext"));
      await page.click("#examFinish");
      await page.click("#examSubmit");
      await page.waitForSelector("#examRules");
      assert.match(await page.textContent("#examAlert"), /review/i);
      assert.equal(state.submitted, false);
      Object.assign(state, {started:false, submitted:false, revision:0, answers:{},
        deadline:new Date(Date.now()+1800).toISOString()});
      await page.reload();
      await start();
      rejectSave = true;
      await page.getByText("Three").click();
      await page.waitForSelector("#examRetry");
      await page.waitForSelector('[data-phase="submitted"]');
      assert.equal(events.at(-1).type, "deadline");
      assert.deepEqual(state.answers, {});
      rejectSave = false;
      Object.assign(state, {started:false, submitted:false, deadline:new Date(Date.now()+1800).toISOString()});
      await page.reload();
      await start();
      const blocked = Promise.withResolvers();
      holdFinish = blocked.promise;
      assert.ok(await page.isHidden("#examFinish"));
      await page.click("#examNext");
      assert.ok(await page.isHidden("#examNext"));
      await page.click("#examFinish");
      await page.click("#examSubmit");
      await page.waitForSelector('[data-phase="submitted"]');
      assert.equal(events.at(-1).type, "deadline");
      blocked.resolve();
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  });
