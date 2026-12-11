import { useEffect } from 'react'
import { WORKSHOP } from '../data/content.js'

const fmt = (n) => n.toLocaleString('en-US')

// Booking bar pinned to the bottom of the screen on phones (hidden on wider screens by CSS):
// the current price on one side and the booking button on the other.
// It goes away once every seat is booked.
export default function StickyCta({ t, href }) {
  const s = t.sticky
  const { seats, booked, earlySeats, price, earlyPrice } = WORKSHOP
  const full = booked >= seats
  const isEarly = booked < earlySeats

  useEffect(() => {
    if (full) return
    document.body.classList.add('has-sticky-cta')
    return () => document.body.classList.remove('has-sticky-cta')
  }, [full])

  if (full) return null
  return (
    <div className="sticky-cta">
      <p className="sticky-cta__price">
        <span className="sticky-cta__row">
          <span className="sticky-cta__now">
            {fmt(isEarly ? earlyPrice : price)} {s.currency}
          </span>
          {isEarly && (
            <span className="sticky-cta__was">
              {s.instead} <s>{fmt(price)} {s.currency}</s>
            </span>
          )}
        </span>
        <span className="sticky-cta__perks">{s.perks}</span>
      </p>
      <a className="btn btn--primary" href={href}>
        {s.cta}
      </a>
    </div>
  )
}
