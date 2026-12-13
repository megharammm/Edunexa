import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "static");
const rawPort = Number(process.env.PORT);
const PORT = Number.isInteger(rawPort) && rawPort > 0 ? rawPort : 3000;
const HOME = path.join(ROOT, "pages", "edu-home.html");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".map": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".ico": "image/x-icon",
};

const ROUTES = [
  [/^\/admin(?:\/courses)?\/?$/, "admin-courses.html"],
  [/^\/dashboard\/?$/, "overview.html"],
  [/^\/courses\/?$/, "dashboard.html"],
  [/^\/courses\/[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?\/?$/, "dashboard.html"],
  [/^\/competitions\/?$/, "competitions.html"],
  [/^\/profile\/?$/, "profile.html"],
  [/^\/settings\/?$/, "settings.html"],
  [/^\/(register|signup|sign-up|create-account)\/?$/, "register.html"],
  [/^\/(login|signin|sign-in|account)\/?$/, "login.html"],
];

const REDIRECTS = [
  [/^\/overview\/?$/, "/dashboard"],
  [/^\/my-courses\/?$/, "/courses"],
  [/^\/dashboard\/([a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?)\/?$/, "/courses/$1"],
];

function isInside(base, target) {
  return target === base || target.startsWith(base + path.sep);
}

http
  .createServer((req, res) => {
    let url;
    try {
      url = decodeURIComponent((req.url || "/").split("?")[0]);
    } catch {
      res.writeHead(400, { "content-type": "text/plain" }).end("bad request");
      return;
    }
    if (url === "/favicon.ico") { res.writeHead(204).end(); return; }

    const querySuffix = (req.url || "").includes("?")
      ? "?" + (req.url || "").split("?").slice(1).join("?")
      : "";
    for (const [re, target] of REDIRECTS) {
      const redirectMatch = url.match(re);
      if (!redirectMatch) continue;
      const location = target.replace(/\$(\d+)/g, (_, n) => redirectMatch[Number(n)]) + querySuffix;
      res.writeHead(302, { location }).end();
      return;
    }

    let file = null;
    for (const [re, page] of ROUTES) {
      if (re.test(url)) { file = path.join(ROOT, "pages", page); break; }
    }
    if (!file) file = url === "/" ? HOME : path.join(ROOT, url);

    let resolved = path.resolve(file);
    // Extension-less app routes render the landing page; missing assets still 404.
    if (!fs.existsSync(resolved) && !path.extname(url) && !url.startsWith("/assets/")) {
      resolved = HOME;
    }
    if (!isInside(ROOT, resolved)) {
      res.writeHead(403).end("forbidden");
      return;
    }
    const rel = path.relative(ROOT, resolved);
    const top = rel.split(path.sep)[0];
    if (rel && top !== "pages" && top !== "assets") {
      res.writeHead(404, { "content-type": "text/plain" }).end("not found");
      return;
    }
    if (fs.existsSync(resolved) && fs.statSync(resolved).isDirectory()) resolved = path.join(resolved, "index.html");
    if (!fs.existsSync(resolved)) {
      res.writeHead(404, { "content-type": "text/plain" }).end("not found");
      return;
    }
    const stat = fs.statSync(resolved);
    const etag = 'W/"' + stat.size + "-" + Math.round(stat.mtimeMs) + '"';
    if (req.headers["if-none-match"] === etag) {
      res.writeHead(304, { etag });
      res.end();
      return;
    }
    res.writeHead(200, {
      "content-type": MIME[path.extname(resolved).toLowerCase()] || "application/octet-stream",
      "cache-control": "no-cache",
      etag,
      "last-modified": stat.mtime.toUTCString(),
    });
    fs.createReadStream(resolved).pipe(res);
  })
  .listen(PORT, "127.0.0.1", () => {
    console.log("EduNexa server: http://127.0.0.1:" + PORT);
  });
