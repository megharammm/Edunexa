
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.120.0";

const PRODUCTION_SUPABASE_URL = "https://yloagrmcpgpaxeohinzh.supabase.co";
const PRODUCTION_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_si6qPzCE5_q8wZ-W1EaxsA_S9lhBCJX";
const STAGING_SUPABASE_URL = "https://xdamlrvffgywbxwhacsv.supabase.co";

// SSR injects the verified runtime project before hydration. Legacy static
// pages without that object keep the production defaults. Staging never falls
// back to production: mismatched or secret keys are refused.
function resolveSupabaseConfig() {
  const runtime = typeof window !== "undefined" ? window.__EDUNEXA_RUNTIME_CONFIG__ : null;
  if (!runtime) {
    return {
      url: PRODUCTION_SUPABASE_URL,
      key: PRODUCTION_SUPABASE_PUBLISHABLE_KEY,
    };
  }
  const environment = String(runtime.environment || "");
  const url = String(runtime.supabaseUrl || "").replace(/\/+$/, "");
  const key = String(runtime.supabasePublishableKey || "");
  if (!url || !key || !key.startsWith("sb_publishable_")) {
    throw new Error("EduNexa runtime configuration is missing or invalid.");
  }
  if (environment === "staging") {
    if (url !== STAGING_SUPABASE_URL || key === PRODUCTION_SUPABASE_PUBLISHABLE_KEY) {
      throw new Error("Refusing non-staging Supabase configuration in staging mode.");
    }
  } else if (environment === "production") {
    if (url !== PRODUCTION_SUPABASE_URL || key !== PRODUCTION_SUPABASE_PUBLISHABLE_KEY) {
      throw new Error("Unexpected production Supabase configuration.");
    }
  } else {
    throw new Error("Unknown EduNexa runtime environment.");
  }
  return { url, key };
}

const { url: SUPABASE_URL, key: SUPABASE_PUBLISHABLE_KEY } = resolveSupabaseConfig();

function fetchWithTimeout(input, init = {}) {
  const method = String(
    init.method || (input instanceof Request ? input.method : "GET")
  ).toUpperCase();
  const attempt = () => {
    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);
    if (init.signal) {
      init.signal.addEventListener("abort", () => controller.abort(), { once: true });
    }
    return fetch(input, { ...init, signal: controller.signal })
      .catch((error) => {
        if (timedOut) {
          throw new Error("The request took too long. Check your connection and try again.");
        }
        throw error;
      })
      .finally(() => clearTimeout(timer));
  };
  return attempt().catch((error) => {
    const timedOut = String(error?.message || "").includes("took too long");
    if ((method === "GET" || method === "HEAD") && !timedOut) return attempt();
    throw error;
  });
}

// Cookie-backed session storage so the Rust SSR server can read the
// session. Legacy localStorage sessions migrate to the cookie on first read.
const COOKIE_CHUNK_SIZE = 3000;
function parseCookies() {
  const map = new Map();
  for (const part of document.cookie.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    map.set(part.slice(0, eq).trim(), part.slice(eq + 1));
  }
  return map;
}
function writeCookie(name, value) {
  document.cookie =
    name + "=" + value + "; path=/; max-age=2592000; SameSite=Lax";
}
const cookieStorage = {
  getItem(key) {
    const cookies = parseCookies();
    const decode = (raw) => {
      try { return decodeURIComponent(raw); } catch { return raw; }
    };
    if (cookies.has(key)) return decode(cookies.get(key));
    let joined = "";
    for (let i = 0; cookies.has(key + "." + i); i++) {
      joined += cookies.get(key + "." + i);
    }
    if (joined) return decode(joined);
    const loggedOutKey = key.slice(0, key.length - "-auth-token".length) + "-auth-loggedout";
    try {
      // Server-side logout (Rust) clears the cookie but cannot touch
      // localStorage; the marker stops the legacy copy resurrecting it.
      if (cookies.has(loggedOutKey)) {
        localStorage.removeItem(key);
        return null;
      }
      const legacy = localStorage.getItem(key);
      if (legacy) {
        cookieStorage.setItem(key, legacy);
        localStorage.removeItem(key);
        return legacy;
      }
    } catch { /* storage unavailable */ }
    return null;
  },
  setItem(key, value) {
    cookieStorage.removeItem(key);
    const loggedOutKey = key.slice(0, key.length - "-auth-token".length) + "-auth-loggedout";
    document.cookie = loggedOutKey + "=; path=/; max-age=0; SameSite=Lax";
    const encoded = encodeURIComponent(value);
    if (encoded.length <= COOKIE_CHUNK_SIZE) {
      writeCookie(key, encoded);
      return;
    }
    for (let i = 0, start = 0; start < encoded.length; i++, start += COOKIE_CHUNK_SIZE) {
      writeCookie(key + "." + i, encoded.slice(start, start + COOKIE_CHUNK_SIZE));
    }
  },
  removeItem(key) {
    const cookies = parseCookies();
    const names = [key];
    for (const name of cookies.keys()) {
      if (name.startsWith(key + ".")) names.push(name);
    }
    for (const name of names) {
      document.cookie = name + "=; path=/; max-age=0; SameSite=Lax";
    }
    try { localStorage.removeItem(key); } catch { /* storage unavailable */ }
  }
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  global: { fetch: fetchWithTimeout },
  auth: { storage: cookieStorage, persistSession: true, autoRefreshToken: true }
});

// Local session read (no auth-server round trip). PostgREST still validates
// the JWT on every query, so RLS security is unchanged.
export async function getSessionUser() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session?.user || null;
}
