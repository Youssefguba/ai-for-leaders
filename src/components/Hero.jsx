import Badge from './Badge.jsx'
import { WhatsApp } from './Icons.jsx'
import { workshopFacts, whatsappLink } from '../lib/workshop-facts.js'

export default function Hero({ t }) {
  const h = t.hero
  return (
    <section id="top" className="hero grid-bg">
      <div className="hero__inner">
        <div className="hero__copy">
          <Badge>{h.badge}</Badge>
          <h1 className="display">
            {h.t1} <span className="accent">{h.t2}</span>
          </h1>
          <div className="hero__facts-wrap">
            <p className="hero__facts">
              {workshopFacts(t).map((fact, i) => (
                <span key={i} className="hero__fact"><bdi>{fact}</bdi></span>
              ))}
            </p>
          </div>
          <p className="lead">{h.sub}</p>
          <div className="hero__ctas">
            <a className="btn btn--primary" href="/apply">{h.cta}</a>
            <a
              className="btn btn--ghost"
              href={whatsappLink(t)}
              target="_blank"
              rel="noopener noreferrer"
              data-track="WhatsApp · hero"
            >
              <WhatsApp size={20} /> {h.ask}
            </a>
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
