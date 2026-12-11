# Design

Visual authority for the whole EduNexa site: the public home page, the auth pages and the signed-in student app. It records the durable Raycast-style system, not a one-off mood. The home page established the world; auth and app are the same world in quieter, denser registers.

Two surface modes:

- **Persuade** - home, login, register. Spacious, one idea per section, one clear action.
- **Operate** - dashboard, overview, competitions, profile, settings. Compact cockpit: quiet chrome, dense data, the next task always visible.

## Visual World

**Midnight command center, coral punctuation.**

A near-black canvas (`#040506`) with barely-visible surface steps, hairline borders, inset "keyboard key" highlights, and quiet Inter typography. The product reads like a power tool: precise, spacious, and calm. One warm coral accent (`#ff6363`) carries brand identity and appears only in the logo, hero atmosphere, live indicators, destructive actions and warm accent tints. Everything else is achromatic. Depth comes from inset highlight stacks and atmospheric gradients, never from floating drop-shadow cards.

**Dark-only rule.** There is no light mode, no light section and no inverted card anywhere on the site. `color-scheme: dark` is set on the document, the page background is always `#040506`, and text is white or Ash on dark. Auth and app surfaces add atmosphere and hairline structure but never switch the canvas.

**Voice.** Direct, encouraging, student-to-student. Say what the product does and name the next step; no hype that cannot be proved. Never fabricate metrics, testimonials, prizes, ratings or student counts - hide a number rather than invent one.

**Brand.** EduNexa, "Learn Beyond Limits." Logo files are fixed: never recolor, reshape, stretch or crop the artwork. The app rail uses a lockup: the 22px white portal mark (`logo-obj-white.svg`) left of the 18px white-on-transparent wordmark (`whitetext-transparentbg.svg`). The same lockup appears on every page (home nav and footer, auth cards, learning dialog, app rails): 22px portal mark left of the 18px wordmark, 8px gap. Between 961px and 1120px the 220px rail keeps the lockup and hides the Student badge instead. Keep clear space around the lockup.

## Color

### Tokens

| Token | Value | Semantic role |
|---|---|---|
| `--color-void-black` | `#040506` | Page canvas, media wells, backdrop base |
| `--color-ink` | `#07080a` | Cards, panels, sidebar, auth card, popover |
| `--color-obsidian` | `#111214` | Recessed inputs, icon tiles, keycaps |
| `--color-graphite` | `#1b1c1e` | Badges, chips, progress track, avatar fill, switch off |
| `--color-smoke` | `#6a6b6c` | Decorative metadata only: separators, palette hints, footer pipes |
| `--color-ash` | `#9c9c9d` | Secondary text, labels, nav links, placeholders, table data |
| `--color-mist` | `#e6e6e6` | Primary action fill, progress bar, focus ring, active tab fill |
| `--color-iron` | `#454647` | Text and icons on Mist |
| `--color-slate` | `#2f3031` | Strong borders, scrollbar, keycap and mono-tag borders |
| `--color-pure-white` | `#ffffff` | Headings, primary text, hover text |
| `--color-coral-pulse` | `#ff6363` | Live dot/tag, destructive accents, hero atmosphere |
| `--color-ember-hush` | `#452324` | Warm tint behind live/destructive surfaces and the warm media variant |
| `--color-electric-sky` | `#63a1ff` | Hero atmosphere only |
| `--color-cobalt-edge` | `#143ca3` | Hero atmosphere only |
| `--color-deep-space` | `#02193b` | Hero atmosphere and the blue course-media wash |
| `--line` | `#363739` | Visible hairline on home, auth card, sidebar, panels |
| `--line-soft` | `rgba(255,255,255,.08)` | Internal dividers, app card borders, row separators |
| `--wash-1` | `rgba(255,255,255,.02)` | Resting tile or nav fill |
| `--wash-2` | `rgba(255,255,255,.04)` | Hover fill |
| `--wash-3` | `rgba(255,255,255,.06)` | Active or selected fill |
| `--wash-4` | `rgba(255,255,255,.10)` | Strong hover border |

### Semantic roles

