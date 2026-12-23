import { bucket } from '../../domain/machine'
import { useStore } from '../../store/store'
import type { Mohalla, Ticket } from '../../domain/types'
import { S } from './strings'

const isTicketOverdue = (t: Ticket, now: number) =>
  t.dueAt !== undefined &&
  t.dueAt < now &&
  t.status !== 'VERIFIED_100_RELEASED' &&
  t.status !== 'AUDIT_RELEASED' &&
  t.status !== 'DISPUTED'

export function LeaderCard({ mohalla }: { mohalla: Mohalla }) {
  const { state, now } = useStore()
  const s = S[state.lang]

  const mine = state.tickets.filter(t => t.shares.some(sh => sh.mohallaId === mohalla.id))
  const openCount = mine.filter(t => bucket(t.status) === 'open').length
  const resolvedCount = mine.filter(t => bucket(t.status) === 'resolved').length
  const active = mine.filter(t =>
    t.status !== 'VERIFIED_100_RELEASED' &&
    t.status !== 'AUDIT_RELEASED' &&
    t.status !== 'DISPUTED',
  )
  const overdueCount = active.filter(t => isTicketOverdue(t, now)).length
  const onTime = active.length === 0
    ? '—'
    : `${Math.round(((active.length - overdueCount) / active.length) * 100)}%`

  const stats: [string, string | number, boolean][] = [
    [s.open, openCount, false],
    [s.overdue, overdueCount, overdueCount > 0],
    [s.resolved, resolvedCount, false],
    [s.onTime, onTime, false],
  ]

  return (
    <section className="card p-3 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-bold text-green-950">{mohalla.name[state.lang]}</h3>
        <span className="text-xs text-slate-600">
          {s.population}: <bdi className="font-semibold">{mohalla.population.toLocaleString('en-PK')}</bdi>
        </span>
      </div>
      <p className="mt-0.5 text-sm text-slate-700">
        {s.leader}: <span className="font-medium">{mohalla.leaderName[state.lang]}</span>
      </p>
      <div className="mt-3 grid grid-cols-4 gap-2 text-center">
        {stats.map(([label, val, warn]) => (
          <div key={label} className={`rounded-lg border p-2 ${warn ? 'border-red-200 bg-red-50' : 'border-slate-200 bg-slate-50'}`}>
            <div className={`text-base font-bold ${warn ? 'text-red-700' : 'text-slate-900'}`}>
              <bdi>{val}</bdi>
            </div>
            <div className="text-[11px] leading-tight text-slate-600">{label}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
