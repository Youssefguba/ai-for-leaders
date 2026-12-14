// Internal visit tracking. One row per visit in Supabase `public.visits`.
//
// A visit is one browser tab's time on the site (it carries across pages such as
// / -> /apply) and ends after 30 minutes without activity. The whole visit is kept in
// sessionStorage and re-sent to the `track-visit` Edge Function, which stores it and
// adds the IP and country. Nothing is sent from `npm run dev` unless VITE_TRACK_DEV=1.

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const ENDPOINT = SUPABASE_URL ? `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/track-visit` : null
const ENABLED = Boolean(ENDPOINT) && (!import.meta.env.DEV || import.meta.env.VITE_TRACK_DEV === '1')

const VISIT_KEY = 'trk-visit'
const VISITOR_KEY = 'trk-visitor'
const COUNT_KEY = 'trk-visits'
const IDLE_MS = 30 * 60 * 1000
const TICK_MS = 1000
const SEND_EVERY_MS = 15 * 1000
const MAX_CLICKS = 100

let visit = null
let lastTick = 0
let lastSent = 0
let dirty = false

const nowIso = () => new Date().toISOString()
const uuid = () =>
  crypto.randomUUID?.() ??
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })

function store(kind, key, value) {
  try {
    const s = kind === 'local' ? localStorage : sessionStorage
    if (value === undefined) return s.getItem(key)
    s.setItem(key, value)
  } catch {
    /* storage unavailable */
  }
  return null
}

// --- Device -----------------------------------------------------------------

function parseDevice() {
  const ua = navigator.userAgent
  const touch = navigator.maxTouchPoints > 0
  let os = 'Other'
  let osVersion = null
  let m
  const iPadOS = /Macintosh/.test(ua) && touch // iPads report themselves as Macs
  if ((m = ua.match(/(iPhone|iPad|iPod).*? OS (\d+[_.]\d+)/))) { os = 'iOS'; osVersion = m[2].replace('_', '.') }
  else if (iPadOS) { os = 'iPadOS'; osVersion = ua.match(/Version\/([\d.]+)/)?.[1] ?? null }
  else if ((m = ua.match(/Android ([\d.]+)/))) { os = 'Android'; osVersion = m[1] }
  else if ((m = ua.match(/Windows NT ([\d.]+)/))) {
    os = 'Windows'
    osVersion = { '10.0': '10/11', '6.3': '8.1', '6.2': '8', '6.1': '7' }[m[1]] ?? m[1]
  }
  else if ((m = ua.match(/Mac OS X (\d+[_.]\d+)/))) { os = 'macOS'; osVersion = m[1].replace('_', '.') }
  else if (/CrOS/.test(ua)) os = 'ChromeOS'
  else if (/Linux/.test(ua)) os = 'Linux'

  // In-app browsers first: they matter for traffic from social posts.
  const browsers = [
    ['Facebook', /FBAV\/([\d.]+)/], ['Instagram', /Instagram ([\d.]+)/], ['LinkedIn', /LinkedInApp\/?([\d.]*)/],
    ['TikTok', /musical_ly_([\d.]+)|TikTok ([\d.]+)/], ['WhatsApp', /WhatsApp\/([\d.]+)/],
    ['Edge', /Edg(?:e|A|iOS)?\/([\d.]+)/], ['Opera', /(?:OPR|Opera)\/([\d.]+)/],
    ['Samsung Internet', /SamsungBrowser\/([\d.]+)/], ['Chrome', /(?:Chrome|CriOS)\/([\d.]+)/],
    ['Firefox', /(?:Firefox|FxiOS)\/([\d.]+)/], ['Safari', /Version\/([\d.]+).*Safari/],
  ]
  let browser = 'Other'
  let browserVersion = null
  for (const [name, re] of browsers) {
    if ((m = ua.match(re))) { browser = name; browserVersion = m[1] || m[2] || null; break }
  }

  const tablet = /iPad|Tablet/.test(ua) || iPadOS || (/Android/.test(ua) && !/Mobile/.test(ua))
  const mobile = !tablet && /Mobi|iPhone|iPod|Android/.test(ua)
  const conn = navigator.connection

  return {
    is_bot: /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i.test(ua) || navigator.webdriver === true,
    device_type: tablet ? 'tablet' : mobile ? 'mobile' : 'desktop',
    os, os_version: osVersion, browser, browser_version: browserVersion,
    touch,
    screen_w: screen.width, screen_h: screen.height,
    pixel_ratio: Math.round((window.devicePixelRatio || 1) * 100) / 100,
    cpu_cores: navigator.hardwareConcurrency ?? null,
    device_memory_gb: navigator.deviceMemory ?? null,
    connection_type: conn?.effectiveType ?? null,
    language: navigator.language ?? null,
    languages: [...(navigator.languages ?? [])].slice(0, 10),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? null,
  }
}

