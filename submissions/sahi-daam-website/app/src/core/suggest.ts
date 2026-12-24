// Suggestions are generated here from real records. A language model may reorder or reword them, never invent them.
import { applyChange, type Change } from './change.ts'
import { compareLine, totals, type BudgetView } from './compare.ts'
import { lineTotal, quantityFor, type Quantity } from './money.ts'
import type { Line, Observation, PlanItem, RateSnapshot, Store, Trip } from './types.ts'

export type Suggestion = {
  id: string
  kind: 'recheck' | 'fit' | 'elsewhere' | 'pair' | 'planned'
  /** Why money changes, so buying less is never presented as a lower price. */
  basis: 'lower-price' | 'buy-less' | 'buy-more'
  lineId?: string
  productId: string | null
  change: Change | null
  /** Basket subtotal if the shopper goes ahead. */
  after: number
  delta: number
  remainingAfter: number | null
  store?: Store
  quantity?: Quantity
  observation?: Observation
}

const PAIRS: Record<string, string[]> = {
  tea: ['milk', 'sugar'],
  tomato: ['onion'],
  onion: ['tomato', 'potato'],
  potato: ['onion'],
  'daal-chana': ['rice'],
  'daal-masoor': ['rice'],
  'daal-moong': ['rice'],
  'daal-mash': ['rice'],
  rice: ['daal-chana'],
  flour: ['oil'],
}
const PAIR_QTY: Record<string, Quantity> = {
  milk: { kind: 'volume', base: 500 },
  sugar: { kind: 'mass', base: 500 },
  onion: { kind: 'mass', base: 500 },
  potato: { kind: 'mass', base: 500 },
  tomato: { kind: 'mass', base: 500 },
}

export type SuggestInput = {
  trip: Trip
  budget: BudgetView
  observations: Observation[]
  stores: Store[]
  makeLine: (item: PlanItem, o: Observation) => Line
}

export function suggest(i: SuggestInput): Suggestion[] {
  const { trip, budget } = i
  const lines = trip.lines
  const now = totals(lines).subtotal
  const left = (after: number) => (budget.set ? budget.remaining - after : null)
  const out: Suggestion[] = []
  const over = budget.set && budget.projectedRemaining < 0

  for (const l of lines) {
    const c = compareLine(l)
    if (c.verdict === 'above' && l.reference) {
      const change: Change = { kind: 'quote', lineId: l.id, quote: { basis: 'rate', rate: l.reference.rate } }
      const after = totals(applyChange(lines, change)).subtotal
      // Not directly applicable: the seller has to agree first.
      out.push({ id: `recheck:${l.id}`, kind: 'recheck', basis: 'lower-price', lineId: l.id, productId: l.productId, change: null, after, delta: after - now, remainingAfter: left(after) })
    }
  }

  if (over) {
    const loose = lines.filter((l) => l.qty.kind === 'mass' && l.quote?.basis === 'rate')
    for (const l of loose) {
      const own = lineTotal(l.quote!, l.qty)!
      const room = budget.remaining - (now - own)
      const g = fitDown(room, l)
      if (g > 0 && g < l.qty.base) {
        const change: Change = { kind: 'qty', lineId: l.id, qty: { kind: 'mass', base: g }, unit: 'g' }
        const after = totals(applyChange(lines, change)).subtotal
        out.push({ id: `fit:${l.id}`, kind: 'fit', basis: 'buy-less', lineId: l.id, productId: l.productId, change, after, delta: after - now, remainingAfter: left(after), quantity: change.qty })
      }
    }
  }

  for (const l of lines) {
    if (!l.productId || !l.quote) continue
    const own = lineTotal(l.quote, l.qty)
    if (own === null) continue
    const better = i.observations
      .filter((o) => o.productId === l.productId && o.variantId === l.variantId && (o.grade ?? null) === (l.grade ?? null) && o.storeId !== trip.store?.id && o.rate.kind === l.qty.kind && o.stock !== 'out')
      .map((o) => ({ o, total: lineTotal({ basis: 'rate', rate: o.rate }, l.qty)! }))
      .filter((x) => x.total < own)
      .sort((a, b) => a.total - b.total)[0]
    const store = better && i.stores.find((s) => s.id === better.o.storeId)
    if (better && store) out.push({ id: `elsewhere:${l.id}`, kind: 'elsewhere', basis: 'lower-price', lineId: l.id, productId: l.productId, change: null, after: now - own + better.total, delta: better.total - own, remainingAfter: left(now - own + better.total), store, observation: better.o })
  }

  if (!over) {
    const have = new Set(lines.map((l) => l.productId))
    const wanted = [
      ...trip.plan.filter((p) => !have.has(p.productId)).map((p) => ({ item: p, kind: 'planned' as const })),
      ...[...have].flatMap((id) => (id ? (PAIRS[id] ?? []) : [])).filter((id) => !have.has(id) && !trip.plan.some((p) => p.productId === id)).map((id) => ({ item: { productId: id, variantId: '', grade: null, qty: PAIR_QTY[id] ?? { kind: 'mass', base: 500 }, unit: 'g' } as PlanItem, kind: 'pair' as const })),
    ]
    for (const w of wanted) {
      const o = i.observations.filter((x) => x.productId === w.item.productId && x.storeId === trip.store?.id && x.rate.kind === w.item.qty.kind && x.stock !== 'out').sort((a, b) => b.at - a.at)[0]
      if (!o || out.some((s) => s.productId === w.item.productId)) continue
      const line = i.makeLine({ ...w.item, variantId: o.variantId, grade: o.grade }, o)
      const change: Change = { kind: 'add', line }
      const after = totals(applyChange(lines, change)).subtotal
      if (w.kind === 'pair' && budget.set && budget.remaining - after < 0) continue
      out.push({ id: `${w.kind}:${w.item.productId}`, kind: w.kind, basis: 'buy-more', productId: w.item.productId, change, after, delta: after - now, remainingAfter: left(after), quantity: w.item.qty, observation: o })
    }
  }

  // Keep what she chose first, then smaller amounts, then anything new.
  const order: Record<Suggestion['kind'], number> = { recheck: 0, fit: 1, elsewhere: 2, planned: 3, pair: 4 }
  return out.sort((a, b) => order[a.kind] - order[b.kind] || a.delta - b.delta)
}

/** Largest weight whose rounded line total still fits. */
export function fitDown(room: number, l: Pick<Line, 'quote' | 'qty'>): number {
  if (room <= 0 || l.quote?.basis !== 'rate') return 0
  return quantityFor(room, l.quote.rate)
}

export type Fit = { room: number; grams: number; total: number; refGrams: number | null; keepAtRef: { total: number; left: number } | null }

/** "How much can I buy with what is left?" Everything else in the basket is counted once. */
export function fitBudget(input: { trip: Trip; budget: BudgetView; line: Line; extra?: number }): Fit | null {
  const { trip, budget, line } = input
  if (!budget.set || line.quote?.basis !== 'rate') return null
  const others = totals(trip.lines.filter((l) => l.id !== line.id)).subtotal + (input.extra ?? 0)
  const room = budget.remaining - others
  const grams = fitDown(room, line)
  const total = lineTotal(line.quote, { kind: line.qty.kind, base: grams }) ?? 0
  const ref: RateSnapshot | null = line.reference && line.reference.rate.kind === line.qty.kind ? line.reference : null
  const at = ref ? lineTotal({ basis: 'rate', rate: ref.rate }, line.qty) : null
  return { room, grams, total, refGrams: ref ? quantityFor(Math.max(0, room), ref.rate) : null, keepAtRef: at !== null ? { total: at, left: room - at } : null }
}
