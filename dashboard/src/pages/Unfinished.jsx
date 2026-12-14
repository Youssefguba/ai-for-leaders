import { Fragment, useMemo, useState } from 'react'
import { PageHead } from '../components/ui.jsx'
import { download, toCsv } from '../lib/data.js'
import { label } from '../supabase.js'

// People who started typing in the /apply form but never sent it.
// Their typing is saved with their visit (`visits.form_draft`) by the site's tracker.

const FIELDS = ['full_name', 'phone', 'email', 'job_title', 'company', 'ai_experience', 'pain_point', 'source']
const FIELD_LABELS = {
  full_name: 'Name', phone: 'Phone', email: 'Email', job_title: 'Job title', company: 'Company',
  ai_experience: 'AI use', pain_point: 'Task to hand to AI', source: 'Heard from', promo_code: 'Promo code',
}

const digits = (p) => (p || '').replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 0x660).replace(/\D/g, '')
// Last 10 digits identify an Egyptian mobile whatever prefix was typed (010…, +2010…, 2010…).
const phoneKey = (p) => digits(p).slice(-10)
// wa.me needs the international number: 010… -> 2010…
function waNumber(p) {
  const d = digits(p)
  if (!d) return null
  if (d.startsWith('00')) return d.slice(2)
  if (d.startsWith('0')) return `2${d}`
  return d
}

const fmtDate = (d) =>
  d ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'

const CSV_COLS = [
  { key: 'at', label: 'Last typed', csv: (r) => r.at },
  ...FIELDS.map((k) => ({ key: k, label: FIELD_LABELS[k], csv: (r) => (k === 'ai_experience' || k === 'source' ? label(k, r.draft[k]) : r.draft[k] ?? '') })),
  { key: 'promo_code', label: 'Promo code', csv: (r) => r.draft.promo_code ?? '' },
  { key: 'filled', label: 'Fields filled', csv: (r) => `${r.filled}/${FIELDS.length}` },
  { key: 'source', label: 'Came from', csv: (r) => `${r.visit.channel} · ${r.visit.source}` },
  { key: 'device', label: 'Device', csv: (r) => r.visit.device_type ?? '' },
  { key: 'campaign', label: 'Campaign', csv: (r) => r.visit.utm_campaign ?? '' },
]

