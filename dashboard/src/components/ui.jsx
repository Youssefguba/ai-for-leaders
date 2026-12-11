import { useMemo, useState } from 'react'
import { delta, download, toCsv } from '../lib/data.js'
import { Sparkline } from './charts.jsx'

export function Card({ title, sub, action, children, className = '' }) {
  return (
    <section className={`card panel ${className}`}>
      {(title || action) && (
        <header className="panel-head">
          <div>
            {title && <h2>{title}</h2>}
            {sub && <p className="muted small">{sub}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

// Metric with change against the previous period. `invert` = lower is better (bounce rate).
export function Kpi({ label, value, cur, prev, format, spark, invert, hint, onClick, active }) {
  const d = delta(cur, prev)
  const good = d && d.dir !== 'flat' && (d.dir === 'up') !== Boolean(invert)
  const El = onClick ? 'button' : 'div'
  return (
    <El className={`kpi card ${active ? 'on' : ''}`} onClick={onClick} title={hint}>
      <span className="kpi-label">{label}</span>
      <div className="kpi-row">
        <span className="kpi-value">{value ?? format(cur)}</span>
        {d && (
          <span className={`delta ${d.dir === 'flat' ? 'flat' : good ? 'good' : 'bad'}`} title={prev != null ? `Previous period: ${format(prev)}` : undefined}>
            {d.dir === 'up' ? '↑' : d.dir === 'down' ? '↓' : '→'} {d.text}
          </span>
        )}
      </div>
      {spark && <Sparkline data={spark} />}
    </El>
  )
}

// Sortable table with a CSV export. columns: [{key, label, format?, csv?, align?, sort?}]
export function DataTable({ columns, rows, name = 'report', limit, initialSort, empty = 'No data in this range' }) {
  const [sort, setSort] = useState(initialSort ?? { key: columns[1]?.key ?? columns[0].key, dir: -1 })
  const [showAll, setShowAll] = useState(false)
  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sort.key)
    const val = col?.sort ?? ((r) => r[sort.key])
    return [...rows].sort((a, b) => {
      const x = val(a), y = val(b)
      return (typeof x === 'string' ? x.localeCompare(y) : (x ?? 0) - (y ?? 0)) * sort.dir
    })
  }, [rows, sort, columns])
  const shown = limit && !showAll ? sorted.slice(0, limit) : sorted

  return (
    <div className="dtable">
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} className={c.align === 'right' ? 'num' : ''}>
                  <button className="th-btn" onClick={() => setSort((s) => ({ key: c.key, dir: s.key === c.key ? -s.dir : -1 }))}>
                    {c.label}
                    {sort.key === c.key && <span className="sort-ind">{sort.dir < 0 ? '↓' : '↑'}</span>}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={r.key ?? i} className="static">
                {columns.map((c) => (
                  <td key={c.key} className={c.align === 'right' ? 'num' : ''} dir={c.align === 'right' ? undefined : 'auto'}>
                    {c.format ? c.format(r[c.key], r) : r[c.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="empty muted small">{empty}</p>}
      </div>
      <div className="dtable-foot">
        <span className="muted small">{rows.length} row{rows.length === 1 ? '' : 's'}</span>
        <div className="row-gap">
          {limit && rows.length > limit && (
            <button className="btn ghost sm" onClick={() => setShowAll((s) => !s)}>{showAll ? 'Show less' : `Show all ${rows.length}`}</button>
          )}
          <button className="btn ghost sm" disabled={!rows.length} onClick={() => download(`${name}.csv`, toCsv(columns, sorted))}>Export CSV</button>
        </div>
      </div>
    </div>
  )
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  )
}

export function PageHead({ title, sub, children }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {children && <div className="row-gap">{children}</div>}
    </div>
  )
}
