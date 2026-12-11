// Small SVG/HTML charts, no chart library. Colors come from CSS custom properties in styles.css.
import { useMemo, useRef, useState, useLayoutEffect } from 'react'
import { fmtAxisDate, fmtInt } from '../lib/data.js'

function useWidth() {
  const ref = useRef(null)
  const [w, setW] = useState(600)
  useLayoutEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => setW(Math.max(200, e.contentRect.width)))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  return [ref, w]
}

function niceMax(v) {
  if (v <= 0) return 4
  const p = 10 ** Math.floor(Math.log10(v))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p
}

// Line chart: current period (solid) against the previous period (dashed), with a crosshair tooltip.
export function LineChart({ data, prev, hourly, format = fmtInt, height = 220, label = 'Current', prevLabel = 'Previous period' }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const pad = { l: 40, r: 12, t: 12, b: 26 }
  const iw = width - pad.l - pad.r
  const ih = height - pad.t - pad.b
  const max = niceMax(Math.max(1, ...data.map((d) => d.v), ...(prev ?? []).map((d) => d.v)))
  const n = data.length
  const x = (i) => pad.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw)
  const y = (v) => pad.t + ih - (v / max) * ih
  const path = (pts) => pts.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.v).toFixed(1)}`).join('')
  const area = `${path(data)}L${x(n - 1)},${y(0)}L${x(0)},${y(0)}Z`
  const ticks = [0, max / 4, max / 2, (3 * max) / 4, max]
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(iw / 70))))

  function onMove(e) {
    const r = e.currentTarget.getBoundingClientRect()
    const i = Math.round(((e.clientX - r.left - pad.l) / iw) * (n - 1))
    setHover(Math.max(0, Math.min(n - 1, i)))
  }
  const h = hover != null ? data[hover] : null

  return (
    <div>
    <div ref={ref} className="chart" style={{ height }}>
      <svg width={width} height={height} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label={`${label} over time`}>
        <defs>
          <linearGradient id="area-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--series-1)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--series-1)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={width - pad.r} y1={y(t)} y2={y(t)} className="grid-line" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="axis-text">{format(t)}</text>
          </g>
        ))}
        {data.map((d, i) => ((i % every === 0 && (i === n - 1 || n - 1 - i >= every * 0.6)) || i === n - 1) && (
          <text key={d.t} x={x(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'} className="axis-text">
            {fmtAxisDate(d.t, hourly)}
          </text>
        ))}
        {prev && <path d={path(prev.slice(0, n))} className="line-prev" />}
        <path d={area} fill="url(#area-fill)" />
        <path d={path(data)} className="line-cur" />
        {n === 1 && <circle cx={x(0)} cy={y(data[0].v)} r="4" fill="var(--series-1)" />}
        {h && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ih} className="crosshair" />
            {prev?.[hover] && <circle cx={x(hover)} cy={y(prev[hover].v)} r="4" className="dot-prev" />}
            <circle cx={x(hover)} cy={y(h.v)} r="4.5" className="dot-cur" />
          </g>
        )}
      </svg>
      {h && (
        <div className="tooltip" style={{ left: Math.min(Math.max(x(hover), 90), width - 90), top: 4 }}>
          <div className="tt-row"><span className="key-line cur" />{fmtAxisDate(h.t, hourly)}<b>{format(h.v)}</b></div>
          {prev?.[hover] && <div className="tt-row muted"><span className="key-line prev" />{fmtAxisDate(prev[hover].t, hourly)}<b>{format(prev[hover].v)}</b></div>}
        </div>
      )}
    </div>
      {prev && (
        <div className="legend">
          <span><span className="key-line cur" />{label}</span>
          <span><span className="key-line prev" />{prevLabel}</span>
        </div>
      )}
    </div>
  )
}

// Tiny trend line for KPI cards.
export function Sparkline({ data, width = 120, height = 36 }) {
  if (!data?.length) return null
  const max = Math.max(1, ...data.map((d) => d.v))
  const n = data.length
  const pts = data.map((d, i) => `${n <= 1 ? width / 2 : (i / (n - 1)) * width},${height - 3 - (d.v / max) * (height - 6)}`)
  return (
    <svg width={width} height={height} className="spark" aria-hidden="true">
      <polyline points={pts.join(' ')} />
    </svg>
  )
}

// Horizontal bar list, the "top X" pattern. Hover shows the exact value and share.
export function BarList({ items, total, format = fmtInt, limit = 8, empty = 'No data in this range', labelOf = (k) => k, extra }) {
  const shown = items.slice(0, limit)
  const max = Math.max(1, ...shown.map((i) => i.value))
  const all = total ?? items.reduce((s, i) => s + i.value, 0)
  if (!shown.length) return <p className="empty muted small">{empty}</p>
  return (
    <ul className="barlist">
      {shown.map((it) => (
        <li key={it.key} title={`${labelOf(it.key)}: ${format(it.value)} (${all ? Math.round((it.value / all) * 100) : 0}%)`}>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${(it.value / max) * 100}%` }} />
            <span className="bar-label" dir="auto">{labelOf(it.key)}</span>
          </div>
          <span className="bar-value">{format(it.value)}</span>
          <span className="bar-share muted">{extra ? extra(it) : all ? `${Math.round((it.value / all) * 100)}%` : ''}</span>
        </li>
      ))}
    </ul>
  )
}

