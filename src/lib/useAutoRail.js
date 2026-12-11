import { useEffect } from 'react'

const PHONE = '(max-width: 640px)'
const STEP_MS = 3500
const RESUME_MS = 6000

// On phone screens, slides a horizontal row of cards to the next card every few seconds,
// looping back to the first. It pauses while the visitor touches it, while it is off screen,
// and while a video inside it is playing, and stays still for reduced-motion users.
export default function useAutoRail(ref) {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const phone = window.matchMedia(PHONE)
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    let pausedUntil = 0
    let timer = null

    const step = () => {
      if (!phone.matches || still.matches || !visible || Date.now() < pausedUntil) return
      if (el.querySelector('iframe')) return // a video is playing
      const items = [...el.children]
      if (items.length < 2) return
      const rtl = getComputedStyle(el).direction === 'rtl'
      const box = el.getBoundingClientRect()
      const edge = (r) => (rtl ? box.right - r.right : r.left - box.left)
      // The card closest to the start edge is the current one.
      let cur = 0
      items.forEach((it, i) => {
        if (Math.abs(edge(it.getBoundingClientRect())) < Math.abs(edge(items[cur].getBoundingClientRect()))) cur = i
      })
      const atEnd = Math.abs(el.scrollLeft) + el.clientWidth >= el.scrollWidth - 4
      const next = items[atEnd ? 0 : (cur + 1) % items.length]
      const r = next.getBoundingClientRect()
      el.scrollBy({ left: rtl ? r.right - box.right : r.left - box.left, behavior: 'smooth' })
    }

    const pause = () => {
      pausedUntil = Date.now() + RESUME_MS
    }
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 })
    io.observe(el)
    el.addEventListener('pointerdown', pause)
    el.addEventListener('touchstart', pause, { passive: true })
    el.addEventListener('wheel', pause, { passive: true })
    el.addEventListener('focusin', pause)
    timer = setInterval(step, STEP_MS)

    return () => {
      clearInterval(timer)
      io.disconnect()
      el.removeEventListener('pointerdown', pause)
      el.removeEventListener('touchstart', pause)
      el.removeEventListener('wheel', pause)
      el.removeEventListener('focusin', pause)
    }
  }, [ref])
}
