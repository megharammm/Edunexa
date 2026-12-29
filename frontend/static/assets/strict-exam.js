export function departures(record) {
  let armed = false;
  return {
    enter(ok) { armed = ok; },
    leave() {
      if (!armed) return;
      armed = false;
      record({ type: "incident", id: crypto.randomUUID() });
    }
  };
}

export async function drain(queue, send, accepted) {
  while (queue.length) {
    const event = queue[0];
    const state = await send(event);
    queue.shift();
    if (state.submitted) queue.length = 0;
    accepted(state, event);
  }
}

export function matchesSave(state, event) {
  return state.flags.length === event.flags.length &&
    state.flags.every(id => event.flags.includes(id)) &&
    Object.keys(state.answers).length === Object.keys(event.answers).length &&
    Object.entries(event.answers).every(([id, value]) => state.answers[id] === value);
}

export function reviewed(state, event) {
  return event.revision === state.revision && Array.isArray(event.flags) &&
    !!event.answers && matchesSave(state, event);
}

const layout = `
<header id="examHeader">
  <strong id="examTitle"></strong><span id="examProgress"></span>
  <span id="examSave" role="status"></span><time id="examClock" aria-label="Time left"></time>
  <button id="examFullscreen">Enter fullscreen</button><span id="examSwitches"></span>
</header>
<p id="examAlert" role="alert"></p><p id="examError" role="alert"></p>
<button id="examRetry" hidden>Retry</button>
<section id="examRules" hidden>
  <h2>Before you start</h2>
  <p>Stay in fullscreen and keep this window focused. Switching tabs or apps, leaving fullscreen or opening a system dialog can count as a switch. The first switch gives a warning. The second submits your saved answers. Your scheduled closing time does not change. Only answers saved before closing count.</p>
  <label><input type="checkbox" id="examAck"> I understand the rules</label>
  <button id="examContinue" disabled>Continue</button>
</section>
<section id="examWarning" hidden>
  <p>Return to fullscreen to continue. The timer is still running.</p>
  <button id="examReturn">Return to exam</button>
</section>
<section id="examWorkspace" hidden>
  <button id="examToggle" aria-controls="examRail">Questions</button>
  <nav id="examRail" aria-label="Questions"></nav>
  <article id="examQuestion">
    <h2 id="examHeading" tabindex="-1"></h2>
    <fieldset id="examOptions" aria-labelledby="examHeading"></fieldset>
    <div id="examControls">
      <button id="examPrevious">Previous</button><button id="examClear">Clear answer</button>
      <button id="examFlag">Flag</button><button id="examNext">Next</button>
      <button id="examFinish" hidden>Submit exam</button>
    </div>
    <div id="examConfirm" hidden>
      <p>Submit your saved answers? You cannot change them afterward.</p>
      <button id="examCancel">Cancel</button><button id="examSubmit">Confirm submission</button>
    </div>
  </article>
</section>
<section id="examStatus" hidden><p id="examMessage" role="status" tabindex="-1"></p>
  <a id="examResult" rel="external" hidden>View result</a>
</section>`;

