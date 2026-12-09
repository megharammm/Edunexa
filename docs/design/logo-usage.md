# Logo usage

Runtime logo assets live in `frontend/static/assets/logos/` and are served as-is.
Every file is a verbatim copy of the SVG in `Logo/` (same name, no optimization, no
re-export). The letterform design source lives in `docs/design/logo/` and is **not**
for runtime use.

## Inventory

| File | viewBox (native size) | Colors | Best background |
| --- | --- | --- | --- |
| `blacktext-transparentbg.svg` | `0 0 1200 400` (1200×400) | Black text/mark `#000000`, transparent background | White / light surfaces |
| `blacktext-lightgreybg.svg` | `0 0 1360 720` (1360×720) | Black text/mark `#000000` on `#e6e6e6` plate | Any (light grey plate included) |
| `blacktext-lightgreybg-styled.svg` | `0 0 1360 720` (1360×720) | Same artwork as above, colors moved into CSS classes | Any (light grey plate included) |
| `whitetext-blackbg.svg` | `0 0 1200 400` (1200×400) | White text/mark `#ffffff` on `#000000` plate | Dark surfaces |
| `whitetext-whitebg.svg` | `0 0 1360 720` (1360×720) | All-white artwork `#ffffff`, including a white background plate | Dark imagery only |
| `logo-obj.svg` | `110 75 580 410` (800×566) | Grey mark `#555555`, transparent background | Light surfaces |
| `logo-obj-black.svg` | `110 75 580 410` (800×566) | Black mark `#000000`, transparent background | Light surfaces |
| `logo-obj-semigrey.svg` | `110 75 580 410` (800×566) | Grey mark `#555555` at 50% opacity | Light surfaces |
| `logo-obj-white.svg` | `110 75 580 410` (800×566) | White mark `#ffffff`, transparent background | Dark surfaces |

## Usage rules

- `blacktext-transparentbg.svg` — default full logo for **white/light** surfaces:
  navigation bar, cards, documents with a light background.
- `whitetext-blackbg.svg` — full logo for **dark** surfaces (dark sections, dark
  footer, dark-mode panels). It carries its own black plate.
- `whitetext-whitebg.svg` — white artwork for **dark imagery** (photos, video
  stills, dark hero images). The file is entirely white, including its plate, so
  it is invisible on light surfaces.
- `logo-obj-black.svg` / `logo-obj.svg` / `logo-obj-semigrey.svg` — compact mark
  for **light** backgrounds (favicon-style badges, small headers, loading states).
- `logo-obj-white.svg` — compact mark for **dark** backgrounds.
- `blacktext-lightgreybg.svg` and `blacktext-lightgreybg-styled.svg` — same
  artwork, the latter uses CSS classes instead of inline fills. Use only when the
  light grey plate `#e6e6e6` is acceptable; prefer `blacktext-transparentbg.svg`
  on light surfaces.

## Sizing

The lockup is one unit: the object mark on the left and the wordmark on the
right, separated by a gap derived from the logo height. The wordmark SVG carries
a lot of transparent canvas, so its visible glyphs are cropped with CSS
(`clip-path` + negative margins); the SVG files themselves are never edited.

- Size with a single variable, `--logo-h` (height of the object mark): set the
  height and let the width be `auto`. Uniform scaling only - never set both
  dimensions and never stretch.
- Responsive scale: `--logo-h` is 40 px by default, 34 px at <=720 px, 30 px at
  <=480 px and 28 px at <=380 px.
- Always show the full lockup: never hide the wordmark (or the mark) at any
  width. When space is tight, scale the lockup down instead.

## Hard rules

- Never recolor, reshape, stretch, crop or edit the SVGs. Use the variant that
  matches the background instead.
- Scale uniformly: fix the height and let the width be `auto`. Do not set both
  width and height to arbitrary values.
- Keep clear space around the mark (at least the height of the letter "E" in the
  wordmark) and never place text or controls inside it.
- Do not use the white-background variants on white surfaces; they disappear.

## Where used

- Home page: navigation bar and footer
- Login card
- Register card
- Student dashboard (`frontend/static/pages/dashboard.html`): the full lockup in
  the sidebar header (`blacktext-transparentbg.svg` + `logo-obj-black.svg`,
  composed by the shared `.logo-lockup` component at the dashboard's own scale)
  and the small object mark (`logo-obj-black.svg`) in the "EduNexa Pro" plan card
