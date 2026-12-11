import { useMemo, useState } from 'react'
import { BarList, LineChart } from '../components/charts.jsx'
import { Card, DataTable, PageHead } from '../components/ui.jsx'
import { OFFER, breakdown, countBy, dayKey, fmtAxisDate, fmtDur, fmtInt, fmtMoney, fmtPct, listPriceAt, pct, sectionLabel, sectionStats, series } from '../lib/data.js'
import { appliedPromo, discountLabel, discountedPrice } from '../../../src/lib/promo-codes.js'
import { STATUSES, label as answerLabel, statusLabel } from '../supabase.js'
import { ATTRIBUTION_COLUMNS } from './Marketing.jsx'
import { Meter, cap } from './Analytics.jsx'

const n = (key, label) => ({ key, label, align: 'right', format: fmtInt })
const visitReport = (id, category, title, desc, first, keyOf, fmtKey) => ({
  id, category, title, desc,
  build: ({ cur }) => {
    const rows = breakdown(cur.visits, keyOf, cur.apps)
    const cols = ATTRIBUTION_COLUMNS(first)
    if (fmtKey) cols[0] = { ...cols[0], format: fmtKey, csv: (r) => fmtKey(r.key) }
    return { columns: cols, rows, bars: rows.map((r) => ({ key: r.key, value: r.sessions })), barLabel: fmtKey }
  },
})
const appReport = (id, title, desc, field, first) => ({
  id, category: 'Registrations', title, desc,
  build: ({ cur }) => {
    const rows = countBy(cur.apps, (a) => answerLabel(field, a[field]))
      .map((r) => ({ ...r, coming: cur.apps.filter((a) => answerLabel(field, a[field]) === r.key && a.status === 'coming').length }))
      .map((r) => ({ ...r, share: pct(r.value, cur.apps.length), rate: pct(r.coming, r.value) }))
    return {
      columns: [
        { key: 'key', label: first }, n('value', 'Applications'),
        { key: 'share', label: 'Share', align: 'right', format: (v) => <Meter v={v} />, csv: (r) => fmtPct(r.share) },
        n('coming', 'Confirmed'), { key: 'rate', label: 'Confirm rate', align: 'right', format: (v) => fmtPct(v), csv: (r) => fmtPct(r.rate) },
      ],
      rows, bars: rows,
    }
  },
})

