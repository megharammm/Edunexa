import { supabase } from "/assets/supabase-client.js";
import { getMyProfile } from "/assets/student-profile.js";

const PREVIEW = new URLSearchParams(location.search).has("preview");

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

function setUser({ name, email, degree }) {
  const nameEl = document.getElementById("userName");
  if (nameEl) nameEl.textContent = name;

  const emailEl = document.getElementById("userEmail");
  if (emailEl) emailEl.textContent = email;

  const nameInlineEl = document.getElementById("userNameInline");
  if (nameInlineEl) nameInlineEl.textContent = name;

  const degreeEl = document.getElementById("userDegree");
  if (degreeEl) degreeEl.textContent = degree;

  const avatarEl = document.getElementById("userAvatar");
  if (avatarEl) avatarEl.textContent = getInitials(name);
}

function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => {
    t.classList.remove("show");
    t.textContent = "";
  }, 2600);
}

function setupUserMenu() {
  const menuBtn = document.getElementById("userMenuBtn");
  const menu = document.getElementById("userMenu");
  if (!menuBtn || !menu) return;

  const setOpen = (open) => {
    menu.hidden = !open;
    menuBtn.setAttribute("aria-expanded", String(open));
  };

  menuBtn.addEventListener("click", () => {
    setOpen(menu.hidden);
  });

  document.addEventListener("click", (event) => {
    if (menu.hidden) return;
    if (menu.contains(event.target) || menuBtn.contains(event.target)) return;
    setOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || menu.hidden) return;
    setOpen(false);
    menuBtn.focus();
  });
}

function setupLogout() {
  const logoutElements = [
    document.getElementById("logoutBtn"),
    ...document.querySelectorAll("[data-logout]")
  ];

  for (const el of logoutElements) {
    if (!el) continue;

    el.addEventListener("click", async (event) => {
      event.preventDefault();
      try {
        await supabase.auth.signOut();
      } catch (e) {
        // Ignore sign-out failures and leave the page anyway.
      }
      location.replace("/login");
    });
  }
}

function setupNotifications() {
  const notificationBtn = document.getElementById("notificationBtn");
  if (!notificationBtn) return;

  notificationBtn.addEventListener("click", () => {
    showToast("You're all caught up.");
  });
}

async function init() {
  if (PREVIEW) {
    setUser({
      name: "Rahul Sharma",
      email: "rahul.sharma@edunexa.com",
      degree: "Computer Science"
    });
    return;
  }

  try {
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      location.replace("/login");
      return;
    }

    const name = (user.user_metadata && user.user_metadata.full_name) || user.email.split("@")[0];

    setUser({
      name,
      email: user.email,
      degree: "Student"
    });

    try {
      const profile = await getMyProfile();
      if (profile) {
        setUser({
          name: profile.full_name || name,
          email: user.email,
          degree: profile.degree || "Student"
        });
      }
    } catch (e) {
      // profile is optional - keep the session values
    }
  } catch (e) {
    // A network failure must not throw uncaught; keep the page defaults.
  }
}

setupUserMenu();
setupLogout();
setupNotifications();
init();
