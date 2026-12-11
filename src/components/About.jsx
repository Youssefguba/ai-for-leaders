import Badge from './Badge.jsx'
import { useRef, useState } from 'react'
import useAutoRail from '../lib/useAutoRail.js'
import { ABOUT_LINKS, CLIENT_LOGOS, MEDIA_VIDEOS, SHOT_IMAGES } from '../data/content.js'

const LINK_RE = new RegExp(`(${Object.keys(ABOUT_LINKS).join('|')})`)

function withLinks(text) {
  return text.split(LINK_RE).map((part, i) =>
    ABOUT_LINKS[part] ? (
      <a key={i} className="text-link" href={ABOUT_LINKS[part]} target="_blank" rel="noopener noreferrer">
        {part}
      </a>
    ) : (
      part
    ),
  )
}

// Shows the YouTube thumbnail and only loads the player once it is clicked.
function MediaVideo({ id, item, play }) {
  const [on, setOn] = useState(false)
  return (
    <figure className="media">
      <div className="media__frame">
        {on ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={item.t}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <button type="button" className="media__btn" onClick={() => setOn(true)} aria-label={`${play}: ${item.t}`}>
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" decoding="async" />
            <span className="media__play" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
            </span>
          </button>
        )}
      </div>
      <figcaption>
        <span className="media__cap">{item.cap}</span>
        <span className="media__t">{item.t}</span>
      </figcaption>
    </figure>
  )
}

// A row of tiles that scrolls on a loop. The items are repeated three times so the loop
// has no gap; only the first copy is read out by screen readers.
function Marquee({ items, reverse = false, render }) {
  return (
    <div className={reverse ? 'marquee marquee--reverse' : 'marquee'} dir="ltr">
      <ul className="marquee__track">
        {[0, 1, 2].flatMap((k) => items.map((it, i) => render(it, i, k)))}
      </ul>
    </div>
  )
}

// Each row gets its own half of the companies (alternating, so both rows mix light and dark
// logos), which means the two rows never show the same logo at the same time.
const TOP_LOGOS = CLIENT_LOGOS.filter((_, i) => i % 2 === 0)
const BOTTOM_LOGOS = CLIENT_LOGOS.filter((_, i) => i % 2 === 1)

function LogoTile(c, i, k) {
  return (
    <li key={`${k}-${c.name}`} className={c.fill ? 'client client--fill' : 'client'} aria-hidden={k > 0 || undefined}>
      <img src={c.src} alt={k > 0 ? '' : c.name} loading="lazy" decoding="async" />
    </li>
  )
}

function PhotoTile({ img, alt }, i, k) {
  return (
    <li key={`${k}-${img.src}`} className="photo" aria-hidden={k > 0 || undefined}>
      <img
        src={img.src}
        alt={k > 0 ? '' : alt}
        width={img.w}
        height={img.h}
        loading="lazy"
        decoding="async"
        style={{ objectPosition: img.pos }}
      />
    </li>
  )
}

export default function About({ t }) {
  const a = t.about
  const n = t.num
  const mediaRef = useRef(null)
  useAutoRail(mediaRef)
  const photos = SHOT_IMAGES.map((img, i) => ({ img, alt: a.shots[i].alt }))
  return (
    <section id="about" className="section">
      <div className="container about">
        <div className="about__intro">
          <div className="about__text stack" style={{ gap: 16 }}>
            <Badge>{a.badge}</Badge>
            <h2 className="sec-title">
              {a.t1} <span className="accent">{a.t2}</span>
            </h2>
            {a.paras.map((para) => (
              <p key={para} className="lead">{withLinks(para)}</p>
            ))}
          </div>
          <div className="clients">
            <div className="about__photo">
              <div className="glow" aria-hidden="true" />
              <img src="/speaking-cutout.webp" alt={a.photoAlt} width="720" height="876" loading="lazy" decoding="async" />
            </div>
            <p className="clients__label">{a.clients}</p>
            <div className="marquees">
              <Marquee items={TOP_LOGOS} render={LogoTile} />
              <Marquee items={BOTTOM_LOGOS} reverse render={LogoTile} />
            </div>
          </div>
        </div>
        <div className="about__stats stack" style={{ gap: 20 }}>
          <div className="stats">
            {n.items.map((s, i) => (
              <div key={i} className="stat">
                <span className="stat__v">{s.v}</span>
                <span className="stat__l">{s.l}</span>
              </div>
            ))}
          </div>
        </div>
        <Marquee items={photos} render={PhotoTile} />
        <div className="media-block stack" style={{ gap: 20 }}>
          <h3 className="media-block__title">{a.media.title}</h3>
          <div className="shots shots--rail" ref={mediaRef}>
            {MEDIA_VIDEOS.map((id, i) => (
              <MediaVideo key={id} id={id} item={a.media.items[i]} play={a.media.play} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
