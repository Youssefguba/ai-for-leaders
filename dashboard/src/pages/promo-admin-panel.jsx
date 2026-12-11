import { useCallback, useEffect, useState } from 'react'
import { Card, PageHead } from '../components/ui.jsx'
import { DEMO, OFFER, fmtMoney } from '../lib/data.js'
import { supabase, statusLabel } from '../supabase.js'
import { appliedPromo, createPromoCode, deletePromoCode, discountLabel, isCodeFormat, listPromoCodes, normalizeCode, updatePromoCode } from '../../../src/lib/promo-codes.js'

const STATES = { live: 'Live', scheduled: 'Scheduled', expired: 'Expired', used_up: 'Used up', inactive: 'Off' }
// Why the database refused a code (applications.promo_note).
export const PROMO_NOTES = { not_found: 'doesn’t exist', inactive: 'was turned off', not_started: 'hadn’t started', expired: 'had expired', used_up: 'was used up' }

// `import.meta.env.DEV` is repeated here so the demo data is dropped from the production build.
const api = import.meta.env.DEV && DEMO
  ? { list: async () => (await import('../lib/demo.js')).demoPromo.list(), create: async (f) => (await import('../lib/demo.js')).demoPromo.create(f), update: async (id, f) => (await import('../lib/demo.js')).demoPromo.update(id, f), remove: async (id) => (await import('../lib/demo.js')).demoPromo.remove(id) }
  : { list: () => listPromoCodes(supabase), create: (f) => createPromoCode(supabase, f), update: (id, f) => updatePromoCode(supabase, id, f), remove: (id) => deletePromoCode(supabase, id) }

const fmtDate = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : null)

function dates(c) {
  const from = fmtDate(c.starts_at), to = fmtDate(c.expires_at)
  if (from && to) return `${from} → ${to}`
  if (to) return `Until ${to}`
  return from ? `From ${from}` : 'No end date'
}

