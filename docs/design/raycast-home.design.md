# Raycast home rebuild - build spec

Shared contract for every subagent. Read `PRODUCT.md`, `DESIGN.md`, `docs/design/raycast-home.design.md` (this file) and `frontend/static/pages/edu-home.html` before writing.

## Deliverable

Replace the EduNexa public home page (`frontend/static/pages/edu-home.html`) with a Raycast-style dark landing page. UI/UX only. No backend, auth, Supabase or database changes. The old monday.com assets stay on disk for the other pages; the home page stops referencing them.

## File ownership (never edit another file)

| # | File | Owner scope |
|---|---|---|
| 1 | `frontend/static/assets/raycast/tokens.css` | `:root` custom properties only |
| 2 | `frontend/static/assets/raycast/base.css` | fonts, reset, shared components, typography |
| 3 | `frontend/static/assets/raycast/nav.css` | header + nav |
| 4 | `frontend/static/assets/raycast/hero.css` | hero layout, headline, actions, atmosphere |
| 5 | `frontend/static/assets/raycast/palette.css` | command-palette mockup |
| 6 | `frontend/static/assets/raycast/tracks.css` | courses section |
| 7 | `frontend/static/assets/raycast/arena.css` | competitions section |
| 8 | `frontend/static/assets/raycast/closing.css` | CTA band + footer |
| 9 | `frontend/static/assets/raycast/motion.css` | reveals, ambient motion, reduced motion |
| 10 | `frontend/static/assets/raycast/motion.js` | reveal observer + nav scroll state |
| 11 | `frontend/static/assets/raycast/responsive.css` | every media query (runs after 1-10) |

The HTML file is owned by the lead. Do not edit it. If markup is missing something your file needs, report it; do not patch the HTML.

## Hard rules

- Plain CSS only (no Sass, no nesting, no frameworks). The page is served as static files.
- Use only values from `tokens.css`. If a needed value is missing, add it to your report - do not invent a new color.
- No `@media` rules outside `responsive.css`, except `prefers-reduced-motion` and `scripting: none` in `motion.css`.
- No JavaScript except `motion.js`. No external libraries, fonts or images.
- Use the class names exactly as they appear in `edu-home.html`.
- Every icon is inline SVG already in the HTML; CSS must not add glyph icons or emoji.
- Keep selectors scoped and flat (max 2 levels). No `!important` except in the reduced-motion reset.
- The page background is always `#040506`. No light sections.
- Do not put design contracts, TODOs or agent notes in the HTML or any browser-delivered file.

## Design reference (condensed)

- Canvas `#040506`; card `#07080a`; recessed `#111214`; badge `#1b1c1e`; hairline `#363739`.
- Text: white headings, `#9c9c9d` secondary, `#6a6b6c` only for decorative metadata (contrast is too low for body copy).
- One accent: coral `#ff6363`, only in the logo/hero atmosphere/live dot/warm tints. Never CTA fill, body text or general icon color.
- Primary action is neutral: `#e6e6e6` fill with `#454647` text.
- Card elevation is the key stack: `inset 0 1px 0 rgba(255,255,255,.05), 0 0 0 1px rgba(255,255,255,.25), inset 0 -1px 0 rgba(0,0,0,.2)`. No outer drop shadows on cards.
- Radii: 8px controls/badges, 16px cards, 20px large panels, 9999px pills, 99999px icon circles.
- 8px spacing grid. Section rhythm 96-120px desktop.
- Inter for UI; Geist Mono only for keycaps, status tags and technical metadata.
- No eyebrow/kicker label above any heading.
- Headline weight is 400 at large sizes; size carries the emphasis.

## Page structure

1. Glass floating nav: logo left, four ghost links centered, "Log in" ghost + "Get started" solid right.
2. Hero: centered headline, subcopy, two actions, a three-item mono capability line, then a command-palette mockup floating over the atmospheric glow.
3. Courses: heading + copy + "Browse all courses" link, then three key-shadow track cards.
4. Arena: one wide panel, copy and action left, three feature rows right.
5. CTA band: heading + copy + "Join EduNexa".
6. Footer: logo, four links, mono meta separated by pipes.

