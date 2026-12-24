import type { Comparison } from '../core/compare.ts'
import { dayText } from '../core/dates.ts'
import { amount, perText, quantityText, rs } from '../core/money.ts'
import type { Line, RateSnapshot } from '../core/types.ts'
import { comma, useT } from '../i18n/index.ts'
import { Amount, Status } from '../ui/parts.tsx'

/** The two totals on either side of the brass rule, then one dominant difference. */
export function Figures({ line, result, reference }: { line: Line; result: Comparison; reference: RateSnapshot | null }) {
  const { t, lang } = useT()
  const sample = reference?.status === 'sample'
  const { shop, ref, diff, verdict } = result
  return (
    <div>
      <dl className="figs">
        <div className="fig">
          <dt>
            {t('slip.shop')}
            {line.quote?.basis === 'rate' && (
              <span className="under">
                {rs(line.quote.rate.paisa, lang)} {perText(line.quote.rate, lang)}
              </span>
            )}
          </dt>
          <dd>{shop === null ? <span aria-label={t('basket.noprice')}>—</span> : <Amount paisa={shop} />}</dd>
        </div>
        <div className="fig ruled">
          <dt>
            <span className="brass" />
            {t(sample ? 'slip.list.sample' : 'slip.list')}
            {reference && (
              <span className="under">
                {rs(reference.rate.paisa, lang)} {perText(reference.rate, lang)}
              </span>
            )}
          </dt>
          <dd>{ref === null ? <span aria-label={t('prices.norate')}>—</span> : <Amount paisa={ref} />}</dd>
        </div>
      </dl>
      {diff !== null && (
        <p className={`gap ${diff > 0 ? 'up' : diff < 0 ? 'down' : 'same'}`} data-testid="difference">
          {diff === 0 ? (
            <strong>{t('slip.same')}</strong>
          ) : (
            <>
              <strong>
                <Amount paisa={diff} sign />
              </strong>
              <span className="say">
                {t(diff > 0 ? 'slip.more' : 'slip.less')}
                <br />
                {t(diff < 0 ? 'slip.below' : result.conclusive ? 'slip.above' : sample ? 'slip.above.sample' : 'slip.above.dated')}
              </span>
            </>
          )}
        </p>
      )}
      {verdict === 'incomparable' && result.mismatch && <p className="quiet">{t(`slip.mismatch.${result.mismatch}`)}</p>}
    </div>
  )
}

export function Working({ line, result }: { line: Line; result: Comparison }) {
  const { t, lang } = useT()
  if (result.shop === null && result.ref === null) return null
  const q = quantityText(line.qty, lang)
  return (
    <details className="working">
      <summary className="link">{t('slip.working')}</summary>
      <div className="stack num">
        {result.shop !== null && line.quote && <p>{line.quote.basis === 'whole' ? t('slip.working.whole', { total: rs(result.shop, lang) }) : t('slip.working.shop', { rate: `${rs(line.quote.rate.paisa, lang)} ${perText(line.quote.rate, lang)}`, qty: q, total: rs(result.shop, lang) })}</p>}
        {result.ref !== null && line.reference && <p>{t('slip.working.list', { rate: `${rs(line.reference.rate.paisa, lang)} ${perText(line.reference.rate, lang)}`, qty: q, total: rs(result.ref, lang) })}</p>}
        {result.diff !== null && <p>{t('slip.working.diff', { a: amount(result.shop!), b: amount(result.ref!), d: rs(result.diff, lang) })}</p>}
      </div>
    </details>
  )
}

export function SourceLine({ snap, children }: { snap: RateSnapshot; children?: React.ReactNode }) {
  const { t, p, lang } = useT()
  return (
    <div className="sourceline">
      <Status kind={snap.status} />
      <p className="small quiet">
        {p(snap.title)}
        {comma(lang)}
        {t('district.lahore')}. {snap.status === 'sample' ? '' : dayText(snap.issueDate, lang)}
      </p>
      {children}
    </div>
  )
}