- Surfaces step up, never sideways: canvas -> Ink -> Obsidian -> Graphite. A card inside a card uses a hairline, not a lighter fill.
- Text hierarchy: white primary; Ash secondary and every readable small label; Smoke only for decorative separators and non-essential metadata. Never set body copy or form labels in Smoke.
- Two border strengths only: `--line` for a visible edge, `--line-soft` for internal division. Do not introduce a third border color.
- Primary action is always Mist fill with an Iron label. It is the brightest thing in the view; there is only one per action group.
- Hero blues (`electric-sky`, `cobalt-edge`, `deep-space`) are atmosphere and media washes only. Never text, border, control fill or status color.
- Focus is Mist, never coral.

### Coral rules

- Coral is allowed on: the fixed logo asset, hero and palette atmosphere, the live dot and live tag, destructive action accents, and the warm arena corner.
- Ember is allowed only as a low-opacity background wash behind live or destructive content, the arena corner, and the warm course-media variant. It is never text, border or a filled control.
- Coral is never body text, a link, a nav active state, a primary button, a chart series or a general icon.
- Status is not color alone: a live state pairs coral with the word "Live" and a dot; a destructive action pairs the tint with a clear label.

## Typography

- `--font-inter`: Inter variable, fallback `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. The UI face for every page.
- `--font-geistmono`: Geist Mono variable, fallback `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`. Technical metadata only.
- Both fonts are self-hosted, preloaded and loaded with `font-display: swap`.

**Mono is reserved for real technical metadata:** keycaps and keyboard hints, live/status tags, countdowns, table headers, stat labels, prize and points figures, certificate IDs, version/platform lines. It is not a decorative "tech" costume.

### Scale

| Size | Weight | Use |
|---|---|---|
| 62px | 400 | Home hero at desktop (clamps down to 40px) |
| 36px | 400 | Home section headings |
| 32px | 400 | Auth card title (28px under 480px) |
| 27px | 400 | Home CTA heading |
| 24px | 400 | App page title (`.page-head h1`, `.heading-md`) |
| 23px | 400-500 | Home card titles, app stat values |
| 20px | 500 | Dialog title, profile name |
| 18px | 400-500 | Body, hero subcopy, section copy, app panel titles |
| 16px | 400-500 | Buttons, card body, course and competition card titles |
| 15px | 400-500 | App body, sidebar links, auth subcopy, exam options |
| 14px | 400-500 | App captions, table cells, field labels, nav links |
| 12px | 500 | Badges, mono tags, captions, stat captions |
| 11px | 400-500 | Mono micro: keycaps, palette labels, stat labels, Student badge |
| 10px | 500 | App status labels (mono, uppercase) |

Line-height 1.15 for headings, 1.5 for body, 1.6 for marketing paragraphs, 1.2 for controls. Letter-spacing: hero `+0.004em`; mono uppercase `+0.06em` to `+0.08em`; no negative tracking on the Raycast layer. Headline weight stays 400 at large sizes - size carries the emphasis. No gradient text.

## Spacing, Radii, Elevation

- 8px base grid: 8 / 16 / 24 / 32 / 40 / 48 / 56 / 64 / 72 / 80 / 96 / 120. Compact app UI may use 4 and 6 half-steps for control padding and label gaps; layout rhythm stays on the grid.
- Container: `min(1200px, 100% - 48px)`. Gutters: 24px desktop, 20px at 1120, 16px at 480.
- Section rhythm: 96-120px desktop, 80px at 960, 72px at 720.
- Radii: 4px keycap, mono tag and status; 6px badge and palette topic tag; 8px buttons, inputs, nav shell, user popover and toast; 12px stat tiles and media thumbs; 16px cards, panels, auth card and palette; 20px large panels (arena, CTA); 9999px pills (segmented container, progress, avatars, user button); 99999px icon circles.
- Elevation:
  - **Key shadow** (`--shadow-key`) for cards, palette, auth card and interactive course cards. It is an inset highlight stack, not a drop shadow.
  - **Action shadow** (`--shadow-action`) only under the light Mist button.
  - **Overlay shadow** for user menu, toast and dialog: a deep ambient shadow that separates the layer from the page. Never applied to content cards.
  - **Glow shadows** (`--shadow-glow-blue`, `--shadow-glow-coral`) only in atmosphere, behind content.
- No outer drop shadows on cards, panels or the sidebar.

## Iconography

- Inline SVG only, already present in the HTML. 1.6-1.8 stroke, round caps and joins, `currentColor`, no fills except the multicolor Google brand mark in auth.
- Sizes: 18px sidebar and topbar icons; 16px field and palette-search icons; 14-15px button and palette-row icons; 20px home track icons; 24px certificate icons.
- Icons inherit text color and never get their own palette. Coral is never an icon color.
- No emoji, no icon fonts, no CSS glyphs. Arrows are SVG or typography already in the markup.
- Decorative icons are `aria-hidden="true"`; an icon that carries meaning has an accessible name on its control.
- The logo is an image asset, not an icon: never inline it, recolor it or rebuild it in SVG.

## Components

### Glass nav (home)

Floating liquid-glass capsule: `max-width 1200`, 8px radius, 1px `rgba(255,255,255,.12)` rim, `rgba(4,5,6,.58)` tint over `blur(28px) saturate(160%)`, an inset top highlight and a pointer-tracked specular pool. Brand lockup left (22px portal mark + 18px wordmark), four ghost links centered, "Log in" ghost and "Get started" Mist solid right. Links 13/500 Ash, 8/12 padding, 8px radius.
**States:** hover white on `--wash-2`; current white on `--wash-3` with `aria-current`; scrolled header adds a canvas fade behind the bar; focus ring Mist. The specular follows fine pointers only; reduced motion keeps the static glass and no-backdrop browsers fall back to the flat canvas fill.
**Do:** keep each hover state inside its own control. **Don't:** let link hovers overlap the auth actions or share a pseudo-element.

### Sidebar

248px glass rail (Ink tint over 28px blur, right hairline plus an inner rim), sticky, full height, 16/12 padding, 24px gap. Brand row: 22px portal mark + 18px transparent wordmark lockup plus mono "Student" badge, 8/8/16 padding (Student badge hides between 961px and 1120px so the lockup stays inside the 220px rail). Nav is a 2px-gap stack. Link: 18px icon at .85 opacity, 13/500 Ash, 8/10 padding, 8px radius.
**States:** hover white on `--wash-2`; active white on `--wash-3` plus inset hairline and `aria-current`; focus ring. Foot pins to the bottom: logout link, then the Pro card (hairline, `--wash-1`, 20px mark, 12px title, 11px Ash subtitle). At 960 it becomes a horizontal scrolling nav above the content.
**Do:** keep exactly one active item. **Don't:** use coral for active, icon-only links, or a second sidebar.

### Topbar

Sticky, `z-index 40`, 16/24 padding, bottom hairline, `rgba(4,5,6,.55)` glass over `blur(28px) saturate(160%)` with a 1px top highlight. Page title 24/400 white; sub 12px Ash with Smoke dot separators. Right tools: global search (`min(340px, 30vw)`), 36px icon button, user menu. All controls are 36px.
**States:** search focus ring; icon-button hover `--wash-2` and white.
**Global search:** on Courses and Competitions the field drives that page's list filter. Everywhere else it opens a results panel below the field — Obsidian, hairline, 12px radius, overlay shadow. At rest it lists Jump to pages; while typing it groups matching Pages, Courses and Competitions. Rows are 8/10 with an 8px radius, 14/500 white title over a 12px Ash hint, active on `--wash-3`. Escape closes; Up/Down and Enter move through results.
**Do:** keep one page title. **Don't:** repeat it in the content or let the topbar wrap before 720.

### Glass panels

`[data-glass="panel"]`: `rgba(7,8,10,.74)` tint over `blur(32px) saturate(150%)` (20px under 720px via the general `[data-glass]` rule), heavier than chrome so form/exam text keeps contrast. Inset top highlight + inner rim + `0 30px 80px -40px rgba(0,0,0,.8)`, with the same pointer specular (`::before` radial 320px). Applied to login/register `.auth-card`, `#resetDlg` (login), `#competitionDialog`, admin `#courseContentDialog`, the toast, the user menu popover, and the global search results panel. The home palette mock uses the default chrome glass (heavier glow shows through). Deliberately not glass: the full-screen course learning dialog (solid void-black reading surface) and course/marketing/content cards - reading surfaces stay solid. Toast, search panel and user menu get blur + rim; the pointer specular does not bind to the JS-created search panel or the pointer-events-none toast.

