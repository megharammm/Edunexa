# EduNexa student-area pages - design notes

> **Superseded 2026-12-10** by the Raycast whole-site rebuild. See `DESIGN.md`
> and `docs/design/raycast-site.design.md`. The notes below describe the
> previous monday-inspired implementation and are kept for history.

The student area extends the dashboard shell into four companion pages: `/overview`,
`/competitions`, `/profile` and `/settings`. All four reuse the exact sidebar and topbar
markup from `dashboard.html` and the monday.com design language in
`docs/design/monday.design.md`; `docs/design/dashboard.design.md` remains the reference
for the shell. Page content is demo fixture data in the markup unless noted otherwise.

## Shared shell
- Markup is copied from `dashboard.html`: `body.dash` > `.dash-layout` (232 px sidebar + fluid `.main`), `.sidebar` (`.side-brand`, `.side-nav`, `.side-foot`) and the sticky `.topbar` over `.content` (max-width 1200 px, 20 px gutters).
- Exactly one active nav row per page: `.side-link.active` + `aria-current="page"` (`colors.chip-mist` fill, `colors.primary` text, 3 px inset primary indicator).
- Five nav destinations, in order: Dashboard `/overview`, Courses `/dashboard`, Competitions `/competitions`, Profile `/profile`, Settings `/settings`.
- Sidebar footer: `#logoutBtn` and the EduNexa Pro card (pastel-pink, `rounded.xl`); the brand keeps the full logo lockup (mark + wordmark) and only scales via `--logo-h`.
- Topbar ids shared by JS: `#pageTitle`, `#pageSub`, `#userNameInline`, `#userDegree`, `#globalSearch`, `#notificationBtn`, `#userMenuBtn`, `#userMenu`, `#userAvatar`, `#userName`, `#userEmail`.
- Stylesheets: `monday-theme.css` + `dashboard-shell.css` + one page file (`dashboard-overview.css`, `-competitions.css`, `-profile.css`, `-settings.css`). Scripts: `dashboard-session.js` + one page module. No inline `<style>` blocks.
- Page titles: Overview is headed "Dashboard" (its nav label), then "Competitions", "Profile" and "Settings"; each `#pageSub` pairs a page-specific line with the user name and degree.
- Below 960 px the sidebar collapses into a horizontal scrollable nav and `.side-foot` hides; below 640 px the topbar wraps, global search takes its own row and `.user-meta` hides.

## Auth linkage
- `dashboard-session.js` guards every page: `supabase.auth.getUser()`; no user redirects to `/login`, and `?preview=1` renders the Rahul Sharma demo without a session. It fills the user chip/avatar initials and subtitle from `user_metadata.full_name` (or the email prefix) and `student_profiles.degree`, wires the menu, logout (`signOut`) and the notification toast.
- Profile additionally loads `dashboard-profile.js`, which imports `getMyProfile()` / `updateMyProfile()` from `student-profile.js`. Both helpers select/update one `student_profiles` row keyed by the auth user id (RLS applies); only `full_name`, `mobile`, `college` and `degree` are writable, and the helper stamps `updated_at`. Email is read-only and comes from the auth user, never the table.
- Settings loads `dashboard-settings.js`: `#setEmail` is filled from the session; `supabase.auth.resetPasswordForEmail(email, { redirectTo: origin + "/login" })` sends the reset link; `signOut` (or `{ scope: "global" }` for everywhere) ends the session. Account deletion is a demo toast.

## Page inventory

### Overview (`/overview`, `overview.html`)
- Layout: `#greeting`, a 4-up `.stat-grid` (courses in progress, hours learned, competitions joined, certificates), then four `.panel` sections: Continue learning, Upcoming competitions, Leaderboard, Recent certificates. Each has a `.panel-head` with `h2` and an optional `.panel-link` to `/dashboard` or `/competitions`.
- Components: `.stat-card` label/value/trend; resume rows (44 px media tile, caption, 5 px progress track, primary Continue); event rows (`.status` chip + countdown); leaderboard rows (rank, 26 px avatar, name, points, `.me` row on `colors.canvas-soft`); certificate rows (32 px pastel icon, outline View).
- Hooks: `#toast`, `[data-progress]` / `[data-progress-bar]`, `[data-countdown]`, `[data-continue]`, `[data-view-cert]`.
- Behaviour (`dashboard-overview.js`): time-of-day greeting + first name from `#userName`; countdowns render `Xd HHh MMm` or "Started"; progress width comes from data attributes; Continue/View fire toasts; greeting and countdowns refresh every 30 s.
- Responsive: stat grid 4-up -> 2-up at 1120 px -> 1-up at 640 px; panel padding drops and resume rows wrap at 640 px.
- Stats, leaderboard, event and certificate content are static demo rows; nothing on this page calls Supabase.

