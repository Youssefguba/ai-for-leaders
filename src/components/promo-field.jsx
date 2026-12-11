import { useEffect, useRef, useState } from 'react'
import { Check } from './Icons.jsx'
import { checkPromoCode, discountLabel, forgetPromoCode, normalizeCode, promoError, savedPromoCode } from '../lib/promo-codes.js'

// Promo state for the apply form. `promo` is set only while a checked, valid code is applied.
export function usePromo() {
  const [code, setCodeText] = useState(savedPromoCode)
  const [promo, setPromo] = useState(null)
  const [reason, setReason] = useState(null)
  const [busy, setBusy] = useState(false)
  const run = useRef(0) // only the latest check may change the form

  const apply = async (raw = code) => {
    const wanted = normalizeCode(raw)
    if (!wanted) return null
    const id = ++run.current
    setBusy(true)
    setReason(null)
    let next = null
    let why = null
    try {
      const r = await checkPromoCode(wanted)
      if (r.valid) next = r
      else why = r.reason
    } catch (e) {
      console.error(e)
      why = 'network'
    }
    if (id !== run.current) return null
    setBusy(false)
    setPromo(next)
    setReason(why)
    setCodeText(next?.code ?? wanted)
    return next
  }

  const setCode = (text) => {
    run.current++
    setBusy(false)
    setReason(null)
    setCodeText(text)
  }

  const remove = () => {
    setCode('')
    setPromo(null)
    forgetPromoCode()
  }

  // A ?promo=CODE link fills the field and applies itself.
  useEffect(() => {
    if (code) apply(code)
    return () => { run.current++ }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return { code, setCode, promo, reason, setReason, busy, apply, remove }
}

export default function PromoField({ t, lang, state, price, total }) {
  const { code, setCode, promo, reason, busy, apply, remove } = state
  const p = t.promo
  const id = 'f-promo_code'
  const error = reason && promoError(reason, lang)
  const fmt = (n) => n.toLocaleString('en-US')

  if (promo) {
    return (
      <div className="promo promo--on" role="status">
        <span className="promo__check"><Check size={16} /></span>
        <div className="promo__text">
          <span className="promo__code"><bdi dir="ltr">{promo.code}</bdi> · {discountLabel(promo, lang)}</span>
          <span className="promo__price">{p.newPrice} <b>{p.amount(fmt(total))}</b> <s>{p.amount(fmt(price))}</s></span>
        </div>
        <button type="button" className="pay__copy" onClick={remove}>{p.remove}</button>
      </div>
    )
  }

  return (
    <div className={`field field--wide${error ? ' field--bad' : ''}`}>
      <label htmlFor={id}>
        <span className="field__label">{p.label} <span className="field__opt">{t.optional}</span></span>
      </label>
      <div className="promo__row">
        <input
          id={id}
          name="promo_code"
          type="text"
          dir="ltr"
          value={code}
          placeholder={p.ph}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault() // apply the code instead of sending the form
            apply()
          }}
        />
        <button type="button" className="btn promo__apply" onClick={() => apply()} disabled={busy || !code.trim()}>
          {busy ? p.checking : p.apply}
        </button>
        {error && <button type="button" className="pay__copy" onClick={remove}>{p.remove}</button>}
      </div>
      {error && <span className="field__err" id={`${id}-err`} role="alert">{error}</span>}
    </div>
  )
}