// Conversion funnel: each step as a bar with the rate from the previous step.
export function Funnel({ steps }) {
  const top = steps[0]?.value || 0
  return (
    <div className="funnel">
      {steps.map((s, i) => {
        const prev = i ? steps[i - 1].value : null
        const rate = prev ? s.value / prev : null
        return (
          <div key={s.label} className="funnel-step">
            <div className="funnel-head">
              <span className="small">{s.label}</span>
              <span className="funnel-n">{fmtInt(s.value)}</span>
            </div>
            <div className="funnel-track" title={`${s.label}: ${fmtInt(s.value)} (${top ? Math.round((s.value / top) * 100) : 0}% of sessions)`}>
              <div className="funnel-fill" style={{ height: `${top ? Math.max(2, (s.value / top) * 100) : 0}%`, opacity: 1 - i * 0.12 }} />
            </div>
            <span className="muted small">
              {i === 0 ? '100%' : top ? `${((s.value / top) * 100).toFixed(1).replace(/\.0$/, '')}%` : '0%'}
              {rate != null && <span className="funnel-drop"> · {(rate * 100).toFixed(0)}% of prev</span>}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// One stacked bar showing shares, with a legend (identity never color-only).
export function ShareBar({ items, labelOf = (k) => k, slotOf = (_k, i) => i }) {
  const color = (it, i) => `var(--series-${(slotOf(it.key, i) % 8) + 1})`
  const total = items.reduce((s, i) => s + i.value, 0)
  if (!total) return <p className="empty muted small">No data in this range</p>
  return (
    <div className="sharebar">
      <div className="sb-track">
        {items.map((it, i) => (
          <div key={it.key} className="sb-seg" style={{ flexGrow: it.value, background: color(it, i) }} title={`${labelOf(it.key)}: ${fmtInt(it.value)} (${Math.round((it.value / total) * 100)}%)`} />
        ))}
      </div>
      <ul className="sb-legend">
        {items.map((it, i) => (
          <li key={it.key}>
            <span className="swatch" style={{ background: color(it, i) }} />
            <span className="sb-name">{labelOf(it.key)}</span>
            <b>{Math.round((it.value / total) * 100)}%</b>
            <span className="muted small">{fmtInt(it.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// Day-of-week × hour heatmap of session starts (sequential: one hue, light → dark).
export function Heatmap({ grid }) {
  const max = useMemo(() => Math.max(1, ...grid.flat()), [grid])
  return (
    <div className="heatmap">
      <div className="hm-grid">
        {grid.map((row, d) => (
          <div key={d} className="hm-row">
            <span className="hm-day muted">{DAYS[d]}</span>
            {row.map((v, h) => (
              <span
                key={h}
                className="hm-cell"
                style={{ background: v ? `color-mix(in srgb, var(--series-1) ${15 + (v / max) * 85}%, var(--raise))` : undefined }}
                title={`${DAYS[d]} ${String(h).padStart(2, '0')}:00 · ${v} session${v === 1 ? '' : 's'}`}
              />
            ))}
          </div>
        ))}
        <div className="hm-row hm-hours">
          <span className="hm-day" />
          {Array.from({ length: 24 }, (_, h) => <span key={h} className="muted">{h % 6 === 0 ? `${h}h` : ''}</span>)}
        </div>
      </div>
      <div className="hm-scale muted small">
        Fewer <span className="hm-ramp" /> More
      </div>
    </div>
  )
}

// Vertical bar chart for ordered buckets (e.g. scroll depth).
export function Columns({ items, format = fmtInt, height = 160 }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  return (
    <div className="columns" style={{ height }}>
      {items.map((it) => (
        <div key={it.key} className="col" title={`${it.key}: ${format(it.value)}`}>
          <span className="col-v small">{format(it.value)}</span>
          <div className="col-bar" style={{ height: `${Math.max(2, (it.value / max) * 100)}%` }} />
          <span className="col-k muted small">{it.key}</span>
        </div>
      ))}
    </div>
  )
}
