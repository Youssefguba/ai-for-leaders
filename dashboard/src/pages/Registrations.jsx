import { useEffect, useMemo, useState } from 'react'
import { PageHead } from '../components/ui.jsx'
import { DEMO, OFFER, autoFee, download, feeOf, fmtInt, fmtMoney, toCsv } from '../lib/data.js'
import { PROMO_NOTES, PromoResult } from './promo-admin-panel.jsx'
import { appliedPromo, discountLabel } from '../../../src/lib/promo-codes.js'
import { supabase, STATUSES, statusLabel, label } from '../supabase.js'

const CSV_COLS = [
  { key: 'created_at', label: 'Registered' }, { key: 'full_name', label: 'Name' }, { key: 'phone', label: 'Phone' }, { key: 'email', label: 'Email' },
  { key: 'job_title', label: 'Job title' }, { key: 'company', label: 'Company' }, { key: 'status', label: 'Status', csv: (r) => statusLabel(r.status) },
  { key: 'ai_experience', label: 'AI use', csv: (r) => label('ai_experience', r.ai_experience) }, { key: 'source', label: 'Heard from', csv: (r) => label('source', r.source) },
  { key: 'pain_point', label: 'Task to hand to AI' }, { key: 'notes', label: 'Comment' },
  { key: 'payment_proof', label: 'Payment proof', csv: (r) => (r.payment_proof ? 'Yes' : 'No') },
  { key: 'fee', label: 'Fee (EGP)', csv: feeOf }, { key: 'is_vip', label: 'VIP', csv: (r) => (r.is_vip ? 'Yes' : 'No') }, { key: 'manual', label: 'Added by hand', csv: (r) => (r.manual ? 'Yes' : 'No') },
  { key: 'promo_code', label: 'Promo code' },
  { key: 'promo_status', label: 'Promo result', csv: (r) => (!r.promo_code ? '' : appliedPromo(r) ? discountLabel(appliedPromo(r)) : `Refused: ${PROMO_NOTES[r.promo_note] ?? 'not valid'}`) },
]

// ---------------------------------------------------------------- Dashboard

const fmtDate = (d) =>
  d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'

export default function Registrations({ ctx }) {
  const rows = useMemo(() => [...ctx.all.apps].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)), [ctx.all.apps])
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState(null)
  const [adding, setAdding] = useState(false)

  const counts = useMemo(() => {
    const c = { all: rows.length }
    STATUSES.forEach((s) => (c[s.id] = rows.filter((r) => r.status === s.id).length))
    return c
  }, [rows])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (filter === 'all' || r.status === filter) &&
        (!q || [r.full_name, r.email, r.phone, r.company, r.job_title, r.promo_code].some((v) => v?.toLowerCase().includes(q))),
    )
  }, [rows, filter, query])

  const open = rows.find((r) => r.id === openId)

  return (
    <>
      <PageHead title="Registrations" sub="Everyone who applied. Open a person to call, update their status or add a comment.">
        <button className="btn primary" onClick={() => setAdding(true)}>Add attendee</button>
      </PageHead>

      <section className="stats">
        {[{ id: 'all', label: 'All' }, ...STATUSES].map((s) => (
          <button key={s.id} className={`stat ${filter === s.id ? 'on' : ''}`} data-status={s.id} onClick={() => setFilter(s.id)}>
            <span className="stat-n">{counts[s.id]}</span>
            <span className="stat-l">{s.label}</span>
          </button>
        ))}
      </section>

      <div className="toolbar">
        <input className="search" placeholder="Search name, email, phone, company…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="btn ghost" disabled={!shown.length} onClick={() => download('registrations.csv', toCsv(CSV_COLS, shown))}>
          Export CSV
        </button>
      </div>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th className="hide-sm">Phone</th>
              <th className="hide-sm">Email</th>
              <th className="hide-md">Job / Company</th>
              <th className="hide-md">Registered</th>
              <th className="hide-sm">Payment</th>
              <th>Status</th>
              <th className="hide-sm">Comment</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} onClick={() => setOpenId(r.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpenId(r.id)}>
                <td dir="auto">
                  <span className="strong">{r.full_name}</span>{r.is_vip && <span className="vip">VIP</span>}
                  <span className="show-sm mono muted small">{r.phone}</span>
                  {r.promo_status === 'invalid' && <span className="show-sm small promo-bad">⚠ {r.promo_code} refused</span>}
                </td>
                <td className="mono hide-sm">{r.phone || '—'}</td>
                <td className="hide-sm">{r.email || '—'}</td>
                <td className="hide-md" dir="auto">
                  {r.job_title}{r.job_title && r.company && ' · '}<span className="muted">{r.company || (!r.job_title && '—')}</span>
                </td>
                <td className="hide-md muted">{fmtDate(r.created_at)}</td>
                <td className="hide-sm">
                  {r.payment_proof ? <span className="proof-yes">✓ Receipt</span> : r.fee == null && <span className="muted">—</span>}
                  {r.fee != null && <span className="promo-desc small mono">{Number(r.fee) ? fmtMoney(Number(r.fee)) : 'Free'}</span>}
                  {r.promo_code && (
                    <span className={`promo-desc small ${r.promo_status === 'invalid' ? 'promo-bad' : 'muted'}`}>
                      {r.promo_status === 'invalid' ? `⚠ ${r.promo_code} refused` : r.promo_code}
                    </span>
                  )}
                </td>
                <td>
                  <span className="pill" data-status={r.status}>{statusLabel(r.status)}</span>
                </td>
                <td className="hide-sm muted clip" dir="auto">{r.notes || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && (
          <p className="empty muted">{rows.length ? 'No one matches this filter.' : 'No registrations yet.'}</p>
        )}
      </div>

      {adding && <AddAttendee onClose={() => setAdding(false)} onAdded={ctx.addApp} />}
      {open && (
        <PersonModal
          row={open}
          onClose={() => setOpenId(null)}
          onSaved={ctx.updateApp}
        />
      )}
    </>
  )
}

