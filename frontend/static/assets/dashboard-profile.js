import { supabase } from "/assets/supabase-client.js";
import { getMyProfile, updateMyProfile } from "/assets/student-profile.js";

// Dashboard profile page: fill the header and form from Supabase,
// validate on submit, save with updateMyProfile, and wire demo actions.
// Add ?preview to the URL to run it with demo data and no backend calls.

const PREVIEW = new URLSearchParams(location.search).has("preview");

const DEMO_USER = {
  email: "rahul.sharma@edunexa.com",
  email_confirmed_at: "2025-01-15T00:00:00Z",
  created_at: "2025-01-15T00:00:00Z"
};

const DEMO_PROFILE = {
  full_name: "Rahul Sharma",
  email: "rahul.sharma@edunexa.com",
  mobile: "+91 98765 43210",
  college: "VIT Vellore",
  degree: "Computer Science",
  courses_completed: 7,
  points: 2490,
  rank: 1,
  streak: 14,
  weekly_champion: true,
  problem_solver: true
};

const MOBILE_PATTERN = /^(\+91[\s-]?)?[6-9]\d{9}$/;

const FORM_FIELDS = {
  pfName: "full_name",
  pfEmail: "email",
  pfMobile: "mobile",
  pfCollege: "college",
  pfDegree: "degree"
};

const FIELD_ERRORS = {
  pfName: "pfNameErr",
  pfMobile: "pfMobileErr",
  pfCollege: "pfCollegeErr",
  pfDegree: "pfDegreeErr"
};

let loadedProfile = null;
let toastTimer;
let saving = false;
let buttonsDisabledByUs = [];

function byId(id) {
  return document.getElementById(id);
}

function getForm() {
  const nameEl = byId("pfName");
  return (nameEl && nameEl.closest("form")) || byId("profileForm") || null;
}

function showToast(message) {
  const toast = byId("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("show");
    toast.textContent = "";
  }, 2600);
}

