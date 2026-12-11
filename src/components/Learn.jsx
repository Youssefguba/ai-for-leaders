import Badge from './Badge.jsx'

export default function Learn({ t }) {
  const l = t.learn
  return (
    <section id="learn" className="section section--alt">
      <div className="container stack" style={{ gap: 40 }}>
        <div className="section-head">
          <Badge>{l.badge}</Badge>
          <h2 className="sec-title">{l.title}</h2>
        </div>
        <ol className="learn__grid">
          {l.items.map((item, i) => (
            <li key={item} className="card learn__item">
              <span className="learn__n">{String(i + 1).padStart(2, '0')}</span>
              <p>{item}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
