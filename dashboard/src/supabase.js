import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'dashboard-auth' },
})

export const STATUSES = [
  { id: 'not_called', label: 'Not Called' },
  { id: 'called', label: 'Called' },
  { id: 'coming', label: 'Coming' },
  { id: 'rejected', label: 'Rejected' },
]
export const statusLabel = (id) => STATUSES.find((s) => s.id === id)?.label ?? id

export const LABELS = {
  ai_experience: { never: 'Never used it', tried: 'Tried ChatGPT a bit', weekly: 'Every week', daily: 'Every day' },
  source: { linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram', friend: 'Friend / colleague', other: 'Other' },
  role_type: { owner: 'Owner', ceo: 'CEO', manager: 'Manager', other: 'Other' },
  lang: { en: 'English', ar: 'Arabic' },
}
export const label = (field, v) => (v == null || v === '' ? '—' : LABELS[field]?.[v] ?? v)
