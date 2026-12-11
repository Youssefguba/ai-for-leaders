import { useMemo, useState } from 'react'
import { BarList, LineChart, ShareBar } from '../components/charts.jsx'
import { Card, DataTable, Kpi, PageHead, Tabs } from '../components/ui.jsx'
import { CHANNELS, breakdown, countBy, fmtDur, fmtInt, fmtPct, pct, sectionLabel, series } from '../lib/data.js'
import { label as answerLabel } from '../supabase.js'
import { Meter } from './Analytics.jsx'

export const ATTRIBUTION_COLUMNS = (first = 'Channel') => [
  { key: 'key', label: first },
  { key: 'sessions', label: 'Sessions', align: 'right', format: fmtInt },
  { key: 'visitors', label: 'Visitors', align: 'right', format: fmtInt },
  { key: 'engagementRate', label: 'Engaged', align: 'right', format: (v) => <Meter v={v} />, csv: (r) => fmtPct(r.engagementRate) },
  { key: 'avgActive', label: 'Avg time', align: 'right', format: fmtDur, csv: (r) => Math.round(r.avgActive / 1000) },
  { key: 'applyClicks', label: 'Apply clicks', align: 'right', format: fmtInt },
  { key: 'formStarts', label: 'Form starts', align: 'right', format: fmtInt },
  { key: 'applications', label: 'Applied', align: 'right', format: fmtInt },
  { key: 'conversion', label: 'Conv. rate', align: 'right', format: (v) => fmtPct(v), csv: (r) => fmtPct(r.conversion) },
]

const DIMS = [
  { id: 'channel', label: 'Channel', key: (v) => v.channel },
  { id: 'source', label: 'Source', key: (v) => v.source },
  { id: 'campaign', label: 'Campaign', key: (v) => v.campaign ?? '(no campaign)' },
  { id: 'medium', label: 'Medium', key: (v) => v.utm_medium ?? '(none)' },
  { id: 'content', label: 'Ad / content', key: (v) => v.utm_content ?? '(none)' },
]

export default function Marketing({ ctx }) {
  const { cur, prev, range, compare } = ctx
  const [dim, setDim] = useState('channel')
  const vs = cur.visits
  const dimension = DIMS.find((d) => d.id === dim)

  const m = useMemo(() => {
    const byChannel = breakdown(vs, (v) => v.channel, cur.apps)
    const prevByChannel = breakdown(prev.visits, (v) => v.channel, prev.apps)
    const tracked = vs.filter((v) => v.utm_source || v.utm_campaign).length
    const social = vs.filter((v) => v.channel === 'Social').length
    return {
      byChannel, prevByChannel, tracked, social,
      inApp: countBy(vs.filter((v) => ['Facebook', 'Instagram', 'LinkedIn', 'WhatsApp', 'TikTok'].includes(v.browser)), (v) => v.browser),
      referrers: countBy(vs.filter((v) => v.referrer), (v) => { try { return new URL(v.referrer).hostname.replace(/^www\./, '') } catch { return v.referrer } }),
      ctas: breakdown(vs.filter((v) => v.first_apply_source), (v) => v.first_apply_source, cur.apps),
      heard: countBy(cur.apps.filter((a) => a.source), (a) => answerLabel('source', a.source)),
      experience: countBy(cur.apps.filter((a) => a.ai_experience), (a) => answerLabel('ai_experience', a.ai_experience)),
    }
  }, [vs, cur.apps, prev])

  const rows = useMemo(() => breakdown(vs, dimension.key, cur.apps), [vs, dimension, cur.apps])

  // One series per channel would need many colors; show the top channel mix as shares plus the total trend.
  const mix = m.byChannel.map((r) => ({ key: r.key, value: r.sessions })).sort((a, b) => CHANNELS.indexOf(a.key) - CHANNELS.indexOf(b.key))
  const campaignTrend = series(vs.filter((v) => v.campaign), range, (v) => v.t)
  const campaignPrev = series(prev.visits.filter((v) => v.campaign), range.prev, (v) => v.t)
  const p = compare ? prev : null

  return (
    <>
      <PageHead title="Marketing" sub="Which channels and campaigns bring visitors who apply." />

      <div className="kpis kpis-4">
        <Kpi label="Sessions from campaigns" cur={m.tracked} prev={p && p.visits.filter((v) => v.utm_source || v.utm_campaign).length} format={fmtInt} hint="Sessions with UTM tags" />
        <Kpi label="Social share" cur={pct(m.social, vs.length)} prev={p && pct(p.visits.filter((v) => v.channel === 'Social').length, p.visits.length)} format={fmtPct} />
        <Kpi label="Apply click rate" cur={pct(cur.summary.applyClicks, vs.length)} prev={p && pct(p.summary.applyClicks, p.visits.length)} format={fmtPct} hint="Sessions that clicked Apply or opened /apply" />
        <Kpi label="Conversion rate" cur={cur.summary.conversion} prev={p?.summary.conversion} format={fmtPct} hint="Applications ÷ sessions" />
      </div>

      <div className="grid-2-1">
        <Card title="Channel mix" sub="Share of sessions by traffic channel">
          <ShareBar items={mix} slotOf={(k) => CHANNELS.indexOf(k)} />
        </Card>
        <Card title="In-app browsers" sub="Opened from inside a social app">
          <BarList items={m.inApp} empty="No in-app sessions in this range" />
        </Card>
      </div>

      <Card title="Attribution" sub="Last-touch, by the session’s first landing" action={<Tabs tabs={DIMS} value={dim} onChange={setDim} />}>
        <DataTable name={`attribution-by-${dim}`} columns={ATTRIBUTION_COLUMNS(dimension.label)} rows={rows} initialSort={{ key: 'sessions', dir: -1 }} />
      </Card>

      <div className="grid-2">
        <Card title="Campaign traffic" sub="Sessions with a utm_campaign tag">
          <LineChart data={campaignTrend} prev={compare ? campaignPrev : null} hourly={range.hourly} label="Campaign sessions" />
        </Card>
        <Card title="Referring sites">
          <BarList items={m.referrers} empty="No referrers in this range" />
        </Card>
      </div>

      <Card title="Apply button performance" sub="Which call-to-action placement got the first Apply click, and how many of those applied">
        <DataTable
          name="cta-placement"
          initialSort={{ key: 'sessions', dir: -1 }}
          empty="No apply clicks in this range"
          columns={[
            { key: 'key', label: 'Placement', format: sectionLabel, csv: (r) => sectionLabel(r.key) },
            { key: 'sessions', label: 'First apply clicks', align: 'right', format: fmtInt },
            { key: 'formStarts', label: 'Form starts', align: 'right', format: fmtInt },
            { key: 'applications', label: 'Applied', align: 'right', format: fmtInt },
            { key: 'conversion', label: 'Click → apply', align: 'right', format: (v) => fmtPct(v), csv: (r) => fmtPct(r.conversion) },
          ]}
          rows={m.ctas}
        />
      </Card>

      <div className="grid-2">
        <Card title="“How did you hear about us?”" sub="What applicants said on the form">
          <BarList items={m.heard} empty="No applications in this range" />
        </Card>
        <Card title="Applicants’ AI experience">
          <BarList items={m.experience} empty="No applications in this range" />
        </Card>
      </div>

      <UtmBuilder />
    </>
  )
}

