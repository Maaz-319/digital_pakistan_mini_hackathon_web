import { Words } from '../ui/Words.tsx'
import { Jar } from '../art/Jar.tsx'
import { Produce } from '../art/Produce.tsx'
import { compareLine } from '../core/compare.ts'
import { ageText, dayKey, monthKey, monthText, stampText } from '../core/dates.ts'
import { perText, quantityText, rs } from '../core/money.ts'
import { itemName } from '../data/catalog.ts'
import { comma, useT } from '../i18n/index.ts'
import { money, useApp } from '../store/app.ts'
import { go, openLayer } from '../store/nav.ts'
import { Amount } from '../ui/parts.tsx'

export function Receipts() {
  const { t, p, lang } = useT()
  const purchases = useApp((s) => s.purchases)
  const budgets = useApp((s) => s.budgets)
  const reports = useApp((s) => s.reports)
  const seen = useApp((s) => s.observations)
  const { budget } = useApp(money)
  const months = [...new Set(purchases.map((x) => x.month))].sort().reverse()
  return (
    <div className="receipts">
      <div>
        <h1><Words text={t('receipts.title')} /></h1>
        {months.length === 0 && (
          <div className="empty glass">
            <p>{t('receipts.empty')}</p>
            <button className="btn main" onClick={() => go('prices')}>
              {t('open.check')}
            </button>
          </div>
        )}
        {months.map((month) => {
          const list = purchases.filter((x) => x.month === month)
          return (
            <section key={month} className="month">
              <header>
                {month === monthKey() && budget.set && budget.budget > 0 && <Jar paid={budget.spent / budget.budget} basket={0} over={budget.remaining < 0} />}
                <h2>{t('receipts.month', { month: monthText(month, lang), total: rs(list.reduce((s, x) => s + x.total, 0), lang) })}</h2>
                {month in budgets && <p className="quiet">{t('receipts.budget', { amount: rs(budgets[month]!, lang) })}</p>}
              </header>
              {list.map((x, i) => (
                <details key={x.id} className="rcpt paperscope" style={{ '--i': Math.min(i, 8) } as React.CSSProperties}>
                  <summary>
                    <span>
                      <b>{x.store ? p(x.store.name) : x.lines.length === 1 ? p(x.lines[0]!.name) : t('basket.items', { count: x.lines.length })}</b>
                      <span className="small quiet">{stampText(x.at, lang)}</span>
                    </span>
                    <Amount paisa={x.total} />
                  </summary>
                  <ul className="num">
                    {x.lines.map((l) => {
                      const c = compareLine(l)
                      return (
                        <li key={l.id}>
                          <span>
                            {p(l.name)}
                            {comma(lang)}
                            {quantityText(l.qty, lang)}
                            {l.quote?.basis === 'rate' && <span className="small quiet"> × {rs(l.quote.rate.paisa, lang)} {perText(l.quote.rate, lang)}</span>}
                            {c.ref !== null && (
                              <span className="small quiet">
                                {' '}
                                {t('slip.list')}: {rs(c.ref, lang)}
                              </span>
                            )}
                          </span>
                          {c.shop !== null && <Amount paisa={c.shop} />}
                        </li>
                      )
                    })}
                  </ul>
                </details>
              ))}
            </section>
          )
        })}
      </div>
      <aside className="stack">
        {reports.length > 0 && (
          <section>
            <h2><Words text={t('report.list')} /></h2>
            <ul className="plain">
              {reports.map((r) => (
                <li key={r.id}>
                  <button className="link" onClick={() => openLayer({ name: 'report', id: r.id })}>
                    {r.itemName[0] === '…' ? t(`report.kind.${r.kind}`) : p(r.itemName)}
                    {r.storeName && `, ${r.storeName}`}
                  </button>
                  <span className="small quiet">{r.status === 'corrected' ? t('report.corrected.done') : t('report.local')}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        {seen.length > 0 && (
          <section>
            <h2><Words text={t('observe.list')} /></h2>
            <ul className="plain">
              {seen.slice(0, 12).map((o) => (
                <li key={o.id}>
                  <Produce id={o.productId} size={46} />
                  <b>{p(itemName(o.productId, o.variantId))}</b>
                  <span className="num">
                    {rs(o.rate.paisa, lang)} {perText(o.rate, lang)}
                  </span>
                  <span className="small quiet">
                    {[p(o.storeName), t(`how.${o.how}`), ageText(dayKey(o.at), lang)].join(comma(lang))}
                    {o.origin === 'sample' && ` (${t('common.sample')})`}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  )
}
