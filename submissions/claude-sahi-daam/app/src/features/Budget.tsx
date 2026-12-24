import { m } from 'motion/react'
import { useState } from 'react'
import { Jar } from '../art/Jar.tsx'
import { monthKey, monthText } from '../core/dates.ts'
import type { BudgetView } from '../core/compare.ts'
import { editablePaisa, parsePaisa, rs } from '../core/money.ts'
import { useT } from '../i18n/index.ts'
import { budgetNow, setBudget, useApp } from '../store/app.ts'
import { closeLayer } from '../store/nav.ts'
import { Layer } from '../ui/Layer.tsx'
import { Amount, Field, tell } from '../ui/parts.tsx'

export function BudgetForm({ onDone, later }: { onDone: () => void; later?: () => void }) {
  const { t, lang } = useT()
  const old = useApp(budgetNow)
  const [text, setText] = useState(old === null ? '' : editablePaisa(old))
  const [tried, setTried] = useState(false)
  // Zero is a real budget, so it is allowed here even though a price of zero is not.
  const zero = /^\s*[0۰٠]+([.٫][0۰٠]*)?\s*$/.test(text)
  const v = parsePaisa(text)
  const ok = zero || v.ok
  return (
    <form
      className="budgetform"
      onSubmit={(e) => {
        e.preventDefault()
        setTried(true)
        if (!ok) return
        setBudget(zero ? 0 : (v as { value: number }).value)
        onDone()
      }}
    >
      <Field label={t('budget.label', { month: monthText(monthKey(), lang) })} error={tried && !ok ? t(`error.${(v as { error: 'empty' }).error}`) : null}>
        {(a) => (
          <div className="rupee">
            <span aria-hidden="true">{lang === 'ur' ? 'روپے' : 'Rs'}</span>
            <input {...a} className="input big" inputMode="decimal" autoComplete="off" dir="ltr" value={text} onChange={(e) => setText(e.target.value)} />
          </div>
        )}
      </Field>
      <div className="row">
        <button className="btn main">{t('budget.set')}</button>
        {later && (
          <button type="button" className="link" onClick={later}>
            {t('budget.later')}
          </button>
        )}
        {old !== null && !later && (
          <button type="button" className="link warn" onClick={() => (setBudget(null), tell(t('budget.none')), onDone())}>
            {t('budget.remove')}
          </button>
        )}
      </div>
    </form>
  )
}
export function BudgetLayer() {
  const { t } = useT()
  return (
    <Layer title={t('budget.title')} shape="narrow">
      <BudgetForm onDone={closeLayer} />
    </Layer>
  )
}

/** Paid money in solid ink, the basket hatched, a brass line at the limit, and a lens over the part that matters. */
export function Gauge({ b }: { b: BudgetView }) {
  const { t, lang } = useT()
  if (!b.set) return null
  // The lens shows a round window around the limit, wide enough to hold the basket.
  const need = Math.max(b.basket, Math.abs(b.projectedRemaining), 10_000) * 1.35
  const span = [100_000, 200_000, 500_000, 1_000_000, 2_000_000, 5_000_000].find((x) => x >= need) ?? need
  const near = b.budget > 0 && span < b.budget * 0.4
  const lo = b.budget - span
  const zoom = (v: number) => Math.min(100, Math.max(0, ((v - lo) / (span * 1.28)) * 100))
  const rest = b.over ? t('budget.over', { amount: rs(b.over, lang) }) : t('budget.near', { amount: rs(b.projectedRemaining, lang) })
  const ease = { duration: 0.3, ease: [0.23, 1, 0.32, 1] as const }
  const bar = (at: (v: number) => number) => (
    <>
      <m.span className="ink" initial={false} animate={{ width: `${at(b.spent)}%` }} transition={ease} />
      <m.span className="hatch" initial={false} animate={{ insetInlineStart: `${at(b.spent)}%`, width: `${Math.max(0, at(Math.min(b.projectedSpent, b.budget)) - at(b.spent))}%` }} transition={ease} />
      <m.span className="rust" initial={false} animate={{ insetInlineStart: `${at(b.budget)}%`, width: `${Math.max(0, at(b.projectedSpent) - at(Math.max(b.budget, b.spent)))}%` }} transition={ease} />
      <span className="limit" style={{ insetInlineStart: `${at(b.budget)}%` }} />
    </>
  )
  return (
    <figure className={`gauge ${b.over ? 'over' : ''}`}>
      <div role="img" aria-label={t('budget.chart', { budget: rs(b.budget, lang), paid: rs(b.spent, lang), basket: rs(b.basket, lang), rest })}>
        <Jar paid={b.budget ? b.spent / b.budget : 1} basket={b.budget ? b.basket / b.budget : 0} over={b.over > 0}>
          <span className="small">{t(b.over ? 'budget.after' : 'budget.left')}</span>
          <Amount paisa={b.over ? b.projectedRemaining : b.remaining} />
        </Jar>
        {near && (
          <div className="gauge-lens">
            <div className="gauge-bar tall">{bar(zoom)}</div>
            <span className="small">{t('budget.detail', { amount: rs(span, lang) })}</span>
          </div>
        )}
      </div>
      <figcaption>
        <dl className="gauge-key">
          <div>
            <dt>
              <i className="ink" /> {t('budget.paid')}
            </dt>
            <dd>
              <Amount paisa={b.spent} />
            </dd>
          </div>
          <div>
            <dt>
              <i className="hatch" /> {t('budget.basket')}
            </dt>
            <dd>
              <Amount paisa={b.basket} />
            </dd>
          </div>
          <div>
            <dt>
              <i className="limit" /> {t('budget.limit')}
            </dt>
            <dd>
              <Amount paisa={b.budget} />
            </dd>
          </div>
          <div>
            <dt>{t('budget.left')}</dt>
            <dd data-testid="left-now">
              <Amount paisa={b.remaining} />
            </dd>
          </div>
          <div className="last">
            <dt>{t('budget.after')}</dt>
            <dd data-testid="left-after">
              <Amount paisa={b.projectedRemaining} />
            </dd>
          </div>
        </dl>
        {b.spentPct !== null && <p className="small quiet">{t('budget.percent', { actual: b.spentPct.toFixed(1), projected: b.projectedPct!.toFixed(1) })}</p>}
      </figcaption>
    </figure>
  )
}