const PRESET_SOURCES = [
  ['facebook', 'social'], ['instagram', 'social'], ['linkedin', 'social'], ['whatsapp', 'social'], ['newsletter', 'email'], ['facebook', 'paid'],
]

function UtmBuilder() {
  const [f, setF] = useState({ base: 'https://guba-ai-workshop.web.app/', source: 'linkedin', medium: 'social', campaign: 'ai-workshop-dec', content: '', term: '' })
  const [copied, setCopied] = useState(false)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  let url = ''
  try {
    const u = new URL(f.base)
    for (const k of ['source', 'medium', 'campaign', 'content', 'term']) if (f[k].trim()) u.searchParams.set(`utm_${k}`, f[k].trim().toLowerCase().replace(/\s+/g, '-'))
    url = u.toString()
  } catch { url = '' }

  return (
    <Card title="Campaign link builder" sub="Tag every post and ad so it shows up under Campaigns above">
      <div className="utm">
        <div className="utm-presets">
          {PRESET_SOURCES.map(([s, m]) => (
            <button key={s + m} className={`chip ${f.source === s && f.medium === m ? 'on' : ''}`} onClick={() => setF((x) => ({ ...x, source: s, medium: m }))}>
              {s} / {m}
            </button>
          ))}
        </div>
        <div className="utm-grid">
          <label className="wide">Page URL<input value={f.base} onChange={set('base')} /></label>
          <label>Source<input value={f.source} onChange={set('source')} placeholder="linkedin" /></label>
          <label>Medium<input value={f.medium} onChange={set('medium')} placeholder="social" /></label>
          <label>Campaign<input value={f.campaign} onChange={set('campaign')} placeholder="ai-workshop-dec" /></label>
          <label>Content <span className="muted">(optional)</span><input value={f.content} onChange={set('content')} placeholder="video-post" /></label>
        </div>
        <div className="utm-out">
          <code dir="ltr">{url || 'Enter a valid URL'}</code>
          <button
            className="btn primary"
            disabled={!url}
            onClick={() => navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) })}
          >
            {copied ? 'Copied' : 'Copy link'}
          </button>
        </div>
      </div>
    </Card>
  )
}