### User menu

Button is a pill: 28px avatar, 12px name, 10px Ash email, 16px chevron, hairline, `--wash-1`, 4/8 padding. Popover: absolute right 0, top `calc(100% + 8px)`, min 180px, Ink, hairline, 8px radius, overlay shadow, 6px padding, 2px gap. Links 13px Ash, 8/10, 6px radius; hover white on `--wash-2`.
**States:** closed (`hidden`), open (`aria-expanded="true"`), focus within, keyboard navigable.
**Do:** respect `[hidden]`. **Don't:** render it open by default or trap focus in a non-modal popover.

### Buttons

Base: 8px radius, 1px transparent border, inline-flex center, 8px gap, 500 weight; transitions on color, background, border and transform at 140ms; active presses 1px. Sizes: sm 6/10 at 13px, md 8/12 at 14px, lg 10/16 at 14px. Auth primary is full width and 44-48px tall.

- **Solid / primary:** Mist fill, Mist border, Iron label, action shadow. Hover pure white; active returns to Mist.
- **Outline:** transparent, `#363739` or Smoke border, Ash label. Hover raises border and text to white; active `--wash-2`.
- **Ghost:** transparent, no border, Ash label. Hover white on `--wash-2`.
- **Danger:** ember fill, coral-tinted border, light label; hover deepens the ember. Only in the settings danger zone.

