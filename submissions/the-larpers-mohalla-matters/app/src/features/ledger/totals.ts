import { bucket } from '../../domain/machine'
import type { MohallaId, State, Ticket } from '../../domain/types'

function shareOf(t: Ticket, m: MohallaId): number {
  if (!t.quote) return 0
  let used = 0
  for (let i = 0; i < t.shares.length; i++) {
    const sh = t.shares[i]
    const amt = i === t.shares.length - 1 ? t.quote - used : Math.floor((t.quote * sh.pct) / 100)
    used += amt
    if (sh.mohallaId === m) return amt
  }
  return 0
}

export function totals(state: State, m: MohallaId): {
  allocated: number
  released: number
  locked: number
  disputed: number
  resolved: number
} {
  const mine = state.tickets.filter(t => t.shares.some(sh => sh.mohallaId === m))
  const allocated = mine.reduce((n, t) => n + shareOf(t, m), 0)
  const released = state.ledger
    .filter(e => e.mohallaId === m)
    .reduce((n, e) => n + e.amount, 0)
  const locked = Math.max(0, allocated - released)
  const disputed = mine
    .filter(t => t.status === 'DISPUTED')
    .reduce((n, t) => {
      const alloc = shareOf(t, m)
      const rel = state.ledger
        .filter(e => e.ticketId === t.id && e.mohallaId === m)
        .reduce((sum, e) => sum + e.amount, 0)
      return n + Math.max(0, alloc - rel)
    }, 0)
  const resolved = mine.filter(t => bucket(t.status) === 'resolved').length
  return { allocated, released, locked, disputed, resolved }
}
