import { useEffect, useRef, useState } from 'react'
import Badge from './Badge.jsx'
import { ArrowUpRight, Check } from './Icons.jsx'
import { submitApplication, uploadPaymentProof, PROOF_TYPES, PROOF_MAX_BYTES } from '../lib/applications.js'
import { getVisitId, markFormSubmitted, setFormDraft } from '../lib/tracker.js'
import { WORKSHOP } from '../data/content.js'
import { discountedPrice, discountLabel, forgetPromoCode } from '../lib/promo-codes.js'
import PromoField, { usePromo } from './promo-field.jsx'

const EMPTY = {
  full_name: '', phone: '', email: '', job_title: '', company: '',
  ai_experience: '', pain_point: '', source: '',
}

// Form layout: groups of fields, in order. `choice` fields render as pills.
const GROUPS = [
  { key: 'you', fields: [{ name: 'full_name', auto: 'name' }, { name: 'phone', type: 'tel', auto: 'tel', ltr: true }, { name: 'email', type: 'email', auto: 'email', ltr: true }] },
  { key: 'work', fields: [{ name: 'job_title', auto: 'organization-title' }, { name: 'company', auto: 'organization' }] },
  { key: 'ai', fields: [{ name: 'ai_experience', choice: true }, { name: 'pain_point', area: true, optional: true }] },
  { key: 'more', fields: [{ name: 'source', choice: true, optional: true }] },
]
const ORDER = [...GROUPS.flatMap((g) => g.fields.map((f) => f.name)), 'promo_code', 'payment_proof']

// Arabic-Indic and Persian digits -> 0-9, so ٠١٠... phone numbers are accepted.
const toLatinDigits = (s) => s.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 0xf))

// Paying now is optional: a receipt is only checked when one is attached.
function validate(v, e, proof, free) {
  const err = {}
  if (free || !proof) { /* nothing to check */ }
  else if (!PROOF_TYPES[proof.type]) err.payment_proof = e.proofType
  else if (proof.size > PROOF_MAX_BYTES) err.payment_proof = e.proofSize
  const need = (k, msg = e.required) => { if (!v[k].trim()) err[k] = msg }
  need('full_name')
  need('job_title')
  need('company')
  need('ai_experience', e.choose)
  const phone = toLatinDigits(v.phone).trim()
  if (!phone) err.phone = e.required
  else if (!/^\+?[0-9 -]{8,20}$/.test(phone)) err.phone = e.phone
  if (!v.email.trim()) err.email = e.required
  else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email.trim())) err.email = e.email
  // Optional, but a couple of letters isn't an answer (the database wants 5+ characters).
  if (v.pain_point.trim() && v.pain_point.trim().length < 5) err.pain_point = e.short
  if (v.full_name.trim() && v.full_name.trim().length < 2) err.full_name = e.required
  return err
}

const fmt = (n) => n.toLocaleString('en-US')

// Early-bird price while early seats remain, regular price after.
function currentPrice() {
  const { seats, booked: rawBooked, earlySeats, price, earlyPrice } = WORKSHOP
  const booked = Math.min(Math.max(rawBooked, 0), seats)
  return earlySeats - booked > 0 ? earlyPrice : price
}