**States:** hover, active, focus-visible, disabled (45% opacity, no pointer), loading (spinner shown, label visually hidden but announced, `aria-busy`).
**Do:** use one solid primary per action group. **Don't:** use coral or gradient CTAs, pill buttons, or two primaries side by side.

### Text field

Field wrapper: grid, 4px gap. Label 12/500 Ash. Control 36px in the app, 44-48px in auth: Obsidian fill, Graphite border, 8px radius, 13px white, 0 10px padding; placeholder Ash; lead icon 16px Ash absolute left; eye button 32px square at right.
**States:** rest; hover border Slate; focus border Iron plus a 2px `rgba(230,230,230,.15)` ring; filled white; invalid coral border, ember tint and visible `.err` (11px coral, `role="alert"`); readonly/disabled Ash with no ring; autofill stays dark.
**Do:** keep the label and `aria-describedby`. **Don't:** use the placeholder as a label or coral as the focus color.

### Select

Native select in the same 36px control shell: Obsidian, Graphite border, 8px radius, white 13px, Ash placeholder option. Used for course filters, competition sort and privacy.
**States:** mirror the text field (hover, focus, invalid, disabled). **Do:** keep the native popup and dark color scheme. **Don't:** build a custom listbox for a filter.

### Checkbox

16px box, Graphite border, 4px radius, Mist accent when checked, 8px gap label, whole label clickable. Used by Remember me and Terms.
**States:** unchecked, checked, focus-visible, disabled. **Do:** keep the label clickable. **Don't:** use coral as the accent or shrink the box below 16px.

### Switch

Settings-only toggle. Track 36x20 pill, Graphite, hairline; knob 14px Ash at 2px; `:checked` track Mist with a canvas knob translated 16px; 200ms transition; hover border rises; focus ring; disabled.
**Do:** pair it with a label row and a short description. **Don't:** confuse it with the auth "switch" line (text with links) or use coral for "on".

### Tabs

Segmented filter (`.seg-tabs`): inline-flex, 4px gap, 4px padding, hairline, 8px radius, `--wash-1`. Tab 12/500 Ash, 6/12, 6px radius.
**States:** hover white on `--wash-2`; active Mist fill with Iron text; focus ring; `role="tablist"` and `aria-selected`. Settings navigation is a vertical nav of links, not tabs.
**Do:** keep one active segment. **Don't:** use tabs for page navigation or an underline for the active state.

### Chips

Topic filter chips: 12/500 Ash, 6/10, 8px radius, hairline, transparent.
**States:** hover white on `--wash-2`; active Mist fill, Iron text, Mist border; focus ring. Single-select in the current markup.
**Do:** use them to filter a collection. **Don't:** use chips as badges or navigation.

### Badges

