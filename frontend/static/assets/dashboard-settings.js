// Dashboard settings: account email, saved preferences, section nav,
// password reset, sign-out and toast feedback.

import { supabase } from "/assets/supabase-client.js";

const PREVIEW = new URLSearchParams(location.search).has("preview");
const PREFS_KEY = "edunexa:settings";
const PREVIEW_EMAIL = "rahul.sharma@edunexa.com";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

let toastTimer;

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("show");
    toast.textContent = "";
  }, 2600);
}

function isFormField(el) {
  return (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  );
}

function readEmailField() {
  const el = document.getElementById("setEmail");
  if (!el) return "";
  return String(isFormField(el) ? el.value : el.textContent || "").trim();
}

function writeEmailField(email) {
  const el = document.getElementById("setEmail");
  if (!el) return;
  if (isFormField(el)) el.value = email;
  else el.textContent = email;
}

async function fillEmail() {
  if (PREVIEW) {
    writeEmailField(PREVIEW_EMAIL);
    return;
  }

  try {
    const { data } = await supabase.auth.getUser();
    const user = data && data.user;
    if (user && user.email) writeEmailField(user.email);
  } catch (e) {
    // No session or offline - leave the field untouched.
  }
}

function readPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (e) {
    return {};
  }
}

function writePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch (e) {
    // Storage can be unavailable (private mode, quota) - keep the in-page state.
  }
}

function applyReduceMotion(enabled) {
  // The theme owns the `.reduce-motion` CSS (its prefers-reduced-motion rule
  // stays separate); this module only toggles the class, never inline styles.
  document.documentElement.classList.toggle("reduce-motion", Boolean(enabled));
}

function setupPreferences() {
  const prefInputs = Array.from(document.querySelectorAll("input[data-pref]"));
  const visibility = document.getElementById("privacyVisibility");
  const reduceMotion = document.getElementById("reduceMotion");
  const prefs = readPrefs();

  for (const input of prefInputs) {
    const key = input.getAttribute("data-pref");
    if (!key) continue;

    if (Object.prototype.hasOwnProperty.call(prefs, key)) {
      input.checked = Boolean(prefs[key]);
    }

    input.addEventListener("change", () => {
      prefs[key] = input.checked;
      writePrefs(prefs);
      if (input === reduceMotion) applyReduceMotion(input.checked);
    });
  }

  if (visibility) {
    if (typeof prefs.visibility === "string") visibility.value = prefs.visibility;
    visibility.addEventListener("change", () => {
      prefs.visibility = visibility.value;
      writePrefs(prefs);
    });
  }

  if (reduceMotion) applyReduceMotion(reduceMotion.checked);
}

function setActiveLink(links, hash) {
  for (const link of links) {
    const active = link.getAttribute("href") === hash;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
}

function setupSectionNav() {
  const links = Array.from(document.querySelectorAll(".settings-nav-link"));
  if (!links.length) return;

  const sections = [];
  for (const link of links) {
    const hash = link.getAttribute("href") || "";
    if (!hash.startsWith("#") || hash.length < 2) continue;

    const target = document.getElementById(hash.slice(1));
    if (!target) continue;

    sections.push({ hash, target });

    link.addEventListener("click", (event) => {
      event.preventDefault();
      setActiveLink(links, hash);
      const reduced = document.documentElement.classList.contains("reduce-motion");
      target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      try {
        history.replaceState(null, "", hash);
      } catch (e) {
        // Sandboxed documents can reject history updates - scrolling still works.
      }
    });
  }

  if (!sections.length || typeof IntersectionObserver !== "function") return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const section = sections.find((item) => item.target === entry.target);
        if (section) setActiveLink(links, section.hash);
      }
    },
    { rootMargin: "-30% 0px -60% 0px" }
  );

  for (const section of sections) observer.observe(section.target);
}

function setupPasswordReset() {
  const button = document.querySelector("[data-reset-password]");
  if (!button) return;

  button.addEventListener("click", async (event) => {
    event.preventDefault();

    const email = readEmailField();
    if (!EMAIL_RE.test(email)) {
      showToast("Enter a valid email address first.");
      return;
    }

    if (PREVIEW) {
      showToast("Reset link sent (preview mode).");
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + "/login"
      });
      if (error) throw error;
      showToast(`Reset link sent to ${email}.`);
    } catch (e) {
      showToast("Could not send the reset link.");
    }
  });
}

function setupSignOut() {
  const buttons = document.querySelectorAll("[data-signout], [data-signout-all]");
  for (const button of buttons) {
    button.addEventListener("click", async (event) => {
      event.preventDefault();

      try {
        if (button.hasAttribute("data-signout-all")) {
          try {
            await supabase.auth.signOut({ scope: "global" });
          } catch (e) {
            // Clients without scope support fall back to a normal sign-out.
            await supabase.auth.signOut();
          }
        } else {
          await supabase.auth.signOut();
        }
      } catch (e) {
        // Already signed out or offline - still leave the dashboard.
      }

      location.replace("/login");
    });
  }
}

function setupDeleteAccount() {
  const button = document.querySelector("[data-delete-account]");
  if (!button) return;

  button.addEventListener("click", (event) => {
    event.preventDefault();
    showToast("Account deletion is disabled in this build.");
  });
}

function safeSetup(setup) {
  try {
    setup();
  } catch (e) {
    // One broken widget must not take down the rest of the settings page.
  }
}

fillEmail().catch(() => {});
safeSetup(setupPreferences);
safeSetup(setupSectionNav);
safeSetup(setupPasswordReset);
safeSetup(setupSignOut);
safeSetup(setupDeleteAccount);