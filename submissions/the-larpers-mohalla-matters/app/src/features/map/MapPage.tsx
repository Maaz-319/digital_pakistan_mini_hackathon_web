import { useState } from 'react'
import { bucket } from '../../domain/machine'
import { timeLeft, tx } from '../../domain/format'
import { useStore } from '../../store/store'
import type { MohallaId } from '../../domain/types'
import { MohallaMap } from './MohallaMap'
import { LeaderCard } from './LeaderCard'
import { S } from './strings'

const badgeTone = {
  open: 'bg-red-100 text-red-800',
  inProgress: 'bg-amber-100 text-amber-800',
  resolved: 'bg-green-100 text-green-800',
  disputed: 'bg-purple-100 text-purple-800',
} as const

export function MapPage({ onOpen }: { onOpen: (id: string) => void }) {
  const { state, now } = useStore()
  const s = S[state.lang]
  const [selected, setSelected] = useState<MohallaId>(state.session.mohallaId)

  const mohalla = state.mohallas.find(m => m.id === selected) ?? state.mohallas[0]
  const list = state.tickets.filter(t => t.shares.some(sh => sh.mohallaId === mohalla.id))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-green-950">{s.title}</h2>
      </div>
      <p className="text-xs text-slate-600">{s.tapHint}</p>

      <MohallaMap
        tickets={state.tickets}
        selected={mohalla.id}
        onSelectMohalla={setSelected}
        onOpenTicket={onOpen}
      />

      <LeaderCard mohalla={mohalla} />

      <section className="space-y-2">
        <h3 className="text-sm font-bold text-slate-800">
          {s.issuesIn} {mohalla.name[state.lang]} (<bdi>{list.length}</bdi>)
        </h3>
        {list.length === 0 ? (
          <p className="card p-4 text-center text-sm text-slate-600">{s.noIssuesHere}</p>
        ) : (
          <ul className="space-y-2">
            {list.map(t => {
              const b = bucket(t.status)
              const due = t.dueAt === undefined ? null : timeLeft(t.dueAt, now)
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(t.id)}
                    className="card flex w-full flex-col gap-1 p-3 text-start hover:border-green-800"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-green-950">
                        <bdi>{t.id}</bdi>
                        {t.shares.length > 1 && (
                          <span className="ms-1.5 rounded bg-teal-100 px-1.5 py-0.5 text-[11px] font-semibold text-teal-800">
                            {s.clusterBadge}
                          </span>
                        )}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeTone[b]}`}>
                        {s[b]}
                      </span>
                    </div>
                    <p className="text-sm text-slate-900" dir="auto">{tx(t.title, state.lang)}</p>
                    {due && b !== 'resolved' && b !== 'disputed' && (
                      <p className={`text-xs ${due.overdue ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
                        {due.overdue ? `${s.overdue} · ` : ''}<bdi>{due.hours}h</bdi>
                      </p>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
