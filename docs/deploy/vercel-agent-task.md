# Task for the backend/infra agent - deploy EduNexa frontend to Vercel

## 1. Context

- Repo: https://github.com/megharammm/Edunexa
- Open PR: #4 "Raycast design system across all EduNexa pages"
  - Head: feature/raycast-main-integration -> Base: main
  - It is frontend-only. Do not merge it; the owner reviews it first.
- Frontend: static HTML/CSS/JS in frontend/static, served locally by frontend/server.mjs with clean routes (/dashboard, /overview, /competitions, /profile, /settings, /login, /register, /admin/courses). No build step, no framework, no SSR.
- Backend: Supabase (Auth / Postgres / PostgREST), called directly from the browser by frontend/static/assets/supabase-client.js with the public anon key. RLS is the security boundary.
- Deployment status (2026-12-11): Vercel is already connected to this repository. Two projects exist, `edunexa` and `edunexa-leptos-app`, and both currently fail on every pull request, including a docs-only PR. Treat this as project misconfiguration; fix the existing projects instead of creating new ones.
- Goal: host the static frontend on Vercel's CDN with working Supabase auth on the deployment and on preview URLs.
- Roles: Sreeram owns frontend, UI/UX and components and will not handle keys or backend config. You own the Vercel and Supabase configuration described below. Do not change UI or application code.

## 2. Hard guardrails (read first)