// ---------------------------------------------------------------- Fee

// VIP switch + fee. An empty fee means the automatic price (seat price minus promo code).
const cleanFee = (v) => (String(v).trim() === '' ? null : Number(v))
const feeProblem = (v) => (cleanFee(v) !== null && !(cleanFee(v) >= 0 && cleanFee(v) <= 1e6) ? 'The fee must be a number, 0 or more.' : '')

function FeeFields({ vip, fee, auto, onChange }) {
  return (
    <div className="promo-form fee-form">
      <label>Fee ({OFFER.currency})
        <input type="number" min="0" step="any" inputMode="decimal" value={fee} placeholder={`${fmtInt(auto)} (automatic)`} onChange={(e) => onChange({ vip, fee: e.target.value })} />
      </label>
      <label className="promo-active fee-vip">
        <input type="checkbox" checked={vip} onChange={(e) => onChange({ vip: e.target.checked, fee: e.target.checked ? '0' : '' })} /> VIP guest (free)
      </label>
    </div>
  )
}

// ---------------------------------------------------------------- Add attendee

function AddAttendee({ onClose, onAdded }) {
  const [f, setF] = useState({ full_name: '', phone: '', email: '', job_title: '', company: '', notes: '', status: 'coming' })
  const [pay, setPay] = useState({ vip: false, fee: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  // Same rules as the database.
  function problem(v) {
    if (v.full_name.length < 2) return 'Enter the person’s name.'
    if (v.phone && !/^\+?[0-9 -]{8,20}$/.test(v.phone)) return 'Enter a valid phone number, or leave it empty.'
    if (v.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) return 'Enter a valid email, or leave it empty.'
    if (v.job_title.length === 1) return 'The job title needs at least 2 letters.'
    return feeProblem(pay.fee)
  }

  async function save(e) {
    e.preventDefault()
    const v = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.trim()]))
    v.phone = v.phone.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf))
    const bad = problem(v)
    if (bad) return setMsg(bad)
    const row = { ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x || null])), manual: true, is_vip: pay.vip, fee: cleanFee(pay.fee) ?? OFFER.seatPrice }
    setBusy(true)
    setMsg('')
    const { data, error } = import.meta.env.DEV && DEMO
      ? { data: { ...row, id: crypto.randomUUID(), created_at: new Date().toISOString() } }
      : await supabase.from('applications').insert(row).select().single()
    setBusy(false)
    if (error) return setMsg(error.message)
    onAdded(data)
    onClose()
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal card" role="dialog" aria-modal="true" aria-labelledby="add-title" onSubmit={save} noValidate>
        <div className="modal-head">
          <h2 id="add-title">Add attendee</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        <div className="promo-form">
          <label className="wide">Full name<input dir="auto" value={f.full_name} onChange={set('full_name')} maxLength={120} autoFocus autoComplete="off" /></label>
          <label>Phone (optional)<input type="tel" value={f.phone} onChange={set('phone')} maxLength={20} autoComplete="off" /></label>
          <label>Email (optional)<input type="email" value={f.email} onChange={set('email')} maxLength={200} autoComplete="off" /></label>
          <label>Job title (optional)<input dir="auto" value={f.job_title} onChange={set('job_title')} maxLength={120} autoComplete="off" /></label>
          <label>Company (optional)<input dir="auto" value={f.company} onChange={set('company')} maxLength={160} autoComplete="off" /></label>
        </div>
        <FeeFields {...pay} auto={OFFER.seatPrice} onChange={setPay} />
        <div className="promo-form">
          <label>Status
            <select value={f.status} onChange={set('status')}>{STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
          </label>
          <label className="wide">Comment (optional)<textarea dir="auto" rows={2} value={f.notes} onChange={set('notes')} placeholder="e.g. Paid cash, 1,000 EGP discount" /></label>
        </div>
        <p className="muted small">“Coming” takes a seat and counts the fee as income.</p>
        {msg && <p className="error small" role="alert">{msg}</p>}
        <div className="save-row">
          <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? 'Adding…' : 'Add attendee'}</button>
        </div>
      </form>
    </div>
  )
}

