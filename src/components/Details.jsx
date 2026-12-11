import Badge from './Badge.jsx'
import { ArrowUpRight } from './Icons.jsx'
import { WORKSHOP } from '../data/content.js'

const fmt = (n) => n.toLocaleString('en-US')

export default function Details({ t, href }) {
  const d = t.details
  const { seats, booked: rawBooked, earlySeats, price, earlyPrice } = WORKSHOP
  const booked = Math.min(Math.max(rawBooked, 0), seats)
  const earlyLeft = Math.max(earlySeats - booked, 0)
  const isEarly = earlyLeft > 0
  const isFull = booked >= seats

  return (
    <section id="details" className="section">
      <div className="container details">
        <div className="section-head">
          <Badge>{d.badge}</Badge>
          <h2 className="sec-title">{d.title}</h2>
        </div>
        <div className="details__grid">
          <dl className="card details__info">
            {d.info.map((m) => (
              <div key={m.k} className="details__row">
                <dt>{m.k}</dt>
                <dd>
                  {m.map ? (
                    <a className="details__map" href={WORKSHOP.mapUrl} target="_blank" rel="noopener noreferrer">
                      <bdi>{m.v}</bdi>
                      <span className="details__map-link">
                        {m.map}
                        <ArrowUpRight size={14} />
                      </span>
                    </a>
                  ) : Array.isArray(m.v) ? (
                    <span className="details__lines">
                      {m.v.map((day) => (
                        <span key={day.d} className="details__day">
                          {day.d}
                          <span className="details__time">{day.h}</span>
                        </span>
                      ))}
                    </span>
                  ) : (
                    m.v
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <div className="card details__price">
            <p className="details__label">{isEarly ? d.early(earlySeats) : d.regular}</p>
            <div className="details__amount">
              <span className="details__now">
                {fmt(isEarly ? earlyPrice : price)} <span className="details__cur">{d.currency}</span>
              </span>
              {isEarly && (
                <span className="details__was">
                  {d.instead} <s>{fmt(price)} {d.currency}</s>
                </span>
              )}
            </div>
            {isEarly && <span className="details__save">{d.save(fmt(price - earlyPrice))}</span>}

            {!isFull && (
              <a className="btn btn--primary details__cta" href={href}>
                {d.cta}
              </a>
            )}
            <p className="details__refund">
              {d.refund.text}{' '}
              <a href="/refund">
                {d.refund.link}
              </a>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