### Competitions (`/competitions`, `competitions.html`)
- Layout: segmented `#compTabs` (`.seg-tab[data-filter]` = all / live / upcoming / past, mapped to card `data-status`, `aria-selected` kept in sync), a toolbar with `#compSearch` and `#compSort` (default / prize / participants), a 3-up `#compGrid`, `#compEmpty`, and a leaderboard `.board-panel` with `.board-table`.
- Cards: `.comp-card` carries `data-status`, `data-title`, `data-prize`, `data-participants`; inside are `.comp-top` (status + prize), title, meta, time with `[data-countdown]`, tag badges, and a footer with `[data-join]` / `[data-view]`.
- Behaviour (`dashboard-competitions.js`): tabs filter by status, search matches title/text, sort re-appends cards in place (default restores the original DOM order), join/view fire `#toast` messages, countdowns tick every 30 s.
- Responsive: grid 3-up -> 2-up at 1120 px -> 1-up at 720 px; tabs wrap; the leaderboard hides its third column at 720 px.

### Profile (`/profile`, `profile.html`)
- Layout: `.profile-head` card (`#profileAvatar`, `#profileName`, `#profileEmail`, `#profileMeta` = college · degree · member since), achievement badge list, a 4-up `.profile-stats` strip, then a 1.1fr / .9fr grid: Personal details form card + Certificates card.
- Form: `#profileForm` with `#pfName`, `#pfEmail` (readonly), `#pfMobile`, `#pfCollege`, `#pfDegree`; inline `#pfNameErr`, `#pfMobileErr`, `#pfCollegeErr`, `#pfDegreeErr`; primary Save, outline Cancel.
- Behaviour (`dashboard-profile.js`): `getMyProfile()` fills header and form; submit validates (name >= 2, Indian mobile pattern, college/degree >= 2), focuses the first invalid field and clears errors on input; save calls `updateMyProfile` with the four fields, re-renders and toasts. `?preview=1` uses `DEMO_PROFILE` and skips the backend; `[data-download]` certificates toast as a demo; Cancel restores the loaded values.
- Responsive: grid stacks at 960 px; stats go 2-up at 720 px.

### Settings (`/settings`, `settings.html`)
- Layout: `.settings-layout` (200 px sticky `.settings-nav` + `.settings-panels`), one `.settings-card` per section: `#settings-account`, `#settings-notifications`, `#settings-privacy`, `#settings-appearance`, `#settings-danger`. Nav links use `href="#<section-id>"` and `.active` is tracked by scroll/IntersectionObserver.
- Rows: `.settings-row` (copy left, compact control right), `.toggle-row` with `.switch` inputs (`data-pref` = courseUpdates, competitionAlerts, weeklyDigest, communityReplies, productNews, showEmail, reduceMotion), `#privacyVisibility` select, readonly `#setEmail`, and the `.danger-zone` (border `colors.status-stuck`) with sign-out, sign-out-all and delete actions.
- Behaviour (`dashboard-settings.js`): preferences persist in `localStorage["edunexa:settings"]` and restore on load; reduce-motion toggles `.reduce-motion` on `<html>`; `[data-reset-password]` sends the Supabase reset email; `[data-signout]` / `[data-signout-all]` sign out and return to `/login`; `[data-delete-account]` toasts as disabled; `#toast` reports every action.
- Responsive: one column below 960 px with a horizontal scrolling nav; rows wrap and controls go full width at 640 px.

## Design rules
- Use only the tokens in `docs/design/monday.design.md` / `monday-theme.css`; type keeps monday's negative tracking with the documented Plus Jakarta Sans substitute.
- Default compact density, same scale as `/dashboard`: 13-14 px UI text, 11.5-12.5 px meta, 16-18 px card padding, 12-16 px gaps, 34-40 px controls, 5 px progress bars. Panels sit at `rounded.xl`; pills are reserved for CTAs, segmented tabs and avatars.
- No `:hover` chrome swaps; feedback is cursor, the pressed `button-primary-pressed` token, the focus-visible ring and link underlines only.
- The full logo lockup is never hidden or distorted at any width.
- Status hues appear only in illustrative content (competition statuses, countdown accent, leaderboard, course media); the only semantic chrome use is error/destructive intent (danger zone, invalid fields), as allowed by `monday.design.md`.
- One primary CTA colour (`colors.primary`); everything else stays surface, hairline, body or mute.
- Keep the 8 px spacing rhythm and a single 1200 px content column; extra chrome (new nav items, cards or panels) is out of scope for these pages.

## Routes (`frontend/server.mjs`)
| URL | Page |
| --- | --- |
| `/overview` | `overview.html` |
| `/competitions` | `competitions.html` |
| `/profile` | `profile.html` |
| `/settings` | `settings.html` |

## Verified
- pending final verification
