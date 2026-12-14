import { WORKSHOP } from '../data/content.js'

// Short dates ("29 و30 ديسمبر", "29 & 30 Dec") read from the dates in `details.info`,
// so the hero line and the sticky bar change with them.
export function shortDates(t) {
  const dates = t.details.info.find((m) => Array.isArray(m.v))
  const parts = dates.v.map((day) => day.d.match(/(\d+)\s+(\S+)\s*$/)).filter(Boolean)
  if (!parts.length) return dates.v.map((day) => day.d).join(' · ')
  const months = [...new Set(parts.map((m) => m[2]))]
  if (months.length > 1) return parts.map((m) => `${m[1]} ${m[2]}`).join(' · ')
  return t.hero.facts.days(parts.map((m) => m[1]), months[0])
}

// "29 و30 ديسمبر · حضوري في MQR، القاهرة · 30 مقعد بس · استرداد كامل"
export function workshopFacts(t) {
  const f = t.hero.facts
  const info = t.details.info
  const format = info.find((m) => !Array.isArray(m.v) && !m.map && !/\d/.test(m.v))
  const place = info.find((m) => m.map)
  return [
    shortDates(t),
    format && place ? f.place(format.v, place.v) : place?.v,
    f.seats(WORKSHOP.seats),
    f.refund,
  ].filter(Boolean)
}

// WhatsApp link with the ready message filled in (t.hero.waMessage).
export const whatsappLink = (t) =>
  `${WORKSHOP.whatsappUrl}?text=${encodeURIComponent(t.hero.waMessage)}`
