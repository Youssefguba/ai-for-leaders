import { useMemo, useState } from 'react'
import { BarList, Funnel, LineChart } from '../components/charts.jsx'
import { Card, Kpi, PageHead } from '../components/ui.jsx'
import { OFFER, breakdown, countBy, fmtDur, fmtInt, fmtMoney, fmtPct, revenueFor, sectionLabel, series } from '../lib/data.js'

const METRICS = [
  { id: 'sessions', label: 'Sessions', fmt: fmtInt, kpi: (s) => s.sessions, val: () => 1 },
  { id: 'visitors', label: 'Visitors', fmt: fmtInt, kpi: (s) => s.visitors, uniq: true },
  { id: 'applyClicks', label: 'Apply clicks', fmt: fmtInt, kpi: (s) => s.applyClicks, val: (v) => (v.apply_clicked || v.visitedApply ? 1 : 0) },
  { id: 'applications', label: 'Applications', fmt: fmtInt, kpi: (s) => s.applications, apps: true },
  { id: 'conversion', label: 'Conversion rate', fmt: (n) => fmtPct(n), kpi: (s) => s.conversion, rate: true },
  { id: 'revenue', label: 'Confirmed revenue', fmt: fmtMoney, kpi: (s) => s.revenue, money: true },
]

function metricSeries(m, set, range) {
  if (m.apps) return series(set.apps, range, (a) => a.created_at)
  if (m.money) return series(set.people.filter((a) => a.status === 'coming'), range, (a) => a.confirmedAt, (a) => a.seatPrice)
  if (m.uniq) {
    const seen = new Set()
    return series(set.visits, range, (v) => v.t, (v) => (seen.has(v.visitor_id) ? 0 : (seen.add(v.visitor_id), 1)))
  }
  if (m.rate) {
    const s = series(set.visits, range, (v) => v.t)
    const a = series(set.apps, range, (x) => x.created_at)
    const f = series(set.visits, range, (v) => v.t, (v) => (v.form_submitted ? 1 : 0))
    return s.map((b, i) => ({ t: b.t, v: b.v ? Math.max(a[i].v, f[i].v) / b.v : 0 }))
  }
  return series(set.visits, range, (v) => v.t, m.val)
}

