import Badge from './Badge.jsx'
import { Check } from './Icons.jsx'

export default function ForYou({ t }) {
  const f = t.forYou
  return (
    <section id="for-you" className="section">
      <div className="container for-you">
        <div className="section-head">
          <Badge>{f.badge}</Badge>
          <h2 className="sec-title">{f.title}</h2>
        </div>
        <ul className="for-you__list">
          {f.items.map((item) => (
            <li key={item} className="for-you__item">
              <span className="for-you__check"><Check size={18} /></span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