Graphite fill, white 11/500, 6px radius, 4/8 padding, 1.2 line-height, nowrap. Level badges stay neutral: basic Ash text, intermediate white, advanced Mist with a hairline. Course tags and competition tags use the same badge.
**Do:** keep difficulty achromatic. **Don't:** hue-code levels, use coral, or make a badge a button.

### Status

Mono 9px uppercase, inline-flex, 5px gap, 3/6 padding, 4px radius, hairline, Ash.
**Variants:** `status-live` coral text, 12% coral background, 30% coral border, 5px dot; `status-done` Mist text on `--wash-2`; `status-done-soft` Ash on `--wash-1` with no border. Used for Live now, Registration open, In Progress and Active.
**Do:** keep it read-only. **Don't:** use a status as a CTA or rely on color without a word.

### Progress

4px track, pill, Graphite, overflow hidden. Bar Mist, full height, width driven by the page data, 0.5s width transition. The parent carries `role="progressbar"` plus `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and a label.
**Do:** use it for course completion. **Don't:** use coral, stripes or an indeterminate loop.

### Panels

Ink surface, hairline, 16px radius, 20px padding. Header row: space-between, center, 16px gap, 12px bottom margin; title 16/500 white; optional link 12px Mist that goes white on hover. Content rows are separated by `--line-soft` with 12px vertical padding. Used for Continue learning, Upcoming competitions, Leaderboard, Recent certificates and the competition board.
**Do:** keep one panel level. **Don't:** nest panels or repeat the page title inside one.

### Stat cards

Ink, hairline, 12px radius, 16px padding, 4px gap. Label mono 9px uppercase Ash; value 20/500 white; trend 11px Mist. Four across desktop, two at 1120, one at 640.
**Do:** show only real numbers. **Don't:** add icons or sparklines without data.

### Course cards

**Explore card:** Ink, hairline, 16px radius, key shadow, overflow hidden, column layout, border transition. Media 112px, centered, bottom hairline, radial tint per variant (deep blue, obsidian, warm ember, graphite) with a mono glyph in an 8/12 bordered chip and a decorative `</>` 10px Ash at low opacity. Body 16px padding, 10px gap: row with level badge and mono hours; title 15/500 white; description 12/1.5 Ash; meta 11px Ash with dot separators; foot with price 14/600 white pushed left and small actions.
**States:** hover raises the border to `--wash-4`; focus-within shows the ring; buttons keep their own hover and focus.
**My-course card:** Ink, hairline, 16px radius, 16px padding, 10px gap; 40px media thumb, title 13/500, status row, progress, meta 11px, foot with Continue plus a last-active caption.
**Do:** keep the media tint subtle behind the glyph. **Don't:** invent ratings or review counts; keep the existing demo fixtures only.

### Competition cards

Ink, hairline, key shadow, 16px radius, 16px padding, 10px gap. Top row: status plus mono prize in Mist. Title 15/500. Meta 12px Ash. Time 11px Ash with the countdown in Mist mono. Tags row of badges. Foot: top hairline, 10px padding-top, caption left, small action right (primary Join/Register, outline View results). Completed cards use the `comp-done` Ash badge and an outline action.
**Do:** keep the prize and status on one line. **Don't:** add a whole-card hover lift (the card contains buttons) or prize pools that do not exist in data.

### Tables

Board table: 100% width, collapse, 12px. Header mono 10px uppercase Ash, 8/10 padding, bottom hairline, left aligned. Cells 10px padding, bottom `--line-soft`, Ash; first cell mono Mist. Row hover `--wash-1`. Panel note 12px caption under the table.
**Do:** keep the rank and student columns at every width. **Don't:** zebra-stripe, add vertical rules, or introduce a second table style.

### Avatars

Circle, Graphite fill, hairline, white initials, 600 weight, nowrap. Sizes: 28px default in the topbar, 24px small in dense rows, 64px XL on the profile head. Initials come from the real name. `aria-hidden` when the name is adjacent; otherwise give it a label.
**Do:** use initials. **Don't:** use stock faces, coral or a square avatar.

### Toast

Fixed bottom 24px, centered, `translate(-50%, 12px)`, opacity 0, pointer-events none; Ink, hairline, 8px radius, 12px text, 10/16 padding, overlay shadow, `max-width: min(90vw, 420px)`, 200ms transition. `.show` sets opacity 1 and `translate(-50%, 0)`. One at a time, announced by `role="status" aria-live="polite"`.
**Do:** use it for transient confirmation. **Don't:** use it for validation that belongs inline, or give it a coral background.

### Dialog

Native `<dialog>`: Ink, hairline, 16px radius, white, 0 padding, `width: min(92vw, 400px)`, overlay shadow. `::backdrop` is black at 65%. Panel variant `[data-glass="panel"]` (see Glass panels) applies to `#resetDlg`, `#competitionDialog`, and admin `#courseContentDialog`; `dialog[data-glass="panel"]` wins over later page stylesheets (`page-competitions.css`/`page-admin.css` load after `glass.css`). Inner `.dlg`: 24px padding, 10px gap; h3 18/500; p 12px Ash; actions right aligned with 8-10px gap, ghost Cancel plus primary Send. Focus moves in on open and returns to the trigger on close.
**Do:** keep the native modal behavior. **Don't:** animate a bounce or hide the backdrop.

