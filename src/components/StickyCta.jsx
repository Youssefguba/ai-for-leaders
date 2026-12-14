import { useEffect, useState } from 'react'
import { WORKSHOP } from '../data/content.js'
import { WhatsApp } from './Icons.jsx'
import { shortDates, whatsappLink } from '../lib/workshop-facts.js'

const fmt = (n) => n.toLocaleString('en-US')

// Booking bar pinned to the bottom of the screen on phones (hidden on wider screens by CSS):
// the current price and dates on one side, WhatsApp and the booking button on the other.
// It only slides in once the hero's booking button has scrolled off the top of the screen,
// and goes away once every seat is booked.
export default function StickyCta({ t, href }) {
  const s = t.sticky
  const { seats, booked, earlySeats, price, earlyPrice } = WORKSHOP
  const full = booked >= seats
  const isEarly = booked < earlySeats

  const [show, setShow] = useState(false)

  useEffect(() => {
    if (full) return
    document.body.classList.add('has-sticky-cta')
    return () => document.body.classList.remove('has-sticky-cta')
  }, [full])

  // Watch the hero's "احجز مكانك" button: show the bar once it has scrolled up out of
  // sight, which on phones means under the sticky top nav.
  useEffect(() => {
    if (full) return
    const target = document.querySelector('.hero__ctas .btn--primary')
    if (!target || !('IntersectionObserver' in window)) return setShow(true)
    const navH = Math.round(document.querySelector('.nav')?.getBoundingClientRect().height ?? 0)
    const io = new IntersectionObserver(([e]) => {
      setShow(!e.isIntersecting && e.boundingClientRect.top < navH)
    }, { rootMargin: `-${navH}px 0px 0px 0px` })
    io.observe(target)
    return () => io.disconnect()
  }, [full])

  if (full) return null
  return (
    <div className={`sticky-cta${show ? '' : ' sticky-cta--hidden'}`} aria-hidden={!show} inert={!show}>
      <p className="sticky-cta__price">
        <span className="sticky-cta__row">
          <span className="sticky-cta__now">
            {fmt(isEarly ? earlyPrice : price)} {s.currency}
          </span>
          <span className="sticky-cta__dates">{shortDates(t)}</span>
        </span>
        <span className="sticky-cta__row">
          {isEarly && (
            <span className="sticky-cta__was">
              {s.instead} <s>{fmt(price)} {s.currency}</s>
            </span>
          )}
          <span className="sticky-cta__perks">{s.perks}</span>
        </span>
      </p>
      <div className="sticky-cta__actions">
        <a
          className="btn btn--ghost sticky-cta__wa"
          href={whatsappLink(t)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.hero.ask}
          title={t.hero.ask}
          data-track="WhatsApp · sticky"
        >
          <WhatsApp size={22} />
        </a>
        <a className="btn btn--primary" href={href}>
          {s.cta}
        </a>
      </div>
    </div>
  )
}