// Optional "pay now" block: promo code, InstaPay link + address, then the receipt screenshot.
// Applicants can skip it and get the payment details on WhatsApp.
// When a code brings the total to 0 there is nothing to pay or attach.
function PaymentGroup({ f, n, lang, promo, price, total, proof, error, onPick }) {
  const p = f.pay
  const [copied, setCopied] = useState(false)
  const [preview, setPreview] = useState(null)
  const input = useRef(null)

  useEffect(() => {
    if (!proof) return setPreview(null)
    const url = URL.createObjectURL(proof)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [proof])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(WORKSHOP.instapayUser)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch { /* clipboard blocked: the address is still selectable */ }
  }

  const id = 'f-payment_proof'
  return (
    <div className="form__group">
      <h2 className="form__group-title">
        <span className="card__n">0{n}</span>
        {total === 0 ? f.groups.payFree : f.groups.pay}
      </h2>
      <PromoField t={f} lang={lang} state={promo} price={price} total={total} />
      {total === 0 ? <p className="pay pay__intro">{f.promo.free}</p> : (<>
      <div className="pay">
        <p className="pay__intro">
          {p.intro.pre} <strong className="pay__amount">{p.intro.amount(fmt(total))}</strong> {p.intro.post}
        </p>
        <p className="pay__skip">{p.skip}</p>
        <div className="pay__row">
          <a className="btn btn--primary pay__link" href={WORKSHOP.instapayUrl} target="_blank" rel="noopener noreferrer">
            {p.open} <ArrowUpRight size={16} />
          </a>
          <div className="pay__user">
            <span className="pay__user-label">{p.user}</span>
            <span className="pay__user-row">
              <bdi className="pay__user-value" dir="ltr">{WORKSHOP.instapayUser}</bdi>
              <button type="button" className="pay__copy" onClick={copy} aria-live="polite">
                {copied ? p.copied : p.copy}
              </button>
            </span>
          </div>
        </div>
      </div>
      <div className={`field field--wide${error ? ' field--bad' : ''}`}>
        <label htmlFor={id}>
          <span className="field__label">{p.proof}</span>
        </label>
        <input
          ref={input}
          id={id}
          name="payment_proof"
          className="pay__file"
          type="file"
          accept={Object.keys(PROOF_TYPES).join(',')}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-hint${error ? ` ${id}-err` : ''}`}
          onChange={(e) => onPick(e.target.files?.[0] ?? null)}
        />
        {preview ? (
          <div className="pay__preview">
            <img src={preview} alt="" />
            <div className="pay__preview-meta">
              <span className="pay__preview-name" dir="auto">{proof.name}</span>
              <span className="pay__preview-actions">
                <button type="button" className="pay__copy" onClick={() => input.current?.click()}>{p.change}</button>
                <button type="button" className="pay__copy" onClick={() => { onPick(null); if (input.current) input.current.value = '' }}>{p.remove}</button>
              </span>
            </div>
          </div>
        ) : (
          <button type="button" className="pay__drop" onClick={() => input.current?.click()}>
            {p.choose}
          </button>
        )}
        <span className="field__hint" id={`${id}-hint`}>{p.hint}</span>
        {error && <span className="field__err" id={`${id}-err`}>{error}</span>}
      </div>
      </>)}
    </div>
  )
}

// Price, dates, location and refund at a glance, so applicants know what they're applying for.
function WorkshopSummary({ t, lang, promo, listPrice, total }) {
  const s = t.form.summary
  const d = t.details
  const { seats, booked: rawBooked, earlySeats, price, earlyPrice, mapUrl } = WORKSHOP
  const booked = Math.min(Math.max(rawBooked, 0), seats)
  const isEarly = earlySeats - booked > 0
  const dates = d.info.find((m) => Array.isArray(m.v))
  const place = d.info.find((m) => m.map)

  return (
    <dl className="card form-summary">
      <div className="form-summary__item">
        <dt>{s.price}</dt>
        <dd>
          <span className="form-summary__price">
            {fmt(total)} <span className="details__cur">{d.currency}</span>
          </span>
          {isEarly && (
            <span className="form-summary__sub">
              {d.early(earlySeats)} · {d.instead} <s>{fmt(price)}</s>
            </span>
          )}
          {promo && (
            <span className="form-summary__sub form-summary__promo">
              <bdi dir="ltr">{promo.code}</bdi> · {discountLabel(promo, lang)} · {d.instead} <s>{fmt(listPrice)}</s>
            </span>
          )}
        </dd>
      </div>
      <div className="form-summary__item">
        <dt>{s.dates}</dt>
        <dd>
          {dates.v.map((day) => (
            <span key={day.d} className="form-summary__line">
              {day.d} <span className="form-summary__sub">{day.h}</span>
            </span>
          ))}
        </dd>
      </div>
      <div className="form-summary__item">
        <dt>{s.place}</dt>
        <dd>
          <bdi>{place.v}</bdi>
          <a className="details__map-link" href={mapUrl} target="_blank" rel="noopener noreferrer">
            {place.map} <ArrowUpRight size={14} />
          </a>
        </dd>
      </div>
      <div className="form-summary__item">
        <dt>{s.refund}</dt>
        <dd>
          <span className="form-summary__text">{s.refundText}</span>
          <a className="details__map-link" href="/refund">{s.refundLink}</a>
        </dd>
      </div>
    </dl>
  )
}

export default function ApplyPage({ t, lang }) {
  const f = t.form
  const [values, setValues] = useState(EMPTY)
  const [proof, setProof] = useState(null)
  const promo = usePromo()
  const price = currentPrice()
  const total = discountedPrice(price, promo.promo)
  const free = total === 0
  const [errors, setErrors] = useState({})
  const [state, setState] = useState('idle') // idle | sending | failed | done
  const [submittedName, setSubmittedName] = useState('')
  const honeypot = useRef(null)
  const formRef = useRef(null)
  const lastField = useRef(null)

  // Keep what's been typed with the visit, so unfinished applications show up in the dashboard.
  useEffect(() => {
    if (state === 'done') return
    setFormDraft({ ...values, promo_code: promo.code }, lastField.current)
  }, [values, promo.code, state])

  useEffect(() => {
    document.title = f.pageTitle
  }, [f.pageTitle])

  const set = (name, value) => {
    lastField.current = name
    setValues((v) => ({ ...v, [name]: value }))
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }))
  }

  const onSubmit = async (ev) => {
    ev.preventDefault()
    if (state === 'sending') return
    const err = validate(values, f.errors, proof, free)
    // A code that was typed but isn't applied would be a surprise either way: ask first.
    if (promo.code.trim() && !promo.promo) {
      err.promo_code = true
      if (!promo.reason) promo.setReason('pending')
    }
    setErrors(err)
    const first = ORDER.find((k) => err[k])
    if (first) {
      const el = formRef.current?.querySelector(`[name="${first}"]`)
      if (first === 'payment_proof') el?.closest('.field')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      else el?.focus()
      return
    }
    // Bots fill hidden fields; pretend it worked and drop it.
    if (honeypot.current?.value) {
      setState('done')
      return
    }
    setState('sending')
    const clean = (s) => s.trim()
    try {
      // Free seat: no receipt to fall back on, so make sure the code still works right now.
      if (free) {
        const still = await promo.apply()
        if (!still || discountedPrice(price, still) > 0) {
          setState('idle')
          return
        }
      }
      const payment_proof = free || !proof ? null : await uploadPaymentProof(proof)
      await submitApplication({
        full_name: clean(values.full_name),
        phone: toLatinDigits(values.phone).trim(),
        email: clean(values.email).toLowerCase(),
        job_title: clean(values.job_title),
        company: clean(values.company),
        ai_experience: values.ai_experience,
        pain_point: clean(values.pain_point) || null,
        source: values.source || null,
        lang,
        visit_id: getVisitId(),
        payment_proof,
        promo_code: promo.promo?.code ?? null,
      })
      markFormSubmitted({ value: total, currency: 'EGP', promo_code: promo.promo?.code ?? null })
      forgetPromoCode()
      setSubmittedName(clean(values.full_name).split(/\s+/)[0])
      setState('done')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      console.error(e)
      setState('failed')
    }
  }

  if (state === 'done') {
    return (
      <section className="section form-page grid-bg">
        <div className="form-wrap">
          <div className="glow" aria-hidden="true" />
          <div className="card form-done" role="status">
            <span className="form-done__icon"><Check size={28} /></span>
            <Badge>{f.done.badge}</Badge>
            <h1 className="sec-title">{f.done.title(submittedName || '')}</h1>
            <p className="lead">{free ? f.done.bodyFree : proof ? f.done.bodyPaid : f.done.body}</p>
            <a className="btn btn--primary" href="/">{f.done.cta}</a>
          </div>
        </div>
      </section>
    )
  }

  const renderField = (fd) => {
    const meta = f.fields[fd.name]
    const id = `f-${fd.name}`
    const err = errors[fd.name]
    const label = (
      <span className="field__label">
        {meta.label}
        {fd.optional && <span className="field__opt">{f.optional}</span>}
      </span>
    )
    const errEl = err && <span className="field__err" id={`${id}-err`}>{err}</span>
    const described = [meta.hint && `${id}-hint`, err && `${id}-err`].filter(Boolean).join(' ') || undefined

    if (fd.choice) {
      return (
        <fieldset key={fd.name} className={`field field--wide${err ? ' field--bad' : ''}`} aria-describedby={described}>
          <legend>{label}</legend>
          <div className="chips">
            {Object.entries(meta.options).map(([val, text]) => (
              <label key={val} className="chip">
                <input
                  type="radio"
                  name={fd.name}
                  value={val}
                  checked={values[fd.name] === val}
                  onChange={() => set(fd.name, val)}
                  onClick={() => fd.optional && values[fd.name] === val && set(fd.name, '')}
                />
                <span>{text}</span>
              </label>
            ))}
          </div>
          {errEl}
        </fieldset>
      )
    }

    const common = {
      id,
      name: fd.name,
      value: values[fd.name],
      placeholder: meta.ph,
      onChange: (e) => set(fd.name, e.target.value),
      'aria-invalid': err ? true : undefined,
      'aria-describedby': described,
      autoComplete: fd.auto,
      ...(fd.ltr ? { dir: 'ltr' } : {}),
    }
    return (
      <div key={fd.name} className={`field${fd.area ? ' field--wide' : ''}${err ? ' field--bad' : ''}`}>
        <label htmlFor={id}>{label}</label>
        {fd.area ? (
          <textarea {...common} rows={4} maxLength={1000} />
        ) : (
          <input {...common} type={fd.type || 'text'} maxLength={fd.name === 'email' ? 200 : 160} />
        )}
        {meta.hint && <span className="field__hint" id={`${id}-hint`}>{meta.hint}</span>}
        {errEl}
      </div>
    )
  }

  return (
    <section className="section form-page grid-bg">
      <div className="form-wrap">
        <div className="glow" aria-hidden="true" />
        <div className="form-head">
          <a className="form-back" href="/">
            <span aria-hidden="true">{lang === 'ar' ? '→' : '←'}</span> {f.back}
          </a>
          <Badge>{f.badge}</Badge>
          <h1 className="sec-title">{f.title}</h1>
          {f.sub && <p className="lead">{f.sub}</p>}
        </div>

        <WorkshopSummary t={t} lang={lang} promo={promo.promo} listPrice={price} total={total} />

        <form ref={formRef} className="card form" onSubmit={onSubmit} noValidate>
          {GROUPS.map((g, i) => (
            <div key={g.key} className="form__group">
              <h2 className="form__group-title">
                <span className="card__n">0{i + 1}</span>
                {f.groups[g.key]}
              </h2>
              <div className="form__grid">{g.fields.map(renderField)}</div>
            </div>
          ))}

          <PaymentGroup
            f={f}
            n={GROUPS.length + 1}
            lang={lang}
            promo={promo}
            price={price}
            total={total}
            proof={proof}
            error={errors.payment_proof}
            onPick={(file) => {
              setProof(file)
              if (errors.payment_proof) setErrors((er) => ({ ...er, payment_proof: undefined }))
            }}
          />

          {/* Honeypot: hidden from people, tempting for bots */}
          <div className="hp" aria-hidden="true">
            <label>
              Website
              <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <div className="form__footer">
            {state === 'failed' && <p className="form__failed" role="alert">{f.failed}</p>}
            <p className="form__refund">
              <Check size={18} /> <span>{f.summary.refundText}</span>
            </p>
            <button type="submit" className="btn btn--primary btn--lg form__submit" disabled={state === 'sending'}>
              {state === 'sending' ? f.sending : f.submit}
            </button>
            <p className="form__privacy">{f.privacy}</p>
          </div>
        </form>
      </div>
    </section>
  )
}
