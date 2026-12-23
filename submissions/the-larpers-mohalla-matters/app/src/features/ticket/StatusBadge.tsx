import { bucket } from '../../domain/machine'
import { useStore } from '../../store/store'
import type { Status } from '../../domain/types'
import { S } from './strings'

export { bucket }

const meta = {
  open: { cls: 'bg-red-100 text-red-800 border-red-200', symbol: '!' },
  inProgress: { cls: 'bg-amber-100 text-amber-800 border-amber-200', symbol: '…' },
  resolved: { cls: 'bg-green-100 text-green-800 border-green-200', symbol: '✓' },
  disputed: { cls: 'bg-purple-100 text-purple-800 border-purple-200', symbol: '×' },
} as const

export function StatusBadge({ status }: { status: Status }) {
  const { state } = useStore()
  const s = S[state.lang]
  const b = bucket(status)
  const m = meta[b]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${m.cls}`}>
      <span aria-hidden="true">{m.symbol}</span>
      {s[b]}
    </span>
  )
}
