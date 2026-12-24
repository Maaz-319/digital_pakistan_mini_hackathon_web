import { Words } from '../ui/Words.tsx'
import { AnimatePresence, m } from 'motion/react'
import { Produce } from '../art/Produce.tsx'
import { useEffect, useRef, useState } from 'react'
import { callAi, aiHealth } from '../ai/client.ts'
import type { Health } from '../ai/contracts.ts'
import { isStale, preview, type Change, type Preview } from '../core/change.ts'
import { compareLine } from '../core/compare.ts'
import { ageText, dayKey } from '../core/dates.ts'
import { onlyKnownNumbers } from '../core/assist.ts'
import { perText, quantityText, rs } from '../core/money.ts'
import type { Suggestion } from '../core/suggest.ts'
import type { Line } from '../core/types.ts'
import { product } from '../data/catalog.ts'
import { comma, useT, type Key } from '../i18n/index.ts'
import { abandonTrip, accept, getState, money, removeLine, undoRemove, useApp } from '../store/app.ts'
import { go, openLayer } from '../store/nav.ts'
import { Amount, Confirm, Icon, tell, toast } from '../ui/parts.tsx'
import { announce } from '../voice/speech.ts'
import { Consent, useConsent } from './Consent.tsx'
import { Gauge } from './Budget.tsx'
import { editLine, openSlip, suggestionsFor } from './model.ts'
import { enter } from '../ui/motion.ts'

