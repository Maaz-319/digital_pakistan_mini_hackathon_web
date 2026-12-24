// Shop ranking. The rules are deliberately simple enough to explain at a stall.
import { daysBetween, dayKey } from './dates.ts'
import { lineTotal } from './money.ts'
import type { Observation, PlanItem, RateSnapshot, Store } from './types.ts'

export type Point = { lat: number; lng: number }
export type Sort = 'nearest' | 'lowest' | 'best'
export const WEIGHTS = { cost: 0.4, near: 0.25, fair: 0.15, stock: 0.1, evidence: 0.1 } as const
type Criterion = keyof typeof WEIGHTS

/** Straight-line distance in metres. Real walking routes are longer. */
export function metres(a: Point, b: Point): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLng = (b.lng - a.lng) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2
  return 2 * 6_371_000 * Math.asin(Math.sqrt(h))
}

/** Where a shop is, or null when that is not known. */
export const placeOf = (s: Store): Point | null => (s.lat === null || s.lng === null ? null : { lat: s.lat, lng: s.lng })

export type Offer = { item: PlanItem; total: number | null; observation: Observation | null }
export type Ranked = {
  store: Store
  distance: number | null
  offers: Offer[]
  priced: number
  /** Known total for the priced items only. */
  total: number
  complete: boolean
  /** Newest evidence behind these prices, in days. */
  ageDays: number | null
  stock: 'seen' | 'unknown' | 'out'
  score: number | null
  parts: Partial<Record<Criterion, number>>
  group: 'complete' | 'partial' | 'unpriced'
}
export type Ranking = { list: Ranked[]; sort: Sort; fallback: 'no-basket' | 'no-prices' | null; comparable: number }

/** Evidence counts in full for two days, then fades to nothing at 30 days. */
export function recency(days: number): number {
  return days <= 2 ? 1 : days >= 30 ? 0 : 1 - (days - 2) / 28
}

const scale = (v: number, lo: number, hi: number) => (hi === lo ? 1 : 1 - (v - lo) / (hi - lo))

export function rankStores(input: {
  stores: Store[]
  plan: PlanItem[]
  observations: Observation[]
  references: Map<string, RateSnapshot | null>
  origin: Point | null
  sort: Sort
  today?: string
}): Ranking {
  const today = input.today ?? dayKey()
  const rows: Ranked[] = input.stores.map((store) => {
    const offers = input.plan.map((item): Offer => {
      const seen = input.observations
        .filter(
          (o) =>
            o.storeId === store.id &&
            o.productId === item.productId &&
            o.variantId === item.variantId &&
            (o.grade ?? null) === (item.grade ?? null) &&
            o.rate.kind === item.qty.kind &&
            o.stock !== 'out',
        )
        .sort((a, b) => b.at - a.at)[0]
      return { item, observation: seen ?? null, total: seen ? lineTotal({ basis: 'rate', rate: seen.rate }, item.qty) : null }
    })
    const known = offers.filter((o) => o.total !== null)
    const ages = known.map((o) => daysBetween(dayKey(o.observation!.at), today))
    const complete = input.plan.length > 0 && known.length === input.plan.length
    const at = placeOf(store)
    return {
      store,
      distance: input.origin && at ? metres(input.origin, at) : null,
      offers,
      priced: known.length,
      total: known.reduce((s, o) => s + o.total!, 0),
      complete,
      ageDays: ages.length ? Math.max(...ages) : null,
      stock: known.length && known.every((o) => o.observation!.stock === 'seen') ? 'seen' : 'unknown',
      score: null,
      parts: {},
      group: complete ? 'complete' : known.length ? 'partial' : 'unpriced',
    }
  })

  const full = rows.filter((r) => r.complete)
  const byDistance = (a: Ranked, b: Ranked) =>
    (a.distance ?? Infinity) - (b.distance ?? Infinity) || (a.store.id < b.store.id ? -1 : a.store.id > b.store.id ? 1 : 0)

  // A criterion is used only when every shop in the comparison set has it.
  if (full.length) {
    const costs = full.map((r) => r.total)
    const far = full.map((r) => r.distance)
    const values: Partial<Record<Criterion, (r: Ranked) => number>> = {
      cost: (r) => scale(r.total, Math.min(...costs), Math.max(...costs)),
      evidence: (r) => recency(r.ageDays ?? 30),
    }
    if (far.every((d) => d !== null)) {
      const d = far as number[]
      values.near = (r) => scale(r.distance!, Math.min(...d), Math.max(...d))
    }
    const share = (r: Ranked) => {
      const pairs = r.offers.map((o) => {
        const ref = input.references.get(keyOf(o.item))
        return ref && ref.rate.kind === o.item.qty.kind
          ? o.total! <= lineTotal({ basis: 'rate', rate: ref.rate }, o.item.qty)!
          : null
      })
      const known = pairs.filter((p) => p !== null)
      return known.length ? known.filter(Boolean).length / known.length : null
    }
    if (full.every((r) => share(r) !== null)) values.fair = (r) => share(r)!
    // Stock counts only when somebody has confirmed it for every shop being compared.
    if (full.every((r) => r.stock === 'seen')) values.stock = () => 1
    const used = Object.keys(values) as Criterion[]
    const weight = used.reduce((s, k) => s + WEIGHTS[k], 0)
    for (const r of full) {
      r.score = 0
      for (const k of used) {
        const v = values[k]!(r)
        r.parts[k] = v
        r.score += (WEIGHTS[k] / weight) * v
      }
    }
  }

  const fallback = input.plan.length === 0 ? 'no-basket' : full.length === 0 ? 'no-prices' : null
  const sort: Sort = fallback ? 'nearest' : input.sort
  const order = { complete: 0, partial: 1, unpriced: 2 }
  const list = [...rows].sort((a, b) => {
    if (sort === 'nearest') return byDistance(a, b)
    if (order[a.group] !== order[b.group]) return order[a.group] - order[b.group]
    if (a.group === 'complete' && sort === 'lowest' && a.total !== b.total) return a.total - b.total
    if (a.group === 'complete' && sort === 'best' && Math.abs(a.score! - b.score!) > 1e-9) return b.score! - a.score!
    return byDistance(a, b)
  })
  return { list, sort, fallback, comparable: full.length }
}

