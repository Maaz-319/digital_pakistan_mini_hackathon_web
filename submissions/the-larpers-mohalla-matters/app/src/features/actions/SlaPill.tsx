import { timeLeft } from '../../domain/format'
import { useStore } from '../../store/store'
import { S } from './strings'

export function SlaPill({ dueAt }: { dueAt?: number }) {
  const { state, now } = useStore()
  const s = S[state.lang]
  if (dueAt === undefined) return null
  const { hours, overdue } = timeLeft(dueAt, now)
  const cls = overdue
    ? 'bg-red-100 text-red-800 border-red-300'
    : hours <= 24
      ? 'bg-amber-100 text-amber-900 border-amber-300'
      : 'bg-green-100 text-green-900 border-green-300'
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${cls}`}>
      {overdue ? (
        <>{s.slaOverdue} · <bdi>{hours}h</bdi></>
      ) : (
        <><bdi>{hours}h</bdi> {s.slaLeft}</>
      )}
    </span>
  )
}