## Section specs

### Nav (`nav.css`)
- `.site-head`: sticky, top 0, z-index 50, padding-block 16px, background transparent. `[data-scrolled]` adds a subtle canvas fade/blur behind the bar.
- `.nav-shell`: max-width 1200px, margin auto, flex, align center, gap 24px, padding 8px 8px 8px 16px, border 1px solid `#363739`, radius 8px, `background: rgba(4,5,6,.55)`, `backdrop-filter: blur(48px) saturate(140%)` (+ -webkit).
- `.brand`: brand lockup flex row, 8px gap; `.brand-mark` height 22px + `.brand-word` height 18px (base.css). Do not crop or recolor.
- `.nav-links`: flex, gap 2px, margin-inline auto (or absolutely centered - keep it simple and stable).
- `.nav-link`: 13px/500 Inter, color `#9c9c9d`, padding 8px 12px, radius 8px, `transition: color/background 140ms`. Hover: white, `rgba(255,255,255,.04)`. `.is-active`: white, `rgba(255,255,255,.06)`.
- `.nav-actions`: flex, align center, gap 8px. `.login-link`: 13px/500, padding 8px 12px, radius 8px, color `#9c9c9d`. Hover: white + wash. It must never overlap or share a pseudo-element with the Get started button.
- The solid nav button uses the shared `.btn .btn-solid .btn-sm`.

### Hero (`hero.css`)
- `.hero`: position relative, overflow hidden (clip, not visible), padding-top 96px, padding-bottom 40px.
- `.hero-atmosphere`: absolute inset, pointer-events none, z-index 0. `.hero-glow-blue`: large radial ellipse at 50% 24%, `rgba(4,63,150,.55)` -> transparent 62%. `.hero-glow-coral`: rotated blurred bar, coral at .28 opacity, blur 60px, top-right, masked so it never touches text. Keep both subtle enough that white text stays AA.
- `.hero-inner`: position relative, z-index 1, text-align center, max-width 900px.
- `.hero-title`: `clamp(38px, 5.2vw, 56px)`, Inter 400, line-height 1.08, letter-spacing .004em, white, `text-wrap: balance`, margin-bottom 24px.
- `.hero-sub`: 16px/1.6, `#9c9c9d`, max-width 560px, margin 0 auto 32px.
- `.hero-actions`: flex, center, gap 8px, wrap.
- `.hero-meta`: flex, center, gap 12px, margin-top 32px, mono 11px uppercase, letter-spacing .08em, color `#6a6b6c`. `.meta-dot`: 3px circle `#2f3031`.

### Palette (`palette.css`)
- `.palette-wrap`: position relative, max-width 720px, margin 64px auto 0.
- `.palette-glow`: absolute, blurred blue/coral wash behind the card, z-index 0.
- `.palette`: position relative, z-index 1, text-align left, background `#07080a`, border 1px solid `#363739`, radius 16px, key shadow, overflow hidden.
- `.palette-search`: flex align center gap 10px, padding 12px 16px, border-bottom 1px `#1b1c1e`. Search icon 16px `#9c9c9d`. `.palette-placeholder`: 14px `#9c9c9d`, flex 1. `.keycap`s at the end.
- `.palette-body`: padding 8px.
- `.palette-label`: mono 10px uppercase, letter-spacing .08em, color `#6a6b6c`, padding 10px 8px 6px.
- `.palette-row`: flex, align center, gap 10px, padding 8px, radius 8px, border 1px solid transparent.
- `.palette-row.is-active`: background `rgba(255,255,255,.06)`, border-color `rgba(255,255,255,.08)`.
- `.palette-icon`: 28px square, radius 8px, background `#111214`, border 1px solid `#1b1c1e`, display grid, place-items center, color `#e6e6e6`, svg 14px.
- `.palette-copy`: flex 1, min-width 0, display grid, gap 2px. `strong`: 13px/500 white, truncate. `small`: 11px `#6a6b6c` (decorative preview text) - or `#9c9c9d` for readability.
- `.palette-trail`: margin-left auto.
- `.palette-foot`: flex, gap 16px, padding 8px 16px, border-top 1px solid `#1b1c1e`, mono 10px uppercase, color `#6a6b6c`.
- The whole block is `aria-hidden` in HTML; it is a visual product preview, not a real control.