// ---------------------------------------------------------------- Popup

function Field({ name, children, wide }) {
  return (
    <div className={`field ${wide ? 'wide' : ''}`}>
      <dt>{name}</dt>
      <dd dir="auto">{children ?? '—'}</dd>
    </div>
  )
}

// Receipt screenshot from the private `payment-proofs` bucket, via a short-lived signed URL.
function PaymentProof({ path }) {
  const [url, setUrl] = useState(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    setUrl(null)
    setErr('')
    if (!path) return
    let live = true
    supabase.storage
      .from('payment-proofs')
      .createSignedUrl(path, 60 * 60)
      .then(({ data, error }) => {
        if (!live) return
        if (error) setErr(error.message)
        else setUrl(data.signedUrl)
      })
    return () => { live = false }
  }, [path])

  if (!path) return <p className="muted small">No receipt attached.</p>
  if (err) return <p className="error small">Couldn’t load the receipt: {err}</p>
  if (!url) return <p className="muted small">Loading receipt…</p>
  return (
    <a className="proof" href={url} target="_blank" rel="noreferrer" title="Open full size">
      <img src={url} alt="InstaPay payment receipt" />
      <span className="small muted">Open full size ↗</span>
    </a>
  )
}

const fmtMs = (ms) => (ms ? `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s` : '—')