export const REPORTS = [
  {
    id: 'sessions-over-time', category: 'Acquisition', title: 'Sessions over time', desc: 'Sessions, visitors and conversions per day',
    build: ({ cur, range }) => {
      const key = range.hourly ? (t) => new Date(t).getHours() : (t) => dayKey(t)
      const base = series(cur.visits, range, (v) => v.t)
      const rows = base.map((b) => {
        const vs = cur.visits.filter((v) => key(v.t) === key(b.t))
        const apps = cur.apps.filter((a) => key(a.created_at) === key(b.t))
        return {
          key: b.t, sessions: vs.length, visitors: new Set(vs.map((v) => v.visitor_id)).size, engaged: vs.filter((v) => v.engaged).length,
          applyClicks: vs.filter((v) => v.apply_clicked || v.visitedApply).length, applications: Math.max(apps.length, vs.filter((v) => v.form_submitted).length),
        }
      })
      return {
        line: base,
        initialSort: { key: 'key', dir: -1 },
        columns: [
          { key: 'key', label: range.hourly ? 'Hour' : 'Day', format: (t) => fmtAxisDate(t, range.hourly), csv: (r) => (range.hourly ? fmtAxisDate(r.key, true) : dayKey(r.key)) },
          n('sessions', 'Sessions'), n('visitors', 'Visitors'), n('engaged', 'Engaged'), n('applyClicks', 'Apply clicks'), n('applications', 'Applications'),
        ],
        rows,
      }
    },
  },
  visitReport('by-channel', 'Acquisition', 'Sessions by channel', 'Direct, social, search, referral, email and paid', 'Channel', (v) => v.channel),
  visitReport('by-source', 'Acquisition', 'Sessions by source', 'The site or app each session came from', 'Source', (v) => v.source),
  visitReport('by-campaign', 'Acquisition', 'Sessions by campaign', 'UTM campaigns and how they convert', 'Campaign', (v) => v.campaign ?? '(no campaign)'),
  visitReport('by-referrer', 'Acquisition', 'Sessions by referrer', 'Full referring domains', 'Referrer', (v) => { try { return new URL(v.referrer).hostname.replace(/^www\./, '') } catch { return '(direct)' } }),
  visitReport('by-location', 'Audience', 'Sessions by location', 'Country, or time zone when no country was recorded', 'Location', (v) => v.place),
  visitReport('by-device', 'Audience', 'Sessions by device type', 'Mobile, tablet and desktop', 'Device', (v) => v.device_type, cap),
  visitReport('by-browser', 'Audience', 'Sessions by browser', 'Including in-app browsers like Facebook and Instagram', 'Browser', (v) => v.browser),
  visitReport('by-os', 'Audience', 'Sessions by operating system', 'iOS, Android, Windows, macOS…', 'OS', (v) => v.os),
  visitReport('by-language', 'Audience', 'Sessions by site language', 'Arabic or English version of the page', 'Language', (v) => (v.site_lang === 'ar' ? 'Arabic' : v.site_lang === 'en' ? 'English' : v.site_lang)),
  visitReport('new-returning', 'Audience', 'New vs returning visitors', 'First visit from this browser or a repeat', 'Visitor type', (v) => (v.returning ? 'Returning' : 'New')),
  visitReport('by-landing', 'Behaviour', 'Sessions by landing page', 'The first page of each session', 'Landing page', (v) => v.landing_path || '/'),
  {
    id: 'sections', category: 'Behaviour', title: 'Section engagement', desc: 'Reach and time on screen for every landing-page section',
    build: ({ cur }) => {
      const rows = sectionStats(cur.visits)
      return {
        columns: [
          { key: 'key', label: 'Section', format: sectionLabel, csv: (r) => sectionLabel(r.key) }, n('reach', 'Sessions reached'),
          { key: 'reachRate', label: 'Reach', align: 'right', format: (v) => <Meter v={v} />, csv: (r) => fmtPct(r.reachRate) },
          { key: 'avgMs', label: 'Avg time', align: 'right', format: fmtDur, csv: (r) => Math.round(r.avgMs / 1000) },
          { key: 'ms', label: 'Total time', align: 'right', format: fmtDur, csv: (r) => Math.round(r.ms / 1000) },
        ],
        rows, bars: rows.map((r) => ({ key: r.key, value: r.reach })), barLabel: sectionLabel, initialSort: { key: 'reach', dir: -1 },
      }
    },
  },
  {
    id: 'clicks', category: 'Behaviour', title: 'Clicks', desc: 'Every button and link clicked, grouped by label and section',
    build: ({ cur }) => {
      const m = new Map()
      for (const v of cur.visits) for (const c of v.clicks || []) {
        const k = `${c.label}§${c.section}§${c.kind}`
        const g = m.get(k) || { key: k, label: c.label || '(no label)', section: c.section, kind: c.kind, clicks: 0, sessions: new Set() }
        g.clicks++; g.sessions.add(v.id); m.set(k, g)
      }
      const rows = [...m.values()].map((g) => ({ ...g, sessions: g.sessions.size }))
      return {
        columns: [
          { key: 'label', label: 'Element' }, { key: 'kind', label: 'Type', format: cap },
          { key: 'section', label: 'Section', format: sectionLabel, csv: (r) => sectionLabel(r.section) }, n('clicks', 'Clicks'), n('sessions', 'Sessions'),
        ],
        rows, initialSort: { key: 'clicks', dir: -1 },
      }
    },
  },
  {
    id: 'funnel-by-channel', category: 'Conversion', title: 'Conversion funnel by channel', desc: 'Session → engaged → apply click → form → applied, per channel',
    build: ({ cur }) => {
      const rows = [...new Set(cur.visits.map((v) => v.channel))].map((ch) => {
        const vs = cur.visits.filter((v) => v.channel === ch)
        const applied = vs.filter((v) => v.form_submitted).length
        return {
          key: ch, sessions: vs.length, engaged: vs.filter((v) => v.engaged).length, applyClicks: vs.filter((v) => v.apply_clicked || v.visitedApply).length,
          formStarts: vs.filter((v) => v.form_started).length, applied, rate: pct(applied, vs.length),
        }
      })
      return {
        columns: [{ key: 'key', label: 'Channel' }, n('sessions', 'Sessions'), n('engaged', 'Engaged'), n('applyClicks', 'Apply clicks'), n('formStarts', 'Form starts'), n('applied', 'Applied'),
          { key: 'rate', label: 'Conv. rate', align: 'right', format: (v) => fmtPct(v), csv: (r) => fmtPct(r.rate) }],
        rows,
      }
    },
  },
  visitReport('cta', 'Conversion', 'Apply clicks by placement', 'Which Apply button got the first click', 'Placement', (v) => v.first_apply_source ?? '(no apply click)', sectionLabel),
  {
    id: 'form-abandonment', category: 'Conversion', title: 'Form abandonment', desc: 'Sessions that started the application form but didn’t submit',
    build: ({ cur }) => {
      const rows = cur.visits.filter((v) => v.form_started && !v.form_submitted).map((v) => ({
        key: v.id, at: v.t, source: v.source, device: [v.device_type, v.browser].filter(Boolean).join(' · '), place: v.place, active: v.active_ms, returning: v.returning ? 'Returning' : 'New',
      }))
      return {
        columns: [
          { key: 'at', label: 'Started', format: (t) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), csv: (r) => new Date(r.at).toISOString() },
          { key: 'source', label: 'Source' }, { key: 'device', label: 'Device' }, { key: 'place', label: 'Location' }, { key: 'returning', label: 'Visitor' },
          { key: 'active', label: 'Time on site', align: 'right', format: fmtDur, csv: (r) => Math.round(r.active / 1000) },
        ],
        rows, initialSort: { key: 'at', dir: -1 },
      }
    },
  },
  {
    id: 'apps-over-time', category: 'Registrations', title: 'Applications over time', desc: 'New applications per day',
    build: ({ cur, range }) => {
      const line = series(cur.apps, range, (a) => a.created_at)
      const rows = line.map((b) => ({ key: b.t, value: b.v }))
      return {
        line, initialSort: { key: 'key', dir: -1 },
        columns: [{ key: 'key', label: 'Day', format: (t) => fmtAxisDate(t, range.hourly), csv: (r) => dayKey(r.key) }, n('value', 'Applications')],
        rows,
      }
    },
  },
  {
    id: 'apps-by-status', category: 'Registrations', title: 'Applications by call status', desc: 'Where every applicant is in the call pipeline',
    build: ({ cur }) => {
      const rows = STATUSES.map((s) => ({ key: s.label, value: cur.apps.filter((a) => a.status === s.id).length })).map((r) => ({ ...r, share: pct(r.value, cur.apps.length) }))
      return {
        columns: [{ key: 'key', label: 'Status' }, n('value', 'People'), { key: 'share', label: 'Share', align: 'right', format: (v) => <Meter v={v} />, csv: (r) => fmtPct(r.share) }],
        rows, bars: rows,
      }
    },
  },
  appReport('apps-by-heard', 'Applications by “heard from”', 'Self-reported source on the form', 'source', 'Heard from'),
  appReport('apps-by-experience', 'Applications by AI experience', 'How often applicants use AI today', 'ai_experience', 'AI use'),
  appReport('apps-by-size', 'Applications by company size', 'Team size of the applicant’s company', 'company_size', 'Company size'),
  appReport('apps-by-lang', 'Applications by form language', 'Arabic or English form', 'lang', 'Language'),
  {
    id: 'seats-revenue', category: 'Sales', title: 'Seats & revenue', desc: 'Confirmed seats, early-bird usage and revenue',
    build: ({ all }) => {
      const confirmed = all.apps.filter((a) => a.status === 'coming').sort((a, b) => new Date(a.confirmedAt) - new Date(b.confirmedAt))
      const rows = confirmed.map((a, i) => ({ key: a.id, n: i + 1, name: a.full_name, company: a.company, at: a.confirmedAt, tier: a.listPrice === OFFER.earlyPrice ? 'Early-bird' : 'Regular', promo: appliedPromo(a) ? `${a.promo_code} (${discountLabel(appliedPromo(a))})` : '—', price: a.seatPrice, total: confirmed.slice(0, i + 1).reduce((s, x) => s + x.seatPrice, 0) }))
      return {
        note: `${confirmed.length} of ${OFFER.seats} seats confirmed · ${fmtMoney(confirmed.reduce((s, a) => s + a.seatPrice, 0))} confirmed revenue · prices from the site (${fmtMoney(OFFER.earlyPrice)} early-bird for the first ${OFFER.earlySeats}, then ${fmtMoney(OFFER.price)}), minus promo codes. All time, not filtered by the date range.`,
        columns: [
          n('n', 'Seat'), { key: 'name', label: 'Name' }, { key: 'company', label: 'Company' },
          { key: 'at', label: 'Confirmed', format: (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), csv: (r) => r.at },
          { key: 'tier', label: 'Price tier' }, { key: 'promo', label: 'Promo code' }, { key: 'price', label: 'Paid', align: 'right', format: fmtMoney }, { key: 'total', label: 'Running total', align: 'right', format: fmtMoney },
        ],
        rows, initialSort: { key: 'n', dir: 1 }, empty: 'No confirmed seats yet. Set an applicant to “Coming” on Registrations.',
      }
    },
  },
  {
    id: 'pipeline', category: 'Sales', title: 'Pipeline value', desc: 'Potential revenue by call status',
    build: ({ all }) => {
      const coming = all.apps.filter((a) => a.status === 'coming').length
      let seat = coming
      const rows = STATUSES.map((s) => {
        const people = all.apps.filter((a) => a.status === s.id)
        const count = people.length
        let value = 0
        if (s.id === 'coming') value = people.reduce((x, a) => x + a.seatPrice, 0)
        else if (s.id !== 'rejected') for (let i = 0; i < count && seat < OFFER.seats; i++, seat++) value += discountedPrice(listPriceAt(seat), appliedPromo(people[i]))
        return { key: statusLabel(s.id), count, value }
      })
      return {
        note: 'Not-called and called applicants are valued at the price their seat would get if they confirmed next (minus their promo code), capped at the seats left.',
        columns: [{ key: 'key', label: 'Status' }, n('count', 'People'), { key: 'value', label: 'Value', align: 'right', format: fmtMoney }],
        rows, initialSort: { key: 'value', dir: -1 },
      }
    },
  },
]