// --- Visit state --------------------------------------------------------------

function newVisit() {
  let visitor = store('local', VISITOR_KEY)
  if (!visitor) { visitor = uuid(); store('local', VISITOR_KEY, visitor) }
  const count = (parseInt(store('local', COUNT_KEY), 10) || 0) + 1
  store('local', COUNT_KEY, String(count))

  const q = new URLSearchParams(location.search)
  const t = nowIso()
  return {
    id: uuid(),
    visitor_id: visitor,
    visit_number: count,
    ...parseDevice(),
    referrer: document.referrer || null,
    landing_url: location.href,
    landing_path: location.pathname,
    utm_source: q.get('utm_source'), utm_medium: q.get('utm_medium'), utm_campaign: q.get('utm_campaign'),
    utm_term: q.get('utm_term'), utm_content: q.get('utm_content'),
    started_at: t,
    last_seen_at: t,
    duration_ms: 0,
    active_ms: 0,
    max_scroll_pct: 0,
    pages: [],
    sections: {},
    section_order: [],
    clicks: [],
    apply_clicked: false,
    apply_clicks: 0,
    first_apply_source: null,
    form_started: false,
    form_submitted: false,
  }
}

function loadVisit() {
  try {
    const v = JSON.parse(store('session', VISIT_KEY))
    if (v?.id && Date.now() - new Date(v.last_seen_at).getTime() < IDLE_MS) return v
  } catch {
    /* corrupt or missing */
  }
  return null
}

const save = () => store('session', VISIT_KEY, JSON.stringify(visit))

function send() {
  if (!ENABLED || !visit) return
  visit.viewport_w = window.innerWidth
  visit.viewport_h = window.innerHeight
  visit.site_lang = document.documentElement.lang || null
  visit.theme = document.documentElement.dataset.theme || null
  const body = JSON.stringify(visit)
  lastSent = Date.now()
  dirty = false
  // text/plain keeps it a "simple" request: no CORS preflight, works while the page unloads.
  const blob = new Blob([body], { type: 'text/plain' })
  if (!(navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, blob))) {
    fetch(ENDPOINT, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {})
  }
}

// Events for Google Tag Manager and Microsoft Clarity (both loaded in index.html).
// In Clarity they show up as Smart events, so recordings can be filtered by them.
function pushEvent(event, params = {}) {
  try {
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push({ event, ...params })
    window.clarity?.('event', event)
  } catch {
    /* never let analytics break the page */
  }
}

// --- What's on screen ---------------------------------------------------------

// The section under the middle of the screen; other pages count as one block named after the path.
function currentSection() {
  const el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)
  const sec = el?.closest('section[id]')
  if (sec) return sec.id
  if (el?.closest('footer')) return 'footer'
  return location.pathname === '/' ? null : location.pathname
}

function tick() {
  const now = Date.now()
  const delta = Math.min(now - lastTick, 5000) // ignore gaps from a sleeping device
  lastTick = now
  if (document.visibilityState !== 'visible') return

  visit.active_ms += delta
  visit.last_seen_at = new Date(now).toISOString()
  visit.duration_ms = now - new Date(visit.started_at).getTime()

  const sec = currentSection()
  if (sec) {
    visit.sections[sec] = (visit.sections[sec] || 0) + delta
    if (!visit.section_order.includes(sec)) visit.section_order.push(sec)
  }
  const doc = document.documentElement
  const pct = Math.round(((window.scrollY + window.innerHeight) / Math.max(doc.scrollHeight, 1)) * 100)
  visit.max_scroll_pct = Math.max(visit.max_scroll_pct, Math.min(pct, 100))
  dirty = true
  save()
  if (now - lastSent >= SEND_EVERY_MS) send()
}

