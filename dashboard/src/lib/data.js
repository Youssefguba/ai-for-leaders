// Data loading, date ranges and every metric the dashboard shows.
// All numbers are computed in the browser from two tables that admins can read:
// `visits` (one row per browsing session, written by the site's tracker) and
// `applications` (the /apply form).

import { supabase } from '../supabase.js'
import { appliedPromo, discountedPrice } from '../../../src/lib/promo-codes.js'

// Workshop offer, copied from the site's src/data/content.js (`seats`, `earlySeats`, prices).
export const OFFER = { seats: 30, earlySeats: 10, price: 8000, earlyPrice: 5000, currency: 'EGP' }

const VISIT_COLS =
  'id, visitor_id, visit_number, created_at, started_at, last_seen_at, is_bot, country, timezone, device_type, os, browser, ' +
  'language, site_lang, referrer, landing_path, utm_source, utm_medium, utm_campaign, utm_content, utm_term, ' +
  'duration_ms, active_ms, max_scroll_pct, pages, sections, clicks, apply_clicked, apply_clicks, first_apply_source, ' +
  'form_started, form_submitted, screen_w'

async function fetchAll(table, cols, orderCol) {
  const out = []
  const page = 1000
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase.from(table).select(cols).order(orderCol, { ascending: true }).range(from, from + page - 1)
    if (error) throw error
    out.push(...data)
    if (data.length < page) return out
  }
}

export const DEMO = import.meta.env.DEV && new URLSearchParams(location.search).has('demo')

export async function loadAll() {
  const [visits, apps] = DEMO
    ? await import('./demo.js').then((m) => { const d = m.demoData(); return [d.visits, d.apps] })
    : await Promise.all([fetchAll('visits', VISIT_COLS, 'started_at'), fetchAll('applications', '*', 'created_at')])
  return { visits: visits.filter((v) => !v.is_bot).map(enrich), apps: priceSeats(apps) }
}

// Price before any promo code for the n-th seat (0-based).
export const listPriceAt = (n) => (n < OFFER.earlySeats ? OFFER.earlyPrice : OFFER.price)

// Price each confirmed seat by the order it was confirmed in (early-bird first), then take off
// the person's promo code. `listPrice` = before the code, `seatPrice` = what they actually pay.
export function priceSeats(apps) {
  const at = (a) => a.updated_at || a.created_at
  const confirmed = apps.filter((a) => a.status === 'coming').sort((a, b) => new Date(at(a)) - new Date(at(b)))
  const seat = new Map(confirmed.map((a, i) => [a.id, i]))
  return apps.map((a) => {
    if (!seat.has(a.id)) return { ...a, listPrice: undefined, seatPrice: undefined, confirmedAt: undefined }
    const listPrice = listPriceAt(seat.get(a.id))
    return { ...a, listPrice, seatPrice: discountedPrice(listPrice, appliedPromo(a)), confirmedAt: at(a) }
  })
}

// ---------------------------------------------------------------- Dates

