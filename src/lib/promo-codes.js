// Promo codes, shared by the site (/apply) and the dashboard.
// The database has the final say: a trigger re-checks `promo_code` on every application
// and sets promo_status / promo_discount_type / promo_discount_value / promo_note itself.

const env = import.meta.env
const CODE_RE = /^[A-Z0-9_-]{3,32}$/
const STORE_KEY = 'promo-code'

export const normalizeCode = (s) => String(s ?? '').trim().toUpperCase()
export const isCodeFormat = (s) => CODE_RE.test(s)

// ---------------------------------------------------------------- Public check

// -> { valid: true, code, discount_type, discount_value } or { valid: false, reason }.
// Throws when the check itself couldn't run (offline, server error).
export async function checkPromoCode(code) {
  if (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_PUBLISHABLE_KEY) throw new Error('Supabase is not configured')
  const res = await fetch(`${env.VITE_SUPABASE_URL.replace(/\/$/, '')}/rest/v1/rpc/check_promo_code`, {
    method: 'POST',
    headers: { apikey: env.VITE_SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_code: normalizeCode(code) }),
  })
  if (!res.ok) throw new Error(`Promo check failed (${res.status})`)
  return res.json()
}

// ---------------------------------------------------------------- Price and texts

// `promo` is anything with discount_type + discount_value, or null for no discount.
export function discountedPrice(price, promo) {
  if (!promo) return price
  const value = Number(promo.discount_value) || 0
  const off = promo.discount_type === 'percent' ? (price * value) / 100 : value
  return Math.max(0, Math.round(price - off))
}

export function discountLabel(promo, lang = 'en') {
  const n = Number(promo.discount_value).toLocaleString('en-US')
  if (promo.discount_type === 'percent') return lang === 'ar' ? `خصم ${n}%` : `${n}% off`
  return lang === 'ar' ? `خصم ${n} جنيه` : `${n} EGP off`
}

export const PROMO_ERRORS = {
  en: {
    not_found: 'We don’t know this code. Check the spelling or remove it.',
    inactive: 'This code isn’t active.',
    not_started: 'This code hasn’t started yet.',
    expired: 'This code has expired.',
    used_up: 'This code has been fully used.',
    network: 'We couldn’t check the code. Try again, or remove it to continue.',
    pending: 'Press Apply to use this code, or remove it.',
  },
  ar: {
    not_found: 'الكود ده مش موجود. راجع الكتابة أو شيله.',
    inactive: 'الكود ده مش شغال.',
    not_started: 'الكود ده لسه مابدأش.',
    expired: 'الكود ده خلص ميعاده.',
    used_up: 'الكود ده اتستخدم لحد آخره.',
    network: 'معرفناش نتأكد من الكود. جرّب تاني، أو شيله وكمّل.',
    pending: 'دوس «تطبيق» عشان تستخدم الكود، أو شيله.',
  },
}
export const promoError = (reason, lang = 'en') => {
  const texts = PROMO_ERRORS[lang] ?? PROMO_ERRORS.en
  return texts[reason] ?? texts.not_found
}

// The discount an application really got, or null. Invalid codes give no discount.
export const appliedPromo = (app) =>
  app?.promo_status === 'applied' ? { discount_type: app.promo_discount_type, discount_value: app.promo_discount_value } : null

// ---------------------------------------------------------------- ?promo=CODE links

// Called on every page load, so a code on a landing-page link survives the click through to /apply.
export function rememberPromoFromUrl() {
  const code = normalizeCode(new URLSearchParams(window.location.search).get('promo'))
  if (!isCodeFormat(code)) return
  try { sessionStorage.setItem(STORE_KEY, code) } catch { /* storage unavailable */ }
}

export function savedPromoCode() {
  const fromUrl = normalizeCode(new URLSearchParams(window.location.search).get('promo'))
  if (isCodeFormat(fromUrl)) return fromUrl
  try { return sessionStorage.getItem(STORE_KEY) ?? '' } catch { return '' }
}

export function forgetPromoCode() {
  try { sessionStorage.removeItem(STORE_KEY) } catch { /* storage unavailable */ }
}

// ---------------------------------------------------------------- Admin (dashboard)
// `db` is the dashboard's signed-in Supabase client; only admins get past row-level security.

const fail = (error) => {
  if (error.code === '23505') return new Error('A code with this name already exists.')
  return new Error(error.message)
}

export async function listPromoCodes(db) {
  const { data, error } = await db.from('promo_code_stats').select('*').order('created_at', { ascending: false })
  if (error) throw fail(error)
  return data
}

export async function createPromoCode(db, fields) {
  const { error } = await db.from('promo_codes').insert(fields)
  if (error) throw fail(error)
}

// RLS hides rows instead of erroring, so check that a row really changed.
export async function updatePromoCode(db, id, fields) {
  const { data, error } = await db.from('promo_codes').update(fields).eq('id', id).select('id')
  if (error) throw fail(error)
  if (!data.length) throw new Error('Nothing was saved. The code may have been deleted.')
}

export async function deletePromoCode(db, id) {
  const { data, error } = await db.from('promo_codes').delete().eq('id', id).select('id')
  if (error) throw fail(error)
  if (!data.length) throw new Error('Nothing was deleted. The code may already be gone.')
}
