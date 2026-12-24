// A proposed basket change. Nothing here touches the real basket until the shopper accepts it.
import { totals, type Totals } from './compare.ts'
import type { Quantity, Quote, Unit } from './money.ts'
import type { Line, Trip } from './types.ts'

export type Change =
  | { kind: 'qty'; lineId: string; qty: Quantity; unit: Unit }
  | { kind: 'quote'; lineId: string; quote: Quote }
  | { kind: 'add'; line: Line }
  | { kind: 'remove'; lineId: string }

export function applyChange(lines: Line[], c: Change): Line[] {
  if (c.kind === 'add') return [...lines, c.line]
  if (c.kind === 'remove') return lines.filter((l) => l.id !== c.lineId)
  return lines.map((l) => {
    if (l.id !== c.lineId) return l
    return c.kind === 'qty' ? { ...l, qty: c.qty, unit: c.unit } : { ...l, quote: c.quote }
  })
}

export type Preview = { change: Change; revision: number; before: Totals; after: Totals }

export const preview = (trip: Trip, change: Change): Preview => ({
  change,
  revision: trip.revision,
  before: totals(trip.lines),
  after: totals(applyChange(trip.lines, change)),
})

/** A proposal made for an older basket must be worked out again before it can be used. */
export const isStale = (trip: Trip, p: Preview): boolean =>
  trip.revision !== p.revision ||
  (p.change.kind !== 'add' && !trip.lines.some((l) => l.id === (p.change as { lineId: string }).lineId))
