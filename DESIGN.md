# Design

Visual authority for the EduNexa public home page. The user supplied a Raycast-style reference on 2026-12-10; this file records the durable system, not a one-off mood.

## Visual World

**Midnight command center, coral punctuation.**

A near-black canvas (`#040506`) with barely-visible surface steps, hairline borders, inset "keyboard key" highlights, and quiet Inter typography. The page reads like a power tool: precise, spacious, and calm. One warm coral accent (`#ff6363`) carries brand identity and appears only in the logo, hero atmosphere, live indicator, and warm accent tints. Everything else is achromatic. Depth comes from inset highlight stacks and atmospheric gradients, never from floating drop-shadow cards.

The surface mode is **Persuade**: the opening must make the offer intelligible, show the product, and expose one clear action.

## Tokens

### Color

| Role | Token | Value |
|---|---|---|
| Canvas | `--color-void-black` | `#040506` |
| Card | `--color-ink` | `#07080a` |
| Recessed | `--color-obsidian` | `#111214` |
| Badge | `--color-graphite` | `#1b1c1e` |
| Muted text | `--color-smoke` | `#6a6b6c` |
| Secondary text | `--color-ash` | `#9c9c9d` |
| Light action fill | `--color-mist` | `#e6e6e6` |
| Action label | `--color-iron` | `#454647` |
| Dark border | `--color-slate` | `#2f3031` |
| Primary text | `--color-pure-white` | `#ffffff` |
| Brand accent | `--color-coral-pulse` | `#ff6363` |
| Warm tint | `--color-ember-hush` | `#452324` |
| Hero blue mid | `--color-electric-sky` | `#63a1ff` |
| Hero blue deep | `--color-cobalt-edge` | `#143ca3` |
| Hero blue darkest | `--color-deep-space` | `#02193b` |

Hairline border for glass and cards: `#363739`.

### Type

- `--font-inter`: Inter variable, fallback `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
- `--font-geistmono`: Geist Mono variable, fallback `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`.
- Body 16/1.5 Inter 400; nav and small labels 13–14px Inter 500; card titles 20px Inter 500; section headings 32px Inter 400; hero 56px Inter 400 with `+0.004em` tracking; display 64px only if needed.
- Mono is reserved for real technical metadata: keycaps, version/platform lines, live/status tags, and the palette hints. It is not a decorative "tech" costume.
- No gradient text. Emphasis comes from size and weight.

### Spacing, radii, shadows

- 8px base grid: 8 / 16 / 24 / 32 / 40 / 48 / 56 / 64 / 80 / 96 / 120.
- Container: `min(1200px, 100% - 48px)`.
- Radii: buttons/inputs/badges 8px; cards 16px; large panels 20px; pills 9999px; icon containers 99999px.
- Key shadow (cards, palette): `inset 0 1px 0 rgba(255,255,255,.05), 0 0 0 1px rgba(255,255,255,.25), inset 0 -1px 0 rgba(0,0,0,.2)`.
- Soft elevation only for the light action button: `0 7px 3px rgba(0,0,0,.03), 0 4px 4px rgba(0,0,0,.25)`.
- No outer drop shadows on cards.

## Components

- **Glass nav**: floating bar, `backdrop-filter: blur(48px)`, 1px `#363739` border, 8px radius, transparent dark fill. Logo left, ghost links centered, ghost "Log in" + Mist-filled "Get started" right. Hover states must not overlap or expand into each other.
- **Solid action**: Mist fill, Iron label, 8px radius, 8/12 padding (large: 10/16). Hover brightens to white; active presses 1px.
- **Outline action**: transparent fill, `#363739` border, Ash label. Hover raises border and text to white.
- **Key card**: transparent fill over Ink, 16px radius, key shadow stack, 24px padding.
- **Badge**: Graphite fill, white text, 6px radius, tight horizontal padding.
- **Keycap**: small mono label in a recessed bordered square.
- **Live tag**: coral dot + mono uppercase label; no filled coral button.
- **Command palette mock**: a real-looking product window with search row, grouped result rows, one active row, and a footer of keyboard hints. Decorative (`aria-hidden`), built entirely in HTML/CSS.

## Motion

One authored system, not scattered effects:

- Hero copy rises 12–16px and fades in on load, staggered 60–80ms.
- Sections reveal once on scroll via IntersectionObserver, 16px rise, 700ms exponential ease-out.
- Ambient hero glow breathes slowly (18–24s), barely perceptible.
- Hover transitions 140–180ms on color, border, and background only.
- Nothing tilts, magnets, sparks, glares or loops.
- `prefers-reduced-motion: reduce` removes all transforms and animations and shows content immediately.

## Do / Don't

**Do**
- Use `#040506` as the only page background.
- Reserve coral for the logo, hero atmosphere, live indicator and warm tint.
- Use the key shadow stack on elevated cards.
- Keep 8px-grid spacing and generous section rhythm (96–120px).
- Let one strong typographic statement lead each section.

**Don't**
- Don't use chromatic CTA buttons; the CTA is neutral Mist.
- Don't add outer drop shadows to cards.
- Don't use coral for body text, links or general icons.
- Don't introduce light sections or alternating bands.
- Don't mix multiple accent hues in one surface.
- Don't put an eyebrow/kicker above a heading.
- Don't use monospace for decoration.
- Don't ship placeholder metrics.

## Responsive

Desktop is the reference composition, but every section must hold at 1120, 960, 640 and 420. Nav links collapse before they crowd the auth actions. Track columns collapse to one. Arena copy stacks above its list. Palette hints shed from the edges inward. Type scales with `clamp()`, never below 34px hero on small phones. No horizontal overflow at any width.

## Accessibility

WCAG AA contrast, one `h1`, ordered headings, skip link, visible focus ring (`2px solid #e6e6e6`, offset 3px), keyboard-operable links and buttons, `aria-current` on the active nav item, decorative mockups hidden from assistive tech, and full reduced-motion support.