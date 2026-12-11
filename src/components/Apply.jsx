import Badge from './Badge.jsx'

export default function Apply({ t, href }) {
  const a = t.apply
  return (
    <section id="apply" className="section apply grid-bg">
      <div className="apply__inner">
        <div className="glow" aria-hidden="true" />
        <Badge>{a.badge}</Badge>
        <h2 className="display">
          {a.t1} <span className="accent">{a.t2}</span>
        </h2>
        <p className="lead">{a.sub}</p>
        <a className="btn btn--primary btn--lg" href={href}>
          {a.cta}
        </a>
        <span className="apply__note">{a.note}</span>
      </div>
    </section>
  )
}
