import { m } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Petals } from '../art/Petals.tsx'
import { Produce } from '../art/Produce.tsx'
import { compareLine } from '../core/compare.ts'
import { monthKey, monthText, stampText } from '../core/dates.ts'
import { perText, quantityText, rs } from '../core/money.ts'
import type { Purchase } from '../core/types.ts'
import { useT, type Key } from '../i18n/index.ts'
import { confirmPaid, money, saveFeedback, useApp } from '../store/app.ts'
import { closeAll, closeLayer } from '../store/nav.ts'
import { Layer } from '../ui/Layer.tsx'
import { Amount, Field, Seg, tell } from '../ui/parts.tsx'
import { enter } from '../ui/motion.ts'

export function PayLayer() {
  const { t, p, lang } = useT()
  const trip = useApp((s) => s.trip)
  const { totals, budget } = useApp(money)
  const district = useApp((s) => s.prefs.district)
  const [step, setStep] = useState<'review' | 'confirm' | 'saving'>('review')
  const [error, setError] = useState<Key | null>(null)
  const [done, setDone] = useState<Purchase | null>(null)
  const lock = useRef(false)
  const expected = useRef({ tripId: trip.id, revision: trip.revision, total: totals.subtotal })

  // A page reloaded after paying comes back with this view open and nothing left to pay for.
  const ready = useApp((s) => s.ready)
  useEffect(() => {
    if (ready && !trip.lines.length) closeAll('basket')
    // Only when the view first has its records. Later changes are explained in the view itself.
    // eslint-disable-next-line
  }, [ready])

  if (done) return <Paid purchase={done} />
  const toConfirm = () => {
    expected.current = { tripId: trip.id, revision: trip.revision, total: totals.subtotal }
    setError(null)
    setStep('confirm')
  }
  const confirm = async () => {
    if (lock.current) return
    lock.current = true
    setStep('saving')
    const r = await confirmPaid(expected.current)
    lock.current = false
    // Success is shown only after the receipt is really stored.
    if (r.ok) {
      setDone(r.purchase)
      return tell(`${t('receipt.paid')}. ${rs(r.purchase.total, lang)}`)
    }
    setError(`pay.error.${r.error}`)
    setStep('review')
  }
  return (
    <Layer title={step === 'review' ? t('pay.title') : t('pay.confirm.title', { amount: rs(expected.current.total, lang) })} shape="narrow" className="pay-layer">
      {step === 'review' ? (
        <div className="stack">
          {error && (
            <p className="error" role="alert">
              {t(error)}
            </p>
          )}
          <table className="bill num">
            <thead className="sr">
              <tr>
                <th>{t('slip.item')}</th>
                <th>{t('basket.total')}</th>
              </tr>
            </thead>
            <tbody>
              {trip.lines.map((l) => {
                const c = compareLine(l, district)
                return (
                  <tr key={l.id}>
                    <th scope="row">
                      <Produce id={l.productId} size={44} />
                      <b>{p(l.name)}</b>
                      <span className="small quiet">
                        {quantityText(l.qty, lang)}
                        {l.quote?.basis === 'rate' && ` × ${rs(l.quote.rate.paisa, lang)} ${perText(l.quote.rate, lang)}`}
                      </span>
                      <span className={`small ${c.diff && c.diff > 0 ? 'up' : 'quiet'}`}>{c.ref === null ? t('line.none') : `${t('slip.list')}: ${rs(c.ref, lang)}${c.diff ? ` (${t(c.diff > 0 ? 'line.above' : 'line.below', { amount: rs(Math.abs(c.diff), lang) })})` : ''}`}</span>
                    </th>
                    <td>{c.shop === null ? t('basket.noprice') : <Amount paisa={c.shop} />}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <hr className="brass" />
          <div className="total">
            <span>{t('basket.total')}</span>
            <strong>
              <Amount paisa={totals.subtotal} />
            </strong>
          </div>
          <div className="small">
            <p className="quiet">{t('basket.matched', { matched: totals.matched, count: totals.count })}</p>
            {totals.matched > 0 && (
              <p>
                {t('pay.listed')}: {rs(totals.refMatched, lang)}
              </p>
            )}
            {totals.above > 0 && <p className="up">{t('basket.above', { amount: rs(totals.above, lang) })}</p>}
          </div>
          {budget.set && <p className={budget.over ? 'up' : ''}>{budget.over ? t('budget.over', { amount: rs(budget.over, lang) }) : t('budget.near', { amount: rs(budget.projectedRemaining, lang) })}</p>}
          <p className="small quiet">{t('pay.note')}</p>
          <button className="btn main wide" onClick={toConfirm} disabled={!totals.complete || !totals.count}>
            {t(budget.over ? 'budget.anyway' : 'pay.button')}
            {budget.over > 0 && `: ${t('pay.button')}`}
          </button>
          <button className="btn line wide" onClick={closeLayer}>
            {t(budget.over ? 'budget.review' : 'common.back')}
          </button>
        </div>
      ) : (
        <div className="stack confirm">
          <p className="confirm-sum">
            <Amount paisa={expected.current.total} />
          </p>
          <p>{t('pay.confirm.note', { month: monthText(monthKey(), lang) })}</p>
          <button className="btn main wide" onClick={() => void confirm()} disabled={step === 'saving'} autoFocus>
            {t(step === 'saving' ? 'pay.saving' : 'pay.done')}
          </button>
          <button className="btn line wide" onClick={() => setStep('review')} disabled={step === 'saving'}>
            {t('pay.back')}
          </button>
        </div>
      )}
    </Layer>
  )
}

function Paid({ purchase }: { purchase: Purchase }) {
  const { t, lang } = useT()
  const { budget } = useApp(money)
  const [helped, setHelped] = useState<'yes' | 'no' | null>(null)
  const [comment, setComment] = useState('')
  const [state, setState] = useState<'open' | 'saved' | 'failed' | 'skipped'>('open')
  return (
    <Layer title={t('receipt.paid')} shape="narrow" className="pay-layer" onClose={() => closeAll('receipts')}>
      <Petals />
      <div className="stack">
        <div className="paidmark paperscope">
          <m.div className="stamp" aria-hidden="true" initial={enter({ scale: 2.4, rotate: 8, opacity: 0 })} animate={{ scale: 1, rotate: -9, opacity: 1 }} transition={{ type: 'spring', stiffness: 420, damping: 19, mass: 0.9, opacity: { duration: 0.12 } }}>
            <span lang="en">PAID</span>
            <span lang="ur" className="ur">
              ادا شدہ
            </span>
          </m.div>
          <p className="confirm-sum">
            <Amount paisa={purchase.total} />
          </p>
          <p className="quiet">{stampText(purchase.at, lang)}</p>
        </div>
        {budget.set && (
          <p data-testid="paid-left">
            {t(budget.remaining < 0 ? 'receipt.over' : 'receipt.left')}: <b>{rs(Math.abs(budget.remaining), lang)}</b>
          </p>
        )}
        {state === 'open' ? (
          <form
            className="stack feedback"
            onSubmit={(e) => {
              e.preventDefault()
              if (helped) void saveFeedback({ purchaseId: purchase.id, helped, comment: comment.trim() }).then((ok) => (setState(ok ? 'saved' : 'failed'), tell(t(ok ? 'feedback.thanks' : 'feedback.failed'))))
            }}
          >
            <Seg legend={t('feedback.ask')} value={helped ?? ('' as 'yes')} options={[{ value: 'yes', label: t('common.yes') }, { value: 'no', label: t('common.no') }]} onChange={setHelped} />
            {helped && <Field label={`${t('feedback.comment')} (${t('common.optional')})`}>{(a) => <input {...a} className="input" dir="auto" maxLength={300} value={comment} onChange={(e) => setComment(e.target.value)} />}</Field>}
            <div className="row">
              {helped && <button className="btn line">{t('feedback.send')}</button>}
              <button type="button" className="link" onClick={() => setState('skipped')}>
                {t('feedback.skip')}
              </button>
            </div>
          </form>
        ) : (
          state !== 'skipped' && <p>{t(state === 'saved' ? 'feedback.thanks' : 'feedback.failed')}</p>
        )}
        <button className="btn main wide" onClick={() => closeAll('prices')}>
          {t('receipt.new')}
        </button>
        <button className="link" onClick={() => closeAll('receipts')}>
          {t('open.receipts')}
        </button>
      </div>
    </Layer>
  )
}
