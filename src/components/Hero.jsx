import Badge from './Badge.jsx'

export default function Hero({ t }) {
  const h = t.hero
  return (
    <section id="top" className="hero grid-bg">
      <div className="hero__inner">
        <div className="hero__copy">
          <Badge>{h.badge}</Badge>
          <h1 className="display">
            {h.t1}
            <br />
            <span className="accent">{h.t2}</span>
          </h1>
          <p className="lead">{h.sub}</p>
          <div className="hero__ctas">
            <a className="btn btn--primary" href="/apply">{h.cta}</a>
          </div>
        </div>
        <div className="hero__media">
          <div className="glow" aria-hidden="true" />
          <img className="hero__photo" src="/portrait.webp" alt={h.photoAlt} width="667" height="1000" fetchPriority="high" />
        </div>
      </div>
    </section>
  )
}
