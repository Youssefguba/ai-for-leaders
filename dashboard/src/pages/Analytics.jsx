import { useMemo, useState } from 'react'
import { BarList, Columns, Heatmap, LineChart, ShareBar } from '../components/charts.jsx'
import { Card, DataTable, Kpi, PageHead, Tabs } from '../components/ui.jsx'
import { countBy, fmtDur, fmtInt, fmtPct, pct, sectionLabel, sectionStats, series, weekHourGrid } from '../lib/data.js'

const TREND = [
  { id: 'sessions', label: 'Sessions', fmt: fmtInt, build: (vs, r) => series(vs, r, (v) => v.t) },
  { id: 'engaged', label: 'Engaged sessions', fmt: fmtInt, build: (vs, r) => series(vs, r, (v) => v.t, (v) => (v.engaged ? 1 : 0)) },
  { id: 'time', label: 'Avg engaged time', fmt: fmtDur, build: (vs, r) => avgSeries(vs, r, (v) => v.active_ms) },
  { id: 'scroll', label: 'Avg scroll depth', fmt: (n) => `${Math.round(n)}%`, build: (vs, r) => avgSeries(vs, r, (v) => v.max_scroll_pct) },
]

function avgSeries(vs, r, f) {
  const n = series(vs, r, (v) => v.t)
  const s = series(vs, r, (v) => v.t, f)
  return s.map((b, i) => ({ t: b.t, v: n[i].v ? b.v / n[i].v : 0 }))
}

