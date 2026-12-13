/* Quick Practice without page reload.
   Intercepts .python-practice-form submits, asks the existing practice
   endpoint for JSON (Accept: application/json), and paints the output +
   feedback in place. Without this script (or if the request fails) the
   form posts natively and the server redirect flow still applies. */
(() => {
  "use strict";

  const defaults = new WeakMap();

  function captureDefaults(form) {
    if (defaults.has(form)) return;
    const checked = form.querySelector('input[type="radio"]:checked');
    const editor = form.querySelector(".python-practice-editor");
    const answer = form.querySelector(".python-practice-answer");
    defaults.set(form, {
      radio: checked ? checked.value : null,
      editor: editor ? editor.value : null,
      answer: answer ? answer.value : null,
    });
  }

  function resetForm(form) {
    captureDefaults(form);
    const d = defaults.get(form);
    const editor = form.querySelector(".python-practice-editor");
    if (editor && d.editor !== null) editor.value = d.editor;
    const answer = form.querySelector(".python-practice-answer");
    if (answer && d.answer !== null) answer.value = d.answer;
    if (d.radio !== null) {
      const radio = form.querySelector(inputSelectorForRadio(d.radio));
      if (radio) radio.checked = true;
    } else {
      form.querySelectorAll('input[type="radio"]').forEach((r) => (r.checked = false));
    }
    const output = form.querySelector(".python-practice-output");
    if (output) {
      output.textContent = "";
      output.hidden = true;
    }
    const feedback = form.querySelector(".python-practice-feedback");
    if (feedback) {
      feedback.textContent = "";
      feedback.className = "python-practice-feedback";
    }
    const hint = form.querySelector("details.python-practice-hint");
    if (hint) hint.open = false;
  }

  function inputSelectorForRadio(value) {
    return 'input[type="radio"][value="' + value.replace(/["\\]/g, "\\$&") + '"]';
  }

  function showResult(form, data) {
    const output = form.querySelector(".python-practice-output");
    if (output) {
      let text;
      if (data.c) {
        text = data.o || "";
      } else {
        text = [data.o, data.e].filter(Boolean).join("\n");
        if (!text && !data.e) text = "(No output)";
      }
      output.textContent = text;
      output.hidden = false;
    }
    const feedback = form.querySelector(".python-practice-feedback");
    if (feedback) {
      feedback.textContent = data.f || "";
      feedback.className = "python-practice-feedback " + (data.p ? "success" : "error");
      feedback.scrollIntoView({ block: "nearest" });
    }
  }

  document.addEventListener(
    "submit",
    async (event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.classList.contains("python-practice-form")) {
        return;
      }
      event.preventDefault();
      const submitter = event.submitter;
      const action = (submitter && submitter.value) || "check";
      if (action === "reset") {
        resetForm(form);
        return;
      }
      const buttons = form.querySelectorAll(".python-practice-actions button");
      buttons.forEach((b) => (b.disabled = true));
      try {
        let body;
        try {
          body = new URLSearchParams(new FormData(form, submitter));
        } catch {
          body = new URLSearchParams(new FormData(form));
          body.set("action", action);
        }
        // getAttribute, not form.action: the submit buttons are named
        // "action", and named controls shadow built-in form properties.
        body.set("format", "json");
        const res = await fetch(form.getAttribute("action"), {
          method: "POST",
          body,
          headers: { Accept: "application/json" },
          credentials: "same-origin",
        });
        if (!res.ok) throw new Error("HTTP " + res.status);
        showResult(form, await res.json());
      } catch {
        form.submit();
      } finally {
        buttons.forEach((b) => (b.disabled = false));
      }
    },
    true
  );

  document.querySelectorAll("form.python-practice-form").forEach(captureDefaults);

  // Freshly swapped-in lessons bring new forms whose starter values have
  // not been captured yet; recapture so Reset restores the right starter.
  window.addEventListener("edunexa:lesson-swapped", () => {
    document.querySelectorAll("form.python-practice-form").forEach(captureDefaults);
  });
})();