export default function Unfinished({ ctx }) {
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState(null)
  const [withContact, setWithContact] = useState(false)

  const rows = useMemo(() => unfinished(ctx.all.visits, ctx.all.apps), [ctx.all.visits, ctx.all.apps])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) =>
      (!withContact || r.draft.phone || r.draft.email) &&
      (!q || ['full_name', 'phone', 'email', 'company', 'job_title'].some((k) => r.draft[k]?.toLowerCase().includes(q))))
  }, [rows, query, withContact])

  const reachable = rows.filter((r) => r.draft.phone || r.draft.email).length

  return (
    <>
      <PageHead
        title="Unfinished applications"
        sub="People who started typing in the apply form but never pressed Send. Anyone who applied later is left out."
      />

      <section className="stats stats--3">
        <div className="stat"><span className="stat-n">{rows.length}</span><span className="stat-l">Didn’t send the form</span></div>
        <div className="stat"><span className="stat-n">{reachable}</span><span className="stat-l">Left a phone or email</span></div>
        <div className="stat"><span className="stat-n">{rows.filter((r) => r.draft.phone).length}</span><span className="stat-l">Can be reached on WhatsApp</span></div>
      </section>

      <div className="toolbar">
        <input className="search" placeholder="Search name, email, phone, company…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label className="toggle">
          <input type="checkbox" checked={withContact} onChange={(e) => setWithContact(e.target.checked)} />
          <span>Only with phone or email</span>
        </label>
        <button className="btn ghost" disabled={!shown.length} onClick={() => download('unfinished-applications.csv', toCsv(CSV_COLS, shown))}>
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
              <th className="hide-md">Filled</th>
              <th className="hide-md">Came from</th>
              <th>Last typed</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const d = r.draft
              const wa = waNumber(d.phone)
              const open = openId === r.id
              return (
                <Fragment key={r.id}>
                  <tr onClick={() => setOpenId(open ? null : r.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpenId(open ? null : r.id)}>
                    <td dir="auto">
                      <span className="strong">{d.full_name || <span className="muted">No name</span>}</span>
                      <span className="show-sm mono muted small">{d.phone}</span>
                    </td>
                    <td className="mono hide-sm">
                      {d.phone || '—'}
                      {wa && (
                        <a className="wa-link small" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                          WhatsApp
                        </a>
                      )}
                    </td>
                    <td className="hide-sm">{d.email || '—'}</td>
                    <td className="hide-md" dir="auto">
                      {d.job_title}{d.job_title && d.company && ' · '}<span className="muted">{d.company || (!d.job_title && '—')}</span>
                    </td>
                    <td className="hide-md">
                      <span className="filled"><span style={{ width: `${(r.filled / FIELDS.length) * 100}%` }} /></span>
                      <span className="muted small"> {r.filled}/{FIELDS.length}</span>
                    </td>
                    <td className="hide-md muted">{r.visit.source}<span className="small"> · {r.visit.device_type ?? '—'}</span></td>
                    <td className="muted">{fmtDate(r.at)}</td>
                  </tr>
                  {open && (
                    <tr className="draft-detail">
                      <td colSpan={7}>
                        <dl className="draft-grid">
                          {[...FIELDS, 'promo_code'].map((k) => (
                            <div key={k} className={k === 'pain_point' ? 'wide' : ''}>
                              <dt>{FIELD_LABELS[k]}</dt>
                              <dd dir="auto">{k === 'ai_experience' || k === 'source' ? label(k, d[k]) : d[k] || '—'}</dd>
                            </div>
                          ))}
                          <div><dt>Stopped at</dt><dd>{FIELD_LABELS[d.last_field] ?? '—'}</dd></div>
                          <div><dt>Came from</dt><dd>{r.visit.channel} · {r.visit.source}{r.visit.utm_campaign ? ` · ${r.visit.utm_campaign}` : ''}</dd></div>
                          <div><dt>Device</dt><dd>{[r.visit.device_type, r.visit.os, r.visit.browser].filter(Boolean).join(' · ') || '—'}</dd></div>
                          <div><dt>Site language</dt><dd>{label('lang', r.visit.site_lang)}</dd></div>
                          <div><dt>Visit started</dt><dd>{fmtDate(r.visit.started_at)}</dd></div>
                        </dl>
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
        {shown.length === 0 && (
          <p className="empty muted">{rows.length ? 'No one matches this filter.' : 'No unfinished applications yet.'}</p>
        )}
      </div>
    </>
  )
}

// Latest draft per browser, minus anyone who applied (same browser, phone or email).
export function unfinished(visits, apps) {
  const appliedVisitors = new Set(visits.filter((v) => v.form_submitted).map((v) => v.visitor_id))
  const phones = new Set(apps.map((a) => phoneKey(a.phone)).filter((k) => k.length >= 8))
  const emails = new Set(apps.map((a) => a.email?.trim().toLowerCase()).filter(Boolean))
  const latest = new Map()
  for (const v of visits) {
    const d = v.form_draft
    if (!d || v.form_submitted || appliedVisitors.has(v.visitor_id)) continue
    if (d.phone && phones.has(phoneKey(d.phone))) continue
    if (d.email && emails.has(d.email.trim().toLowerCase())) continue
    const at = d.updated_at || v.last_seen_at
    const prev = latest.get(v.visitor_id)
    if (!prev || new Date(at) > new Date(prev.at)) {
      latest.set(v.visitor_id, { id: v.id, visit: v, draft: d, at, filled: FIELDS.filter((k) => d[k]).length })
    }
  }
  return [...latest.values()].sort((a, b) => new Date(b.at) - new Date(a.at))
}
