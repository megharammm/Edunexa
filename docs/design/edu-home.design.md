# EduNexa home page - design notes

> **Superseded 2026-12-10** by the Raycast-style rebuild. See `DESIGN.md` and
> `docs/design/raycast-home.design.md`. The notes below describe the previous
> monday-inspired page and are kept for history.

The home page (`/`) was replaced with an EduNexa-style landing page, modelled on the
provided reference image (`pages/edu-home.html`, self-contained HTML + CSS).

## Typography
- Family: **Plus Jakarta Sans** (variable woff2, `assets/fonts/plus-jakarta-sans.woff2`),
  fallback Inter / system-ui. Geometric sans, close match to the reference.
- H1: clamp(28px, 3.2vw, 42px), weight 800, line-height 1.14, letter-spacing -0.03em.
  Second line uses the brand gradient as clipped text.
- Section titles 22px/800; card titles 12.5px/800; body copy 14.5px/1.65; micro labels
  8-10px, letter-spacing 0.06-0.09em, uppercase for the eyebrow pill.

## Colour tokens
- Page backdrop: radial navy `#172a5e -> #0b1229 -> #070c1c`.
- Panel: #fff, radius 22px, shadow `0 40px 100px rgba(2,6,20,.5)`.
- Ink `#0f172a`, muted `#5b6478`, hairline `#e8ebf2`.
- Brand gradient: `linear-gradient(92deg,#2f6bff 0%,#4f7dff 45%,#34d399 100%)`
  (headline highlight, primary CTA, header "Get Started").
- Dark cards: arena `#0e1626` with inner tiles `#17233a` / border `#22314e`;
  CTA card gradient `#0b1c44 -> #16367d -> #1f4fa0`.

## Logo lockup
- Official lockup: object mark left, wordmark right (`logo-obj-black.svg` +
  `blacktext-transparentbg.svg`), with the gap derived from the logo height.
- The wordmark SVG carries transparent canvas around the glyphs; it is cropped
  with CSS (`clip-path` + negative margins), never by editing the SVG.
- The full lockup is always shown - the wordmark is never hidden at any width.

## Layout (measured at 1440 x 900)
- Centered frame: 1120 px wide at x=160, top margin 48.
- Header: logo lockup on the left, nav links and "Get Started" on the right; the
  "Learn Beyond Limits." tagline is gone. Hero 460 px (two columns, copy +
  illustration); tracks area 615 px (left: heading + 3 cards; right 352 px column:
  arena card 403 px + CTA card 123 px).
- Hero illustration is code-drawn: laptop with a dark code screen, floating language
  tiles (Py / Java / C++ / </>), badges (Rank #1, Problem Solver, 100% Verified
  Certificate), a trophy SVG, hex shapes and sparkles over a blue radial glow.
- Tracks: 3 equal cards, 12 px gap; media tile 96 px with a dark navy radial, level pill
  (BASIC blue / INTERMEDIATE violet / ADVANCED green), title, students + star, hairline,
  "View Syllabus ->".
- Arena: inner competition tiles with LIVE NOW (red) / REGISTRATION OPEN (green) pills,
  stats rows, and a two-column leaderboard with a trophy and divider.
- Community row/section: removed entirely - the team has not decided whether it
  returns.
- Footer: caption "Made for Indian College students, by college students".

## Responsive
- <=960 px: frame margin 16, nav links hidden, hero stacks with the illustration on top,
  tracks stack.
- <=720 px: logo lockup `--logo-h: 34px`.
- <=640 px: cards 2-up, laptop 250 px, code snippet hidden.
- <=480 px: logo lockup `--logo-h: 30px`.
- <=420 px: cards 1-up.
- <=380 px: logo lockup `--logo-h: 28px`.

## Verified
- 620 px: iw=620, scrollWidth=620 (no horizontal overflow), console errors 0,
  font loaded, 3 track cards, arena/CTA stacked, full logo lockup visible.
- 1440 px: iw=1440, scrollWidth=1440, frame 1120 centered, console errors 0,
  logo lockup at 40 px.
- No header tagline and no community section remain.
- All in-page anchors resolve; all other links hit routes served with HTTP 200.
