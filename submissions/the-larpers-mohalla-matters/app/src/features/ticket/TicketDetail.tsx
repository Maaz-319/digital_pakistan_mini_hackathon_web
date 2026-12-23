import { isConfirmed } from '../../domain/machine'
import { timeLeft, tx } from '../../domain/format'
import { useStore } from '../../store/store'
import { TicketActions } from '../actions/TicketActions'
import { VerifyPanel } from '../verify/VerifyPanel'
import { BudgetTrail } from './BudgetTrail'
import { StatusBadge, bucket } from './StatusBadge'
import { S } from './strings'

export function TicketDetail({ id, onBack }: { id: string; onBack: () => void }) {
  const { state, now } = useStore()
  const s = S[state.lang]
  const ticket = state.tickets.find(t => t.id === id)

  if (!ticket) {
    return (
      <div className="space-y-3">
        <button type="button" className="btn text-sm" onClick={onBack}>← {s.back}</button>
        <p className="card p-5 text-center text-sm text-slate-700">{s.notFound}</p>
      </div>
    )
  }

  const b = bucket(ticket.status)
  const due = ticket.dueAt === undefined ? null : timeLeft(ticket.dueAt, now)
  const mohallaName = (mid: string) => state.mohallas.find(m => m.id === mid)?.name[state.lang] ?? mid
  const statusPlain = s[`st_${ticket.status}` as keyof typeof s]

  return (
    <div className="space-y-3">
      <button type="button" className="btn text-sm" onClick={onBack}>
        {s.back}
      </button>

      <article className="card space-y-3 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-green-950">
            <bdi>{ticket.id}</bdi>
            {ticket.shares.length > 1 && (
              <span className="ms-1.5 rounded bg-teal-100 px-1.5 py-0.5 text-[11px] font-semibold text-teal-800">
                {s.sharedCluster}
              </span>
            )}
          </span>
          <StatusBadge status={ticket.status} />
        </div>

        <h2 className="text-lg font-bold text-slate-950" dir="auto">{tx(ticket.title, state.lang)}</h2>
        <p className="rounded-lg bg-slate-50 px-2.5 py-2 text-sm text-slate-800">{statusPlain}</p>

        <dl className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <dt className="text-xs text-slate-600">{s.category}</dt>
            <dd className="font-medium">{s[`cat_${ticket.category}` as keyof typeof s]}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-600">{s.urgency}</dt>
            <dd className="font-medium">{s[`urg_${ticket.urgency}` as keyof typeof s]}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-600">{s.route}</dt>
            <dd className="font-medium">{s[`route_${ticket.route}` as keyof typeof s]}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-600">{s.mohalla}</dt>
            <dd className="font-medium">{ticket.shares.map(sh => mohallaName(sh.mohallaId)).join(' / ')}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-600">{s.supporters}</dt>
            <dd className="font-medium">
              <bdi>{ticket.supporterIds.length}/3</bdi>
              {isConfirmed(ticket) && <span className="ms-1 text-xs font-semibold text-green-800">✓ {s.confirmed}</span>}
            </dd>
          </div>
          {due && b !== 'resolved' && b !== 'disputed' && (
            <div>
              <dt className="text-xs text-slate-600">{s.timeLeft}</dt>
              <dd className={`font-medium ${due.overdue ? 'text-red-700' : ''}`}>
                {due.overdue ? `${s.overdue} · ` : ''}<bdi>{due.hours}h</bdi>
              </dd>
            </div>
          )}
        </dl>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {([
            [s.beforePhoto, ticket.beforePhoto],
            [s.afterPhoto, ticket.afterPhoto],
          ] as const).map(([label, src]) => (
            <figure key={label} className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <figcaption className="border-b border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700">
                {label}
              </figcaption>
              {src ? (
                <img src={src} alt={label} className="h-44 w-full object-cover" />
              ) : (
                <div className="flex h-24 items-center justify-center text-xs text-slate-500">
                  {s.noPhoto}
                </div>
              )}
            </figure>
          ))}
        </div>
      </article>

      <BudgetTrail ticket={ticket} />
      <VerifyPanel id={ticket.id} />
      <TicketActions id={ticket.id} />
    </div>
  )
}