function mount(root) {
  root.innerHTML = layout;
  const elements = new Map([...root.querySelectorAll("[id]")].map(node => [node.id.slice(4), node]));
  const el = name => elements.get(name);
  const { examId, examUser, title } = root.dataset;
  const path = `/competitions/${encodeURIComponent(examId)}`;
  el("Title").textContent = title || "Competition";
  el("Result").href = `${path}/result`;
  const lifetime = new AbortController();
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: lifetime.signal });
  const small = matchMedia("(max-width: 640px)");
  const storageKey = `exam:${examUser}:${examId}`;
  let queue = [];
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (Array.isArray(saved)) queue = saved.filter(e => ["save","finish","incident"].includes(e?.type));
  } catch { /* Storage may be unavailable. */ }
  let state, due, retry, busy = false, entering = false, startRequested = false, rerun = false;
  let questions = [], index = 0, answers = {}, flags = new Set();
  let phase, storageFailed = false;
  let expired = false, checkingDeadline = false, nextCheck = 0;
  const terminal = () => ["submitted", "closed"].includes(phase);
  const focused = () => document.fullscreenElement && !document.hidden && document.hasFocus();
  const watch = departures(event => {
    const second = state.strikes >= 1;
    show(second ? "pending" : "warning");
    el("Switches").textContent = `Switches ${second ? 2 : 1}/2`;
    el("Alert").textContent = second ? "Second switch. Submitting saved answers." :
      "Warning: switch 1 of 2. Another switch submits your saved answers.";
    if (busy || queue.length) {
      // pagehide may be the last chance to report either departure. Replay the
      // same ID in order to reconcile the authoritative revision after saves.
      if (second) queue.splice(1);
      send(event).then(data => {
        if (data.submitted && !lifetime.signal.aborted) accept(data, event);
      }).catch(() => {});
    }
    enqueue(event);
    if (!second) el("Return").focus();
  });

  function show(next) {
    root.dataset.phase = phase = next;
    el("Workspace").hidden = phase !== "active";
    el("Rules").hidden = phase !== "rules";
    el("Warning").hidden = phase !== "warning";
    el("Status").hidden = !["loading","pending","submitted","closed"].includes(phase);
    el("Result").hidden = phase !== "submitted";
    el("Message").textContent = ({
      loading: "Checking exam…", pending: "Submission pending. Keep this page open until confirmed.",
      submitted: "Submission confirmed.", closed: "This exam has closed."
    })[phase] || "";
    if (next !== "active") watch.enter(false);
    if (terminal()) {
      queue.length = 0;
      persist();
      el("Alert").textContent = el("Error").textContent = "";
      el("Retry").hidden = true;
      el("Message").focus();
    }
    controls();
  }

  function controls() {
    const unsupported = !document.fullscreenEnabled || !crypto.randomUUID;
    el("Fullscreen").hidden = terminal() || phase === "pending";
    el("Fullscreen").disabled = unsupported || !!document.fullscreenElement || entering;
    el("Fullscreen").textContent = document.fullscreenElement ? "Fullscreen on" : "Enter fullscreen";
    el("Continue").disabled = unsupported || !el("Ack").checked || entering || busy || !!queue.length;
    el("Return").disabled = entering || busy || !!queue.length;
    if (phase === "warning" && !el("Return").disabled && document.activeElement === document.body)
      el("Return").focus();
    if (unsupported && phase === "rules") {
      el("Alert").textContent = "This device cannot start a secure fullscreen exam. Use a supported browser over HTTPS.";
    }
  }

  function persist() {
    if (lifetime.signal.aborted) return;
    try {
      if (queue.length) sessionStorage.setItem(storageKey, JSON.stringify(queue));
      else sessionStorage.removeItem(storageKey);
      storageFailed = false;
    } catch { storageFailed = true; }
    el("Save").textContent = queue.length ? (storageFailed ? "Unsaved — do not reload" : "Saving…") :
      state?.started && !terminal() ? "Saved" : "";
    controls();
  }

  function rail(open) {
    el("Toggle").hidden = !small.matches;
    el("Rail").hidden = small.matches && !open;
    el("Toggle").setAttribute("aria-expanded", String(!el("Rail").hidden));
  }
  function progress() {
    el("Progress").textContent = `${Object.keys(answers).length}/${questions.length} answered`;
    el("Clear").disabled = !(questions[index].id in answers);
    const flagged = flags.has(questions[index].id);
    el("Flag").textContent = flagged ? "Unflag" : "Flag";
    el("Flag").setAttribute("aria-pressed", String(flagged));
    questions.forEach(({ id }, i) => {
      const button = el("Rail").children[i];
      button.classList.toggle("is-answered", id in answers);
      button.classList.toggle("is-flagged", flags.has(id));
      button.setAttribute("aria-current", i === index ? "step" : "false");
      button.setAttribute("aria-label", `Question ${i+1}, ${id in answers ? "answered" : "unanswered"}${flags.has(id) ? ", flagged" : ""}`);
      button.textContent = `${i+1}${id in answers ? " ✓" : ""}${flags.has(id) ? " ⚑" : ""}`;
    });
  }
  function navigate(i) {
    if (phase !== "active" || !questions[i]) return;
    index = i;
    const q = questions[i];
    el("Confirm").hidden = true;
    el("Previous").disabled = !i;
    el("Next").hidden = i === questions.length - 1;
    el("Finish").hidden = !el("Next").hidden;
    el("Heading").textContent = `${i+1}. ${q.question_text}`;
    el("Options").replaceChildren(...q.options.map(option => {
      const row = document.createElement("label");
      row.className = "exam-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "examAnswer";
      radio.value = option.value ?? option.id ?? option;
      radio.checked = answers[q.id] === radio.value;
      radio.onchange = () => {
        if (!editable()) return;
        answers[q.id] = radio.value;
        save();
      };
      const text = document.createElement("span");
      text.textContent = option.label ?? option.text ?? radio.value;
      row.append(radio, text);
      return row;
    }));
    progress();
    rail(false);
    el("Heading").focus();
    if (!small.matches) el("Rail").children[i].scrollIntoView({block:"nearest"});
  }
  function activate() {
    show("active");
    watch.enter(true);
    if (!focused()) return watch.leave();
    el("Alert").textContent = state.strikes ? "Switch 1 of 2. Another switch submits your saved answers." : "";
    el("Rail").replaceChildren(...questions.map((_, i) => {
      const button = document.createElement("button");
      button.className = "exam-number";
      button.onclick = () => navigate(i);
      return button;
    }));
    navigate(index);
  }

  function enqueue(event) {
    queue.push(event);
    persist();
    if (busy) rerun = true;
    else sync();
  }
  function save() {
    progress();
    // Coalesce only unsent snapshots; never mutate a possibly acknowledged request.
    if (queue.length > 1 && queue.at(-1).type === "save") queue.pop();
    enqueue({type:"save", revision:state.revision + queue.length, strikes:state.strikes,
      answers:{...answers}, flags:[...flags]});
  }
  function editable() {
    tick();
    return phase === "active";
  }
  function tick() {
    if (!state || terminal()) return;
    const seconds = Math.max(0, Math.ceil((due - performance.now()) / 1000));
    el("Clock").textContent = [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60]
      .map(n => String(n).padStart(2,"0")).join(":");
    if (!seconds && !expired) {
      expired = true;
      show("pending");
    }
    if (expired && !checkingDeadline && performance.now() >= nextCheck) checkDeadline();
  }

  // Never queue the cutoff behind a blocked write or a rejected snapshot.
  async function checkDeadline() {
    if (checkingDeadline || terminal() || lifetime.signal.aborted) return;
    checkingDeadline = true;
    try {
      const data = await send({type:"deadline"});
      if (lifetime.signal.aborted || terminal()) return;
      if (data.submitted || !data.started) accept(data);
      else nextCheck = performance.now() + Math.max(500, Date.parse(data.deadline) - Date.parse(data.server_time));
    } catch (error) {
      if (lifetime.signal.aborted || terminal()) return;
      el("Error").textContent = error.message;
      el("Retry").hidden = false;
      nextCheck = performance.now() + 3000;
    } finally {
      checkingDeadline = false;
    }
  }

  async function send(event) {
    const {type, revision, answers, flags} = event;
    const payload = type === "finish" ? {type, revision} :
      type === "save" ? {type, revision, answers, flags} : event;
    const response = await fetch(`${path}/event`, {
      method:"POST", headers:{"Content-Type":"application/json", "X-Exam-User":examUser},
      body:JSON.stringify(payload), keepalive:type === "incident", signal:AbortSignal.timeout(20000)
    });
    if (!response.ok) {
      const code = (await response.json().catch(() => ({}))).error;
      const message = ({
        login_required:"Sign in again to reconnect.", account_changed:"Account changed. Return to the original account.",
        username_required:"Set a username before starting.", unavailable:"Exam unavailable. Check registration and closing time.",
        invalid_event:"The exam request was rejected. Check with the organizer.",
        event_too_large:"Answers could not be saved. Contact the organizer."
      })[code];
      throw Object.assign(new Error(message || "Connection interrupted. Retrying…"), {permanent:!!message, code});
    }
    const data = await response.json();
    if (event.type === "questions") {
      if (!Array.isArray(data) || !data.length || data.some(q => !q.id || !Array.isArray(q.options) || !q.options.length))
        throw new Error("Questions unavailable. Retrying…");
    } else if (typeof data?.submitted !== "boolean" || typeof data.started !== "boolean" ||
        !Array.isArray(data.flags) || !data.answers || !Number.isInteger(data.strikes) || !Number.isInteger(data.revision) ||
        !Number.isFinite(Date.parse(data.deadline) - Date.parse(data.server_time))) {
      throw new Error("Exam status unavailable. Retrying…");
    }
    return data;
  }

  function accept(data, event) {
    if (terminal() || lifetime.signal.aborted) return;
    state = data;
    due = performance.now() + Date.parse(data.deadline) - Date.parse(data.server_time);
    el("Switches").textContent = `Switches ${state.strikes}/2`;
    if (state.submitted) return show("submitted");
    if (!state.started && due <= performance.now()) return show("closed");
    if (expired) return;
    if (state.stale && event?.type === "save" && state.revision === event.revision + 1 &&
        state.strikes === event.strikes + 1 && queue.some(e => e.type === "incident")) {
      // The only intervening revision was an incident, not another answer edit.
      queue.unshift(event);
      for (const queued of queue) {
        if (queued.type !== "save") continue;
        queued.revision++;
        queued.strikes = state.strikes;
      }
    } else if (state.stale && (event?.type === "finish" ||
        (event?.type === "save" && !matchesSave(state, event)))) {
      // A different tab changed the draft. Never overwrite it or submit unseen changes.
      queue.splice(0, queue.length, ...queue.filter(e => e.type === "incident"));
      el("Alert").textContent = "Saved answers changed elsewhere. Review the restored answers before submitting.";
      if (phase === "pending" && !queue.length) show("rules");
    }
    if (!queue.some(e => e.type === "save")) {
      answers = {...state.answers};
      flags = new Set(state.flags);
      if ((state.stale || !event) && phase === "active") navigate(index);
    }
    persist();
    tick();
  }

  async function sync() {
    if (expired) return checkDeadline();
    if (busy || terminal() || lifetime.signal.aborted) return;
    busy = true;
    rerun = false;
    clearTimeout(retry);
    controls();
    try {
      if (!state || (!queue.length && phase !== "pending" && !startRequested)) accept(await send({type:"state"}));
      if (lifetime.signal.aborted) return;
      if (terminal()) return;
      if (queue.some(e => e.type === "finish")) show("pending");
      await drain(queue, event => {
        if (event.type === "finish" && !reviewed(state, event)) return {...state, stale:true};
        return send(event);
      }, accept);
      if (terminal()) return;
      if (phase === "pending") return;
      if (startRequested) {
        if (!focused()) {
          startRequested = false;
          show("rules");
          return;
        }
        accept(await send({type:"start"}));
        if (terminal() || !state.started || phase === "pending") return;
        try {
          questions = await send({type:"questions"});
        } catch (error) {
          // Questions are live-only; a concurrent submission or expiry can close access.
          accept(await send({type:"state"}));
          if (!terminal()) throw error;
          return;
        }
        startRequested = false;
        tick();
        if (phase !== "pending" && !lifetime.signal.aborted) activate();
      } else if (phase === "loading") {
        show("rules");
        if (state.strikes) el("Alert").textContent = "One switch recorded. Another switch submits your saved answers.";
      }
      el("Retry").hidden = true;
      el("Error").textContent = "";
    } catch (error) {
      if (lifetime.signal.aborted || terminal() || expired) return;
      el("Error").textContent = error.message;
      el("Retry").hidden = false;
      if (queue.length) el("Save").textContent = "Not saved — keep this page open";
      if (["invalid_event","event_too_large"].includes(error.code) && queue[0]?.type === "save") {
        queue.splice(0, queue.length, ...queue.filter(e => e.type === "incident"));
        persist();
        el("Save").textContent = "Save rejected. Review restored answers.";
        if (phase !== "warning" && !queue.length) show("rules");
        if (queue.length) rerun = true;
      }
      if (!error.permanent) retry = setTimeout(sync, 3000);
    } finally {
      busy = false;
      controls();
      if (rerun && (queue.length || phase === "pending")) sync();
    }
  }

  async function enter(action) {
    if (entering) return;
    entering = true;
    controls();
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      if (!focused()) throw Error();
      el("Error").textContent = "";
      if (action === "continue" && phase === "rules" && el("Ack").checked) {
        startRequested = true;
        sync();
      } else if (action === "return" && phase === "warning") {
        tick();
        if (phase === "warning") activate();
      }
    } catch {
      el("Error").textContent = "Fullscreen is required. Allow fullscreen and try again.";
    } finally {
      entering = false;
      controls();
    }
  }
  el("Fullscreen").onclick = () => enter();
  el("Ack").onchange = controls;
  el("Continue").onclick = () => enter("continue");
  el("Return").onclick = () => enter("return");
  el("Retry").onclick = sync;
  el("Previous").onclick = () => navigate(index-1);
  el("Next").onclick = () => navigate(index+1);
  el("Toggle").onclick = () => rail(el("Rail").hidden);
  el("Clear").onclick = () => {
    if (!editable()) return;
    delete answers[questions[index].id];
    save();
    navigate(index);
  };
  el("Flag").onclick = () => {
    if (!editable()) return;
    const id = questions[index].id;
    if (!flags.delete(id)) flags.add(id);
    save();
  };
  el("Finish").onclick = () => {
    if (!editable() || index !== questions.length - 1) return;
    el("Confirm").hidden = false;
    el("Cancel").focus();
  };
  el("Cancel").onclick = () => {
    el("Confirm").hidden = true;
    el("Finish").focus();
  };
  el("Submit").onclick = () => {
    if (!editable() || index !== questions.length - 1 || el("Confirm").hidden) return;
    show("pending");
    enqueue({type:"finish", revision:state.revision + queue.length, answers:{...answers}, flags:[...flags]});
  };
  on(root, "keydown", event => {
    if (phase !== "active" || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "PageDown" || event.key === "PageUp") {
      event.preventDefault();
      navigate(index + (event.key === "PageDown" ? 1 : -1));
    }
  });
  on(small, "change", () => rail(false));
  on(window, "blur", watch.leave);
  on(window, "pagehide", watch.leave);
  on(document, "visibilitychange", () => { if (document.hidden) watch.leave(); else tick(); });
  on(document, "fullscreenchange", () => {
    if (!document.fullscreenElement) watch.leave();
    controls();
  });
  on(window, "online", sync);
  on(window, "pageshow", sync);
  const clock = setInterval(tick, 500);
  show("loading");
  sync();
  return () => {
    watch.leave();
    lifetime.abort();
    clearInterval(clock);
    clearTimeout(retry);
  };
}

if (typeof document !== "undefined") {
  let current, identity, cleanup;
  function scan() {
    const root = document.getElementById("strictExam");
    const key = root && `${root.dataset.examUser}:${root.dataset.examId}`;
    if (current === root && identity === key && (!root || root.querySelector("#examHeader"))) return;
    cleanup?.();
    current = root;
    identity = key;
    cleanup = root && mount(root);
  }
  document.addEventListener("click", event => {
    if (!event.target.closest?.("[data-exam-start]") || document.fullscreenElement ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    document.documentElement.requestFullscreen?.().catch(() => {});
  }, true);
  new MutationObserver(scan).observe(document.documentElement, {
    childList:true, subtree:true, attributeFilter:["data-exam-id","data-exam-user"]
  });
  scan();
}
