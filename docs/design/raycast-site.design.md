# Raycast whole-site rebuild - build spec

Shared contract for the 20 subagents. Read `PRODUCT.md`, `DESIGN.md`, this file, and the page you own before writing.

## Deliverable

Restyle every static page served by `frontend/server.mjs` in the Raycast system already used by the home page:
`login.html`, `register.html`, `dashboard.html`, `overview.html`, `competitions.html`, `profile.html`, `settings.html`.
UI/UX only. No backend, auth logic, Supabase config, schema or migrations.

## Hard rules

- Keep every existing ID, `name`, `form action`, `method`, `aria-*`, `data-*`, `hidden` attribute, inline module import and script tag. JS must keep finding everything it queries.
- Keep the existing body DOM and class names. Re-skin through CSS; HTML agents only touch `<head>` links, logo `<img>` markup and removal of obsolete motion assets.
- Never edit the artwork inside a logo SVG. Use the correct variant for the background: `whitetext-transparentbg.svg` for the white wordmark on dark, `logo-obj-white.svg` for the compact white portal mark in the brand lockup.
- No new JavaScript beyond the shared chrome modules (`global-search.js`, `glass.js`). Keep all existing JS behavior. Remove the old `tilted-card` motion assets from the dashboard.
- No fabricated metrics, prizes, ratings or student counts. Existing demo fixtures stay as they are; do not add more.
- Use tokens from `tokens.css` where they exist. No new palette colors.
- Respect `[hidden] { display: none !important }`.
- Every interactive element keeps a visible focus state.
- All new CSS is plain CSS (no Sass/nesting/frameworks).

## Design direction for app surfaces

Mode: **Operate**. The Raycast cockpit, quiet and precise, not the marketing hero.
- Canvas `#040506`; sidebar `#07080a`; panels `#07080a`; recessed inputs `#111214`; badges `#1b1c1e`; hairline `rgba(255,255,255,.08)`.
- Text: white headings, `#9c9c9d` secondary, `#6a6b6c` only for decorative separators. Readable small text is `#9c9c9d`.
- Primary action is the neutral Mist button (`#e6e6e6` fill, `#454647` text). No chromatic CTAs.
- Coral `#ff6363` only for live indicators and destructive actions. Warm tint `#452324` only for those surfaces.
- Cards use hairline borders; interactive cards may use the key shadow stack. No outer drop shadows.
- Inter for UI, Geist Mono for numbers, statuses, table headers and technical metadata.
- Radii: 8px controls/badges, 12px tiles, 16px cards, 20px large panels, pills for avatars/segmented containers.
- 8px spacing grid; compact density (controls 36px, body 13px, panel titles 16px, page title 22px).

## File map and link order

All pages keep `tokens.css` and `base.css` first.

| Page | Stylesheets after tokens + base |
|---|---|
| login | auth.css, glass.css |
| register | auth.css, glass.css |
| dashboard | app-shell.css, app-ui.css, glass.css, page-courses.css, ../dashboard-courses.css (learning workspace; assets root) |
| overview | app-shell.css, app-ui.css, glass.css, page-overview.css |
| competitions | app-shell.css, app-ui.css, glass.css, page-competitions.css |
| profile | app-shell.css, app-ui.css, glass.css, page-profile.css |
| settings | app-shell.css, app-ui.css, glass.css, page-settings.css |
| admin-courses (/admin) | app-shell.css, app-ui.css, glass.css, page-admin.css |

Remove every old stylesheet from these pages (monday-theme.css, dashboard-shell.css, dashboard-*.css, tilted-card.css).
Files are created under `frontend/static/assets/raycast/`.

## HTML wiring

### login.html and register.html
- Remove the plus-jakarta font preload, the monday-theme stylesheet and the whole inline `<style>` block.
- Add Inter + Geist Mono preloads and the stylesheets from the table.
- Replace the `.logo-lockup` span (two black logo images) with:
  `<img class="brand-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22"><img class="brand-word" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18">`
- Change nothing in the form, dialog, toast or module script.

### Student pages (dashboard, overview, competitions, profile, settings)
- Replace the old stylesheet links with the Raycast stylesheets from the table.
- Replace the `.side-brand` logo lockup with:
  `<a href="/overview" aria-label="EduNexa dashboard"><img class="side-mark" src="/assets/logos/logo-obj-white.svg" alt="" width="31" height="22"><img class="side-logo" src="/assets/logos/whitetext-transparentbg.svg" alt="EduNexa" width="93" height="18"></a>`