const CATEGORIES = ['Acquisition', 'Audience', 'Behaviour', 'Conversion', 'Registrations', 'Sales']

export default function Reports({ ctx, reportId, go }) {
  const [q, setQ] = useState('')
  const report = REPORTS.find((r) => r.id === reportId)
  if (report) return <ReportView report={report} ctx={ctx} back={() => go('reports')} />

  const shown = REPORTS.filter((r) => !q || `${r.title} ${r.desc} ${r.category}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageHead title="Reports" sub={`${REPORTS.length} reports. Each one has a table you can sort and export to CSV.`}>
        <input className="search sm" placeholder="Search reports" value={q} onChange={(e) => setQ(e.target.value)} />
      </PageHead>
      <div className="report-cats">
        {CATEGORIES.map((c) => {
          const list = shown.filter((r) => r.category === c)
          if (!list.length) return null
          return (
            <Card key={c} title={c}>
              <ul className="report-list">
                {list.map((r) => (
                  <li key={r.id}>
                    <button onClick={() => go('reports', r.id)}>
                      <span className="strong">{r.title}</span>
                      <span className="muted small">{r.desc}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          )
        })}
      </div>
    </>
  )
}

function ReportView({ report, ctx, back }) {
  const out = useMemo(() => report.build(ctx), [report, ctx])
  return (
    <>
      <button className="crumb" onClick={back}>← Reports</button>
      <PageHead title={report.title} sub={`${report.category} · ${report.desc}`} />
      {out.note && <p className="note small">{out.note}</p>}
      {out.line && (
        <Card>
          <LineChart data={out.line} hourly={ctx.range.hourly} label={report.title} />
        </Card>
      )}
      {out.bars && out.bars.length > 0 && (
        <Card>
          <BarList items={out.bars} labelOf={out.barLabel} limit={12} />
        </Card>
      )}
      <Card>
        <DataTable name={report.id} columns={out.columns} rows={out.rows} initialSort={out.initialSort} empty={out.empty} />
      </Card>
    </>
  )
}