export default function Analytics({ ctx }) {
  const { cur, prev, range, compare } = ctx
  const [trend, setTrend] = useState('sessions')
  const [tech, setTech] = useState('browser')
  const vs = cur.visits
  const s = cur.summary, p = compare ? prev.summary : null
  const t = TREND.find((x) => x.id === trend)

  const d = useMemo(() => {
    const scroll = [0, 25, 50, 75, 100].map((b, i, a) => ({
      key: b === 100 ? '100%' : `${b}–${a[i + 1] - 1}%`,
      value: vs.filter((v) => (b === 100 ? v.max_scroll_pct >= 100 : v.max_scroll_pct >= b && v.max_scroll_pct < a[i + 1])).length,
    }))
    const timeBuckets = [[0, 10e3, '<10s'], [10e3, 30e3, '10–30s'], [30e3, 60e3, '30–60s'], [60e3, 180e3, '1–3m'], [180e3, 600e3, '3–10m'], [600e3, Infinity, '10m+']]
      .map(([a, b, k]) => ({ key: k, value: vs.filter((v) => v.active_ms >= a && v.active_ms < b).length }))
    const clicks = countBy(vs.flatMap((v) => (v.clicks || []).filter((c) => c.label).map((c) => ({ k: `${c.label}§${c.section ?? ''}§${c.kind}` }))), (c) => c.k)
      .map(({ key, value }) => { const [label, section, kind] = key.split('§'); return { key, label, section, kind, value } })
    return {
      devices: countBy(vs, (v) => v.device_type),
      returning: [{ key: 'New', value: vs.filter((v) => !v.returning).length }, { key: 'Returning', value: vs.filter((v) => v.returning).length }].filter((x) => x.value),
      tech: {
        browser: countBy(vs, (v) => v.browser),
        os: countBy(vs, (v) => v.os),
        screen: countBy(vs, (v) => (v.screen_w ? (v.screen_w < 480 ? 'Phone  < 480px' : v.screen_w < 1024 ? 'Tablet  480–1023px' : v.screen_w < 1600 ? 'Laptop  1024–1599px' : 'Large  1600px+') : null)),
      },
      places: countBy(vs, (v) => v.place),
      langs: countBy(vs, (v) => (v.site_lang === 'ar' ? 'Arabic' : v.site_lang === 'en' ? 'English' : v.site_lang)),
      sections: sectionStats(vs).sort((a, b) => b.reach - a.reach),
      pages: countBy(vs.flatMap((v) => [...new Set((v.pages || []).map((x) => x.path.split('#')[0]))]), (x) => x),
      scroll, timeBuckets, clicks,
      grid: weekHourGrid(vs),
    }
  }, [vs])

  return (
    <>
      <PageHead title="Analytics" sub="Traffic, engagement and behaviour on the site." />

      <div className="kpis kpis-4">
        <Kpi label="Sessions" cur={s.sessions} prev={p?.sessions} format={fmtInt} />
        <Kpi label="Unique visitors" cur={s.visitors} prev={p?.visitors} format={fmtInt} />
        <Kpi label="Engagement rate" cur={s.engagementRate} prev={p?.engagementRate} format={fmtPct} hint="Sessions with 10s+ visible time, a click, or a second page" />
        <Kpi label="Bounce rate" cur={s.bounceRate} prev={p?.bounceRate} format={fmtPct} invert hint="Sessions that were not engaged" />
        <Kpi label="Avg engaged time" cur={s.avgActive} prev={p?.avgActive} format={fmtDur} hint="Time the tab was visible" />
        <Kpi label="Avg scroll depth" cur={s.avgScroll} prev={p?.avgScroll} format={(n) => `${Math.round(n)}%`} />
        <Kpi label="Pages / session" cur={s.pagesPerSession} prev={p?.pagesPerSession} format={(n) => n.toFixed(2)} />
        <Kpi label="Returning visitors" cur={s.returningRate} prev={p?.returningRate} format={fmtPct} />
      </div>

      <Card title="Over time" action={<Tabs tabs={TREND} value={trend} onChange={setTrend} />}>
        <LineChart data={t.build(vs, range)} prev={compare ? t.build(prev.visits, range.prev) : null} hourly={range.hourly} format={t.fmt} label={t.label} />
      </Card>

      <div className="grid-2">
        <Card title="Device type"><ShareBar items={d.devices} labelOf={cap} slotOf={(k) => { const i = ['mobile', 'desktop', 'tablet'].indexOf(k); return i < 0 ? 3 : i }} /></Card>
        <Card title="New vs returning"><ShareBar items={d.returning} /></Card>
      </div>

      <div className="grid-3">
        <Card title="Technology" action={<Tabs tabs={[{ id: 'browser', label: 'Browser' }, { id: 'os', label: 'OS' }, { id: 'screen', label: 'Screen' }]} value={tech} onChange={setTech} />}>
          <BarList items={d.tech[tech]} />
        </Card>
        <Card title="Locations" sub="Country, or the visitor’s time zone when no country was recorded">
          <BarList items={d.places} />
        </Card>
        <Card title="Site language"><BarList items={d.langs} /></Card>
      </div>

      <div className="grid-2">
        <Card title="Scroll depth" sub="How far down the page sessions got">
          <Columns items={d.scroll} />
        </Card>
        <Card title="Engaged time" sub="Visible time per session">
          <Columns items={d.timeBuckets} />
        </Card>
      </div>

      <Card title="Landing page sections" sub="Share of sessions that saw each section and the average time it was on screen">
        <DataTable
          name="sections"
          initialSort={{ key: 'reach', dir: -1 }}
          columns={[
            { key: 'key', label: 'Section', format: (k) => sectionLabel(k), csv: (r) => sectionLabel(r.key) },
            { key: 'reach', label: 'Sessions reached', align: 'right', format: fmtInt },
            { key: 'reachRate', label: 'Reach', align: 'right', format: (v) => <Meter v={v} /> , csv: (r) => fmtPct(r.reachRate) },
            { key: 'avgMs', label: 'Avg time on screen', align: 'right', format: fmtDur, csv: (r) => Math.round(r.avgMs / 1000) },
          ]}
          rows={d.sections}
        />
      </Card>

      <div className="grid-2">
        <Card title="When people visit" sub="Session starts by weekday and hour (your local time)">
          <Heatmap grid={d.grid} />
        </Card>
        <Card title="Pages viewed">
          <BarList items={d.pages} total={vs.length} extra={(it) => fmtPct(pct(it.value, vs.length))} />
        </Card>
      </div>

      <Card title="Top clicks" sub="Buttons and links people clicked">
        <DataTable
          name="clicks"
          limit={10}
          initialSort={{ key: 'value', dir: -1 }}
          columns={[
            { key: 'label', label: 'Element' },
            { key: 'kind', label: 'Type', format: cap },
            { key: 'section', label: 'Where', format: sectionLabel, csv: (r) => sectionLabel(r.section) },
            { key: 'value', label: 'Clicks', align: 'right', format: fmtInt },
          ]}
          rows={d.clicks}
        />
      </Card>
    </>
  )
}

export const cap = (s) => (s === 'faq' ? 'FAQ' : s ? s[0].toUpperCase() + s.slice(1) : '—')

export function Meter({ v }) {
  return (
    <span className="meter">
      <span className="meter-track"><span style={{ width: `${Math.min(100, v * 100)}%` }} /></span>
      {fmtPct(v)}
    </span>
  )
}