- `pro-card` image: `/assets/logos/logo-obj-white.svg`.
- dashboard.html: also remove the tilted-card stylesheet and the tilted-card script.
- Change nothing else in the body.

## Selector ownership

| File | Owns |
|---|---|
| app-shell.css | `.dash`, `.dash-layout`, `.sidebar`, `.side-brand`, `.side-mark`, `.side-logo`, `.student-badge`, `.side-nav`, `.side-link`, `.side-foot`, `.pro-card`, `.pro-logo`, `.pro-copy`, `.main`, `.topbar`, `.page-head`, `.page-sub`, `.topbar-tools`, `.control` (base field), `.global-search`, `.search-panel`, `.search-label`, `.search-hit`, `.search-hit-copy`, `.search-empty`, `.icon-btn`, `.user-menu`, `.user-btn`, `.user-meta`, `.avatar`, `.avatar-sm`, `.avatar-xl`, `.user-pop`, `.user-pop-link`, `[hidden]`, shell media queries for 1120/960/720/480 |
| glass.css | `[data-glass]`, `[data-glass="rail"]`, `[data-glass="panel"]`, `dialog[data-glass="panel"]`, `.auth-card[data-glass="panel"]`, `.nav-shell[data-glass]`, `.topbar[data-glass]`, glass pseudo-elements, glass media queries and fallbacks |
| app-ui.css | `.panel`, `.panel-head`, `.panel-link`, `.heading-md`, `.heading-sm`, `.body-sm`, `.caption`, `.dotsep`, `.badge`, `.status`, `.status-live`, `.status-done`, `.status-done-soft`, `.progress`, `.progress-bar`, `.empty-text`, `.field`, `.control input`, `.control select`, `.select`, `.err`, `.form-actions`, `.btn-primary`, `.btn-ghost`, `.btn-danger`, `.cert-row`, `.cert-icon`, `.stat-label`, `.stat-value`, `.settings-card`, `.toast`, `.toast.show`, `.reduce-motion` overrides, reduced-motion media query |
| auth.css | auth page layout, `.auth-card`, `.page`/`.auth-page`, `.brand`, `.auth-title`, `.welcome`, `.auth-sub`, `.form-sub`, `.field`, `.field-row`, `.control` + `.lead`/`.eye` inside auth, `.remember`, `.forgot`, `.row`, `.divider`, `.btn-block`, `.btn-primary`, `.btn-google`, `.btn-ghost`, `.spinner`, `.loading`, `.terms`, `.switch` (the auth bottom line only), `.err`, `.toast`, `dialog`, `.dlg`, `.actions`, auth media queries, reduced motion |
| page-courses | `.explore`, `.my-courses`, `.course-toolbar`, `.course-search`, `.chips`, `.chip`, `.course-grid`, `.course-card`, `.course-media` variants, `.media-glyph`, `.media-code`, `.course-body`, `.course-row`, `.level-badge`, `.level-basic`, `.level-intermediate`, `.level-advanced`, `.course-hours`, `.course-title`, `.course-desc`, `.course-meta`, `.course-foot`, `.price`, `.my-grid`, `.my-card`, `.my-head`, `.my-media` variants, `.my-copy`, `.my-title`, `.my-status`, `.my-meta`, `.my-foot`, `.my-active`, `.empty-state`, course media queries |
| page-overview | `.overview-greeting`, `.stat-grid`, `.stat-card`, `.stat-trend`, `.resume-row`, `.resume-media`, `.resume-copy`, `.event-row`, `.lb-row`, `.lb-rank`, `.lb-name`, `.lb-pts`, `.me`, overview media queries |
| page-competitions | `.seg-tabs`, `.seg-tab`, `.comp-search`, `.comp-grid`, `.comp-card`, `.comp-top`, `.comp-prize`, `.comp-title`, `.comp-meta`, `.comp-time`, `.comp-tags`, `.comp-foot`, `.comp-done`, `.countdown`, `.board-panel`, `.board-table`, `.board-note`, `.empty-state`, competitions media queries |
| page-profile | `.profile-head`, `.card-lite`, `.profile-id`, `.profile-meta`, `.badge-list`, `.profile-stats`, `.stat-mini`, `.profile-grid`, page-profile media queries |
| page-settings | `.settings-layout`, `.settings-nav`, `.settings-nav-link`, `.settings-panels`, `.settings-row`, `.toggle-row`, `.toggle-copy`, `.switch` (checkbox toggle), `.settings-hint`, `.danger-zone`, settings media queries |
| page-admin | `.admin-panel`, `.admin-panel-head`, `.admin-search-label`, `.admin-course-grid`, `.admin-course-card`, `.admin-course-head`, `.admin-course-title`, `.admin-course-subtitle`, `.admin-statuses`, `.admin-status`, `.admin-course-facts`, `.admin-course-fact`, `.admin-course-actions`, `.admin-price-section`, `.admin-price-row`, `.admin-price-actions`, `.admin-module-head`, `.admin-lesson-head`, `.admin-editor-actions`, `.admin-dialog`, `.admin-dialog-inner`, `.admin-module`, `.admin-lesson`, admin media queries |
| dashboard-courses.css (assets root) | `.course-learning-dialog`, `.course-learning-inner`, `.course-learning-topbar`, `.course-learning-brand`, `.course-learning-layout`, `.course-learning-sidebar`, `.course-learning-main`, `.course-learning-reading`, `.lesson-markdown` and `.lesson-code-*` / `.lesson-output` / `.lesson-callout` / `.lesson-disclosure` blocks, `body.course-learning-open` |

