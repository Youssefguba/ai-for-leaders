import Badge from './Badge.jsx'
import { whatsappLink } from '../lib/workshop-facts.js'

export default function Faq({ t }) {
  const f = t.faq
  return (
    <section id="faq" className="section section--alt" aria-labelledby="faq-title">
      <div className="container faq-wrap">
        <div className="section-head">
          <Badge>{f.badge}</Badge>
          <h2 id="faq-title" className="sec-title">{f.title}</h2>
        </div>
        <div className="faq">
          {f.items.map((it) => (
            <details key={it.q}>
              <summary>
                <span className="faq__q">{it.q}</span>
              </summary>
              <div className="faq__a">
                <p>
                  {it.a}
                  {it.link && (
                    <>
                      {' '}
                      <a href={it.link.whatsapp ? whatsappLink(t) : it.link.href}>{it.link.text}</a>.
                    </>
                  )}
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