export default function Home({ ctx, go }) {
  const { cur, prev, range, compare, all } = ctx
  const [metric, setMetric] = useState('sessions')
  const m = METRICS.find((x) => x.id === metric)

  const live = useMemo(() => all.visits.filter((v) => Date.now() - new Date(v.last_seen_at).getTime() < 5 * 60e3), [all.visits])
  const channels = useMemo(() => breakdown(cur.visits, (v) => v.channel).map((r) => ({ key: r.key, value: r.sessions, conv: r.applyClicks })), [cur.visits])
  const landing = useMemo(() => countBy(cur.visits, (v) => v.landing_path || '/'), [cur.visits])
  const ctas = useMemo(() => countBy(cur.visits.filter((v) => v.first_apply_source), (v) => v.first_apply_source), [cur.visits])

  const coming = all.apps.filter((a) => a.status === 'coming').length
  const confirmedRevenue = all.apps.reduce((s, a) => s + (a.seatPrice ?? 0), 0)
  const pipeline = all.apps.filter((a) => a.status === 'called' || a.status === 'not_called').length
  const earlyLeft = Math.max(0, OFFER.earlySeats - coming)

  const activity = useMemo(() => {
    const a = all.apps.map((x) => ({ t: new Date(x.created_at).getTime(), kind: 'app', text: `${x.full_name} ${x.manual ? 'was added by hand' : 'applied'}`, sub: [x.job_title, x.company].filter(Boolean).join(' · ') }))
    const v = all.visits.slice(-40).map((x) => ({
      t: x.t, kind: x.form_submitted ? 'app' : x.apply_clicked ? 'apply' : 'visit',
      text: `${x.returning ? 'Returning' : 'New'} visitor from ${x.source}`,
      sub: [x.place, x.device_type, x.browser, fmtDur(x.active_ms)].filter(Boolean).join(' · '),
    }))
    return [...a, ...v].sort((x, y) => y.t - x.t).slice(0, 8)
  }, [all])

  const s = cur.summary, p = compare ? prev.summary : null

  return (
    <>
      <PageHead title="Home" sub="How the workshop page is performing, from first visit to confirmed seat.">
        <span className="live"><span className="live-dot" /> {live.length} live visitor{live.length === 1 ? '' : 's'}</span>
      </PageHead>

      <div className="kpis kpis-6">
        {METRICS.map((x) => (
          <Kpi key={x.id} label={x.label} cur={x.kpi(s)} prev={p && x.kpi(p)} format={x.fmt} active={metric === x.id} onClick={() => setMetric(x.id)} spark={metricSeries(x, cur, range)} />
        ))}
      </div>

      <Card title={m.label} sub={compare ? 'Compared with the previous period' : undefined}>
        <LineChart data={metricSeries(m, cur, range)} prev={compare ? metricSeries(m, prev, range.prev) : null} hourly={range.hourly} format={m.fmt} label={m.label} />
      </Card>

      <div className="grid-2-1">
        <Card title="Conversion funnel" sub="Sessions in this range, step by step" action={<button className="btn ghost sm" onClick={() => go('reports', 'funnel-by-channel')}>By channel</button>}>
          <Funnel
            steps={[
              { label: 'Sessions', value: s.sessions },
              { label: 'Engaged', value: s.engaged },
              { label: 'Clicked apply', value: s.applyClicks },
              { label: 'Started form', value: s.formStarts },
              { label: 'Applied', value: s.applications || s.submits },
              { label: 'Confirmed', value: s.coming },
            ]}
          />
        </Card>
        <Card title="Seats" sub={`${OFFER.seats} seats · first ${OFFER.earlySeats} at early-bird`}>
          <div className="seats">
            <div className="seat-grid" aria-label={`${coming} of ${OFFER.seats} seats confirmed`}>
              {Array.from({ length: OFFER.seats }, (_, i) => (
                <span key={i} className={`seat ${i < coming ? 'taken' : ''} ${i < OFFER.earlySeats ? 'early' : ''}`} />
              ))}
            </div>
            <dl className="seat-stats">
              <div><dt>Confirmed</dt><dd>{coming} / {OFFER.seats}</dd></div>
              <div><dt>Early-bird left</dt><dd>{earlyLeft}</dd></div>
              <div><dt>In pipeline</dt><dd>{pipeline}</dd></div>
              <div><dt>Revenue confirmed</dt><dd>{fmtMoney(confirmedRevenue)}</dd></div>
              <div className="wide"><dt>Revenue if every seat sells</dt><dd className="muted">{fmtMoney(confirmedRevenue + revenueFor(OFFER.seats) - revenueFor(Math.min(coming, OFFER.seats)))}</dd></div>
            </dl>
          </div>
        </Card>
      </div>

      <div className="grid-3">
        <Card title="Sessions by channel" action={<button className="btn ghost sm" onClick={() => go('marketing')}>Marketing</button>}>
          <BarList items={channels} />
        </Card>
        <Card title="Top landing pages">
          <BarList items={landing} labelOf={(k) => (k === '/' ? 'Home  /' : k)} />
        </Card>
        <Card title="Apply clicks by placement" sub="Where people first clicked an Apply button">
          <BarList items={ctas} labelOf={sectionLabel} empty="No apply clicks in this range" />
        </Card>
      </div>

      <Card title="Recent activity" action={<button className="btn ghost sm" onClick={() => go('analytics')}>All analytics</button>}>
        <ul className="feed">
          {activity.map((a, i) => (
            <li key={i}>
              <span className={`feed-dot ${a.kind}`} />
              <div>
                <span dir="auto">{a.text}</span>
                <span className="muted small" dir="auto">{a.sub}</span>
              </div>
              <time className="muted small">{ago(a.t)}</time>
            </li>
          ))}
          {!activity.length && <p className="empty muted small">Nothing yet.</p>}
        </ul>
      </Card>
    </>
  )
}

function ago(t) {
  const s = (Date.now() - t) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
