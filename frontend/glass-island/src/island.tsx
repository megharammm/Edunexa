import { createRoot } from 'react-dom/client'
import { useState, type ReactNode } from 'react'
import { GlassButton } from './liquid-glass/glass-button'
import { sweepFrom, sweepPage, warmSweep } from './liquid-glass/glass-sweep'
import { GlassLayer } from './liquid-glass/glass-layer'
import { GlassSearch, type GlassSearchLayer } from './liquid-glass/glass-search'
import { GlassSlideToConfirm } from './liquid-glass/glass-slide-to-confirm'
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

/* Continue buttons (a[href*="?resume=1"]): the kit's sweep page-turn, then
 * the normal full-page load. This app has no SPA router, so `change` turns
 * nothing (the same page sits behind the wave) and navigation happens when
 * the kit hands the pressed link back (inert removed, turn over). Where the
 * sweep cannot play it returns false and we navigate at once, as today. */
let sweepNavPlaying = false

function installSweepNav() {
  window.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const target = event.target as Element | null
    const link = target?.closest?.('a[href*="?resume=1"]')
    if (!(link instanceof HTMLAnchorElement) || sweepNavPlaying) return
    const href = link.href
    if (!href) return
    event.preventDefault()
    event.stopPropagation()
    const work = fetch(href, { credentials: 'same-origin', headers: { Accept: 'text/html' } })
      .then((r) => r.text())
      .then(() => undefined, () => undefined)
    const playing = sweepPage({ ...sweepFrom(link, 'center'), tune: { gather: 1250, snap: 583, release: 1000, run: 1417, ramp: 117, rippleRun: 750, letGo: 200, wave: { anticipation: 0.208, travel: 2.858, linger: -0.292, rimFade: 2.092, hairlineLinger: 0.8, hairlineFade: 2.5, particleLife: 3.275 } }, work, change: () => undefined })
    if (!playing) {
      window.location.assign(href)
      return
    }
    sweepNavPlaying = true
    let sawTurn = false
    const poll = window.setInterval(() => {
      const turning = link.inert || document.documentElement.hasAttribute('data-sweep')
      if (turning) sawTurn = true
      if (sawTurn && !turning) {
        window.clearInterval(poll)
        window.location.assign(href)
      }
    }, 100)
    window.setTimeout(() => {
      window.clearInterval(poll)
      window.location.assign(href)
    }, 8000)
  }, true)

  // Pre-make the sweep's engine, shader programs and first page picture
  // while idle: created mid-gesture they block the first frames (~415ms
  // measured). Hover/focus on a Continue link warms early as a fallback.
  let warmed = false
  const warm = () => {
    if (warmed) return
    const link = document.querySelector<HTMLAnchorElement>('a[href*="?resume=1"]')
    if (!link) return
    warmed = true
    warmSweep(link, 'center')
  }
  const warmOnInterest = (event: Event) => {
    if ((event.target as Element | null)?.closest?.('a[href*="?resume=1"]')) warm()
  }
  window.addEventListener('mouseover', warmOnInterest, true)
  window.addEventListener('focusin', warmOnInterest, true)
  window.setTimeout(warm, 1500)
}
installSweepNav()

/* Hide the SSR plain search form as soon as this bundle runs (Leptos
 * pages only) until GlassSearch mounts over it after hydration, so a
 * navigation never flashes the old design. If the mount somehow never
 * happens, the form comes back after a grace period. */
if (document.querySelector('link[rel="modulepreload"][href*="edunexa"]')) {
  document.documentElement.classList.add('island-search-pending')
  window.setTimeout(() => {
    if (!document.querySelector('span.global-search')) {
      document.documentElement.classList.remove('island-search-pending')
    }
  }, 6000)
}


/* Global topbar search: kit GlassSearch over /api/search (Courses +
 * Competitions layers, live) plus static Pages. Mounted in place of the
 * SSR form on Leptos pages only; without the bundle the plain form stays.
 * Choosing a result navigates to its URL; no match falls back to /search. */
type SearchApiItem = { value: string; label: string; description?: string }
type SearchApiData = { courses: SearchApiItem[]; competitions: SearchApiItem[] }

async function fetchSearchApi(query: string, signal: AbortSignal): Promise<SearchApiData> {
  try {
    const r = await fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal, credentials: 'same-origin' })
    if (!r.ok) return { courses: [], competitions: [] }
    return (await r.json()) as SearchApiData
  } catch (err) {
    if (signal.aborted) throw err
    return { courses: [], competitions: [] }
  }
}

const searchLayerIcon = (children: ReactNode) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

