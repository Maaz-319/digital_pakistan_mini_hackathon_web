import { pkr, tx } from '../../domain/format'
import { useStore } from '../../store/store'
import { StatusBadge } from '../ticket/StatusBadge'
import { totals } from './totals'
import { S } from './strings'

export function LedgerPage({ onOpen }: { onOpen: (id: string) => void }) {
  const { state } = useStore()
  const s = S[state.lang]

  const all = state.mohallas.map(m => ({ m, t: totals(state, m.id) }))
  const grand = all.reduce(
    (acc, { t }) => ({
      allocated: acc.allocated + t.allocated,
      released: acc.released + t.released,
      locked: acc.locked + t.locked,
      disputed: acc.disputed + t.disputed,
      resolved: acc.resolved + t.resolved,
    }),
    { allocated: 0, released: 0, locked: 0, disputed: 0, resolved: 0 },
  )

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-green-950">{s.title}</h2>

      <section className="card space-y-2 border-green-900/30 bg-green-50 p-3">
        <h3 className="text-sm font-bold text-green-950">{s.summary}</h3>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-white p-2">
            <div className="text-xs text-slate-600">{s.allocated}</div>
            <div className="text-sm font-bold text-slate-900"><bdi>{pkr(grand.allocated)}</bdi></div>
          </div>
          <div className="rounded-lg bg-white p-2">
            <div className="text-xs text-slate-600">{s.released}</div>
            <div className="text-sm font-bold text-green-800"><bdi>{pkr(grand.released)}</bdi></div>
          </div>
          <div className="rounded-lg bg-white p-2">
            <div className="text-xs text-slate-600">{s.locked}</div>
            <div className="text-sm font-bold text-amber-800"><bdi>{pkr(grand.locked)}</bdi></div>
          </div>
        </div>
        {grand.disputed > 0 && (
          <p className="text-xs text-purple-900">
            {s.disputed}: <bdi className="font-semibold">{pkr(grand.disputed)}</bdi>
          </p>
        )}
      </section>

      {all.map(({ m, t }) => {
        const tickets = state.tickets.filter(k => k.shares.some(sh => sh.mohallaId === m.id))
        return (
          <section key={m.id} className="card space-y-2.5 p-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-base font-bold text-green-950">{m.name[state.lang]}</h3>
              <span className="text-xs text-slate-600">
                {s.resolved}: <bdi className="font-semibold">{t.resolved}</bdi>
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-lg bg-slate-50 p-2">
                <dt className="text-xs text-slate-600">{s.allocated}</dt>
                <dd className="font-bold"><bdi>{pkr(t.allocated)}</bdi></dd>
              </div>
              <div className="rounded-lg bg-green-50 p-2">
                <dt className="text-xs text-green-900">{s.released}</dt>
                <dd className="font-bold text-green-900"><bdi>{pkr(t.released)}</bdi></dd>
              </div>
              <div className="rounded-lg bg-amber-50 p-2">
                <dt className="text-xs text-amber-900">{s.locked}</dt>
                <dd className="font-bold text-amber-900"><bdi>{pkr(t.locked)}</bdi></dd>
              </div>
              <div className="rounded-lg bg-purple-50 p-2">
                <dt className="text-xs text-purple-900">{s.disputed}</dt>
                <dd className="font-bold text-purple-900"><bdi>{pkr(t.disputed)}</bdi></dd>
              </div>
            </dl>

            <div className="space-y-1.5">
              <h4 className="text-xs font-bold text-slate-700">{s.tickets}</h4>
              {tickets.length === 0 ? (
                <p className="text-xs text-slate-600">{s.noTickets}</p>
              ) : (
                <ul className="space-y-1.5">
                  {tickets.map(k => (
                    <li key={k.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(k.id)}
                        className="flex min-h-[44px] w-full flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-2.5 py-2 text-start text-xs hover:border-green-800"
                      >
                        <span className="min-w-0 flex-1">
                          <bdi className="font-bold text-green-950">{k.id}</bdi>
                          {k.shares.length > 1 && (
                            <span className="ms-1 rounded bg-teal-100 px-1 py-0.5 text-[10px] font-semibold text-teal-800">
                              {s.shared}
                            </span>
                          )}
                          <span className="ms-1.5 text-slate-800" dir="auto">{tx(k.title, state.lang)}</span>
                        </span>
                        <StatusBadge status={k.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )
      })}

      <p className="text-center text-xs text-slate-600">{s.footer}</p>
    </div>
  )
}
