import { supabase, getSessionUser } from "/assets/supabase-client.js";
import { getMyProfile } from "/assets/student-profile.js";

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
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
        try {
          Object.keys(localStorage)
            .filter((key) => key.startsWith("edunexa:python-project:"))
            .forEach((key) => localStorage.removeItem(key));
        } catch { /* storage unavailable; sign-out already succeeded */ }
        location.replace("/login");
      } catch (error) {
        showToast(error.message || "Could not sign out. Please try again.");
      }
    });
  }
}

function setupNotifications() {
  const notificationBtn = document.getElementById("notificationBtn");
  if (!notificationBtn) return;

  notificationBtn.addEventListener("click", () => {
    showToast("Notifications are not available yet.");
  });
}

async function setupAdminNavigation() {
  const { data, error } = await supabase.rpc("is_course_admin");
  if (error) throw error;
  if (data !== true) return;

  const sideNav = document.querySelector(".side-nav");
  if (sideNav && !sideNav.querySelector('a[href="/admin/courses"]')) {
    const sideLink = document.createElement("a");
    sideLink.className = "side-link";
    sideLink.href = "/admin/courses";
    sideLink.textContent = "Course administration";
    sideNav.append(sideLink);
  }

  const userMenu = document.getElementById("userMenu");
  if (userMenu && !userMenu.querySelector('a[href="/admin/courses"]')) {
    const menuLink = document.createElement("a");
    menuLink.className = "user-pop-link";
    menuLink.href = "/admin/courses";
    menuLink.textContent = "Course administration";
    userMenu.append(menuLink);
  }
}

async function init() {
  if (location.pathname === "/admin" || location.pathname.startsWith("/admin/")) {
    return;
  }

  try {
    const user = await getSessionUser();

    if (!user) {
      const returnTo = location.pathname + location.search + location.hash;
      location.replace(`/login?redirect=${encodeURIComponent(returnTo)}`);
      return;
    }

    const name =
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "Student";

    setUser({
      name,
      email: user.email || "",
      degree: "Student"
    });

    const [profileResult, adminResult] = await Promise.allSettled([
      getMyProfile(),
      setupAdminNavigation()
    ]);
    if (profileResult.status === "fulfilled" && profileResult.value) {
      const profile = profileResult.value;
      setUser({
        name: profile.full_name || name,
        email: user.email,
        degree: profile.degree || "Student"
      });
    } else if (profileResult.status === "rejected") {
      showToast(profileResult.reason?.message || "Your student profile could not be loaded.");
    }
    if (adminResult.status === "rejected") {
      showToast(adminResult.reason?.message || "Administrator navigation could not be verified.");
    }
  } catch (error) {
    const returnTo = location.pathname + location.search + location.hash;
    if (error?.name === "AuthSessionMissingError" || error?.message === "Auth session missing!") {
      location.replace(`/login?redirect=${encodeURIComponent(returnTo)}`);
      return;
    }

    if (/failed to fetch|networkerror|network request failed|load failed/i.test(error?.message || "")) {
      showToast("We could not reach EduNexa just now. Check your connection and reload the page.");
      return;
    }

    showToast(error.message || "Unable to verify your session. Please sign in again.");
    window.setTimeout(() => {
      location.replace(`/login?redirect=${encodeURIComponent(returnTo)}`);
    }, 900);
  }
}

setupUserMenu();
setupLogout();
setupNotifications();
init();