function GlobalSearchField() {
  const [query, setQuery] = useState('')
  const layers: GlassSearchLayer[] = [
    {
      value: 'courses',
      label: 'Courses',
      icon: searchLayerIcon(<><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></>),
      search: async (q, signal) => (await fetchSearchApi(q, signal)).courses,
    },
    {
      value: 'competitions',
      label: 'Competitions',
      icon: searchLayerIcon(<><path d="M8 21h8M12 17v4" /><path d="M7 4h10v6a5 5 0 0 1-10 0V4z" /><path d="M7 6H4a2 2 0 0 0 0 4h3M17 6h3a2 2 0 0 1 0 4h-3" /></>),
      search: async (q, signal) => (await fetchSearchApi(q, signal)).competitions,
    },
    {
      value: 'pages',
      label: 'Pages',
      icon: searchLayerIcon(<><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>),
      items: [
        { value: '/dashboard', label: 'Dashboard', description: 'Overview, stats and recent activity', keywords: ['home', 'stats', 'progress'] },
        { value: '/courses', label: 'Courses', description: 'Course catalog and your learning', keywords: ['catalog', 'lessons', 'learning'] },
        { value: '/competitions', label: 'Competitions', description: 'Contests, exams and leaderboard', keywords: ['exams', 'points', 'ranking'] },
        { value: '/profile', label: 'Profile', description: 'Personal details, certificates and badges', keywords: ['account', 'certificates'] },
        { value: '/settings', label: 'Settings', description: 'Account, password and preferences', keywords: ['password', 'security'] },
      ],
    },
  ]
  return (
    <GlassSearch
      label="Global search"
      placeholder="Search courses, competitions, certificates..."
      className="w-full"
      limit={8}
      layers={layers}
      onQueryChange={setQuery}
      onAction={(item) => { window.location.assign(item.value) }}
      empty={query.trim() ? (
        <button
          type="button"
          onClick={() => window.location.assign(`/search?q=${encodeURIComponent(query.trim())}`)}
          style={{ font: 'inherit', cursor: 'pointer', background: 'none', border: 0, color: 'inherit', textDecoration: 'underline' }}
        >
          {"Search for \u201C"}{query.trim()}{"\u201D"}
        </button>
      ) : undefined}
    />
  )
}


// The slide opens confirmation. Only an explicit submit can delete.
function mountDeleteSlide() {
  const form = document.querySelector<HTMLFormElement>('form[action="/settings/delete"]')
  const button = form?.querySelector<HTMLElement>('button[data-delete-account]')
  const dialog = form?.querySelector<HTMLDialogElement>('#deleteAccount')
  const field = dialog?.querySelector<HTMLInputElement>('#deleteConfirmation')
  const submit = dialog?.querySelector<HTMLButtonElement>('button[type="submit"]')
  const cancel = dialog?.querySelector<HTMLButtonElement>('#cancelDelete')
  const status = dialog?.querySelector<HTMLElement>('#deleteMismatch')
  const email = dialog?.querySelector('#deleteEmail')?.textContent
  if (!form || !button || !dialog || !field || !submit || !cancel || !status || !email) return
  const validate = () => {
    const matches = field.value === email
    submit.disabled = !matches
    status.textContent = field.value && !matches ? 'Email doesn’t match. Type it exactly as shown.' : ''
    return matches
  }
  field.addEventListener('input', validate)
  cancel.addEventListener('click', () => dialog.close())
  dialog.addEventListener('close', () => {
    field.value = ''
    validate()
  })
  form.addEventListener('submit', event => {
    if (!dialog.open || submit.disabled || !validate()) {
      event.preventDefault()
      return
    }
    submit.disabled = true
    submit.textContent = 'Deleting…'
  })
  if (!document.querySelector('link[rel="modulepreload"][href*="edunexa"]')) return
  const holder = document.createElement('span')
  // The kit root is w-full: give the holder (a flex item, via the
  // display:contents form) the track width instead of the component.
  holder.style.width = '288px'
  holder.style.maxWidth = '100%'
  holder.style.flex = 'none'
  button.replaceWith(holder)
  mountInto(holder, (
    <GlassSlideToConfirm
      pendingLabel="Opening confirmation…"
      successLabel="Confirm your email"
      resetAfter={350}
      errorLabel="Could not open confirmation"
      fillClassName="bg-red-600 text-white"
      className="w-full"
      threshold={1}
      hint
      onConfirm={() => {
        field.value = ''
        validate()
        dialog.showModal()
        field.focus()
      }}
    >
      Slide to delete account
    </GlassSlideToConfirm>
  ))
}
function mountGlobalSearch() {
  const form = document.querySelector<HTMLElement>('form.global-search')
  if (!form || form.hasAttribute('data-glass-search')) return
  // Leptos pages only: the static :3100 reference keeps its plain search.
  if (!document.querySelector('link[rel="modulepreload"][href*="edunexa"]')) return
  form.setAttribute('data-glass-search', '')
  const holder = document.createElement('span')
  holder.className = 'global-search'
  form.replaceWith(holder)
  mountInto(holder, <GlobalSearchField />)
}
let mountsRan = false
function runMounts() {
  if (mountsRan) return
  mountsRan = true
  mountGlobalSearch()
  mountDeleteSlide()
  // Glass surfaces are landing-only; student pages load this bundle for the
  // sweep handler and global search above and must not gain kit canvases.
  if (!document.querySelector('.nav-shell')) return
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