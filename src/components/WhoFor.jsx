import Badge from './Badge.jsx'

export default function WhoFor({ t }) {
  const w = t.who
  return (
    <section id="who" className="section grid-bg">
      <div className="container who">
        <Badge>{w.badge}</Badge>
        <h2 className="sec-title">{w.title}</h2>
        <p className="who__body">{w.body}</p>
      </div>
    </section>
  )
}