### Empty state

Dashed hairline box, 24px padding, 8px radius, centered Ash 12px. Used when a filter yields nothing; it may contain one link or button.
**Do:** keep it quiet. **Don't:** use it for errors (use `.err` or the toast) or loading.

### Auth card

Centered in a full-height page with a subtle blue radial at 50% 16% and one faint coral corner wash. Card max 460px (login) or 500px (register), Ink, hairline, 16px radius, 32px padding, key shadow; panel glass (`[data-glass="panel"]`, see Glass panels) — `.auth-card[data-glass="panel"]` is the only native (in-flow) panel needing `position:relative`. Brand centered (22px portal mark + 18px wordmark lockup), 24px bottom margin. Title 28/400 white centered; sub 13px Ash centered, 24px bottom. Fields stacked (register uses two-column field rows that collapse at 560). Primary full width, 44-48px. Divider: hairline rules either side of mono 9px uppercase Ash. Google button is an outline action with the brand mark. Bottom line 13px Ash with a Mist link. Toast and dialog live outside the card. At 480 the page padding is 16 and the card 24/20.
**Do:** keep one primary path plus Google. **Don't:** put the card on a light background or add a second competing CTA.

### Command palette mock

A product window, not a control: Ink, hairline, 16px radius, key shadow, max 720px, over a soft blue and coral glow. Search row: 16px search icon Ash, 14px placeholder Ash, two keycaps. Body 8px padding: mono 10px uppercase Ash labels; rows 8px padding, 8px radius, 10px gap; active row `--wash-3` plus `--wash-4` border; 28px icon tile (Obsidian, hairline, 8px radius, Mist icon); copy flex 1 with 13/500 white title and 11px Ash subtitle; trail keycap or mono tag. Footer: top hairline, 8/16 padding, mono 10px uppercase Smoke hints with keycaps. The whole block is `aria-hidden="true"`.
**Do:** make it look like a real product moment. **Don't:** make it an input, add hover interactivity or use it as page search.

## Do / Don't

**Do**

- Use `#040506` as the only page background.
- Reserve coral for the logo, hero atmosphere, live indicator, destructive accents and warm tint.
- Use the key shadow stack on elevated cards.
- Keep 8px-grid spacing and generous section rhythm (96-120px) on the home page.
- Let one strong typographic statement lead each section.
- Put the next action in the first viewport of every page.
- Keep the app compact but readable: 13px body, 36px controls, Ash for small text.

**Don't**

- Don't use chromatic CTA buttons; the CTA is neutral Mist.
- Don't add outer drop shadows to cards.
- Don't use coral for body text, links or general icons.
- Don't introduce light sections, alternating bands or a light mode.
- Don't mix multiple accent hues in one surface.
- Don't put an eyebrow or kicker above a heading.
- Don't use monospace for decoration.
- Don't ship placeholder metrics.
- Don't use pill-shaped buttons or hover lifts on cards.
- Don't duplicate a selector's styles across layers; shared components live once.

## Page map