export function Basket() {
  const { t, p, lang } = useT()
  const trip = useApp((s) => s.trip)
  const { totals, budget } = useApp(money)
  const district = useApp((s) => s.prefs.district)
  // Items without a shop price count at the listed one, and the total says so.
  const each = trip.lines.map((l) => compareLine(l, district)).map((c) => c.shop ?? c.ref)
  const listed = !totals.complete && each.every((x) => x !== null) ? each.reduce((a, b) => a + b, 0) : null
  const total = listed ?? totals.subtotal
  const dear = trip.lines.map((l) => ({ l, over: compareLine(l, district).diff ?? 0 })).filter((x) => x.over > 0).sort((a, b) => b.over - a.over)
  const unpriced = trip.lines.find((l) => !l.quote)
  const waiting = trip.plan.filter((i) => !trip.lines.some((l) => l.productId === i.productId))
  useOverBudgetNotice()
  return (
    <div className="basket">
      <section className="paper receipt printing" aria-labelledby="basket-title">
        <div className="sheetface">
          <header className="receipt-head">
            <h1 id="basket-title"><Words text={t('basket.title')} /></h1>
            {trip.store && <p className="quiet">{t('basket.at', { store: p(trip.store.name) })}</p>}
          </header>
          {trip.lines.length === 0 ? (
            <div className="empty">
              <span className="empty-art" aria-hidden="true">
                <Produce id="tomato" size={74} />
                <Produce id="kinnow" size={74} />
                <Produce id="milk" size={74} />
              </span>
              <p>{t('basket.empty')}</p>
              <p className="quiet">{t('basket.empty.help')}</p>
              <div className="row">
                <button className="btn main" onClick={() => go('prices')}>
                  {t('open.check')}
                </button>
                <button className="btn line" onClick={() => openLayer({ name: 'scan' })}>
                  {t('open.scan')}
                </button>
              </div>
            </div>
          ) : (
            <ul className="lines">
              <AnimatePresence initial={false}>
                {trip.lines.map((l) => (
                  <m.li key={l.id} layout="position" initial={enter({ opacity: 0, x: -36, scale: 0.94 })} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.12 } }} transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.85 }}>
                    <LineRow l={l} />
                  </m.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
          {waiting.length > 0 && (
            <div className="waiting">
              <h3>{t('basket.planned')}</h3>
              <ul>
                {waiting.map((i) => (
                  <li key={i.productId}>
                    <span>
                      {p(product(i.productId)!.name)}
                      {comma(lang)}
                      {quantityText(i.qty, lang)}
                    </span>
                    <button className="link" onClick={() => openSlip(i.productId, { variantId: i.variantId, grade: i.grade, source: 'plan' })}>
                      {t('basket.planned.add')}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {trip.lines.length > 0 && (
            <footer className="receipt-foot">
              <hr className="brass" />
              <div className="total">
                <span>{t(totals.complete ? 'basket.total' : listed !== null ? 'basket.estimated' : 'basket.incomplete')}</span>
                <m.strong key={total} initial={enter({ scale: 1.16 })} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 17 }} data-testid="basket-total">
                  <Amount paisa={total} />
                </m.strong>
              </div>
              {!totals.complete && <p className="quiet">{t('basket.missing', { count: totals.missing })}</p>}
              <div className="matched small">
                {totals.complete && <p className="quiet">{t('basket.matched', { matched: totals.matched, count: totals.count })}</p>}
                {totals.below > 0 && <p className="down">{t('basket.below', { amount: rs(totals.below, lang) })}</p>}
              </div>
              {dear.length > 0 && (
                <div className="dear" role="note">
                  <strong>{t('basket.dear', { amount: rs(totals.above, lang) })}</strong>
                  <p>{t('basket.dear.advice', { items: dear.map((x) => p(x.l.name)).join(comma(lang)) })}</p>
                  <button className="btn pera wide" onClick={() => openLayer({ name: 'report', id: dear[0]!.l.id })}>
                    <Icon name="edit" size={21} /> {t('slip.report')}
                    {dear.length > 1 && `: ${p(dear[0]!.l.name)}`}
                  </button>
                  <p className="small">{t('slip.report.note')}</p>
                </div>
              )}
              {unpriced ? (
                <button className="btn main wide" onClick={() => editLine(unpriced)}>
                  {t('basket.needs')}
                </button>
              ) : (
                <>
                  <button className={`btn wide pay ${dear.length ? 'line' : 'main'}`} onClick={() => openLayer({ name: 'pay' })} disabled={!totals.complete}>
                    {t(dear.length ? 'basket.pay.anyway' : 'pay.button')}
                  </button>
                  <p className="small quiet pay-note">{t('basket.pay.note')}</p>
                </>
              )}
              <Confirm ask={t('basket.abandon.ask')} yes={t('basket.abandon')} onYes={() => void abandonTrip()}>
                {(open) => (
                  <button className="link warn" onClick={open}>
                    {t('basket.abandon')}
                  </button>
                )}
              </Confirm>
            </footer>
          )}
        </div>
      </section>
      <aside className="margin">
        <section aria-labelledby="budget-title">
          <div className="margin-head">
            <h2 id="budget-title"><Words text={t('budget.title')} /></h2>
            <button className="link" onClick={() => openLayer({ name: 'budget' })}>
              {t(budget.set ? 'common.change' : 'budget.add')}
            </button>
          </div>
          {budget.over > 0 && (
            <div className="overnote" role="note">
              <strong>{t('budget.over', { amount: rs(budget.over, lang) })}</strong>
            </div>
          )}
          {budget.set ? <Gauge b={budget} /> : <p className="quiet">{t('budget.none')}</p>}
        </section>
        {trip.lines.length > 0 && <Suggestions />}
      </aside>
    </div>
  )
}

/** Says it once when the basket crosses the limit, and again only after it has come back under. */
function useOverBudgetNotice() {
  const { t, lang } = useT()
  const over = useApp((s) => money(s).budget.over)
  const was = useRef<boolean | null>(null)
  useEffect(() => {
    if (over > 0 && was.current === false) {
      const text = t('budget.over', { amount: rs(over, lang) })
      tell(text)
      announce(text)
    }
    was.current = over > 0
  }, [over > 0])
}

function LineRow({ l }: { l: Line }) {
  const { t, p, lang } = useT()
  const c = compareLine(l, useApp((s) => s.prefs.district))
  const name = p(l.name)
  return (
    <div className={`bline ${c.diff && c.diff > 0 ? 'over' : ''}`}>
      {l.thumb ? <img src={l.thumb} alt="" width="56" height="56" className="line-thumb" /> : <Produce id={l.productId} size={56} />}
      <button className="line-main" onClick={() => editLine(l)}>
        <b>{name}</b>
        <span className="small quiet num">
          {quantityText(l.qty, lang)}
          {l.quote?.basis === 'rate' && ` × ${rs(l.quote.rate.paisa, lang)} ${perText(l.quote.rate, lang)}`}
        </span>
        <span className={`small ${c.diff && c.diff > 0 ? 'up' : c.diff && c.diff < 0 ? 'down' : 'quiet'}`}>
          {c.diff === null ? t(c.ref !== null && !l.quote ? 'basket.needs' : 'line.none') : c.diff > 0 ? t('line.above', { amount: rs(c.diff, lang) }) : c.diff < 0 ? t('line.below', { amount: rs(-c.diff, lang) }) : t('line.same')}
          {l.reference?.status === 'sample' && c.diff !== null ? ` (${t('common.sample')})` : ''}
        </span>
        <span className="sr">{t('basket.edit')}</span>
      </button>
      <span className="line-sum">{c.shop === null ? c.ref !== null ? <span className="listed"><Amount paisa={c.ref} /><span className="small quiet">{t('basket.listprice')}</span></span> : <span className="small error">{t('basket.noprice')}</span> : <Amount paisa={c.shop} />}</span>
      <button
        className="icon-btn"
        aria-label={t('basket.remove', { item: name })}
        onClick={() => {
          removeLine(l.id)
          toast(t('basket.removed', { item: name }), { label: t('common.undo'), run: undoRemove })
        }}
      >
        <Icon name="trash" size={22} />
      </button>
    </div>
  )
}

export function suggestionText(s: Suggestion, t: ReturnType<typeof useT>['t'], p: ReturnType<typeof useT>['p'], lang: 'en' | 'ur'): { title: string; why: string } {
  const item = s.productId ? p(product(s.productId)!.name) : ''
  const quantity = s.quantity ? quantityText(s.quantity, lang) : ''
  const age = s.observation ? ageText(dayKey(s.observation.at), lang) : ''
  return { title: t(`suggest.${s.kind}`, { item, quantity, store: s.store ? p(s.store.name) : '' }), why: t(`suggest.${s.kind}.why` as Key, { age }) }
}

export function Suggestions() {
  const { t, p, lang } = useT()
  const list = useApp(suggestionsFor)
  const revision = useApp((s) => s.trip.revision)
  const over = useApp((s) => money(s).budget.over > 0)
  const [live, setLive] = useState<{ revision: number; provider: string; order: { id: string; reason: string }[] } | null>(null)
  const [state, setState] = useState<string | null>(null)
  const [ai, setAi] = useState<Health['ai'] | null>(null)
  const consent = useConsent()
  useEffect(() => void aiHealth().then(setAi), [])
  const fresh = live?.revision === revision ? live : null
  const shown = fresh ? fresh.order.flatMap((o) => list.filter((s) => s.id === o.id)) : list.slice(0, 3)

  const rank = async () => {
    setState(t('scan.working.live', { provider: ai!.provider! }))
    const now = getState()
    const candidates = list.slice(0, 8).map((s) => {
      const x = suggestionText(s, t, p, 'en')
      return { id: s.id, facts: `${x.title}. Basket ${rs(s.after, 'en')}. ${s.remainingAfter === null ? '' : `Left ${rs(s.remainingAfter, 'en')}.`}` }
    })
    const r = await callAi('rank', { lang, over, basket: now.trip.lines.map((l) => `${l.name[0]}, ${quantityText(l.qty, 'en')}`), candidates }, { tripRevision: now.trip.revision })
    if (!r.ok) return setState(t(`ai.error.${r.error}`))
    // An answer for an older basket is dropped, and so is any reason that slips in a figure of its own.
    if (r.tripRevision !== getState().trip.revision) return setState(t('suggest.stale'))
    setLive({ revision: r.tripRevision, provider: r.provider, order: r.result.ranked.map((x) => ({ id: x.id, reason: onlyKnownNumbers(x.reason, []) ? x.reason : '' })) })
    setState(null)
  }
  return (
    <section className="suggest" aria-labelledby="suggest-title">
      <h2 id="suggest-title"><Words text={t('suggest.title')} /></h2>
      {shown.length === 0 && <p className="quiet">{t('suggest.none')}</p>}
      <ul>
        {shown.map((s) => (
          <SuggestionRow key={s.id} s={s} reason={fresh?.order.find((o) => o.id === s.id)?.reason} />
        ))}
      </ul>
      {list.length > 0 && (
        <div className="suggest-by small quiet" aria-live="polite">
          <p>{state ?? (fresh ? t('suggest.live', { provider: fresh.provider }) : t('suggest.local'))}</p>
          {ai?.configured && !fresh && !consent.asking && (
            <button className="link" onClick={() => consent.ask(() => void rank())}>
              {t('suggest.ask')}
            </button>
          )}
          {consent.asking && <Consent kind="text" provider={ai!.provider!} {...consent.props} />}
        </div>
      )}
    </section>
  )
}

function SuggestionRow({ s, reason }: { s: Suggestion; reason?: string }) {
  const { t, p, lang } = useT()
  const [open, setOpen] = useState<Preview | null>(null)
  const x = suggestionText(s, t, p, lang)
  const line = useApp((st) => st.trip.lines.find((l) => l.id === s.lineId))
  return (
    <li className="srow">
      <div>
        <b>{x.title}</b>
        <p className="small">{reason || x.why}</p>
        <p className="small num">
          {t('suggest.after', { total: rs(s.after, lang) })}
          {s.remainingAfter !== null && `${comma(lang)}${t(s.remainingAfter < 0 ? 'suggest.short' : 'suggest.left', { amount: rs(Math.abs(s.remainingAfter), lang) })}`}
        </p>
      </div>
      {s.kind === 'recheck' && line && (
        <button className="btn line" onClick={() => openLayer({ name: 'show', id: line.id })}>
          {t('slip.show')}
        </button>
      )}
      {s.kind === 'elsewhere' && (
        <button className="link" onClick={() => go('shops')}>
          {t('open.shops')}
        </button>
      )}
      {s.change && !open && (
        <button className="btn line" onClick={() => setOpen(preview(getState().trip, s.change!))}>
          {t('suggest.preview')}
        </button>
      )}
      {open && <PreviewBox p={open} onClose={() => setOpen(null)} />}
    </li>
  )
}

/** The current amount with the proposed one directly beneath it. Nothing moves until it is accepted. */
export function PreviewBox({ p: first, onClose, onDone, label }: { p: Preview; onClose?: () => void; onDone?: (total: string) => void; label?: string }) {
  const { t, lang } = useT()
  const [p, setP] = useState(first)
  const [stale, setStale] = useState(false)
  const run = (change: Change) => {
    const trip = getState().trip
    if (isStale(trip, p)) {
      if (change.kind !== 'add' && !trip.lines.some((l) => l.id === change.lineId)) return onClose?.()
      setP(preview(trip, change))
      return setStale(true)
    }
    if (accept(p)) {
      const total = rs(p.after.subtotal, lang)
      toast(t('ask.applied', { total }))
      onDone?.(total)
      onClose?.()
    }
  }
  return (
    <div className="prev">
      <dl className="num">
        <dt>{t('suggest.basket.now')}</dt>
        <dd>
          <Amount paisa={p.before.subtotal} />
        </dd>
        <dt>{t('suggest.basket.then')}</dt>
        <dd>
          <Amount paisa={p.after.subtotal} />
        </dd>
      </dl>
      {stale && <p className="small">{t('suggest.stale')}</p>}
      <div className="row">
        <button className="btn main" onClick={() => run(p.change)}>
          {label ?? t('suggest.apply')}
        </button>
        {onClose && (
          <button className="link" onClick={onClose}>
            {t('common.cancel')}
          </button>
        )}
      </div>
    </div>
  )
}