### Tracks (`tracks.css`)
- `.track-section`: border-top 1px solid `rgba(255,255,255,.08)`.
- `.section-head`: flex, align end, justify-between, gap 32px, margin-bottom 40px.
- `.section-head-copy h2`: 32px/1.15 Inter 400, white, margin-bottom 12px, text-wrap balance.
- `.section-head-copy p`: 16px/1.6 `#9c9c9d`, max-width 560px.
- `.head-link`: 13px/500 `#e6e6e6`, inline-flex gap 8px, border-bottom 1px solid transparent. Hover: border-color white.
- `.track-grid`: grid, 3 equal columns, gap 16px.
- `.track-card`: flex column, gap 16px, padding 24px, radius 16px, background `rgba(255,255,255,.02)`, key shadow, transition border/background 160ms. Hover: background `rgba(255,255,255,.04)`.
- `.track-top`: flex, align center, justify-between.
- `.track-icon`: 44px circle, background `#111214`, border 1px solid `#1b1c1e`, display grid, center, color `#e6e6e6`, svg 20px.
- `.track-card h3`: 20px/1.25 Inter 500 white.
- `.track-card p`: 14px/1.65 `#9c9c9d`.
- `.track-topics`: flex wrap, gap 6px. `li`: mono 10px uppercase, padding 4px 8px, radius 6px, background `#111214`, border 1px solid `#1b1c1e`, color `#9c9c9d`.
- `.card-link`: margin-top auto, 13px/500 white, inline-flex, gap 8px, padding-top 8px. Hover: gap grows to 12px (transition), or underline. Keep subtle.

### Arena (`arena.css`)
- `.arena-shell`: grid `1.05fr .95fr`, gap 48px, align center, padding 40px, radius 20px, background `#07080a`, border 1px solid `#363739`, key shadow, position relative, overflow hidden. Add a very soft warm coral tint at one corner (radial gradient `rgba(69,35,36,.5)` -> transparent) that stays behind content.
- `.arena-copy h2`: 32px/1.15 Inter 400 white, margin-bottom 12px.
- `.arena-copy p`: 16px/1.6 `#9c9c9d`, max-width 440px, margin-bottom 24px.
- `.arena-list`: display grid, gap 8px.
- `.arena-item`: flex, align center, gap 12px, padding 12px, radius 8px, border 1px solid `rgba(255,255,255,.08)`, background `rgba(255,255,255,.02)`.
- `.arena-item-icon`: 32px circle, `#111214`, border, grid center, svg 15px.
- `.arena-item-copy`: flex 1, min-width 0. `strong`: 13px/500 white. `p`: 12px/1.5 `#9c9c9d`.
- `.live-tag`: mono 10px uppercase, letter-spacing .06em, color `#ff6363`, flex align center gap 6px, white-space nowrap. `.live-dot`: 6px circle coral.
- `.mono-tag`: mono 10px uppercase, color `#9c9c9d`, border 1px solid `#2f3031`, padding 3px 6px, radius 4px.