| Route | Page | Mode | Layout | Key components |
|---|---|---|---|---|
| `/` | Home | Persuade | Glass nav, hero with palette mock, tracks, arena, CTA band, footer | Nav, hero, palette, track cards, arena panel, CTA, footer |
| `/login` | Login | Persuade | Centered 460px auth card on atmospheric canvas | Auth card, fields, remember/forgot row, primary, Google, divider, toast, reset dialog |
| `/register` | Register | Persuade | Centered 500px auth card with two-column field rows | Auth card, field rows, terms, primary, Google, divider, toast |
| `/dashboard` | Courses | Operate | App shell, course toolbar and grid, My Courses | Sidebar, topbar, chips, course cards, my-course cards, course content dialog, empty state |
| `/overview` | Dashboard overview | Operate | App shell, greeting, stat grid, four panels | Stat cards, resume rows, event rows, leaderboard rows, certificate rows |
| `/competitions` | Competitions | Operate | App shell, segmented tabs, search/sort, competition grid, board | Seg tabs, comp cards, countdowns, exam dialog, table, empty state |
| `/profile` | Profile | Operate | App shell, profile head, stat minis, two-column grid | Avatar XL, badges, form fields, certificate rows |
| `/settings` | Settings | Operate | App shell, settings nav, stacked panels | Settings rows, switches, select, danger zone |
| `/admin/courses` | Course administration | Operate | App shell with Admin badge, catalog panel, editor dialog | Admin course cards, status pills, price approval, publish toggle, module/lesson editor |

### Learning platform extensions

- **Course content dialog:** overlay dialog with a titled head and outline close action; module blocks hold lesson rows, and the lesson view keeps long content in a pre-wrap text block with a primary completion action.
- **Competition exam dialog:** question heading, radio option rows that turn Mist when selected, Previous / Next / Submit controls, a numbered question nav (active Mist, answered Ash) and a result panel.
- **Admin course management:** the student shell with an Admin badge. Course cards carry status pills, a fact strip and price-approval controls; modules and lessons edit inside a wide dialog with a mono textarea and a preview block.

## Motion

One authored system, not scattered effects:

- Durations: 140ms hover and focus, 200ms base, 500ms progress, 700ms reveal.
- Easing: `cubic-bezier(.16, 1, .3, 1)` for entrances; linear only for the loading spinner.
- **Home:** hero copy rises 12-16px and fades in on load, staggered 60-80ms. Sections reveal once on scroll via IntersectionObserver, 16px rise, 700ms. The ambient hero glow breathes slowly (18-24s), barely perceptible. Hover transitions are 140-180ms on color, border and background only.
- **Auth and app:** no page-load choreography. Only state feedback: hover and focus 140-200ms, toast 200ms, progress 500ms, switch knob 200ms, user menu 140ms. The spinner is the only loop and only while loading.
- Nothing tilts, magnets, sparks, parallaxes or loops. The only pointer-driven light is the glass specular on the chrome and panel surfaces. The old tilted-card motion is retired.
- **Glass chrome and panels:** the specular pool follows a fine pointer with a 260ms fade; it is the only light that moves. Touch and reduced motion keep the static glass, and nothing animates on its own.
- **Reduced motion:** `prefers-reduced-motion: reduce` removes all animations, transitions and smooth scrolling, resets transforms, opacity and filters, shows revealed content immediately and stops the spinner. No content is hidden.

## Responsive

Desktop is the reference composition; smaller widths are the same system compressed, not a different design. Breakpoints: 1120, 960, 840 (home nav only), 720, 640, 480, 420. Type scales with `clamp()`, never below a 34px hero on small phones.

| Width | Home | Auth | App shell and pages |
|---|---|---|---|
| 1440+ | Full composition, 1200px container | Centered card | 248px sidebar, content max 1200 |
| <=1120 | Gutter 20, arena gap 32, palette full width | Card unchanged | Sidebar 220, content padding 20, stat grid 2, comp grid 2 |
| <=960 | Arena one column, section padding 80 | Card unchanged | Shell one column: static sidebar, horizontal nav, side foot hidden, topbar static; profile grid 1, my-grid 1, settings layout 1 |
| <=840 | Nav links hidden, hero top 72 | Card unchanged | - |
| <=720 | Track grid 1, section head stacks, CTA stacks | - | Topbar wraps, global search flex 1, user meta hidden, comp grid 1, board hides non-essential columns, profile stats 2 |
| <=640 | Palette trail hidden, h2 28, tighter padding | Field rows stack at 560, card padding shrinks | Stat grid 1, course grid 1, settings rows stack |
| <=480 | Container `100% - 32px`, nav 6/12, logo 24, tighter meta | Page padding 16, card 24/20 | Content padding 16, side link 12 |
| <=420 | Hero 34, actions full width, fewer palette hints, footer meta stacks | Card fits without clipping | No overflow; dense controls keep 8px gaps |

