import Badge from './Badge.jsx'
import { Broadcast, Sparkles, Users } from './Icons.jsx'

const ICONS = [Users, Broadcast, Sparkles]

export default function After({ t }) {
  const a = t.after
  return (
    <section id="after" className="section">
      <div className="container stack" style={{ gap: 40 }}>
        <div className="section-head">
          <Badge>{a.badge}</Badge>
          <h2 className="sec-title">{a.title}</h2>
          <p className="lead">{a.sub}</p>
        </div>
        <div className="cards">
          {a.items.map((it, i) => {
            const Icon = ICONS[i]
            return (
              <div key={it.h} className="card stack" style={{ gap: 14 }}>
                <span className="perk-icon">
                  <Icon />
                </span>
                <h3 className="h3">{it.h}</h3>
                <p className="cap">{it.b}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
