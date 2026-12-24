// Comparing a shop price with a listed rate for the same actual quantity.
import { dayKey } from './dates.ts'
import { lineTotal, type Quantity, type Quote } from './money.ts'
import type { Grade, Line, Notice, RateRow, RateSnapshot, RateStatus } from './types.ts'

export function rateStatus(n: Notice, today = dayKey()): RateStatus {
  if (n.origin === 'sample') return 'sample'
  if (n.origin === 'user') return 'user'
  if (n.effectiveTo && today > n.effectiveTo) return 'dated'
  return n.issueDate === today ? 'current' : 'dated'
}

export function snapshot(row: RateRow, n: Notice, today = dayKey()): RateSnapshot {
  return {
    rateId: row.id,
    noticeId: n.id,
    rate: { ...row.rate },
    grade: row.grade,
    variantId: row.variantId,
    district: n.district,
    issueDate: n.issueDate,
    status: rateStatus(n, today),
    title: n.title,
    sourceUrl: n.sourceUrl,
  }
}

export type Verdict = 'above' | 'below' | 'equal' | 'no-price' | 'no-reference' | 'incomparable'
export type Mismatch = 'unit' | 'district' | 'variant' | 'grade'
export type Comparison = {
  verdict: Verdict
  mismatch?: Mismatch
  shop: number | null
  ref: number | null
  /** Shop minus reference, both already rounded. */
  diff: number | null
  /** Only a rate that is current today supports the words "above the listed rate". */
  conclusive: boolean
}

export type CompareInput = {
  qty: Quantity
  quote: Quote | null
  reference: RateSnapshot | null
  district?: string
  variantId?: string | null
  grade?: Grade | null
}

export function compare(i: CompareInput): Comparison {
  const shop = i.quote ? lineTotal(i.quote, i.qty) : null
  const none = { shop, ref: null, diff: null, conclusive: false }
  const r = i.reference
  if (!r) return { ...none, verdict: shop === null ? 'no-price' : 'no-reference' }
  if (i.district && i.district !== r.district) return { ...none, verdict: 'incomparable', mismatch: 'district' }
  if (i.variantId && i.variantId !== r.variantId) return { ...none, verdict: 'incomparable', mismatch: 'variant' }
  if (i.grade && r.grade && i.grade !== r.grade) return { ...none, verdict: 'incomparable', mismatch: 'grade' }
  if (r.rate.kind !== i.qty.kind) return { ...none, verdict: 'incomparable', mismatch: 'unit' }
  const ref = lineTotal({ basis: 'rate', rate: r.rate }, i.qty)!
  if (shop === null) return { verdict: 'no-price', shop, ref, diff: null, conclusive: false }
  const diff = shop - ref
  return {
    verdict: diff > 0 ? 'above' : diff < 0 ? 'below' : 'equal',
    shop,
    ref,
    diff,
    conclusive: r.status === 'current',
  }
}

export const compareLine = (l: Line, district?: string): Comparison =>
  compare({ qty: l.qty, quote: l.quote, reference: l.reference, district, variantId: l.variantId, grade: l.grade })

export type Totals = {
  /** Sum of the lines that have a price. */
  subtotal: number
  missing: number
  complete: boolean
  count: number
  matched: number
  shopMatched: number
  refMatched: number
  above: number
  below: number
}

export function totals(lines: Line[], district?: string): Totals {
  const t: Totals = { subtotal: 0, missing: 0, complete: true, count: lines.length, matched: 0, shopMatched: 0, refMatched: 0, above: 0, below: 0 }
  for (const l of lines) {
    const c = compareLine(l, district)
    if (c.shop === null) {
      t.missing++
      t.complete = false
      continue
    }
    t.subtotal += c.shop
    if (c.ref !== null && c.diff !== null) {
      t.matched++
      t.shopMatched += c.shop
      t.refMatched += c.ref
      if (c.diff > 0) t.above += c.diff
      if (c.diff < 0) t.below -= c.diff
    }
  }
  return t
}

export type BudgetView = {
  set: boolean
  budget: number
  spent: number
  basket: number
  remaining: number
  projectedSpent: number
  projectedRemaining: number
  over: number
  spentPct: number | null
  projectedPct: number | null
}

/** An unset budget is null. Zero is a real budget of nothing. */
export function budgetView(budget: number | null, spent: number, basket: number): BudgetView {
  const b = budget ?? 0
  const projectedSpent = spent + basket
  return {
    set: budget !== null,
    budget: b,
    spent,
    basket,
    remaining: b - spent,
    projectedSpent,
    projectedRemaining: b - projectedSpent,
    over: budget === null ? 0 : Math.max(0, projectedSpent - b),
    spentPct: b > 0 ? (spent / b) * 100 : null,
    projectedPct: b > 0 ? (projectedSpent / b) * 100 : null,
  }
}

export const spentIn = (purchases: { month: string; total: number }[], month: string): number =>
  purchases.reduce((s, p) => (p.month === month ? s + p.total : s), 0)
