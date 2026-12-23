import { useState } from 'react'
import { isConfirmed } from '../../domain/machine'
import { timeLeft, tx } from '../../domain/format'
import { useStore } from '../../store/store'
import type { MohallaId, Urgency } from '../../domain/types'
import { StatusBadge, bucket } from './StatusBadge'
import { S } from './strings'

type Filter = 'all' | 'open' | 'inProgress' | 'resolved' | 'disputed'

const filters: Filter[] = ['all', 'open', 'inProgress', 'resolved', 'disputed']
const urgRank: Record<Urgency, number> = { critical: 0, high: 1, medium: 2, low: 3 }

export function IssuesPage({ onOpen }: { onOpen: (id: string) => void }) {
  const { state, now } = useStore()
  const s = S[state.lang]
  const [filter, setFilter] = useState<Filter>('all')
  const [mohalla, setMohalla] = useState<MohallaId | 'all'>('all')

  const isOverdue = (dueAt: number | undefined, st: Parameters<typeof bucket>[0]) =>
    dueAt !== undefined && dueAt < now && bucket(st) !== 'resolved' && bucket(st) !== 'disputed'

  const list = state.tickets
    .filter(t => (filter === 'all' ? true : bucket(t.status) === filter))
    .filter(t => (mohalla === 'all' ? true : t.shares.some(sh => sh.mohallaId === mohalla)))
    .sort((a, b) => {
      const oa = isOverdue(a.dueAt, a.status) ? 0 : 1
      const ob = isOverdue(b.dueAt, b.status) ? 0 : 1
      if (oa !== ob) return oa - ob
      if (urgRank[a.urgency] !== urgRank[b.urgency]) return urgRank[a.urgency] - urgRank[b.urgency]
      return b.createdAt - a.createdAt
    })

  const mohallaName = (id: MohallaId) => state.mohallas.find(m => m.id === id)?.name[state.lang] ?? id

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-bold text-green-950">{s.issues}</h2>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label={s.status}>
        {filters.map(f => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`min-h-[44px] rounded-full border px-3 text-xs font-semibold ${
              filter === f
                ? 'border-green-900 bg-green-900 text-white'
                : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            {s[f]}
          </button>
        ))}
      </div>

      <label className="block text-xs font-medium text-slate-600">
        {s.mohalla}
        <select
          className="btn mt-0.5 w-full"
          value={mohalla}
          onChange={e => setMohalla(e.target.value as MohallaId | 'all')}
        >
          <option value="all">{s.allMohallas}</option>
          {state.mohallas.map(m => (
            <option key={m.id} value={m.id}>{m.name[state.lang]}</option>
          ))}
        </select>
      </label>

      {list.length === 0 ? (
        <p className="card p-5 text-center text-sm text-slate-600">{s.noIssuesFilter}</p>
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
                  className="card flex w-full flex-col gap-1.5 p-3 text-start hover:border-green-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-green-950">
                      <bdi>{t.id}</bdi>
                      {t.shares.length > 1 && (
                        <span className="ms-1.5 rounded bg-teal-100 px-1.5 py-0.5 text-[11px] font-semibold text-teal-800">
                          {s.sharedCluster}
                        </span>
                      )}
                    </span>
                    <StatusBadge status={t.status} />
                  </div>
                  <p className="text-sm font-medium text-slate-900" dir="auto">{tx(t.title, state.lang)}</p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    <span>{mohallaName(t.leadMohallaId)}</span>
                    {due && b !== 'resolved' && b !== 'disputed' && (
                      <span className={due.overdue ? 'font-semibold text-red-700' : undefined}>
                        {due.overdue ? `${s.overdue} · ` : ''}<bdi>{due.hours}h</bdi>
                      </span>
                    )}
                    <span>
                      {s.supporters}: <bdi>{t.supporterIds.length}/3</bdi>
                      {isConfirmed(t) && <span className="ms-1 font-semibold text-green-800">✓ {s.confirmed}</span>}
                    </span>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
