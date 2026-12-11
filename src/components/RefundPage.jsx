import { useEffect } from 'react'
import Badge from './Badge.jsx'
import { WORKSHOP } from '../data/content.js'

export default function RefundPage({ t, lang }) {
  const r = t.refund
  const { after, before } = r

  useEffect(() => {
    document.title = r.pageTitle
  }, [r.pageTitle])

  return (
    <section className="section form-page grid-bg">
      <div className="form-wrap">
        <div className="glow" aria-hidden="true" />
        <div className="form-head">
          <a className="form-back" href="/#details">
            <span aria-hidden="true">{lang === 'ar' ? '→' : '←'}</span> {r.back}
          </a>
          <Badge>{r.badge}</Badge>
          <h1 className="sec-title">{r.title}</h1>
          <p className="lead">{r.sub}</p>
        </div>

        <div className="card policy">
          <div className="form__group">
            <h2 className="form__group-title">
              <span className="card__n">01</span>
              {after.title}
            </h2>
            <div className="policy__body">
              <p className="policy__deadline">
                <span>{after.deadlineLabel}</span>
                <strong>{after.deadline}</strong>
              </p>
              {after.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <p>
                {after.contact.pre}{' '}
                <a href={WORKSHOP.whatsappUrl} target="_blank" rel="noopener noreferrer">
                  {after.contact.link}
                </a>{' '}
                {after.contact.post}
              </p>
            </div>
          </div>

          <div className="form__group">
            <h2 className="form__group-title">
              <span className="card__n">02</span>
              {before.title}
            </h2>
            <div className="policy__body">
              {before.body.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