const DAY = 864e5
export const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x }
export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
export const dayKey = (d) => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}` }

export const PRESETS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'all', label: 'All time' },
]

// A range is [from, to) in local time; `prev` is the same length just before it.
export function resolveRange(preset, firstDate) {
  const today = startOfDay(new Date())
  const tomorrow = addDays(today, 1)
  let from, to = tomorrow
  switch (preset) {
    case 'today': from = today; break
    case 'yesterday': from = addDays(today, -1); to = today; break
    case '7d': from = addDays(today, -6); break
    case '30d': from = addDays(today, -29); break
    case '90d': from = addDays(today, -89); break
    default: from = startOfDay(firstDate ?? today)
  }
  const len = to - from
  return { from, to, prev: { from: new Date(from - len), to: from }, days: Math.round(len / DAY), hourly: len <= DAY }
}

export const inRange = (t, r) => { const x = new Date(t).getTime(); return x >= r.from.getTime() && x < r.to.getTime() }

export const fmtRange = (r) => {
  const o = { day: 'numeric', month: 'short' }
  const last = addDays(r.to, -1)
  return dayKey(r.from) === dayKey(last) ? r.from.toLocaleDateString('en-GB', { ...o, year: 'numeric' })
    : `${r.from.toLocaleDateString('en-GB', o)} – ${last.toLocaleDateString('en-GB', { ...o, year: 'numeric' })}`
}

// ---------------------------------------------------------------- Channels

const SOCIAL = [
  ['Facebook', /facebook|fb\.|fbclid|^fb$|meta/i],
  ['Instagram', /instagram|^ig$/i],
  ['LinkedIn', /linkedin|lnkd/i],
  ['WhatsApp', /whatsapp|wa\.me/i],
  ['TikTok', /tiktok/i],
  ['X / Twitter', /twitter|t\.co|^x$/i],
  ['YouTube', /youtube|youtu\.be/i],
  ['Telegram', /telegram|t\.me/i],
]
const SEARCH = [['Google', /google\./i], ['Bing', /bing\./i], ['DuckDuckGo', /duckduckgo/i], ['Yahoo', /yahoo\./i]]
const IN_APP = { Facebook: 'Facebook', Instagram: 'Instagram', LinkedIn: 'LinkedIn', WhatsApp: 'WhatsApp', TikTok: 'TikTok' }

export const CHANNELS = ['Direct', 'Social', 'Search', 'Referral', 'Email', 'Paid']

function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, '') } catch { return null }
}

// Channel = the kind of traffic; source = the specific site or app it came from.
function classify(v) {
  const src = (v.utm_source || '').trim()
  const med = (v.utm_medium || '').toLowerCase()
  const host = hostOf(v.referrer)
  const own = host && /localhost|ai-session|web\.app|firebaseapp/i.test(host)
  const ref = own ? null : host
  const match = (list, s) => s && list.find(([, re]) => re.test(s))?.[0]

  let source = (src && (match(SOCIAL, src) || match(SEARCH, src) || src)) || match(SOCIAL, ref) || match(SEARCH, ref) || IN_APP[v.browser] || ref || null
  let channel
  if (/cpc|ppc|paid|ads?$/.test(med)) channel = 'Paid'
  else if (/email|newsletter/.test(med) || /mail/i.test(src)) channel = 'Email'
  else if (match(SOCIAL, source) || /social/.test(med)) channel = 'Social'
  else if (match(SEARCH, source) || /organic/.test(med)) channel = 'Search'
  else if (source) channel = 'Referral'
  else channel = 'Direct'
  return { channel, source: source || 'Direct' }
}

// Country is empty when the function host gives no geo header, so fall back to the time zone's region.
const TZ_COUNTRY = {
  'Africa/Cairo': 'Egypt', 'Asia/Riyadh': 'Saudi Arabia', 'Asia/Dubai': 'UAE', 'Asia/Kuwait': 'Kuwait', 'Asia/Qatar': 'Qatar',
  'Asia/Bahrain': 'Bahrain', 'Asia/Muscat': 'Oman', 'Asia/Amman': 'Jordan', 'Asia/Beirut': 'Lebanon', 'Asia/Baghdad': 'Iraq',
  'Africa/Casablanca': 'Morocco', 'Africa/Tunis': 'Tunisia', 'Africa/Algiers': 'Algeria', 'Europe/London': 'United Kingdom',
  'Europe/Berlin': 'Germany', 'Europe/Paris': 'France', 'Europe/Amsterdam': 'Netherlands', 'America/New_York': 'United States',
  'America/Chicago': 'United States', 'America/Los_Angeles': 'United States', 'America/Toronto': 'Canada',
}
const REGION_NAMES = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null
function place(v) {
  if (v.country && v.country.length === 2) return REGION_NAMES?.of(v.country.toUpperCase()) ?? v.country
  if (v.country) return v.country
  if (v.timezone) return TZ_COUNTRY[v.timezone] ?? v.timezone.split('/').pop().replace(/_/g, ' ')
  return 'Unknown'
}

function enrich(v) {
  const { channel, source } = classify(v)
  const pages = Array.isArray(v.pages) ? v.pages : []
  const clicks = Array.isArray(v.clicks) ? v.clicks : []
  const engaged = v.active_ms >= 10000 || clicks.length > 0 || pages.length > 1
  return {
    ...v,
    channel, source,
    place: place(v),
    campaign: v.utm_campaign || null,
    t: new Date(v.started_at).getTime(),
    pageCount: Math.max(pages.length, 1),
    clickCount: clicks.length,
    engaged,
    bounced: !engaged,
    returning: (v.visit_number ?? 1) > 1,
    visitedApply: pages.some((p) => /\/apply/.test(p.path)) || /\/apply/.test(v.landing_path || ''),
  }
}

// ---------------------------------------------------------------- Metrics

const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0)
export const pct = (n, d) => (d ? n / d : 0)

export function summarize(visits, apps) {
  const sessions = visits.length
  const visitors = new Set(visits.map((v) => v.visitor_id)).size
  const engaged = visits.filter((v) => v.engaged).length
  const applyClicks = visits.filter((v) => v.apply_clicked || v.visitedApply).length
  const formStarts = visits.filter((v) => v.form_started).length
  const submits = Math.max(visits.filter((v) => v.form_submitted).length, apps.length)
  const coming = apps.filter((a) => a.status === 'coming').length
  return {
    sessions, visitors, engaged,
    bounceRate: pct(sessions - engaged, sessions),
    engagementRate: pct(engaged, sessions),
    avgActive: sessions ? sum(visits, (v) => v.active_ms) / sessions : 0,
    avgScroll: sessions ? sum(visits, (v) => v.max_scroll_pct) / sessions : 0,
    pagesPerSession: sessions ? sum(visits, (v) => v.pageCount) / sessions : 0,
    returningRate: pct(visits.filter((v) => v.returning).length, sessions),
    applyClicks, formStarts, submits,
    applications: apps.length, coming,
    conversion: pct(apps.length || submits, sessions),
    revenue: sum(apps.filter((a) => a.status === 'coming'), (a) => a.seatPrice),
  }
}

// List-price value of the first n seats (no promo codes): early-bird first, regular price after.
export function revenueFor(n) {
  const early = Math.min(n, OFFER.earlySeats)
  return early * OFFER.earlyPrice + Math.max(0, n - early) * OFFER.price
}

// Buckets per day (or per hour for a one-day range), always including empty ones.
export function series(items, range, timeOf, valueOf = () => 1) {
  const buckets = []
  if (range.hourly) {
    for (let h = 0; h < 24; h++) buckets.push({ t: range.from.getTime() + h * 36e5, v: 0 })
    for (const it of items) {
      const h = new Date(timeOf(it)).getHours()
      buckets[h].v += valueOf(it)
    }
  } else {
    const idx = new Map()
    for (let d = new Date(range.from); d < range.to; d = addDays(d, 1)) { idx.set(dayKey(d), buckets.length); buckets.push({ t: d.getTime(), v: 0 }) }
    for (const it of items) {
      const i = idx.get(dayKey(timeOf(it)))
      if (i !== undefined) buckets[i].v += valueOf(it)
    }
  }
  return buckets
}

// Group rows and compute the standard columns per group.
export function breakdown(visits, keyOf, apps = []) {
  const m = new Map()
  for (const v of visits) {
    const k = keyOf(v) ?? 'Unknown'
    let g = m.get(k)
    if (!g) m.set(k, (g = { key: k, sessions: 0, visitors: new Set(), engaged: 0, active: 0, applyClicks: 0, formStarts: 0, submits: 0, ids: new Set() }))
    g.sessions++
    g.visitors.add(v.visitor_id)
    g.engaged += v.engaged ? 1 : 0
    g.active += v.active_ms || 0
    g.applyClicks += v.apply_clicked || v.visitedApply ? 1 : 0
    g.formStarts += v.form_started ? 1 : 0
    g.submits += v.form_submitted ? 1 : 0
    g.ids.add(v.id)
  }
  const appsByVisit = new Map(apps.filter((a) => a.visit_id).map((a) => [a.visit_id, a]))
  return [...m.values()]
    .map((g) => {
      const linked = [...g.ids].map((id) => appsByVisit.get(id)).filter(Boolean)
      const applications = Math.max(linked.length, g.submits)
      return {
        key: g.key, sessions: g.sessions, visitors: g.visitors.size,
        engagementRate: pct(g.engaged, g.sessions), avgActive: g.active / g.sessions,
        applyClicks: g.applyClicks, formStarts: g.formStarts, applications,
        coming: linked.filter((a) => a.status === 'coming').length,
        conversion: pct(applications, g.sessions),
      }
    })
    .sort((a, b) => b.sessions - a.sessions)
}

export function countBy(items, keyOf) {
  const m = new Map()
  for (const it of items) { const k = keyOf(it) ?? 'Unknown'; m.set(k, (m.get(k) || 0) + 1) }
  return [...m.entries()].map(([key, value]) => ({ key, value })).sort((a, b) => b.value - a.value)
}

// Total visible time and reach for each landing-page section.
export function sectionStats(visits) {
  const m = new Map()
  for (const v of visits) {
    for (const [k, ms] of Object.entries(v.sections || {})) {
      if (k.startsWith('/') && k !== '/apply') continue
      const g = m.get(k) || { key: k, reach: 0, ms: 0 }
      g.reach++
      g.ms += ms
      m.set(k, g)
    }
  }
  return [...m.values()].map((g) => ({ ...g, reachRate: pct(g.reach, visits.length), avgMs: g.ms / g.reach }))
}

// 7 × 24 grid of session starts (rows Mon..Sun).
export function weekHourGrid(visits) {
  const grid = Array.from({ length: 7 }, () => Array(24).fill(0))
  for (const v of visits) {
    const d = new Date(v.t)
    grid[(d.getDay() + 6) % 7][d.getHours()]++
  }
  return grid
}

export const SECTION_LABELS = {
  top: 'Hero', video: 'Video intro', 'for-you': 'For you', who: 'Who it’s for', learn: 'What you’ll learn',
  after: 'After the workshop', results: 'Results', about: 'About', details: 'Price & dates', faq: 'FAQ',
  apply: 'Apply CTA', footer: 'Footer', '/apply': 'Apply page', '/refund': 'Refund page', nav: 'Top nav', sticky: 'Sticky bar',
}
export const sectionLabel = (k) => SECTION_LABELS[k] ?? k

// ---------------------------------------------------------------- Formatting

export const fmtInt = (n) => Math.round(n).toLocaleString('en-US')
export const fmtPct = (n, d = 1) => `${(n * 100).toFixed(n && n < 0.1 ? d : n >= 1 ? 0 : d).replace(/\.0$/, '')}%`
export const fmtMoney = (n) => `${fmtInt(n)} ${OFFER.currency}`
export const fmtDur = (ms) => {
  if (!ms) return '0s'
  const s = Math.round(ms / 1000)
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`
}
export const fmtAxisDate = (t, hourly) =>
  hourly ? new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export function delta(cur, prev) {
  if (prev == null) return null
  if (!prev) return cur ? { dir: 'up', text: 'new' } : null
  const d = (cur - prev) / prev
  if (Math.abs(d) < 0.005) return { dir: 'flat', text: '0%' }
  return { dir: d > 0 ? 'up' : 'down', text: `${Math.abs(d * 100).toFixed(Math.abs(d) < 0.1 ? 1 : 0)}%` }
}

export function toCsv(columns, rows) {
  const esc = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }
  return [columns.map((c) => esc(c.label)).join(','), ...rows.map((r) => columns.map((c) => esc(c.csv ? c.csv(r) : r[c.key])).join(','))].join('\n')
}

export function download(name, text) {
  const url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
