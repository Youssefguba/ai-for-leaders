import { SOCIALS } from '../data/content.js'

export default function Footer({ t }) {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__top">
          <div className="stack" style={{ gap: 8 }}>
            <span className="footer__brand"><span className="accent">G</span>UBA</span>
            <span className="footer__tag">FLUTTER &amp; TECH EDUCATOR</span>
          </div>
          <span style={{ fontWeight: 600 }}>{t.foot.follow}</span>
        </div>
        <div className="socials">
          {SOCIALS.map((s) => (
            <a key={s.l} className="social" href={s.url} target="_blank" rel="noopener noreferrer" dir="ltr">
              <span>{s.l}</span>
              <span>{s.h}</span>
            </a>
          ))}
        </div>
        <div className="footer__bottom">
          <span>© 2026 Youssef Guba</span>
          <span style={{ fontFamily: 'var(--font-latin)' }}>Build clean. Teach clear.</span>
        </div>
      </div>
    </footer>
  )
}
