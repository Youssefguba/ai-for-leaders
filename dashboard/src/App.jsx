import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase.js'
import { DEMO, PRESETS, fmtRange, inRange, loadAll, priceSeats, resolveRange, summarize } from './lib/data.js'
import Home from './pages/Home.jsx'
import Analytics from './pages/Analytics.jsx'
import Marketing from './pages/Marketing.jsx'
import Reports from './pages/Reports.jsx'
import Registrations from './pages/Registrations.jsx'
import PromoCodes from './pages/promo-admin-panel.jsx'
import Unfinished, { unfinished } from './pages/Unfinished.jsx'

export default function App() {
  const [session, setSession] = useState(undefined) // undefined = still checking

  useEffect(() => {
    if (DEMO) return setSession({ user: { email: 'demo mode' } })
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <div className="center muted">Loading…</div>
  return session ? <Shell session={session} /> : <Login />
}

// ---------------------------------------------------------------- Login

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) setError(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message)
  }

  return (
    <div className="center">
      <form className="login card" onSubmit={submit}>
        <div className="brand">
          <span className="dot" /> Workshop Admin
        </div>
        <h1>Sign in</h1>
        <label>
          Email
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}

// ---------------------------------------------------------------- Shell

const NAV = [
  { id: 'home', label: 'Home', icon: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { id: 'registrations', label: 'Registrations', icon: 'M16 11a4 4 0 1 0-8 0M4 21a8 8 0 0 1 16 0M12 3a4 4 0 1 1 0 8' },
  { id: 'unfinished', label: 'Unfinished', icon: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z' },
  { id: 'promo-codes', label: 'Promo codes', icon: 'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9zM7.5 7.5h.01' },
  { id: 'analytics', label: 'Analytics', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { id: 'marketing', label: 'Marketing', icon: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14' },
  { id: 'reports', label: 'Reports', icon: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8' },
]

function parseHash() {
  const [page, sub] = location.hash.replace(/^#\/?/, '').split('/')
  return { page: NAV.some((n) => n.id === page) ? page : 'home', sub: sub || null }
}

function Shell({ session }) {
  const [route, setRoute] = useState(parseHash)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [preset, setPreset] = useState(() => localStorage.getItem('dash-range') || '30d')
  const [compare, setCompare] = useState(() => localStorage.getItem('dash-compare') !== '0')
  const [menu, setMenu] = useState(false)
  const [loadedAt, setLoadedAt] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setData(await loadAll())
      setError('')
      setLoadedAt(new Date())
    } catch (e) {
      setError(e.message || String(e))
    }
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === 'visible' && load(), 60e3)
    return () => clearInterval(t)
  }, [load])
  useEffect(() => {
    const on = () => { setRoute(parseHash()); setMenu(false); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  useEffect(() => { localStorage.setItem('dash-range', preset) }, [preset])
  useEffect(() => { localStorage.setItem('dash-compare', compare ? '1' : '0') }, [compare])

  const go = (page, sub) => { location.hash = `/${page}${sub ? `/${sub}` : ''}` }
  const updateApp = useCallback((row) => setData((d) => ({ ...d, apps: priceSeats(d.apps.map((a) => (a.id === row.id ? { ...a, ...row } : a))) })), [])
  const addApp = useCallback((row) => setData((d) => ({ ...d, apps: priceSeats([...d.apps, row]) })), [])

  const ctx = useMemo(() => {
    if (!data) return null
    const first = Math.min(data.visits[0]?.t ?? Date.now(), data.apps[0] ? new Date(data.apps[0].created_at).getTime() : Date.now())
    const range = resolveRange(preset, first)
    const pick = (r) => {
      const visits = data.visits.filter((v) => inRange(v.t, r))
      // `apps` = applied through the site, so conversion numbers ignore people added by hand.
      // `people` = everyone, for income.
      const people = data.apps.filter((a) => inRange(a.created_at, r))
      const apps = people.filter((a) => !a.manual)
      return { visits, apps, people, summary: { ...summarize(visits, apps), revenue: people.reduce((s, a) => s + (a.seatPrice ?? 0), 0) } }
    }
    return { all: data, range, compare: compare && preset !== 'all', cur: pick(range), prev: pick(range.prev), updateApp, addApp }
  }, [data, preset, compare, updateApp, addApp])

  const Page = { home: Home, registrations: Registrations, unfinished: Unfinished, 'promo-codes': PromoCodes, analytics: Analytics, marketing: Marketing, reports: Reports }[route.page]
  const showRange = !['registrations', 'unfinished', 'promo-codes'].includes(route.page)
  const unfinishedCount = useMemo(() => (data ? unfinished(data.visits, data.apps).length : 0), [data])

  return (
    <div className="shell">
      <aside className={`side ${menu ? 'open' : ''}`}>
        <div className="brand side-brand"><span className="dot" /> Workshop Admin</div>
        <nav>
          {NAV.map((n) => (
            <a key={n.id} href={`#/${n.id}`} className={route.page === n.id ? 'on' : ''}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={n.icon} /></svg>
              {n.label}
              {n.id === 'registrations' && data && <span className="nav-count">{data.apps.filter((a) => a.status === 'not_called').length || ''}</span>}
              {n.id === 'unfinished' && <span className="nav-count">{unfinishedCount || ''}</span>}
            </a>
          ))}
        </nav>
        <div className="side-foot">
          <span className="muted small clip">{session.user.email}</span>
          <button className="btn ghost sm" onClick={() => supabase.auth.signOut()}>Sign out</button>
        </div>
      </aside>
      {menu && <div className="side-scrim" onClick={() => setMenu(false)} />}

      <div className="main">
        <header className="bar">
          <button className="icon-btn menu-btn" aria-label="Menu" onClick={() => setMenu(true)}>☰</button>
          {showRange && (
            <div className="range">
              <select value={preset} onChange={(e) => setPreset(e.target.value)} aria-label="Date range">
                {PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
              {ctx && <span className="muted small hide-sm">{fmtRange(ctx.range)}</span>}
              <label className={`toggle ${preset === 'all' ? 'disabled' : ''}`}>
                <input type="checkbox" checked={compare && preset !== 'all'} disabled={preset === 'all'} onChange={(e) => setCompare(e.target.checked)} />
                <span>Compare to previous period</span>
              </label>
            </div>
          )}
          <div className="bar-right">
            {loadedAt && <span className="muted small hide-sm">Updated {loadedAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>}
            <button className="btn ghost sm" onClick={load} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
          </div>
        </header>

        <main className="content">
          {error && <p className="error">{error}</p>}
          {!ctx ? <div className="muted center-pad">Loading data…</div> : <Page ctx={ctx} go={go} reportId={route.sub} />}
        </main>
      </div>
    </div>
  )
}