- Never push to main. Any file change goes on a new branch and through a Pull Request.
- No force push, no branch deletion, no reverting other people's commits, no git reset --hard or git restore.
- Do NOT modify: supabase/migrations/*, supabase/seed.sql, supabase/admin_setup.sql, RLS policies, handle_new_user() and its registration trigger, administrator authorization or price-approval functions, auth providers, JWT settings.
- Do NOT run migrations or seed scripts.
- Never expose service-role keys, secret keys, database passwords or private credentials in frontend code, the repo, or client-visible environment variables. This Vercel project needs no secret env vars.
- Do not make anyone an administrator and do not change the admin allowlist.
- Do not merge PR #4. Do not edit frontend HTML/CSS/JS or design files.
- If a step needs account access you do not have, stop and report exactly what the human must grant or click. Do not create accounts or use personal credentials.
- Do not push unfinished or untested code.

## 3. Task

### A. Verify the PR is frontend-only (read-only)

1. Fetch and check out the PR in a scratch worktree: gh pr checkout 4 (or git fetch origin feature/raycast-main-integration).
2. Run: git diff --name-only origin/main...HEAD
3. Confirm every path is under frontend/static/, docs/design/, DESIGN.md or PRODUCT.md.
4. If anything touches supabase/, auth logic or backend files, report it and stop.

### B. Fix the existing Vercel projects - do not create new ones

Vercel is already connected to this repository. Two projects exist and both currently fail on every pull request, including the docs-only PR #5. Because a Markdown-only change also fails, this is configuration, not code.

1. Open the `edunexa` project settings and verify:
   - Framework Preset: Other
   - Root Directory: frontend/static
   - Build Command: empty (override off)
   - Output Directory: . (default)
   - Install Command: none
   - Environment Variables: none. Never add SUPABASE_SERVICE_ROLE_KEY, SUPABASE_SECRET_KEY, the JWT secret or database URLs to a client project.
   - Git: production branch main; preview deployments enabled for pull requests.
2. Read the latest failed deployment logs for `edunexa` (Vercel Dashboard -> Deployments -> failed deployment -> Logs, or `vercel inspect <deployment> --logs` after a human approves `vercel login`). Fix the actual cause. If the Root Directory was the repository root or a build command was set, correct it and redeploy.
3. Decide `edunexa-leptos-app` with the human:
   - If the Leptos scaffold is not being deployed yet, disconnect that project from this repository or disable its preview deployments so it stops failing PR checks.
   - Do not delete the project or its deployment history without explicit human approval.
4. Do not create a third project and do not rename existing ones unless the human asks.
5. The Vercel CLI on the frontend owner's machine is not logged in. Login needs browser approval, so use the dashboard or ask the human to approve `vercel login`. Never ask for their password or token.

Hobby plan is fine for now. If the owner says the project is commercial, flag the plan requirement instead of upgrading or billing anyone.

### C. Add routing config on its own branch

Because Root Directory is frontend/static, create frontend/static/vercel.json on a new branch (suggest chore/vercel-deploy), commit and open a PR. Do not merge it yourself.

```json
{
  "trailingSlash": false,
  "rewrites": [
    { "source": "/", "destination": "/pages/edu-home.html" },
    { "source": "/admin", "destination": "/pages/admin-courses.html" },
    { "source": "/admin/courses", "destination": "/pages/admin-courses.html" },
    { "source": "/dashboard", "destination": "/pages/dashboard.html" },
    { "source": "/my-courses", "destination": "/pages/dashboard.html" },
    { "source": "/overview", "destination": "/pages/overview.html" },
    { "source": "/competitions", "destination": "/pages/competitions.html" },
    { "source": "/profile", "destination": "/pages/profile.html" },
    { "source": "/settings", "destination": "/pages/settings.html" },
    { "source": "/login", "destination": "/pages/login.html" },
    { "source": "/signin", "destination": "/pages/login.html" },
    { "source": "/sign-in", "destination": "/pages/login.html" },
    { "source": "/account", "destination": "/pages/login.html" },
    { "source": "/register", "destination": "/pages/register.html" },
    { "source": "/signup", "destination": "/pages/register.html" },
    { "source": "/sign-up", "destination": "/pages/register.html" },
    { "source": "/create-account", "destination": "/pages/register.html" }
  ]
}
```

Notes:
- These mirror the clean routes in frontend/server.mjs. Unknown non-file paths will 404 on Vercel; that is acceptable.
- Do not add a catch-all rewrite that could swallow missing assets.
- Optional hardening, only if the human approves: add headers X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin, X-Frame-Options: DENY. Do not add a CSP in this task.

### D. Supabase Auth URL configuration (dashboard only, no SQL)

In Supabase Dashboard -> Authentication -> URL Configuration:

- Site URL: the exact production URL the human chooses (for example https://<project>.vercel.app or the custom domain).
- Additional Redirect URLs - keep existing entries and add:
  - http://localhost:3000/** (local development, keep)
  - https://*-<vercel-team-or-account-slug>.vercel.app/** (preview deployments; replace <...> with the real Vercel account/team slug)
  - https://<production-domain>/** (exact production domain)
- Supabase supports wildcards in redirect URLs; production should also have the exact URL. Do not rely on a wildcard for production.
- Change nothing else: no providers, email templates, JWT expiry, RLS or SQL.
- If you cannot access the dashboard, report the exact values for the human to paste. Do not ask for their password.

### E. Verify the deployment

Test both the preview URL and, after approval, production:

| Check | Expected |
|---|---|
| / | 200, home page styled |
| /login, /register | 200, auth card styled |
| /dashboard, /overview, /competitions, /profile, /settings | 200 (login redirect or page) |
| /admin/courses | login redirect or admin page; never public admin data |
| /assets/raycast/*.css | 200 |
| /assets/fonts/*.woff2 | 200, correct font loading |
| Browser console | no errors |
| 390px and 1440px | no horizontal overflow, layout intact |
| Sign in / register | works on the deployment domain, redirects to /dashboard |
| Email confirmation link | points to the deployment domain, not localhost |

Use a test student account created through /register only if the human approves creating one. Do not insert rows manually. Do not submit competition scores on live data without approval. Do not grant yourself admin to test /admin/courses.

## 4. Acceptance criteria

- Both Vercel checks on PR #4 and PR #5 pass, or `edunexa-leptos-app` is disconnected from previews for this repository.
- Preview URL serves all routes above with 200 and styled assets.
- No 404 for /assets/raycast/*.css or /assets/fonts/*.woff2.
- Login and registration work on the deployment domain and redirect to /dashboard.
- No secrets in the repo or client bundle. RLS and all policies untouched.
- vercel.json PR is open, not merged.
- Supabase Auth URL Configuration updated, or exact values handed to the human.

## 5. Report back

Reply with:

- Vercel project name, preview URL, production URL.
- Settings used: root directory, framework preset, build/output commands.
- Link to the vercel.json PR.
- Supabase URL Configuration: previous values -> new values.
- Test results table (pass/fail, console errors, mobile and desktop).
- Blockers or decisions needed: custom domain, plan, account access.

## 6. Do not

- Merge PR #4 or the vercel.json PR.
- Modify UI, HTML, CSS, JS or design files.
- Touch database schema, migrations, RLS, auth logic or admin functions.
- Add fake data, participant counts, scores, enrollments or success messages.
- Push unfinished or untested code.