function getInitials(name) {
  const words = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function setText(id, value) {
  const el = byId(id);
  if (el) el.textContent = value;
}

function metaText(profile) {
  return [profile.college, profile.degree].filter(Boolean).join(" · ");
}

function renderHeader(profile) {
  setText("profileName", profile.full_name || "Student");
  setText("profileEmail", profile.email || "");
  setText("profileMeta", metaText(profile));
  setText("profileAvatar", getInitials(profile.full_name));
}

function coalesce(...values) {
  return values.find((value) => value !== null && value !== undefined);
}

function asFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function formatMonthYear(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("en-IN", { month: "short", year: "numeric" });
}

function setStat(name, value, format) {
  const card = document.querySelector(`#profileStats [data-stat="${name}"]`);
  if (!card) return;

  const valueEl = card.querySelector("[data-stat-value]");

  if (value === null || value === undefined) {
    card.hidden = true;
    if (valueEl) valueEl.textContent = "–";
    return;
  }

  if (valueEl) valueEl.textContent = format ? format(value) : String(value);
  card.hidden = false;
}

// Only real values are shown: a missing or non-numeric field hides its card.
function renderStats(profile, user) {
  const data = profile || {};
  const account = user || {};

  setStat("member", formatMonthYear(account.created_at));

  setStat(
    "courses",
    asFiniteNumber(coalesce(data.courses_completed, data.completed_courses)),
    (n) => n.toLocaleString("en-IN")
  );

  setStat(
    "points",
    asFiniteNumber(coalesce(data.points, data.total_points)),
    (n) => n.toLocaleString("en-IN")
  );

  setStat("rank", asFiniteNumber(data.rank), (n) => "#" + n);

  setStat(
    "streak",
    asFiniteNumber(coalesce(data.streak, data.streak_days)),
    (n) => n + " days"
  );
}

function renderBadges(profile, user) {
  const list = byId("badgeList");
  if (!list) return;

  const data = profile || {};
  const account = user || {};
  const labels = [];

  if (data.rank === 1) labels.push("⭐ Rank #1");
  if (data.weekly_champion === true) labels.push("🎉 Weekly Champion");
  if (data.problem_solver === true) labels.push("🏆 Problem Solver");
  if (account.email_confirmed_at) labels.push("✅ Verified");

  list.textContent = "";
  labels.forEach((label) => {
    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = label;
    list.appendChild(badge);
  });

  list.hidden = labels.length === 0;
}

function fillForm(profile) {
  const values = profile || {};
  for (const [id, key] of Object.entries(FORM_FIELDS)) {
    const el = byId(id);
    if (!el) continue;
    el.value = values[key] || "";
    if (id === "pfEmail") el.readOnly = true;
  }
}

function readForm() {
  const value = (id) => {
    const el = byId(id);
    return el ? el.value.trim() : "";
  };

  return {
    full_name: value("pfName"),
    email: value("pfEmail"),
    mobile: value("pfMobile"),
    college: value("pfCollege"),
    degree: value("pfDegree")
  };
}

function setError(fieldId, message) {
  const errorId = FIELD_ERRORS[fieldId];
  const errorEl = errorId ? byId(errorId) : null;
  if (errorEl) {
    errorEl.textContent = message || "";
    errorEl.hidden = !message;
    errorEl.classList.toggle("show", Boolean(message));
  }

  const fieldEl = byId(fieldId);
  if (fieldEl) {
    if (message) fieldEl.setAttribute("aria-invalid", "true");
    else fieldEl.removeAttribute("aria-invalid");
  }
}

function clearErrors() {
  Object.keys(FIELD_ERRORS).forEach((fieldId) => setError(fieldId, ""));
}

function validate(values) {
  const errors = [];

  if (values.full_name.length < 2) {
    errors.push({ field: "pfName", message: "Please enter your full name." });
  }

  const mobile = values.mobile.replace(/[\s-]/g, "");
  if (!MOBILE_PATTERN.test(mobile)) {
    errors.push({ field: "pfMobile", message: "Please enter a valid mobile number." });
  }

  if (values.college.length < 2) {
    errors.push({ field: "pfCollege", message: "Please enter your college name." });
  }

  if (values.degree.length < 2) {
    errors.push({ field: "pfDegree", message: "Please enter your degree." });
  }

  return errors;
}

function setSaving(value) {
  saving = value;

  if (value) {
    const form = getForm();
    const candidates = [];
    if (form) {
      candidates.push(...form.querySelectorAll('button[type="submit"], input[type="submit"], [data-save]'));
    }
    const extra = byId("profileSave");
    if (extra && !candidates.includes(extra)) candidates.push(extra);

    buttonsDisabledByUs = candidates.filter((btn) => !btn.disabled);
    buttonsDisabledByUs.forEach((btn) => {
      btn.disabled = true;
    });

    if (form) form.setAttribute("aria-busy", "true");
  } else {
    buttonsDisabledByUs.forEach((btn) => {
      btn.disabled = false;
    });
    buttonsDisabledByUs = [];

    const form = getForm();
    if (form) form.removeAttribute("aria-busy");
  }
}

async function onSubmit(event) {
  event.preventDefault();
  if (saving) return;

  clearErrors();

  const values = readForm();
  const errors = validate(values);

  if (errors.length > 0) {
    errors.forEach(({ field, message }) => setError(field, message));
    const first = byId(errors[0].field);
    if (first) first.focus();
    return;
  }

  setSaving(true);

  try {
    if (PREVIEW) {
      loadedProfile = { ...(loadedProfile || DEMO_PROFILE), ...values };
      renderHeader(loadedProfile);
      showToast("Profile saved (preview mode).");
    } else {
      const updated = await updateMyProfile({
        full_name: values.full_name,
        mobile: values.mobile,
        college: values.college,
        degree: values.degree
      });

      loadedProfile = {
        ...(loadedProfile || {}),
        ...values,
        ...(updated || {}),
        email: values.email
      };

      renderHeader(loadedProfile);
      fillForm(loadedProfile);
      showToast("Profile updated.");
    }
  } catch (e) {
    console.warn("Could not save profile:", e);
    showToast("Could not save your profile. Try again.");
  } finally {
    setSaving(false);
  }
}

function setupForm() {
  const form = getForm();
  if (!form) return null;

  form.addEventListener("submit", onSubmit);

  // Clear a field's error as soon as the student edits it again.
  form.addEventListener("input", (event) => {
    const fieldId = event.target && event.target.id;
    if (fieldId && FIELD_ERRORS[fieldId]) setError(fieldId, "");
  });

  return form;
}

function setupReset(form) {
  const resetBtn =
    byId("profileReset") ||
    (form && form.querySelector('button[type="reset"], [data-reset]')) ||
    document.querySelector("[data-profile-reset]");

  const reset = () => {
    fillForm(loadedProfile);
    clearErrors();
  };

  if (resetBtn) {
    resetBtn.addEventListener("click", (event) => {
      event.preventDefault();
      reset();
    });
  }

  if (form) {
    form.addEventListener("reset", (event) => {
      event.preventDefault();
      reset();
    });
  }
}

function setupDownloads() {
  document.querySelectorAll("[data-download]").forEach((el) => {
    el.addEventListener("click", (event) => {
      event.preventDefault();
      showToast("Certificate download is a demo in this build.");
    });
  });
}

async function init() {
  if (PREVIEW) {
    document.body.classList.add("is-preview");
    loadedProfile = { ...DEMO_PROFILE };
    renderHeader(loadedProfile);
    fillForm(loadedProfile);
    renderStats(loadedProfile, DEMO_USER);
    renderBadges(loadedProfile, DEMO_USER);
    return;
  }

  try {
    const { data } = await supabase.auth.getUser();
    const user = data && data.user;

    // The session module already redirects signed-out visitors to /login.
    if (!user) return;

    loadedProfile = {
      full_name:
        (user.user_metadata && user.user_metadata.full_name) ||
        (user.email ? user.email.split("@")[0] : "Student"),
      email: user.email || "",
      mobile: "",
      college: "",
      degree: ""
    };

    try {
      const profile = await getMyProfile();
      if (profile) {
        loadedProfile = {
          ...loadedProfile,
          ...profile,
          email: user.email || profile.email || ""
        };
      }
    } catch (e) {
      // The profile row is optional; keep the auth details.
      console.warn("Profile details unavailable:", e);
    }

    renderHeader(loadedProfile);
    fillForm(loadedProfile);
    renderStats(loadedProfile, user);
    renderBadges(loadedProfile, user);
  } catch (e) {
    // A network failure must not throw uncaught; keep the page defaults.
    console.warn("Profile page could not load:", e);
  }
}

const profileForm = setupForm();
setupReset(profileForm);
setupDownloads();
init();
