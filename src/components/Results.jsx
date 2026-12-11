export default function Results({ t }) {
  const q = t.tst
  return (
    <section id="results" className="section section--alt">
      <div className="container results">
        <div className="tst-head">
          <h2 className="sec-title">{q.title}</h2>
        </div>
        <div className="cards">
          {q.items.map((it, i) => (
            <figure key={i} className="card quote">
              <blockquote>
                <span className="quote__mark" aria-hidden="true">“</span>
                {it.q}
              </blockquote>
              <figcaption>
                {it.img
                  ? <img className="quote__avatar" src={it.img} alt={it.n} width="44" height="44" loading="lazy" />
                  : <span className="quote__avatar" aria-hidden="true" />}
                <span className="quote__who">
                  <strong>{it.n}</strong>
                  {it.url
                    ? <a href={it.url} target="_blank" rel="noopener noreferrer"><bdi dir="ltr">{it.r}</bdi></a>
                    : <span>{it.r}</span>}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
