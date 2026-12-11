# Glass island

Exact liquid-glass kit components (repo-root components/liquid-glass/, verbatim)
built into one IIFE bundle the static pages serve directly:

- Build: bun install && bun run build
- Output: ../static/assets/glass-island.js + edunexa-glass-island.css
- Pages opt in with a stylesheet link + deferred script tag (see edu-home.html).
- No WebGL2 / bundle failure = today's glass.css look, unchanged.

Stage 1 mounts: home nav capsule (GlassLayer, swell off) + "Get started" (GlassButton).
Later stages add mounts per surface in src/island.tsx; page ids/handlers stay untouched.