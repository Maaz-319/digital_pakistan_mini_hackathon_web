import { pkr } from '../../domain/format'
import { useStore } from '../../store/store'
import type { Ticket } from '../../domain/types'

export function ClusterCard({ ticket }: { ticket: Ticket }) {
  const { state } = useStore()
  const isUr = state.lang === 'ur'

  if (ticket.shares.length < 2) return null

  const lead = state.mohallas.find(m => m.id === ticket.leadMohallaId)
  const cosignerShare = ticket.shares.find(sh => sh.mohallaId !== ticket.leadMohallaId)
  const cosigner = cosignerShare ? state.mohallas.find(m => m.id === cosignerShare.mohallaId) : undefined
  const leadShare = ticket.shares.find(sh => sh.mohallaId === ticket.leadMohallaId)

  const quote = ticket.quote ?? 0
  let used = 0
  const splits = ticket.shares.map((sh, i) => {
    const amount = i === ticket.shares.length - 1 ? quote - used : Math.floor((quote * sh.pct) / 100)
    used += amount
    const mohalla = state.mohallas.find(m => m.id === sh.mohallaId)
    return { ...sh, amount, name: mohalla?.name[state.lang] ?? sh.mohallaId }
  })

  const verifierLabel = (vid: string) => {
    const r = state.residents.find(x => x.id === vid)
    const m = r ? state.mohallas.find(x => x.id === r.mohallaId) : undefined
    return r ? `${r.name[state.lang]} — ${m?.name[state.lang] ?? r.mohallaId}` : vid
  }

  return (
    <section className="card space-y-2.5 border-teal-300 bg-teal-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-bold text-teal-950">
          {isUr ? 'مشترکہ مسئلہ' : 'Shared problem'}
        </h3>
        <span className="rounded-full bg-teal-200 px-2 py-0.5 text-[11px] font-semibold text-teal-950">
          <bdi>{leadShare?.pct ?? 60}/{cosignerShare?.pct ?? 40}</bdi>
        </span>
      </div>

      <dl className="grid grid-cols-1 gap-1.5 text-xs text-teal-950 sm:grid-cols-2">
        <div>
          <dt className="text-teal-800">{isUr ? 'مرکزی لیڈر' : 'Lead leader'}</dt>
          <dd className="font-semibold">{lead?.leaderName[state.lang]} ({lead?.name[state.lang]})</dd>
        </div>
        {cosigner && (
          <div>
            <dt className="text-teal-800">{isUr ? 'شریک دستخط کنندہ' : 'Co-signer leader'}</dt>
            <dd className="font-semibold">{cosigner.leaderName[state.lang]} ({cosigner.name[state.lang]})</dd>
          </div>
        )}
      </dl>

      <div className="flex h-3 w-full overflow-hidden rounded-full bg-teal-100" dir="ltr">
        {splits.map((sh, i) => (
          <div
            key={sh.mohallaId}
            className={i === 0 ? 'bg-green-800' : 'bg-teal-600'}
            style={{ width: `${sh.pct}%` }}
          />
        ))}
      </div>

      <div className="space-y-1 text-xs text-teal-950">
        {splits.map(sh => (
          <div key={sh.mohallaId} className="flex items-center justify-between gap-2">
            <span>{sh.name} (<bdi>{sh.pct}%</bdi>)</span>
            {ticket.quote !== undefined && <bdi className="font-bold">{pkr(sh.amount)}</bdi>}
          </div>
        ))}
      </div>

      {ticket.verifierIds.length > 0 && (
        <div className="space-y-1 border-t border-teal-200 pt-2 text-xs text-teal-950">
          <p className="font-semibold">{isUr ? 'تصدیق کنندگان (محلے کے مطابق)' : 'Verifiers by mohalla'}</p>
          <ul className="space-y-0.5">
            {ticket.verifierIds.map(vid => (
              <li key={vid}>{verifierLabel(vid)}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
