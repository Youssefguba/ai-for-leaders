// Synthetic data for `npm run dev` with ?demo in the URL, so the dashboard can be
// checked without signing in. Only imported in dev (see App.jsx); not in the build.

let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const pick = (a) => a[Math.floor(rnd() * a.length)]
const weighted = (pairs) => { let r = rnd() * pairs.reduce((s, p) => s + p[1], 0); for (const [v, w] of pairs) if ((r -= w) <= 0) return v; return pairs[0][0] }
const id = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (rnd() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16) })

const SECTIONS = ['top', 'video', 'for-you', 'who', 'learn', 'after', 'results', 'about', 'details', 'faq', 'apply']
const NAMES = ['Omar Hassan', 'Sara Adel', 'Mona Fathy', 'Karim Nabil', 'Youssef Samir', 'Nour Ali', 'Hany Mostafa', 'Laila Kamal', 'Ahmed Reda', 'Dina Saleh', 'Tamer Ezz', 'Rania Fouad']

export function demoData() {
  seed = 7
  const visits = []
  const apps = []
  const now = Date.now()
  const visitors = Array.from({ length: 420 }, () => id())
  for (let d = 45; d >= 0; d--) {
    const n = Math.round(8 + (45 - d) * 0.9 + rnd() * 12 + (d % 7 === 4 ? 10 : 0))
    for (let i = 0; i < n; i++) {
      const start = now - d * 864e5 - rnd() * 864e5
      if (start > now) continue
      const src = weighted([['ig', 3], ['fb', 4], ['li', 5], ['wa', 2], ['google', 1.5], ['direct', 4], ['utm', 3]])
      const v = {
        id: id(), visitor_id: pick(visitors), visit_number: weighted([[1, 7], [2, 2], [3, 1]]), started_at: new Date(start).toISOString(),
        is_bot: false, country: null, timezone: weighted([['Africa/Cairo', 12], ['Asia/Riyadh', 2], ['Asia/Dubai', 1.5], ['Europe/London', 0.5]]),
        device_type: weighted([['mobile', 7], ['desktop', 3], ['tablet', 0.4]]), os: null, browser: null, site_lang: weighted([['ar', 6], ['en', 4]]),
        referrer: null, landing_path: weighted([['/', 9], ['/apply', 1]]), utm_source: null, utm_medium: null, utm_campaign: null, utm_content: null,
        screen_w: 0,
      }
      v.os = v.device_type === 'desktop' ? weighted([['Windows', 6], ['macOS', 4]]) : weighted([['Android', 6], ['iOS', 4]])
      v.screen_w = v.device_type === 'desktop' ? pick([1366, 1440, 1536, 1920]) : v.device_type === 'tablet' ? 820 : pick([390, 412, 393, 360])
      v.browser = { ig: 'Instagram', fb: 'Facebook', li: v.device_type === 'desktop' ? 'Chrome' : 'LinkedIn', wa: 'WhatsApp' }[src] ?? (v.os === 'iOS' || v.os === 'macOS' ? 'Safari' : 'Chrome')
      if (src === 'li') v.referrer = 'https://www.linkedin.com/'
      if (src === 'google') v.referrer = 'https://www.google.com/'
      if (src === 'utm') Object.assign(v, weighted([[{ utm_source: 'facebook', utm_medium: 'paid', utm_campaign: 'ai-workshop-dec', utm_content: 'video-ad' }, 3], [{ utm_source: 'linkedin', utm_medium: 'social', utm_campaign: 'ai-workshop-dec', utm_content: 'founder-post' }, 3], [{ utm_source: 'newsletter', utm_medium: 'email', utm_campaign: 'early-bird' }, 1]]))
      const q = (src === 'li' ? 1.6 : src === 'utm' ? 1.3 : src === 'ig' ? 0.7 : 1) * (v.device_type === 'desktop' ? 1.3 : 1)
      const active = Math.round(Math.min(900e3, (rnd() ** 2) * 300e3 * q))
      const depth = Math.min(100, Math.round((active / 240e3) * 100 + rnd() * 30))
      const reached = SECTIONS.slice(0, Math.max(1, Math.round((depth / 100) * SECTIONS.length)))
      const sections = Object.fromEntries(reached.map((s) => [s, Math.round(active / reached.length * (0.5 + rnd()))]))
      const applyClicked = depth > 40 && rnd() < 0.35 * q
      const formStarted = applyClicked && rnd() < 0.55
      const submitted = formStarted && rnd() < 0.5
      const clicks = []
      if (rnd() < 0.4) clicks.push({ kind: 'faq', label: pick(['Is it online?', 'Can I get a refund?', 'Do I need a laptop?']), section: 'faq' })
      if (rnd() < 0.25) clicks.push({ kind: 'button', label: 'Play video', section: 'video' })
      const ctaSrc = applyClicked ? weighted([['sticky', 4], ['top', 3], ['details', 2], ['nav', 1.5], ['apply', 1]]) : null
      if (applyClicked) clicks.push({ kind: 'apply', label: 'Book now', section: ctaSrc })
      Object.assign(v, {
        created_at: v.started_at, last_seen_at: new Date(start + active + 5000).toISOString(), duration_ms: active + 5000, active_ms: active, max_scroll_pct: depth,
        pages: [{ path: v.landing_path }, ...(applyClicked && v.landing_path === '/' ? [{ path: '/apply' }] : [])], sections, clicks,
        apply_clicked: applyClicked, apply_clicks: applyClicked ? 1 : 0, first_apply_source: ctaSrc, form_started: formStarted, form_submitted: submitted,
      })
      visits.push(v)
      if (submitted) {
        const at = new Date(start + active).toISOString()
        apps.push({
          id: id(), created_at: at, visit_id: v.id, full_name: pick(NAMES), phone: '+20 100 000 0000', email: 'demo@example.com',
          job_title: pick(['CEO', 'Founder', 'Marketing Manager', 'Ops Director']), company: pick(['Nile Foods', 'Delta Tech', 'Cairo Retail', 'Sphinx Labs']),
          ai_experience: pick(['never', 'tried', 'weekly', 'daily']), source: { ig: 'instagram', fb: 'facebook', li: 'linkedin', wa: 'friend' }[src] ?? 'other',
          lang: v.site_lang, pain_point: 'Weekly reports', company_size: pick(['1-10', '11-50', '51-200']),
          status: weighted([['not_called', 3], ['called', 2], ['coming', 1.2], ['rejected', 0.6]]), notes: null, updated_at: at,
        })
      }
    }
  }
  // Some people started the form and left: what they typed is kept on the visit.
  visits.filter((v) => v.form_started && !v.form_submitted).forEach((v, i) => {
    const steps = ['full_name', 'phone', 'email', 'job_title', 'company', 'ai_experience', 'pain_point']
    const n = 1 + (i % steps.length)
    const all = { full_name: pick(NAMES), phone: `010${String(10000000 + i * 7919).slice(0, 8)}`, email: `lead${i}@example.com`, job_title: pick(['CEO', 'Founder', 'Sales Manager']),
      company: pick(['Nile Foods', 'Delta Tech', 'Cairo Retail']), ai_experience: pick(['never', 'tried', 'weekly']), pain_point: 'Following up on client emails every morning' }
    v.form_draft = { ...Object.fromEntries(steps.slice(0, n).map((k) => [k, all[k]])), last_field: steps[n - 1], updated_at: v.last_seen_at }
  })
  visits.sort((a, b) => new Date(a.started_at) - new Date(b.started_at))
  // A couple of people on the site right now.
  visits.at(-1).last_seen_at = new Date().toISOString()
  // Promo codes on some applications, filled in the way the database trigger does it.
  apps.forEach((a, i) => {
    if (i % 4 === 1) Object.assign(a, { promo_code: 'FRIENDS20', promo_code_id: 'demo-1', promo_status: 'applied', promo_discount_type: 'percent', promo_discount_value: 20 })
    if (i % 9 === 4) Object.assign(a, { promo_code: 'EARLY1000', promo_code_id: 'demo-2', promo_status: 'invalid', promo_note: 'expired' })
  })
  demoApps = apps
  return { visits, apps }
}