export default function PromoCodes({ ctx }) {
  const [codes, setCodes] = useState(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null) // null | 'new' | code row
  const [usersOf, setUsersOf] = useState(null) // code id
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async () => {
    try {
      setCodes(await api.list())
      setError('')
    } catch (e) {
      setError(e.message)
    }
  }, [])

  // Also re-read whenever the dashboard refreshes its data, so use counts stay current.
  useEffect(() => { load() }, [load, ctx.all.apps])

  async function toggle(c) {
    setBusyId(c.id)
    try {
      await api.update(c.id, { is_active: !c.is_active })
      await load()
    } catch (e) {
      setError(e.message)
    }
    setBusyId(null)
  }

  const closeForm = useCallback(() => setEditing(null), [])
  const selected = codes?.find((c) => c.id === usersOf)

  return (
    <>
      <PageHead title="Promo codes" sub="Discounts people can use on the application form.">
        <button className="btn primary" onClick={() => setEditing('new')}>Add code</button>
      </PageHead>

      {error && <p className="error" role="alert">{error}</p>}

      <div className="card table-wrap">
        <table className="promo-table">
          <thead>
            <tr>
              <th>Code</th>
              <th>Discount</th>
              <th>State</th>
              <th className="hide-sm">Used</th>
              <th className="hide-md">Dates</th>
              <th><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {codes?.map((c) => (
              <tr key={c.id} className="static">
                <td>
                  <span className="strong mono">{c.code}</span>
                  {c.description && <span className="promo-desc muted small" dir="auto">{c.description}</span>}
                </td>
                <td className="mono">{discountLabel(c)}</td>
                <td><span className="pill" data-promo={c.state}>{STATES[c.state] ?? c.state}</span></td>
                <td className="hide-sm mono">
                  {c.uses}{c.max_uses ? ` / ${c.max_uses}` : ''}
                  {c.invalid_attempts > 0 && <span className="muted small"> · {c.invalid_attempts} refused</span>}
                </td>
                <td className="hide-md muted small">{dates(c)}</td>
                <td>
                  <div className="promo-actions">
                    <button className="btn ghost sm" aria-pressed={usersOf === c.id} onClick={() => setUsersOf(usersOf === c.id ? null : c.id)}>Who used it</button>
                    <button className="btn ghost sm" disabled={busyId === c.id} onClick={() => toggle(c)}>{c.is_active ? 'Turn off' : 'Turn on'}</button>
                    <button className="btn ghost sm" onClick={() => setEditing(c)}>Edit</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!codes && !error && <p className="empty muted">Loading codes…</p>}
        {codes?.length === 0 && <p className="empty muted">No promo codes yet. Add one to start.</p>}
      </div>

      {selected && <WhoUsedIt code={selected} apps={ctx.all.apps} onClose={() => setUsersOf(null)} />}
      {editing && <CodeForm row={editing === 'new' ? null : editing} onClose={closeForm} onDone={() => { closeForm(); load() }} />}
    </>
  )
}

// ---------------------------------------------------------------- Who used it

function WhoUsedIt({ code, apps, onClose }) {
  const people = apps.filter((a) => a.promo_code_id === code.id).sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  return (
    <Card title={`Who used ${code.code}`} sub="Rejected applicants don’t count towards the limit." action={<button className="btn ghost sm" onClick={onClose}>Close</button>}>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Name</th><th className="hide-sm">Applied</th><th>Status</th><th>Code result</th></tr>
          </thead>
          <tbody>
            {people.map((a) => {
              const got = appliedPromo(a)
              return (
                <tr key={a.id} className="static">
                  <td dir="auto"><span className="strong">{a.full_name}</span><span className="promo-desc muted small">{a.phone}</span></td>
                  <td className="hide-sm muted">{fmtDate(a.created_at)}</td>
                  <td><span className="pill" data-status={a.status}>{statusLabel(a.status)}</span></td>
                  <td>{got ? discountLabel(got) : <span className="promo-bad">No discount: code {PROMO_NOTES[a.promo_note] ?? 'wasn’t valid'}</span>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!people.length && <p className="empty muted small">No one has used this code yet.</p>}
      </div>
    </Card>
  )
}

// ---------------------------------------------------------------- Add / edit popup

// <input type="datetime-local"> works in local time without a zone.
const toLocal = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  return new Date(d - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16)
}
const toIso = (local) => (local ? new Date(local).toISOString() : null)

function CodeForm({ row, onClose, onDone }) {
  const [f, setF] = useState(() => ({
    code: row?.code ?? '', description: row?.description ?? '', discount_type: row?.discount_type ?? 'percent',
    discount_value: row ? String(row.discount_value) : '', starts_at: toLocal(row?.starts_at), expires_at: toLocal(row?.expires_at),
    max_uses: row?.max_uses ? String(row.max_uses) : '', is_active: row?.is_active ?? true,
  }))
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [msg, setMsg] = useState('')
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  function problem() {
    const value = Number(f.discount_value)
    const uses = Number(f.max_uses)
    if (!isCodeFormat(normalizeCode(f.code))) return 'The code needs 3 to 32 letters (A–Z), numbers, dashes or underscores.'
    if (!(value > 0)) return 'Enter a discount above 0.'
    if (f.discount_type === 'percent' && value > 100) return 'A percentage can’t be above 100.'
    if (f.max_uses && !(Number.isInteger(uses) && uses > 0)) return 'Max uses must be a whole number above 0, or empty.'
    if (f.starts_at && f.expires_at && f.expires_at <= f.starts_at) return 'The expiry must be after the start.'
    return ''
  }

  async function run(action) {
    setBusy(true)
    setMsg('')
    try {
      await action()
      onDone()
    } catch (e) {
      setMsg(e.message)
      setBusy(false)
    }
  }

  function save(e) {
    e.preventDefault()
    const bad = problem()
    if (bad) return setMsg(bad)
    const fields = {
      code: normalizeCode(f.code), description: f.description.trim() || null, discount_type: f.discount_type, discount_value: Number(f.discount_value),
      starts_at: toIso(f.starts_at), expires_at: toIso(f.expires_at), max_uses: f.max_uses ? Number(f.max_uses) : null, is_active: f.is_active,
    }
    run(() => (row ? api.update(row.id, fields) : api.create(fields)))
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal card" role="dialog" aria-modal="true" aria-labelledby="promo-title" onSubmit={save} noValidate>
        <div className="modal-head">
          <h2 id="promo-title">{row ? `Edit ${row.code}` : 'Add promo code'}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>✕</button>
        </div>

        <div className="promo-form">
          <label className="wide">Code<input className="promo-input" value={f.code} onChange={set('code')} maxLength={32} placeholder="e.g. FRIENDS20" autoFocus={!row} autoComplete="off" spellCheck={false} /></label>
          <label>Discount type
            <select value={f.discount_type} onChange={set('discount_type')}>
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed amount ({OFFER.currency})</option>
            </select>
          </label>
          <label>{f.discount_type === 'percent' ? 'Percent off' : `${OFFER.currency} off`}<input type="number" min="0" step="any" inputMode="decimal" value={f.discount_value} onChange={set('discount_value')} /></label>
          <label>Starts (optional)<input type="datetime-local" value={f.starts_at} onChange={set('starts_at')} /></label>
          <label>Expires (optional)<input type="datetime-local" value={f.expires_at} onChange={set('expires_at')} /></label>
          <label>Max uses (optional)<input type="number" min="1" step="1" inputMode="numeric" placeholder="No limit" value={f.max_uses} onChange={set('max_uses')} /></label>
          <label className="wide">Note for you (optional)<input dir="auto" value={f.description} onChange={set('description')} maxLength={200} /></label>
          <label className="promo-active wide"><input type="checkbox" checked={f.is_active} onChange={set('is_active')} /> Code is on</label>
        </div>
        {row?.uses > 0 && <p className="muted small">People who already used this code keep the discount they got.</p>}

        {msg && <p className="error small" role="alert">{msg}</p>}
        {confirming ? (
          <div className="note promo-confirm">
            <span>Delete {row.code} for good? This can’t be undone. {row.uses > 0 ? `The ${row.uses} ${row.uses === 1 ? 'person' : 'people'} who used it keep their discount.` : 'You can turn it off instead.'}</span>
            <div className="row-gap">
              <button type="button" className="btn sm promo-delete" disabled={busy} onClick={() => run(() => api.remove(row.id))}>Delete code</button>
              <button type="button" className="btn ghost sm" disabled={busy} onClick={() => setConfirming(false)}>Keep it</button>
            </div>
          </div>
        ) : (
          <div className="save-row">
            {row && <button type="button" className="btn ghost promo-delete promo-left" onClick={() => setConfirming(true)}>Delete</button>}
            <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
            <button className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        )}
      </form>
    </div>
  )
}

// ---------------------------------------------------------------- Used on Registrations

// One line for the person popup: the discount they got, or a warning when the code was refused.
export function PromoResult({ app }) {
  const got = appliedPromo(app)
  if (got) return <p><span className="strong mono">{app.promo_code}</span> · {discountLabel(got)}{app.seatPrice != null && ` · pays ${fmtMoney(app.seatPrice)}`}</p>
  return (
    <p className="note">
      <span className="strong mono">{app.promo_code}</span> {PROMO_NOTES[app.promo_note] ?? 'wasn’t valid'} when they applied, so no discount was saved.
      They may have paid a lower price: check the amount on the receipt.
    </p>
  )
}