Do not duplicate another file's selectors. Shared components live in app-ui or app-shell; page files add only layout or page-specific pieces.

## Glass chrome (glass.css, glass.js)

Loaded on the home page and every app page after the shell stylesheets, and on login/register after `auth.css`, so it overrides only the chrome/panel fill. Markup is one attribute: `data-glass` on `.nav-shell` and `.topbar`, `data-glass="rail"` on `.sidebar`, `data-glass="panel"` on dialogs and auth cards.

- Paint: tint, `backdrop-filter: blur(28px) saturate(160%)` (20px under 720), inset top highlight, hairline rim and a diagonal refraction streak.
- Specular: `glass.js` writes `--glass-x`, `--glass-y` and `--glass-light` on pointermove with one rAF per surface. Fine pointers only; touch and reduced motion keep the static glass.
- Fallback: `@supports not (backdrop-filter)` restores the flat canvas fill and hides the pseudo layers.
- **Glass panels** (`[data-glass="panel"]`): tint `rgba(7, 8, 10, .74)`, `backdrop-filter: blur(32px) saturate(150%)`, inset rim highlights (`inset 0 1px 0 rgba(255, 255, 255, .10)`, `inset 0 0 0 1px rgba(255, 255, 255, .04)`), shadow `0 30px 80px -40px rgba(0, 0, 0, .8)`, radial specular `::before` following `--glass-x`/`--glass-y`.
  - Applied surfaces: `#resetDlg` (login), `#competitionDialog` (competitions), `#courseContentDialog` (admin-courses), `.auth-card[data-glass="panel"]` (login/register), `.toast` (all pages), `.user-pop` (app pages), `.search-panel` (created by global-search.js with `data-glass="panel"`). The home `.palette` mock uses plain `data-glass` (chrome tint).
  - Script: `glass.js` must load on login/register too (defer, before `</body>`; it now does) for the panel pointer specular, as on the other panel pages.
  - Specificity/load order: `dialog[data-glass="panel"]` (element+attribute) beats the `.admin-dialog`/`dialog` rules in `page-admin.css`, `auth.css` and `app-ui.css` even though those stylesheets load after `glass.css` on competitions/admin pages. `.auth-card[data-glass="panel"]` gets `position: relative` — the only in-flow panel needing a containing block for the pseudo layers; dialogs are already positioned by the UA modal style.
  - Fallbacks inherited from `[data-glass]`: `@supports not (backdrop-filter)` restores the solid fill and hides the pseudo layers; reduced-motion hides the `::before` specular and keeps the static glass.
  - Non-surfaces: course learning dialog and content cards stay solid - reading surfaces. Toast/search/user-menu glass is blur + rim only (no pointer specular: toast is pointer-events-none, the search panel is JS-created after glass.js binds).
- Layout: the CSS sets no `position` on chrome surfaces (panel exception above), so the sticky sidebar and topbar keep their own behavior. Under 960 the rail becomes a horizontal bar with no side rim.

## Shell spec (app-shell.css)

