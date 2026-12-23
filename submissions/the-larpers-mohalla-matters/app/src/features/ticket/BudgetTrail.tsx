import { pkr, tx } from '../../domain/format'
import { pledged } from '../../domain/machine'
import { rateCard } from '../../domain/rateCard'
import { useStore } from '../../store/store'
import type { Ticket } from '../../domain/types'
import { S } from './strings'

function splitQuote(total: number, shares: Ticket['shares']) {
  let used = 0
  return shares.map((sh, i) => {
    const amount = i === shares.length - 1 ? total - used : Math.floor((total * sh.pct) / 100)
    used += amount
    return { ...sh, amount }
  })
}

export function BudgetTrail({ ticket }: { ticket: Ticket }) {
  const { state } = useStore()
  const s = S[state.lang]
  const [low, high] = rateCard[ticket.category]
  const locale = state.lang === 'ur' ? 'ur-PK' : 'en-PK'

  const entriesFor = (no: 1 | 2) =>
    state.ledger.filter(e => e.ticketId === ticket.id && e.tranche === no)

  const t1Rows = entriesFor(1)
  const t2Rows = entriesFor(2)
  const t1Expected = ticket.quote ? Math.floor(ticket.quote / 2) : 0
  const t2Expected = ticket.quote ? ticket.quote - t1Expected : 0
  const t1Amount = t1Rows.length ? t1Rows.reduce((n, r) => n + r.amount, 0) : t1Expected
  const t2Amount = t2Rows.length ? t2Rows.reduce((n, r) => n + r.amount, 0) : t2Expected
  const t1Date = t1Rows.length ? new Date(t1Rows[0].at).toLocaleDateString(locale, { dateStyle: 'medium' }) : null
  const t2Date = t2Rows.length ? new Date(t2Rows[0].at).toLocaleDateString(locale, { dateStyle: 'medium' }) : null

  const mohallaName = (id: string) => state.mohallas.find(m => m.id === id)?.name[state.lang] ?? id
  const pledgeTotal = pledged(ticket)

  return (
    <section className="card space-y-3 p-3">
      <h3 className="text-base font-bold text-green-950">{s.budgetTrail}</h3>

      <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs text-slate-600">{s.source}</dt>
          <dd className="font-medium">{s.sourceValue}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-600">{s.rateRange}</dt>
          <dd className="font-medium"><bdi>{pkr(low)} – {pkr(high)}</bdi></dd>
        </div>
      </dl>

      {ticket.quote === undefined ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-sm text-slate-700">
          {s.notCosted}
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-green-50 p-2.5">
            <span className="text-sm font-medium text-green-950">{s.quote}</span>
            <bdi className="text-base font-bold text-green-950">{pkr(ticket.quote)}</bdi>
          </div>

          {pledgeTotal > 0 && (
            <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs">
              <span className="text-slate-700">{s.pledged}</span>
              <bdi className="font-semibold text-slate-900">{pkr(pledgeTotal)} / {pkr(ticket.quote)}</bdi>
            </div>
          )}

          {ticket.outOfRange && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-sm text-amber-950">
              <p className="font-semibold">{s.outOfRange}</p>
              {ticket.justification && (
                <p className="mt-1 text-xs" dir="auto">
                  <span className="font-medium">{s.justification}: </span>
                  {ticket.justification}
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            {([
              [s.tranche1, t1Amount, t1Rows.length > 0, t1Date],
              [s.tranche2, t2Amount, t2Rows.length > 0, t2Date],
            ] as const).map(([label, amt, isReleased, date]) => (
              <div key={label} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{label}</p>
                  <p className="text-xs text-slate-600">{s.vendor}</p>
                </div>
                <div className="text-end">
                  <p className="font-bold text-slate-900"><bdi>{pkr(amt)}</bdi></p>
                  <p className={`text-xs font-medium ${isReleased ? 'text-green-800' : 'text-slate-600'}`}>
                    {isReleased ? `${s.released} · ${date}` : s.locked}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {ticket.shares.length > 1 && (
            <div className="space-y-1.5 rounded-lg border border-teal-200 bg-teal-50 p-2.5">
              <p className="text-xs font-bold text-teal-950">{s.clusterSplit}</p>
              {splitQuote(ticket.quote, ticket.shares).map(sh => (
                <div key={sh.mohallaId} className="flex items-center justify-between gap-2 text-xs text-teal-950">
                  <span>{mohallaName(sh.mohallaId)} (<bdi>{sh.pct}%</bdi>)</span>
                  <bdi className="font-semibold">{pkr(sh.amount)}</bdi>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="space-y-1">
        <h4 className="text-xs font-bold text-slate-700">{s.receipts}</h4>
        {ticket.spend.length === 0 ? (
          <p className="text-xs text-slate-600">{s.noReceipts}</p>
        ) : (
          <ul className="space-y-1 text-xs">
            {ticket.spend.map((item, idx) => (
              <li key={idx} className="flex items-center justify-between gap-2 rounded bg-slate-50 px-2 py-1.5">
                <span dir="auto">{tx(item.label, state.lang)}</span>
                <bdi className="font-semibold">{pkr(item.amount)}</bdi>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="border-t border-slate-200 pt-2 text-xs text-slate-600">{s.budgetFooter}</p>
    </section>
  )
}