export const keyOf = (p: { productId: string; variantId: string; grade: string | null }): string =>
  `${p.productId}/${p.variantId}/${p.grade ?? '-'}`

export type Reason =
  | { kind: 'cheaper'; paisa: number; metres: number | null; items: number }
  | { kind: 'dearer'; paisa: number; metres: number | null; items: number }
  | { kind: 'same'; metres: number | null }
  | { kind: 'only' }
  | { kind: 'partial'; priced: number; of: number }
  | { kind: 'unpriced' }

/** Compares a shop with the nearest other complete shop. Every claim comes from the figures. */
export function reasonFor(r: Ranked, ranking: Ranking): Reason {
  if (r.group === 'unpriced') return { kind: 'unpriced' }
  if (r.group === 'partial') return { kind: 'partial', priced: r.priced, of: r.offers.length }
  if (ranking.comparable < 2) return { kind: 'only' }
  const other = ranking.list
    .filter((x) => x.complete && x !== r)
    .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0) || (a.store.id < b.store.id ? -1 : 1))[0]!
  const gap = r.distance !== null && other.distance !== null ? Math.round(r.distance - other.distance) : null
  if (r.total < other.total) return { kind: 'cheaper', paisa: other.total - r.total, metres: gap, items: r.offers.length }
  if (r.total > other.total) return { kind: 'dearer', paisa: r.total - other.total, metres: gap, items: r.offers.length }
  return { kind: 'same', metres: gap }
}

/**
 * The Google Maps address for a real shop. Given numbers alone, Google shows the nearest house instead of the shop,
 * so the shop is named. When a name has several branches, Google lists the ones around the right spot, nearest first.
 */
export function shopUrl(s: Store, from: Point | null): string {
  const at = placeOf(s)
  if (s.find || !at) return directionsUrl(s.find ?? [...new Set([s.name[0], s.area[0], 'Lahore'])].join(', '), from)
  return `https://www.google.com/maps/search/${encodeURIComponent(s.name[0])}/@${at.lat},${at.lng},17z`
}
/** Google's documented cross-platform directions link. A shop without a known place is searched for by name. */
export function directionsUrl(to: Point | string, from: Point | null): string {
  const p = new URLSearchParams({ api: '1', destination: typeof to === 'string' ? to : `${to.lat},${to.lng}` })
  if (from) p.set('origin', `${from.lat},${from.lng}`)
  return `https://www.google.com/maps/dir/?${p}`
}