- `body.dash`: canvas, Inter, white, min-height 100vh.
- `.dash-layout`: grid 248px minmax(0,1fr); min-height 100vh.
- `.sidebar`: sticky top 0, height 100vh, flex column, gap 24, padding 16px 12px, Ink tint over glass (glass.css), right hairline, overflow-y auto.
- `.side-brand`: flex, align center, justify-between, gap 8, padding 8px 8px 16px. Lockup: `.side-mark` 22px (portal mark) then `.side-logo` 18px (wordmark), 8px gap. Between 961px and 1120px the rail is 220px, so the full lockup stays and `.student-badge` is hidden.
- `.student-badge`: mono 10px uppercase, Graphite fill, border hairline, radius 6, padding 3px 6px.
- `.side-nav`: grid gap 2.
- `.side-link`: flex align center gap 10, padding 8px 10px, radius 8, 13px/500 Ash; svg 18px flex none opacity .85. Hover: white + wash-2. Active: white + wash-3 + inset hairline. Focus ring.
- `.side-foot`: margin-top auto, grid gap 8.
- `.pro-card`: flex align center gap 10, padding 10, radius 8, hairline, wash-1. `.pro-logo` 20px. `.pro-copy b` 12px white, small 11px Ash.
- `.main`: min-width 0, flex column.
- `.topbar`: sticky top 0 z 40, flex align center gap 24, padding 16px 24px, bottom hairline, rgba(4,5,6,.55) glass over blur 28 (glass.css). `.page-head h1` 22px/400 white. `.page-sub` 12px Ash margin-top 2.
- `.topbar-tools`: margin-left auto, flex align center gap 8.
- `.control`: position relative. Inputs/selects: 36px height, Obsidian fill, Graphite border, 8px radius, white 13px, padding 0 10px, placeholder Ash, transition border/box-shadow. Focus: border #454647 + ring rgba(230,230,230,.15) 2px.
- `.global-search`: width min(340px, 30vw).
- `.icon-btn`: 36px square, radius 8, hairline, transparent, Ash, grid center. Hover: wash-2, white.
- `.user-btn`: flex gap 8, padding 4px 8px 4px 4px, pill, hairline, wash-1. `.avatar` 28px circle Graphite, 11px/600 white, hairline. `.user-meta` grid; b 12px white, small 10px Ash. `.user-pop`: absolute right 0 top calc(100% + 8px), min-width 180, padding 6, Ink, hairline, radius 8, shadow-xl, grid gap 2. `.user-pop-link`: 13px Ash, padding 8px 10px, radius 6; hover white + wash-2.
- `.content`: max-width 1200, width 100%, margin inline auto, padding 24, display grid gap 24.
- Responsive: <=1120 sidebar 220px, content padding 20. <=960 one column, sidebar static height auto, border-right 0, border-bottom hairline, side-nav horizontal scroll (flex, overflow-x auto, gap 4, no scrollbar), side-foot hidden, topbar static. <=720 topbar wraps, global search flex 1 width auto, user-meta hidden. <=480 content padding 16, side-link 12px.

## Shared UI spec (app-ui.css)

- `.heading-md` 22px/400 white; `.heading-sm` 16px/500 white; `.body-sm` 13px Ash; `.caption` 11px Ash; `.dotsep` Smoke.
- `.panel`: Ink, hairline, radius 16, padding 20, grid gap 0. `.panel-head`: flex justify-between align center gap 16 margin-bottom 12; h2 16px/500 white. `.panel-link`: 12px Mist hover white.
- `.badge` inherits base.css; add only app-specific sizing if needed.
- `.status`: mono 9px uppercase, inline-flex gap 5, padding 3px 6px, radius 4, border 1px line-soft, Ash. `.status-live`: coral text + rgba(255,99,99,.12) bg + rgba(255,99,99,.3) border, with a 5px coral dot via `::before`. `.status-done`: Mist text + wash-2. `.status-done-soft`: Ash text + wash-1, no border.
- `.progress`: height 4, pill, Graphite, overflow hidden. `.progress-bar`: block, height 100%, Mist, width 0, transition width .5s.
- `.empty-text`/`.empty-state`: dashed hairline box, padding 24, radius 8, centered Ash 12px.
- `.field`: grid gap 4; label 12px/500 Ash. `.control input/select` same field treatment as shell. `.err`: display none, 11px coral, margin-top 2; `.err.show`: block. `input.invalid, select.invalid`: coral border + ember tint.
- `.form-actions`: flex gap 8, margin-top 4.
- `.btn-primary`: Mist fill/Iron text, hairline Mist, action shadow; hover white; active translateY(1px).
- `.btn-ghost`: transparent, Ash, no border; hover white + wash-2.
- `.btn-danger`: ember-hush fill, #ffb3b3 text, rgba(255,99,99,.35) border; hover #5a2b2c.
- `.cert-row`: flex align center gap 10, padding 10px 0, border-top line-soft. `.cert-icon`: 32px circle, Obsidian, hairline, grid center, Mist.
- `.stat-label`: mono 9px uppercase Ash. `.stat-value`: 20px/500 white.
- `.settings-card`: Ink, hairline, radius 16, padding 20, grid gap 14.
- `.toast`: fixed bottom 24 left 50%, translate(-50%, 12px), opacity 0, pointer-events none, Ink, hairline, 12px, padding 10px 16px, radius 8, shadow-xl, transition; `.toast.show` opacity 1 translate(-50%,0).
- `.reduce-motion *` and `@media (prefers-reduced-motion: reduce)`: no animation/transition, smooth scroll off. No content hidden.

