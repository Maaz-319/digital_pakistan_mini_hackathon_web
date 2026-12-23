import { pkr, tx } from '../../domain/format'
import { rateCard } from '../../domain/rateCard'
import { useStore } from '../../store/store'
import { S } from './strings'

export function AuditQueue({ onOpen }: { onOpen: (id: string) => void }) {
  const { state, dispatch } = useStore()
  const s = S[state.lang]

  if (state.session.role !== 'auditor') return null

  const items = state.tickets.filter(
    t => t.status === 'DISPUTED' || (t.status === 'REVIEWED_BENCHMARKED' && t.outOfRange),
  )

  return (
    <section className="card mb-4 space-y-3 border-purple-300 bg-purple-50/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-purple-950">{s.title}</h2>
        <span className="rounded-full bg-purple-200 px-2 py-0.5 text-xs font-bold text-purple-950">
          <bdi>{items.length}</bdi>
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-xs text-purple-900">{s.empty}</p>
      ) : (
        <ul className="space-y-3">
          {items.map(t => {
            const [low, high] = rateCard[t.category]
            const rejects = t.votes.filter(v => !v.ok)
            return (
              <li key={t.id} className="space-y-2.5 rounded-lg border border-purple-200 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-green-950">
                    <bdi>{t.id}</bdi> — <span dir="auto">{tx(t.title, state.lang)}</span>
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${t.status === 'DISPUTED' ? 'bg-purple-100 text-purple-900' : 'bg-amber-100 text-amber-900'}`}>
                    {t.status === 'DISPUTED' ? s.disputedTag : s.outOfRangeTag}
                  </span>
                </div>

                {t.quote !== undefined && (
                  <p className="text-xs text-slate-700">
                    {s.quoteVsRange}: <bdi className="font-bold">{pkr(t.quote)}</bdi> (<bdi>{pkr(low)} – {pkr(high)}</bdi>)
                  </p>
                )}

                {t.status === 'DISPUTED' ? (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      {([
                        [s.before, t.beforePhoto],
                        [s.after, t.afterPhoto],
                      ] as const).map(([label, src]) => (
                        <figure key={label} className="overflow-hidden rounded border border-slate-200 bg-slate-50">
                          <figcaption className="px-2 py-0.5 text-[11px] font-semibold text-slate-600">{label}</figcaption>
                          {src ? (
                            <img src={src} alt={label} className="h-24 w-full object-cover" />
                          ) : (
                            <div className="flex h-16 items-center justify-center text-[11px] text-slate-500">{s.noPhoto}</div>
                          )}
                        </figure>
                      ))}
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-slate-800">{s.reasons}</p>
                      {rejects.length === 0 ? (
                        <p className="text-slate-600">{s.noReason}</p>
                      ) : (
                        <ul className="list-disc space-y-0.5 ps-4 text-red-800">
                          {rejects.map((v, idx) => (
                            <li key={idx} dir="auto">{v.reason}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="space-y-1 text-xs">
                      <p className="font-semibold text-slate-800">{s.spend}</p>
                      {t.spend.length === 0 ? (
                        <p className="text-slate-600">{s.noSpend}</p>
                      ) : (
                        <ul className="space-y-0.5">
                          {t.spend.map((sp, idx) => (
                            <li key={idx} className="flex justify-between gap-2">
                              <span dir="auto">{tx(sp.label, state.lang)}</span>
                              <bdi className="font-semibold">{pkr(sp.amount)}</bdi>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        className="btn btn-primary w-full text-xs font-semibold"
                        onClick={() => dispatch({ type: 'AUDIT_RELEASE', id: t.id })}
                      >
                        {t.quote ? s.releaseRemainder : s.acceptResolved}
                      </button>
                      <button
                        type="button"
                        className="btn w-full border-amber-700 text-xs font-semibold text-amber-900"
                        onClick={() => dispatch({ type: 'AUDIT_REWORK', id: t.id })}
                      >
                        {s.rework}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    {t.justification && (
                      <p className="text-xs text-slate-800" dir="auto">
                        <span className="font-semibold">{s.justification}: </span>
                        {t.justification}
                      </p>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary w-full text-xs font-semibold"
                      onClick={() => dispatch({ type: 'RELEASE_T1', id: t.id })}
                    >
                      {s.approve50}
                    </button>
                  </>
                )}

                <button type="button" className="btn w-full text-xs" onClick={() => onOpen(t.id)}>
                  {s.openTicket}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
