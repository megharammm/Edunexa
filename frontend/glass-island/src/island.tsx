import { createRoot } from 'react-dom/client'
import type { ReactNode } from 'react'
import { GlassButton } from './liquid-glass/glass-button'
import { GlassLayer } from './liquid-glass/glass-layer'
import './island.css'

/*
 * Liquid-glass island: mounts the unmodified kit components onto the
 * surfaces that already carry [data-glass]. Kit rule: "Your DOM. The glass
 * is a canvas behind your own elements" - page markup and behaviour stay,
 * the layer only replaces the paint. Without WebGL2 (or if this bundle
 * fails to load) every surface keeps its glass.css look untouched.
 *
 * Surfaces: every [data-glass] host gets a GlassLayer (swell off - they
 * are surfaces, not buttons), tinted/blurred per the existing variant.
 * Buttons: primary .btn-primary inside glass surfaces becomes a glass
 * host in place - the element keeps its id, type and handlers.
 * The home nav CTA keeps the full GlassButton component.
 */
function mountInto(el: HTMLElement, node: ReactNode) {
  createRoot(el).render(node)
}

/* The kit measures canvas.parentElement as the host, so the canvas must
   end up a direct child of the host. Lift it out of the mount holder as
   soon as React commits it (the layer itself never re-renders). */
function liftCanvas(holder: HTMLElement, host: HTMLElement) {
  let attempts = 120
  const lift = () => {
    const canvas = holder.querySelector('canvas')
    if (canvas) {
      host.prepend(canvas)
      holder.remove()
    } else if (attempts-- > 0) {
      requestAnimationFrame(lift)
    }
  }
  requestAnimationFrame(lift)
}

function glassify(host: HTMLElement, node: ReactNode) {
  if (host.hasAttribute('data-glass-host')) return
  host.setAttribute('data-glass-host', '')
  const holder = document.createElement('span')
  holder.setAttribute('aria-hidden', 'true')
  host.prepend(holder)
  mountInto(holder, node)
  liftCanvas(holder, host)
}

/* Same tint/blur glass.css already painted per variant, via kit props. */
function surfaceLayer(host: HTMLElement) {
  const variant = host.getAttribute('data-glass')
  const tint = variant === 'panel' ? 0.7 : variant === 'rail' ? 0.62 : 0.6
  const blur = variant === 'panel' ? 28 : variant === 'rail' ? 24 : 20
  return <GlassLayer material="clear" tint={tint} blur={blur} swell={false} />
}

/*
 * Flush-to-viewport panes stay on glass.css: the kit canvas overshoots
 * its host for the lens effect, which on edge-to-edge panes reads as
 * glowing bars along the screen edge and repaints while page data loads
 * under it (visible flicker). The home palette is also excluded: at
 * that size the rim/refraction warps the corners and looks unnatural
 * over what is mostly a content mock. Floating surfaces keep the kit.
 */
const FLUSH_PANES = ['sidebar', 'topbar', 'palette']

function mountGlassSurfaces() {
  document.querySelectorAll<HTMLElement>('[data-glass]:not([data-glass-host])').forEach((host) => {
    if (FLUSH_PANES.some((cls) => host.classList.contains(cls))) return
    glassify(host, surfaceLayer(host))
  })
}

function mountGlassButtons() {
  document.querySelectorAll<HTMLElement>('[data-glass] .btn-primary').forEach((button) => {
    glassify(button, <GlassLayer material="clear" />)
  })
}

function mountNavCta() {
  document.querySelectorAll<HTMLAnchorElement>('.nav-actions .btn-solid').forEach((cta) => {
    const holder = document.createElement('span')
    holder.className = 'glass-island-cta'
    cta.replaceWith(holder)
    mountInto(
      holder,
      // No inherited classes: btn-solid's dark-on-Mist text colour would
      // outrank the kit's tone-aware colour and read grey-on-dark.
      <GlassButton asChild size="sm">
        <a href={cta.getAttribute('href') ?? '/register'}>{cta.textContent}</a>
      </GlassButton>,
    )
  })
}

function mountLoginLink() {
  document.querySelectorAll<HTMLAnchorElement>('.nav-actions .login-link').forEach((link) => {
    const holder = document.createElement('span')
    holder.className = 'glass-island-cta'
    link.replaceWith(holder)
    // Same GlassButton kit as the CTA, with a lighter tint so the primary
    // action keeps hierarchy while Log in still reads as glass.
    mountInto(
      holder,
      <GlassButton asChild size="sm" tint={0.2}>
        <a href={link.getAttribute('href') ?? '/login'}>{link.textContent}</a>
      </GlassButton>,
    )
  })
}

let mountsRan = false
function runMounts() {
  if (mountsRan) return
  mountsRan = true
  mountGlassSurfaces()
  mountGlassButtons()
  mountNavCta()
  mountLoginLink()
}

function start() {
  // On Leptos pages the app hydrates over the SSR DOM; replacing nodes
  // before that corrupts hydration. Static pages mount immediately.
  const leptosPage = document.querySelector('link[rel="modulepreload"][href*="edunexa"]')
  const hydrated = (window as unknown as { __edunexaHydrated?: boolean }).__edunexaHydrated
  if (leptosPage && !hydrated) {
    window.addEventListener('edunexa:hydrated', runMounts, { once: true })
    setTimeout(runMounts, 4000)
    return
  }
  runMounts()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start, { once: true })
} else {
  start()
}