## Auth spec (auth.css)

- Body: canvas; a subtle blue radial at 50% 16% and a faint coral wash in one corner; content centered, min-height 100dvh, padding 24.
- `.auth-card`: max-width 460 (login) / 500 (register), width 100%, Ink, hairline, radius 16, padding 32, key shadow.
- `.brand`: flex center, margin-bottom 24. Brand lockup: `.brand-mark` 22px + `.brand-word` 18px, 8px gap (base.css) — the same lockup on every page.
- Titles 28px/400 white centered; sub 13px Ash centered margin-bottom 24.
- Fields, controls, eyes, errors, buttons, Google button, divider, switch line, toast and dialog follow the shared treatment above. Primary button full width, 44px.
- `.divider`: flex center gap 12, mono 9px uppercase Ash, margin 16px 0, hairline rules either side.
- `dialog`: Ink, hairline, radius 16, color white, padding 0, width min(92vw, 400px), shadow-xl; `::backdrop` rgba(0,0,0,.65). Panel dialogs (`data-glass="panel"`, e.g. `#resetDlg`) use the glass tint `rgba(7, 8, 10, .74)` from glass.css instead of solid Ink.
- `.dlg`: padding 24, grid gap 10. h3 18px/500. p 12px Ash.
- Keep `.eye-open`/`.eye-closed` inline display behavior from the JS.
- Responsive: <=480 padding 16, card padding 24 20.

## Page specs

### page-courses.css
- `.course-toolbar`: flex wrap gap 8, margin 16px 0.
- `.chips`: flex wrap gap 6. `.chip`: 12px/500 Ash, padding 6px 10px, radius 8, hairline, transparent; hover white + wash-2. `.chip.active`: Mist fill, Iron text, border Mist.
- `.course-grid`: grid repeat(auto-fill, minmax(280px, 1fr)), gap 16.
- `.course-card`: Ink, hairline, radius 16, key shadow, overflow hidden, flex column, transition border. Hover border wash-4.
- `.course-media`: 112px, grid center, position relative, border-bottom hairline, radial tint by variant: python/deep-space blue, c/obsidian, java/ember, dsa/graphite. `.media-glyph`: mono 24px/500 Mist, hairline, padding 8px 12px, radius 8, rgba(4,5,6,.6). `.media-code`: mono 10px Ash absolute bottom 8 right 10 opacity .6.
- `.course-body`: padding 16, flex column gap 10, flex 1. `.course-row`: flex justify-between align center gap 8.
- `.level-badge`: neutral badges; basic = Ash text, intermediate = white, advanced = Mist + hairline. `.course-hours`: mono 10px Ash flex gap 4.
- `.course-title` 15px/500 white 1.3. `.course-desc` 12px/1.5 Ash. `.course-meta` 11px Ash flex wrap gap 4 align center.
- `.course-foot`: flex align center gap 8 margin-top auto; `.price` 14px/600 white margin-right auto.
- `.my-grid`: 3 cols gap 16; `.my-card`: Ink hairline radius 16 padding 16 grid gap 10. `.my-head` flex gap 10; `.my-media` 40px radius 8 hairline; `.my-title` 13px/500 white; `.my-status` flex wrap gap 6 align center. `.my-meta` 11px Ash. `.my-foot` flex justify-between align center gap 8. `.my-active` 10px Ash.
- Responsive: course grid 1 col at 640; my-grid 1 col at 960, 3 at 1120? (3 cards across at desktop, 1 at 960).

