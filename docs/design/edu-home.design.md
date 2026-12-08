# EduNexa home page - design notes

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
  (headline highlight, primary CTA, header "Get Started", logo stroke).
- Dark cards: arena `#0e1626` with inner tiles `#17233a` / border `#22314e`;
  CTA card gradient `#0b1c44 -> #16367d -> #1f4fa0`.

## Layout (measured at 1440 x 900)
- Centered frame: 1120 px wide at x=160, top margin 48, total document 1408 px.
- Header 74 px; hero 460 px (two columns, copy + illustration); tracks area 615 px
  (left: heading + 3 cards; right 352 px column: arena card 403 px + CTA card 123 px);
  community row full width.
- Hero illustration is code-drawn: laptop with a dark code screen, floating language
  tiles (Py / Java / C++ / </>), badges (Rank #1, Problem Solver, 100% Verified
  Certificate), a trophy SVG, hex shapes and sparkles over a blue radial glow.
- Tracks: 3 equal cards, 12 px gap; media tile 96 px with a dark navy radial, level pill
  (BASIC blue / INTERMEDIATE violet / ADVANCED green), title, students + star, hairline,
  "View Syllabus ->".
- Arena: inner competition tiles with LIVE NOW (red) / REGISTRATION OPEN (green) pills,
  stats rows, and a two-column leaderboard with a trophy and divider.
- Community: two-column (210 px heading + chip cards).

## Responsive
- <=960 px: frame margin 16, nav links hidden, hero stacks with the illustration on top,
  tracks stack, community stacks.
- <=640 px: cards 2-up, laptop 250 px, code snippet hidden, brand tagline hidden.
- <=420 px: cards 1-up.

## Verified
- 620 px: iw=620, scrollWidth=620 (no horizontal overflow), console errors 0,
  font loaded, 3 track cards, arena/CTA/community stacked.
- 1440 px: iw=1440, scrollWidth=1440, frame 1120 centered, console errors 0.
- All in-page anchors resolve; all other links hit routes served with HTTP 200.