// --- Clicks -------------------------------------------------------------------

const isApplyLink = (a) => a?.tagName === 'A' && /\/apply\/?$/.test(new URL(a.href, location.href).pathname)

function clickSource(el) {
  if (el.closest('.sticky-cta')) return 'sticky'
  if (el.closest('nav, header')) return 'nav'
  return el.closest('section[id]')?.id ?? location.pathname
}

function onClick(e) {
  const el = e.target.closest?.('a, button, summary, [role="button"], input[type="radio"], label.chip')
  if (!el) return
  const a = el.closest('a')
  const source = clickSource(el)
  const apply = isApplyLink(a)
  const kind = apply ? 'apply' : a ? (a.target === '_blank' ? 'outbound' : 'link') : el.tagName === 'SUMMARY' ? 'faq' : 'button'
  // `data-track` gives a button a fixed label (e.g. "WhatsApp · hero") whatever its text or language.
  const label = (el.closest('[data-track]')?.dataset.track || el.getAttribute('aria-label') || el.textContent || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 80)

  if (visit.clicks.length < MAX_CLICKS) {
    visit.clicks.push({ kind, label, href: a?.getAttribute('href') ?? null, section: source, page: location.pathname, at: nowIso() })
  }
  if (apply) {
    pushEvent('apply_click', { click_source: source, click_text: label })
    visit.apply_clicked = true
    visit.apply_clicks += 1
    visit.first_apply_source ??= source
  }
  save()
  if (apply || kind === 'outbound') send() // the page is about to change
}

// Form fields lose focus -> store what's been typed right away, so it isn't lost if they leave.
function onFocusOut(e) {
  if (dirty && visit.form_draft && e.target.closest?.('form')) send()
}

function onFocusIn(e) {
  if (!visit.form_started && e.target.closest?.('form')) {
    visit.form_started = true
    pushEvent('form_start', { form_name: 'apply' })
    save()
    send()
  }
}

// --- Public API ---------------------------------------------------------------

export function startTracking() {
  if (visit || typeof window === 'undefined') return
  visit = loadVisit() ?? newVisit()
  // Lets a Clarity recording be matched to its row in the dashboard's visits.
  window.clarity?.('set', 'visit_id', visit.id)
  visit.pages.push({ path: location.pathname + location.hash, at: nowIso() })
  if (visit.pages.length > 50) visit.pages = visit.pages.slice(-50)
  save()

  lastTick = Date.now()
  setInterval(tick, TICK_MS)
  document.addEventListener('click', onClick, true)
  document.addEventListener('focusin', onFocusIn, true)
  document.addEventListener('focusout', onFocusOut, true)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') send()
    else lastTick = Date.now()
  })
  window.addEventListener('pagehide', () => dirty && send())
  setTimeout(send, 1000)
}

export const getVisitId = () => visit?.id ?? null

// What the visitor has typed into the apply form so far, kept even if they never send it.
// Sent with the visit (every 15s, when a field loses focus and when the page closes).
export function setFormDraft(fields, lastField) {
  if (!visit) return
  const draft = {}
  for (const [k, v] of Object.entries(fields)) {
    if (typeof v === 'string' && v.trim()) draft[k] = v.trim().slice(0, 1000)
  }
  if (!Object.keys(draft).length) return
  const before = JSON.stringify({ ...visit.form_draft, updated_at: undefined, last_field: undefined })
  if (before === JSON.stringify({ ...draft, updated_at: undefined, last_field: undefined })) return
  visit.form_draft = { ...draft, last_field: lastField ?? null, updated_at: nowIso() }
  dirty = true
  save()
}

// `lead` carries what this seat is paid at, for conversion value in Google Ads / GA4.
export function markFormSubmitted(lead = {}) {
  pushEvent('generate_lead', {
    form_name: 'apply',
    value: lead.value ?? 0,
    currency: lead.currency ?? 'EGP',
    promo_code: lead.promo_code ?? null,
  })
  if (!visit) return
  visit.form_submitted = true
  save()
  send()
}
