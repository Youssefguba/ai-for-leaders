// Sends an application to Supabase through its REST API (no SDK needed).
// The publishable key may only insert into `applications` (see supabase/migrations).
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const isConfigured = Boolean(SUPABASE_URL && KEY)

export async function submitApplication(row) {
  if (!isConfigured) throw new Error('Supabase is not configured: set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY')
  const res = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/rest/v1/applications`, {
    method: 'POST',
    headers: {
      apikey: KEY,
      'Content-Type': 'application/json',
      // anon can't read rows back, so don't ask for them
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(row),
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Application insert failed (${res.status}) ${detail}`)
  }
}

// Payment screenshot -> private `payment-proofs` bucket. The public key can upload but never read it back.
// Returns the stored file name, which goes on the application as `payment_proof`.
export const PROOF_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif' }
export const PROOF_MAX_BYTES = 5 * 1024 * 1024

export async function uploadPaymentProof(file) {
  if (!isConfigured) throw new Error('Supabase is not configured')
  const ext = PROOF_TYPES[file.type]
  if (!ext) throw new Error(`Unsupported image type: ${file.type}`)
  const name = `${crypto.randomUUID()}.${ext}`
  const res = await fetch(`${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/payment-proofs/${name}`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': file.type, 'x-upsert': 'false' },
    body: file,
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Payment proof upload failed (${res.status}) ${detail}`)
  }
  return name
}