### Closing (`closing.css`)
- `.cta-section`: padding-bottom 96px.
- `.cta-panel`: flex, align center, justify-between, gap 32px, padding 32px 40px, radius 20px, background `#07080a`, border 1px solid `#363739`, key shadow, position relative, overflow hidden. Add a coral-tinted radial glow at the right edge (subtle, behind content).
- `.cta-copy h2`: 24px/1.2 Inter 400 white, margin-bottom 8px.
- `.cta-copy p`: 14px/1.6 `#9c9c9d`.
- `.site-foot`: border-top 1px solid `rgba(255,255,255,.08)`, padding 40px 0 32px.
- `.foot-top`: flex, align center, justify-between, gap 24px, margin-bottom 32px.
- `.foot-links`: flex, gap 24px. `a`: 13px `#9c9c9d`; hover white.
- `.foot-meta`: flex, wrap, align center, gap 12px, mono 11px, color `#6a6b6c`. `.pipe`: color `#2f3031`.
- `.brand-foot`: same brand lockup (mark 22px + wordmark 18px).

### Motion (`motion.css` + `motion.js`)
- `[data-reveal]`: opacity 0, translateY(16px), transition opacity/transform 700ms `--ease-out`, delay `calc(var(--reveal-index, 0) * 70ms)`. `[data-reveal-delay="1"]` -> 1, `"2"` -> 2, `"3"` -> 3. `.is-visible`: opacity 1, transform none.
- Hero load: `.hero-title`, `.hero-sub`, `.hero-actions`, `.hero-meta`, `.palette-wrap` animate `rise-in 800ms` with 0/60/120/180/240ms delays. Palette rows stagger 40ms via `:nth-child`.
- Ambient: `.hero-glow-blue` and `.hero-glow-coral` breathe on an 18-24s alternate loop (opacity/scale only, small).
- `@media (scripting: none)`: reveal everything.
- `@media (prefers-reduced-motion: reduce)`: kill all animations/transitions with `!important`, reset transform/opacity/filter, and hide no content.
- `motion.js`: IIFE, strict mode. Add `is-visible` to `[data-reveal]` via IntersectionObserver (threshold .15, rootMargin `0px 0px -40px`), unobserve after reveal. If reduced motion or no IO, reveal all. Nav scroll state: toggle `data-scrolled` on `[data-site-head]` at scrollY > 8 using a passive listener + rAF. No globals.

### Responsive (`responsive.css`)
Media queries only. Suggested breakpoints and required outcomes:
- `max-width: 1120px`: container gutter 20px; arena gap 32px; palette max-width 100%; hero title slightly smaller if needed.
- `max-width: 960px`: arena-shell 1 column; arena copy p max-width none; section padding 80px; cta panel padding 32px.
- `max-width: 840px`: `.nav-links` display none; nav-shell gap 12px; hero padding-top 72px; hero title 48px if not already clamped.
- `max-width: 720px`: track-grid 1 column; section-head stack (align start); foot-top stack; cta-panel stack (align start); hero-actions stack full-width? Keep wrap; section padding 72px.
- `max-width: 640px`: hero title clamp handles it; palette label/padding tighter; hide `.palette-trail`; palette foot gap 12; h2 28px; cta panel 24px padding.
- `max-width: 480px`: container width calc(100% - 32px); nav-shell padding 6px 6px 6px 12px; login-link font 12px padding 6px 8px; btn-sm padding 7px 10px; hero-meta gap 8px letter-spacing .06em; track-card 20px padding.
- `max-width: 420px`: hero title 34px; hero actions width 100% and each button justify center / flex 1; palette search padding 10px 12px; hide second and third `.palette-foot > span`; foot-meta stack with pipes hidden; arena-shell 20px padding; arena-item align start; cta panel 20px.
- No horizontal scroll at 1440/1120/960/640/420.

## Definition of done

- Every linked CSS file exists and loads with HTTP 200; no console errors; no 404s.
- The page renders the full content at all five widths with no overflow.
- All old motion scripts are gone from the home page.
- `prefers-reduced-motion` shows the fully static page.
- Keyboard focus is visible on every link/button.
- No fabricated stats, prizes, ratings or student counts.
- No backend/auth/Supabase files changed.