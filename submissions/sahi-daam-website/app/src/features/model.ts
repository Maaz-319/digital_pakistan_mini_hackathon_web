// Shared helpers that turn the shopper's typing into lines, comparisons and spoken sentences.
import { compare, type Comparison } from '../core/compare.ts'
import { parsePaisa, parseQuantity, rateFor, UNITS, type Bi, type Lang, type NumberError, type Quote } from '../core/money.ts'
import { suggest, type Suggestion } from '../core/suggest.ts'
import { explain, type Context, type Outcome } from '../core/tools.ts'
import type { Draft, Line, RateSnapshot } from '../core/types.ts'
import { itemName, product } from '../data/catalog.ts'
import { allStores, draftFor, draftFromLine, getState, lineFrom, money, newLine, priceUnitFor, refFor, setDraft, type State } from '../store/app.ts'
import { currentNav, openLayer, type LayerName } from '../store/nav.ts'

export type ReadDraft = {
  name: Bi
  qtyError: NumberError | null
  priceError: NumberError | null
  /** Present as soon as the quantity makes sense. The price may still be missing. */
  line: Line | null
  reference: RateSnapshot | null
  result: Comparison | null
}
export function readDraft(d: Draft): ReadDraft {
  const q = parseQuantity(d.qtyText, d.unit)
  const p = parsePaisa(d.quoteText)
  const name: Bi = d.productId ? itemName(d.productId, d.variantId) : [d.customName.trim() || '…', d.customName.trim() || '…']
  const reference = refFor(d.productId, d.variantId, d.grade)
  const quote: Quote | null = p.ok ? (d.basis === 'whole' ? { basis: 'whole', paisa: p.value } : { basis: 'rate', rate: rateFor(p.value, priceUnitFor(d)) }) : null
  const priceError = p.ok || p.error === 'empty' ? null : p.error
  if (!q.ok) return { name, qtyError: q.error, priceError, line: null, reference, result: null }
  const line: Line = {
    id: d.lineId ?? 'open-slip',
    productId: d.productId,
    variantId: d.variantId,
    grade: d.grade,
    name,
    qty: { kind: d.kind, base: q.value },
    unit: d.unit,
    quote,
    reference,
    source: d.source,
    addedAt: 0,
    ...(d.thumb ? { thumb: d.thumb } : {}),
    ...(d.mrp ? { mrp: d.mrp } : {}),
    ...(d.barcode ? { barcode: d.barcode } : {}),
    ...(d.dates ? { dates: d.dates } : {}),
  }
  return { name, qtyError: null, priceError, line, reference, result: compare({ qty: line.qty, quote, reference, district: getState().prefs.district, variantId: d.variantId, grade: d.grade }) }
}
export const toBasketLine = (l: Line): Line => (l.id === 'open-slip' ? newLine({ ...l }) : l)

let lastS: { trip: unknown; purchases: unknown; observations: unknown; budgets: unknown; v: Suggestion[] } | null = null
export function suggestionsFor(s: State): Suggestion[] {
  if (lastS && lastS.trip === s.trip && lastS.purchases === s.purchases && lastS.observations === s.observations && lastS.budgets === s.budgets) return lastS.v
  const v = suggest({ trip: s.trip, budget: money(s).budget, observations: s.observations, stores: allStores(s), makeLine: lineFrom })
  lastS = { trip: s.trip, purchases: s.purchases, observations: s.observations, budgets: s.budgets, v }
  return v
}
export function contextFor(s: State): Context {
  const open = s.trip.draft ? readDraft(s.trip.draft).line : null
  return { mode: s.mode, trip: s.trip, open: open && (open.productId || open.name[0] !== '…') ? open : null, budget: money(s).budget, book: s.book, stores: allStores(s), observations: s.observations, suggestions: suggestionsFor(s) }
}
export const describe = (l: Line): Outcome => explain({ ...contextFor(getState()), open: l }, l.productId)

/** Opens the slip for a product, keeping what was already typed for the same one. */
export function openSlip(productId: string | null, over: Partial<Draft> = {}, replace = false) {
  // An item already waiting in the basket for its shop price is filled in, not added a second time.
  const open = productId && !over.lineId ? getState().trip.lines.find((l) => l.productId === productId && !l.quote && (!over.variantId || l.variantId === over.variantId)) : undefined
  if (open) over = { ...draftFromLine(open), ...over }
  const old = getState().trip.draft
  if (!old || old.productId !== productId || old.lineId || Object.keys(over).length) setDraft(draftFor(productId, over))
  const top = currentNav().layers.at(-1)?.name
  if (top !== 'slip') openLayer({ name: 'slip' }, replace)
}
export function editLine(l: Line, layer: LayerName = 'slip') {
  setDraft(draftFromLine(l))
  openLayer({ name: layer })
}
export const unitLabel = (d: Draft, lang: Lang) => {
  const u = priceUnitFor(d)
  const name = UNITS[u].short[lang === 'ur' ? 1 : 0]
  return lang === 'ur' ? `فی ${name}` : `per ${u === 'piece' ? 'piece' : name}`
}
export const kindOf = (id: string | null) => product(id)?.kind ?? 'mass'