Every layout is checked at 1440, 1120, 960, 640 and 420 with no horizontal overflow.

## Accessibility

- WCAG AA contrast: white and Ash on dark pass; Smoke is decorative only. Coral on near-black passes for the live tag.
- Landmarks: header, nav, main, footer; one `h1` per page; headings in order; no skipped levels. The home page starts with a skip link; every page keeps a logical first focus target.
- Keyboard: every link, button, input, select, checkbox and switch is operable in visual order; no keyboard traps; the dialog traps natively and returns focus.
- Focus: `:focus-visible` only, 2px Mist ring with a 2-3px offset, visible around Mist buttons because it sits on the dark page.
- Semantics: `aria-current` on the active nav item, `aria-selected` on tabs, `aria-expanded` and `aria-controls` on the user menu, `aria-live` toast, `role="alert"` errors, `aria-invalid` plus `aria-describedby` on fields, `role="progressbar"` with values, labeled dialog.
- Forms: visible labels, no placeholder-only fields, inline errors programmatically associated, no color-only error (text plus border).
- Decorative art: glows, mockups and SVG icons are `aria-hidden`; meaningful images have alt text.
- Motion: reduced motion honored; nothing flashes more than three times per second.
- Zoom and reflow: usable at 200% zoom and 320 CSS px; no fixed height clips text.
- Touch: home and auth actions are at least 44px tall; app controls are 36px on desktop with spacing preserved on touch.

## Implementation map

| Layer | Files | Contents |
|---|---|---|
| Tokens | `frontend/static/assets/raycast/tokens.css` | Color, type, space, radius, elevation, motion and layout custom properties |
| Shared base | `base.css` | Fonts, reset, document defaults, focus, buttons, badges, keycaps, live tag, mono tag, brand lockup |
| Home | `nav.css`, `hero.css`, `palette.css`, `tracks.css`, `arena.css`, `closing.css`, `motion.css`, `motion.js`, `responsive.css` | Nav, hero atmosphere, palette mock, track cards, arena panel, CTA and footer, reveals, home breakpoints |
| Auth | `auth.css` | Login and register layout, auth card, fields, Google action, divider, toast, reset dialog |
| App shell | `app-shell.css` | Sidebar, brand, student badge, nav links, Pro card, topbar, page head, search, icon button, user menu, avatars, shell breakpoints |
| Glass chrome | `glass.css`, `glass.js` | Liquid-glass tint, rim light and pointer specular for the home nav capsule, app topbar, sidebar rail, auth card and dialogs (`[data-glass="panel"]`); reduced-motion and no-backdrop fallbacks |
| App UI | `app-ui.css` | Panels, headings, badges, status, progress, empty text, fields, errors, buttons, certificate rows, stat labels, settings cards, toast, reduced motion |
| Courses | `page-courses.css` | Explore section, chips, course grid and cards, My Courses, course content dialog, module list, lesson rows |
| Overview | `page-overview.css` | Greeting, stat grid, resume rows, event rows, leaderboard rows |
| Competitions | `page-competitions.css` | Segmented tabs, search row, competition grid and cards, exam dialog, option rows, question nav, result, leaderboard table |
| Profile | `page-profile.css` | Profile head, identity, badge list, stat minis, two-column grid |
| Settings | `page-settings.css` | Settings nav, rows, toggle rows, switches, hints, danger zone |
| Admin | `page-admin.css` | Admin catalog panel, course cards, status pills, price approval, publish toggle, module/lesson editor dialog |

Every page loads `tokens.css` and `base.css` first, then its layer files. The legacy `monday-theme.css`, `dashboard-shell.css`, `dashboard-*.css` and `tilted-card.*` are retired from these pages.