function PersonModal({ row, onClose, onSaved }) {
  const [status, setStatus] = useState(row.status)
  const [notes, setNotes] = useState(row.notes ?? '')
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [visit, setVisit] = useState(null)
  const savedFee = row.fee == null ? '' : String(Number(row.fee))
  const [pay, setPay] = useState({ vip: Boolean(row.is_vip), fee: savedFee })
  const dirty = status !== row.status || notes !== (row.notes ?? '') || pay.vip !== Boolean(row.is_vip) || pay.fee !== savedFee

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  useEffect(() => {
    if (!row.visit_id) return
    supabase
      .from('visits')
      .select('country, ip, device_type, os, browser, referrer, landing_path, utm_source, utm_medium, utm_campaign, active_ms, visit_number')
      .eq('id', row.visit_id)
      .maybeSingle()
      .then(({ data }) => setVisit(data))
  }, [row.visit_id])

  async function save() {
    if (feeProblem(pay.fee)) return setMsg(feeProblem(pay.fee))
    setSaving(true)
    setMsg('')
    const { data, error } = await supabase
      .from('applications')
      .update({ status, notes: notes.trim() || null, is_vip: pay.vip, fee: cleanFee(pay.fee), updated_at: new Date().toISOString() })
      .eq('id', row.id)
      .select()
      .single()
    setSaving(false)
    if (error) return setMsg(error.message)
    onSaved(data)
    setNotes(data.notes ?? '')
    setPay({ vip: data.is_vip, fee: data.fee == null ? '' : String(Number(data.fee)) })
    setMsg('Saved')
  }

  const wa = row.phone?.replace(/[^0-9]/g, '')

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal card" role="dialog" aria-modal="true" aria-labelledby="m-title">
        <div className="modal-head">
          <div>
            <h2 id="m-title" dir="auto">{row.full_name}</h2>
            <p className="muted small" dir="auto">
              {[row.manual && 'Added by hand', row.job_title, row.company].filter(Boolean).join(' · ')}
            </p>
          </div>
          <button className="icon-btn" aria-label="Close" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="quick">
          {row.phone && <a className="btn ghost" href={`tel:${row.phone}`}>Call</a>}
          {row.phone && <a className="btn ghost" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">WhatsApp</a>}
          {row.email && <a className="btn ghost" href={`mailto:${row.email}`}>Email</a>}
        </div>

        <div className="modal-body">
          <h3>Payment receipt</h3>
          <PaymentProof path={row.payment_proof} />

          {row.promo_code && (
            <>
              <h3>Promo code</h3>
              <PromoResult app={row} />
            </>
          )}

          <h3>Fee</h3>
          <FeeFields {...pay} auto={autoFee(row)} onChange={setPay} />

          <h3>Status</h3>
          <div className="seg">
            {STATUSES.map((s) => (
              <button key={s.id} className={status === s.id ? 'on' : ''} data-status={s.id} onClick={() => setStatus(s.id)}>
                {s.label}
              </button>
            ))}
          </div>

          <h3>Comment</h3>
          <textarea dir="auto" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes from the call…" />

          <div className="save-row">
            {msg && <span className={msg === 'Saved' ? 'ok small' : 'error small'}>{msg}</span>}
            <button className="btn primary" onClick={save} disabled={saving || !dirty}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>

          <h3>Details</h3>
          <dl className="grid">
            <Field name="Phone"><span className="mono">{row.phone}</span></Field>
            <Field name="Email">{row.email}</Field>
            <Field name="Job title">{row.job_title}</Field>
            <Field name="Company">{row.company}</Field>
            <Field name="Role">{label('role_type', row.role_type)}</Field>
            <Field name="Company size">{row.company_size}</Field>
            <Field name="AI use today">{label('ai_experience', row.ai_experience)}</Field>
            <Field name="Heard from">{label('source', row.source)}</Field>
            <Field name="Form language">{label('lang', row.lang)}</Field>
            <Field name="Registered">{fmtDate(row.created_at)}</Field>
            <Field name="Task to hand to AI" wide>{row.pain_point}</Field>
          </dl>

          {visit && (
            <>
              <h3>Visit</h3>
              <dl className="grid">
                <Field name="Country">{visit.country}</Field>
                <Field name="Device">{[visit.device_type, visit.os, visit.browser].filter(Boolean).join(' · ')}</Field>
                <Field name="Time on site">{fmtMs(visit.active_ms)}</Field>
                <Field name="Visit #">{visit.visit_number}</Field>
                <Field name="UTM">{[visit.utm_source, visit.utm_medium, visit.utm_campaign].filter(Boolean).join(' / ') || null}</Field>
                <Field name="Landing page">{visit.landing_path}</Field>
                <Field name="Referrer" wide>{visit.referrer}</Field>
              </dl>
            </>
          )}
          {row.updated_at && <p className="muted small">Last updated {fmtDate(row.updated_at)}</p>}
        </div>
      </div>
    </div>
  )
}
