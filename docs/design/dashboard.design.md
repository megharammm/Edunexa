# EduNexa dashboard page - design notes

> **Superseded 2026-12-10** by the Raycast whole-site rebuild. See `DESIGN.md`
> and `docs/design/raycast-site.design.md`. The notes below describe the
> previous monday-inspired implementation and are kept for history.

The student dashboard (`/dashboard`) is the post-sign-in / post-registration home for
students. It shows the "Courses" view: a persistent account shell around an
"Explore Courses" catalogue and a "My Courses" progress list, styled only with the
monday.com design system (`docs/design/monday.design.md`).

Files: `dashboard-shell.css` (shell, sidebar, topbar, menu, Pro card),
`dashboard-courses.css` (toolbar, chips, grids, cards), `dashboard-session.js`
(session, preview, menu, logout), `dashboard-courses.js` (data, filtering, render).

## Purpose and account linkage
- `dashboard-session.js` reads the Supabase session from `supabase-client.js`
  (`supabase.auth.getUser()`), then loads the profile with `getMyProfile()` from
  `student-profile.js`. That helper selects one row from `student_profiles` where
  `student_profiles.id = auth user.id` (RLS applies) and returns `full_name`,
  `mobile`, `college`, `degree`, `updated_at`.
- The topbar subtitle and user chip use `full_name` + `degree`; the email line comes
  from the auth user (`user.email`), not the profile table.
- `/dashboard?preview=1` renders the demo fixture (Rahul Sharma) without a session so
  the page can be reviewed standalone.
- Otherwise, no session redirects to `/login`; logout calls
  `supabase.auth.signOut()` and returns there. Profile changes made elsewhere show on
  the next load; no local copy is kept.

## Layout
- Two-pane app shell: fixed 256 px sidebar (white surface, 1 px `hairline` right
  border, 24 px padding) and a fluid main column.
- Topbar: 64 px sticky strip over the main column; `nav-bar` chrome (white,
  `hairline` base, `body-md` text), 12 px / 24 px padding.
- Content column: max-width 1200 px, centred in the main column, 32 px top and
  24 px side gutters, 48 px bottom.
- Spacing rhythm is the 8 px system: 8 px inside meta rows, 16 px heading-to-grid
  gaps and card padding increments, 24 px grid gaps and card padding, 32 px between
  sections, 48 px page bottom.
- Grids: Explore Courses 4-up, My Courses 3-up, 24 px gap. Radius: cards
  `rounded.xxxl` (24 px); controls `rounded.md` / `lg`; CTAs and avatars
  `rounded.pill` / `full`; never `rounded.pill` on a card.

## Components and tokens
- Sidebar and topbar: `nav-bar` / `ex-app-shell-row`. The active nav row uses a
  `colors.primary` indicator plus `colors.chip-mist` fill at `rounded.sm`; inactive
  rows stay transparent in `colors.body`.
- Brand lockup: full logo (mark + wordmark) in the sidebar header; the "Student"
  badge is `badge-outline` (transparent, `colors.ink-soft`, `hairline-soft` border,
  `rounded.md`, 4 px 8 px).
- EduNexa Pro card: `feature-card-pastel` (`colors.pastel-mist`, `rounded.xxxl`,
  24 px padding) with one `button-primary` pill CTA (`colors.primary` #6161ff,
  `colors.on-primary`, `rounded.pill`).
- Global search: white surface, `colors.hairline` border, `rounded.lg`, `body-sm`,
  `colors.mute` placeholder. Bell is `button-icon-circular` (40 px,
  `rounded.full`); its unread dot uses `colors.primary`.
- User chip: `button-chip-white` chrome (`surface`, `hairline`, `rounded.md`) with a
  full-radius avatar; the dropdown reuses `ex-modal-card` (white, `rounded.xl`,
  soft shadow).
- Course cards: `feature-card` (white, `colors.hairline`, `rounded.xxxl`, 24 px
  padding) with one pastel media cushion each (`pastel-lavender`, `pastel-mist`,
  `pastel-sky`, `pastel-pink` - never two in one card). Level chips are
  `badge-outline`; topic chips and toolbar selects are `button-chip-white`
  (unselected) / `button-chip-mist` (selected).
- Buttons: "Continue" / "Enrol" are `button-primary` pills; "View all" is
  `button-outline`. Pressed state is `button-primary-pressed`; no other colour change.
- Progress cards: `feature-card`; track `colors.chip-mist` at `rounded.full`, 8 px
  tall; fill `colors.primary`; percent label `badge-outline`.
- Status hues (`status-working`, `status-stuck`, `status-done`, `status-live`) appear
  only inside course artwork / progress data, never on chrome, buttons or nav.

## Typography
- Poppins throughout with the token tracking kept. Page title "Courses" is
  `heading-md` (32/500, -0.64 px).
- Section headings are `heading-sm` (24/600, -0.48 px); card titles use
  `heading-sm` in wide cards and step to `subhead` in the 4-up grid.
- Meta (subtitle, instructor, lessons, duration) is `body-sm` in `colors.body` /
  `colors.mute`; nav rows use `body-md`, the user chip and button labels
  `button-sm`.
- Chips, badges and progress labels are `caption`; sidebar section labels and fine
  print are `micro`.

## Responsive
- >=1200 px: 256 px sidebar visible, 4-up course grid, 3-up progress row.
- 960-1199 px: sidebar still visible, course grid 2-up; the toolbar wraps selects
  below the search field.
- <960 px: sidebar collapses to an off-canvas drawer (scrim + menu button in the
  topbar), course grid 2-up; main column full width, user chip drops the email line.
- <640 px: course grid 1-up, progress cards stack; topbar search moves to its own
  row and title/subtitle stay stacked.
- Topic chips scroll horizontally instead of wrapping; touch targets stay >=40 px.

## Rules kept
- No `:hover` chrome colour swaps; feedback is cursor, pressed states and the link
  token only.
- The full logo lockup is always shown - the wordmark is never hidden or distorted
  at any width (a CSS crop is acceptable if ever needed).
- No SVG logo edits.
- One primary CTA colour (`colors.primary`); no second accent.
- Cards stay `rounded.xxxl`; pills are reserved for CTAs and avatars.

## Verified
- pending final verification
