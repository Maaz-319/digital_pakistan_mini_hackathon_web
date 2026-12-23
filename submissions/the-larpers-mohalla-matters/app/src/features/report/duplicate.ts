import { bucket } from '../../domain/machine'
import { distance, mohallaAt } from '../map/geometry'
import type { Category, Point, Ticket } from '../../domain/types'

export function findDuplicate(tickets: Ticket[], c: Category, pin: Point): Ticket | undefined {
  const lead = mohallaAt(pin)
  let best: Ticket | undefined
  let bestDist = Infinity
  for (const t of tickets) {
    if (t.category !== c) continue
    if (t.leadMohallaId !== lead) continue
    if (bucket(t.status) === 'resolved') continue
    const d = distance(t.pin, pin)
    if (d <= 30 && d < bestDist) {
      best = t
      bestDist = d
    }
  }
  return best
}