// In-memory stand-in for the promo_codes table and the promo_code_stats view.
let demoApps = []
const daysFromNow = (d) => new Date(Date.now() + d * 864e5).toISOString()
let demoCodes = [
  { id: 'demo-1', code: 'FRIENDS20', description: 'Friends and past clients', discount_type: 'percent', discount_value: 20, is_active: true, starts_at: null, expires_at: daysFromNow(14), max_uses: 100 },
  { id: 'demo-2', code: 'EARLY1000', description: null, discount_type: 'fixed', discount_value: 1000, is_active: true, starts_at: daysFromNow(-30), expires_at: daysFromNow(-2), max_uses: null },
  { id: 'demo-3', code: 'SPEAKER', description: 'Free seat for speakers', discount_type: 'percent', discount_value: 100, is_active: false, starts_at: null, expires_at: null, max_uses: 2 },
]
export const demoPromo = {
  list: () => demoCodes.map((c) => {
    const mine = demoApps.filter((a) => a.promo_code_id === c.id)
    const uses = mine.filter((a) => a.promo_status === 'applied' && a.status !== 'rejected').length
    const state = !c.is_active ? 'inactive' : c.starts_at && new Date(c.starts_at) > new Date() ? 'scheduled' : c.expires_at && new Date(c.expires_at) <= new Date() ? 'expired' : c.max_uses && uses >= c.max_uses ? 'used_up' : 'live'
    return { ...c, uses, invalid_attempts: mine.filter((a) => a.promo_status === 'invalid').length, state }
  }),
  create: (f) => { demoCodes = [{ id: id(), ...f }, ...demoCodes] },
  update: (cid, f) => { demoCodes = demoCodes.map((c) => (c.id === cid ? { ...c, ...f } : c)) },
  remove: (cid) => { demoCodes = demoCodes.filter((c) => c.id !== cid) },
}