### page-overview.css
- `.overview-greeting`: 20px/400 white.
- `.stat-grid`: 4 cols gap 12. `.stat-card`: Ink hairline radius 12 padding 16 grid gap 4. `.stat-trend` 11px Mist.
- `.resume-row`: flex align center gap 12, padding 12px 0, border-top line-soft. `.resume-media` 44px radius 8 hairline. `.resume-copy` flex 1 min-width 0; h3 13px/500 white; caption 11 Ash; progress width 100% max 220 margin-top 6.
- `.event-row`: flex justify-between align center gap 12, padding 12 0, border-top. h3 13/500, caption 11.
- `.lb-row`: grid 28px 26px 1fr auto, gap 10, align center, padding 8 0, border-top. `.lb-rank` mono 11 Ash. `.lb-name` 12 Ash. `.lb-pts` mono 11 Mist. `.me`: wash-2, radius 8, padding-inline 8, margin-inline -8, color white.
- Responsive: stat grid 2 cols at 1120, 1 at 640; lb hides nothing.

### page-competitions.css
- `.seg-tabs`: inline-flex gap 4 padding 4 hairline radius 8 wash-1. `.seg-tab`: 12/500 Ash padding 6 12 radius 6. `.active`: Mist/Iron.
- `.comp-search` flex 1.
- `.comp-grid`: 3 cols gap 16. `.comp-card`: Ink hairline key shadow radius 16 padding 16 grid gap 10.
- `.comp-top`: flex justify-between gap 8. `.comp-prize`: mono 11 Mist.
- `.comp-title` 15/500 white. `.comp-meta` 12 Ash. `.comp-time` 11 Ash; `.countdown` Mist mono.
- `.comp-tags`: flex gap 4. `.comp-foot`: flex justify-between align center border-top line-soft padding-top 10 gap 8.
- `.comp-done`: Ash badge.
- `.board-panel`: margin-top 0. `.board-table` width 100 border-collapse collapse 12px. th mono 10 uppercase Ash padding 8 10 border-bottom hairline text-align left. td padding 10 border-bottom line-soft Ash; first td mono Mist. tr:hover wash-1. `.board-note` margin-top 12.
- Responsive: comp grid 2 at 1120, 1 at 720; board hides 3rd column at 720.

### page-profile.css
- `.profile-head`: flex align center gap 16 padding 20 Ink hairline radius 16. `.profile-id` flex 1; h2 18/500; caption 11.
- `.badge-list`: flex wrap gap 4.
- `.profile-stats`: 5 cols gap 8. `.stat-mini`: wash-1 hairline radius 8 padding 10 grid gap 2; label mono 9 Ash; value 16/500 white.
- `.profile-grid`: 2 cols gap 16; 1 col at 960.
- Certificates reuse `.cert-row` from app-ui. Form fields reuse app-ui.
- Responsive: stats 2 cols at 720; head stacks at 640.

### page-settings.css
- `.settings-layout`: grid 200px 1fr gap 24; 1 col at 960.
- `.settings-nav`: sticky top 88, align-self start, grid gap 2, padding 6, hairline radius 8 wash-1. `.settings-nav-link`: 12/500 Ash padding 8 10 radius 6; hover white wash-2; active white wash-3.
- `.settings-panels`: grid gap 16.
- `.settings-row`: flex justify-between align center gap 16, padding 12 0, border-top line-soft. b 12 white; small 11 Ash block margin-top 2. Control max-width 260.
- `.toggle-row`: flex justify-between align center gap 16, padding 12 0, border-top, cursor pointer. `.toggle-copy` grid gap 2.
- `.switch` (checkbox): appearance none, 36x20, pill, Graphite, hairline, relative, cursor pointer, transition. `::after` 14px knob at 2px, Ash circle, transition transform. `:checked`: Mist background/border; knob canvas, translateX(16px). Focus ring.
- `.danger-zone`: border rgba(255,99,99,.25).
- Responsive: settings nav horizontal scroll at 960; settings row stacks at 640 (control full width).

## Responsive summary

Required checks: 1440, 1120, 960, 640, 420.
- No horizontal overflow anywhere.
- Shell collapses at 960.
- Topbar tools wrap at 720.
- Auth cards fit at 420 without clipping.
- Course/comp grids collapse.
- Tables stay usable (hide non-essential columns).
- Settings rows stack.

## Verification

- HTTP 200 for every page and every linked asset.
- Zero console errors.
- Every JS-queried ID still exists (compare before/after; HTML agents change no body IDs).
- All forms still submit to their original handlers; Supabase imports unchanged.
- No `monday-theme.css` / `dashboard-shell.css` / `tilted-card` references remain on these pages.
- Keyboard focus visible; contrast AA; reduced motion respected.