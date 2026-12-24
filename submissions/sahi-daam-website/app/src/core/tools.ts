// The functions behind the shopping helper. The offline engine and any live model use exactly these.
import { hasGrades, isBlank, noticeOf, reference, type RateBook } from '../data/rates.ts'
import { itemName, product } from '../data/catalog.ts'
import type { Change } from './change.ts'
import { compareLine, totals, type BudgetView, type Comparison } from './compare.ts'
import { dayText } from './dates.ts'
import { dateState } from './label.ts'
import { amount, lineTotal, perText, PRICE_UNIT, quantityText, rateFor, rs, UNITS, type Bi, type Quantity, type Quote, type Unit } from './money.ts'
import { keyOf, rankStores, reasonFor, type Ranked, type Ranking, type Reason } from './rank.ts'
import { fitBudget, type Fit, type Suggestion } from './suggest.ts'
import type { Draft, Line, Mode, Observation, RateSnapshot, Store, Trip } from './types.ts'

export type Screen = 'slip' | 'show-shopkeeper' | 'scan' | 'shops' | 'basket' | 'report' | 'source' | 'receipts'
export type Context = {
  mode: Mode
  trip: Trip
  /** The item on the open slip, if it has not been added yet. */
  open: Line | null
  budget: BudgetView
  book: RateBook
  stores: Store[]
  observations: Observation[]
  suggestions: Suggestion[]
}
export type Card =
  | { type: 'compare'; line: Line; result: Comparison; preview: boolean }
  | { type: 'rate'; name: Bi; productId: string; snap: RateSnapshot | null; second: RateSnapshot | null; blank: boolean }
  | { type: 'fit'; line: Line; fit: Fit; total: number }
  | { type: 'budget'; view: BudgetView; missing: number; count: number }
  | { type: 'stores'; rows: { r: Ranked; why: Reason }[]; ranking: Ranking }
  | { type: 'dates'; line: Line }
  | { type: 'suggestions'; list: Suggestion[] }
export type Outcome = {
  /** What a live model is told. Only facts, with the money already worked out. */
  facts: Record<string, unknown>
  text: Bi
  cards: Card[]
  changes: { label: Bi; change: Change }[]
  opens: { screen: Screen; draft?: Partial<Draft> & { productId: string | null }; lineId?: string }[]
}
const out = (text: Bi, more: Partial<Outcome> = {}): Outcome => ({ facts: { note: text[0] }, text, cards: [], changes: [], opens: [], ...more })

export const findLine = (c: Context, productId: string): Line | null =>
  (c.open?.productId === productId ? c.open : null) ?? c.trip.lines.find((l) => l.productId === productId) ?? null
const inBasket = (c: Context, l: Line) => c.trip.lines.some((x) => x.id === l.id)
const two = (f: (lang: 'en' | 'ur') => string): Bi => [f('en'), f('ur')]
const nm = (id: string): Bi => product(id)?.name ?? [id, id]
const money = (p: number | null) => (p === null ? null : `Rs ${amount(p)}`)

export const listName = (s: RateSnapshot): Bi => (s.status === 'sample' ? ['the sample list', 'نمونہ فہرست'] : s.status === 'user' ? ['your imported list', 'آپ کی شامل کردہ فہرست'] : ['the Lahore list', 'لاہور کی سرکاری فہرست'])

export function listedRate(c: Context, id: string): Outcome {
  const line = findLine(c, id)
  const variant = line?.variantId ?? product(id)?.variants[0]?.id ?? null
  const snap = line?.reference ?? reference(c.book, id, variant, line?.grade ?? undefined) ?? reference(c.book, id)
  const blank = !snap && !!isBlank(c.book, id)
  const second = snap?.grade === 'first' && variant && hasGrades(c.book, id, snap.variantId) ? reference(c.book, id, snap.variantId, 'second') : null
  const card: Card = { type: 'rate', name: nm(id), productId: id, snap, second, blank }
  if (!snap) {
    const text: Bi = blank
      ? [`The Lahore notice prints ${nm(id)[0]} without a price, so there is no listed rate to compare with.`, `لاہور کے نوٹیفکیشن میں ${nm(id)[1]} کا نرخ خالی ہے، اس لیے موازنہ نہیں ہو سکتا۔`]
      : [`I found no listed rate for ${nm(id)[0]} in the lists we hold. That does not mean it has no official price.`, `ہماری فہرستوں میں ${nm(id)[1]} کا نرخ نہیں ملا۔ اس کا مطلب یہ نہیں کہ اس کا سرکاری نرخ موجود نہیں۔`]
    return out(text, { cards: [card], facts: { product: nm(id)[0], listed_rate: null, reason: blank ? 'printed without a price' : 'no record' }, opens: [{ screen: 'slip', draft: { productId: id } }] })
  }
  const text = two((l) =>
    l === 'en'
      ? `${itemName(id, snap.variantId)[0]}: ${rs(snap.rate.paisa, l)} ${perText(snap.rate, l)} on ${listName(snap)[0]} dated ${dayText(snap.issueDate, l)}.${snap.status === 'dated' ? ' Check if a newer list is out.' : ''}`
      : `${itemName(id, snap.variantId)[1]}: ${listName(snap)[1]} (${dayText(snap.issueDate, l)}) میں ${rs(snap.rate.paisa, l)} ${perText(snap.rate, l)}۔${snap.status === 'dated' ? ' دیکھ لیں کہ نئی فہرست تو نہیں آئی۔' : ''}`,
  )
  return out(text, {
    cards: [card],
    facts: { product: itemName(id, snap.variantId)[0], listed_rate: `${money(snap.rate.paisa)} ${perText(snap.rate, 'en')}`, grade: snap.grade, second_grade_rate: second ? money(second.rate.paisa) : null, list_date: snap.issueDate, status: snap.status, source: noticeOf(c.book, snap.noticeId)?.title[0] },
    opens: [{ screen: 'slip', draft: { productId: id, variantId: snap.variantId } }, { screen: 'source' }],
  })
}

/** A line to compare: the one on the slip or in the basket, or a blank one kilo of the named product. */
function subject(c: Context, id: string | null): Line | null {
  if (id) return findLine(c, id)
  return c.open ?? c.trip.lines.find((l) => compareLine(l).verdict === 'above') ?? c.trip.lines.at(-1) ?? null
}
const sentence = (l: Line, r: Comparison): Bi => {
  const q = two((x) => quantityText(l.qty, x))
  if (r.shop === null) return [`Add the shop price for ${l.name[0]} first, then I can compare it.`, `پہلے ${l.name[1]} کا دکان کا نرخ لکھیں، پھر موازنہ ہو گا۔`]
  if (r.ref === null) return two((x) => (x === 'en' ? `${q[0]} of ${l.name[0]} comes to ${rs(r.shop!, x)}. There is no listed rate that matches it.` : `${l.name[1]} ${q[1]} کے ${rs(r.shop!, x)} بنتے ہیں۔ اس کے لیے کوئی مماثل سرکاری نرخ نہیں۔`))
  const list = listName(l.reference!)
  if (r.diff === 0) return two((x) => (x === 'en' ? `${q[0]} costs ${rs(r.shop!, x)}, the same as ${list[0]}.` : `${q[1]} کے ${rs(r.shop!, x)} بنتے ہیں، جو ${list[1]} کے برابر ہیں۔`))
  const up = r.diff! > 0
  return two((x) =>
    x === 'en'
      ? `${q[0]} costs ${rs(r.shop!, x)} at the shop and ${rs(r.ref!, x)} at the rate on ${list[0]}. So this bag is ${rs(Math.abs(r.diff!), x)} ${up ? 'more' : 'less'}.`
      : `${q[1]} کے دکان پر ${rs(r.shop!, x)} اور ${list[1]} کے مطابق ${rs(r.ref!, x)} بنتے ہیں۔ یعنی اس تھیلی پر ${rs(Math.abs(r.diff!), x)} ${up ? 'زیادہ' : 'کم'} ہیں۔`,
  )
}
const compareFacts = (l: Line, r: Comparison) => ({
  item: l.name[0],
  quantity: quantityText(l.qty, 'en').replace(/[⁨⁩]/g, ''),
  shop_price: l.quote ? (l.quote.basis === 'whole' ? `${money(l.quote.paisa)} for the whole bag` : `${money(l.quote.rate.paisa)} ${perText(l.quote.rate, 'en')}`) : null,
  listed_rate: l.reference ? `${money(l.reference.rate.paisa)} ${perText(l.reference.rate, 'en')}` : null,
  shop_total: money(r.shop),
  listed_total: money(r.ref),
  difference: money(r.diff === null ? null : Math.abs(r.diff)),
  shop_is: r.verdict,
  list_date: l.reference?.issueDate ?? null,
  list_status: l.reference?.status ?? null,
})

export function explain(c: Context, id: string | null): Outcome {
  const l = subject(c, id)
  if (!l) return id ? listedRate(c, id) : out(['Open a price slip or add an item first, then ask me why.', 'پہلے کوئی پرچی کھولیں یا چیز شامل کریں، پھر پوچھیں۔'], { opens: [{ screen: 'slip' }] })
  const r = compareLine(l)
  return out(sentence(l, r), {
    cards: [{ type: 'compare', line: l, result: r, preview: false }],
    facts: compareFacts(l, r),
    opens: r.verdict === 'above' ? [{ screen: 'show-shopkeeper', lineId: l.id }, { screen: 'report', lineId: l.id }] : [{ screen: 'slip', lineId: l.id }],
  })
}

const UNTOUCHED: Bi = ['This is only a preview. Your basket has not changed.', 'یہ صرف جائزہ ہے، آپ کی ٹوکری نہیں بدلی۔']
const join = (a: Bi, b: Bi): Bi => [`${a[0]} ${b[0]}`, `${a[1]} ${b[1]}`]

export function previewQuantity(c: Context, id: string | null, base: number, unit?: Unit): Outcome {
  const l = subject(c, id)
  if (!l) {
    if (!id) return explain(c, null)
    const snap = reference(c.book, id)
    const p = product(id)!
    if (!snap) return listedRate(c, id)
    const line: Line = { id: 'preview', productId: id, variantId: snap.variantId, grade: snap.grade, name: itemName(id, snap.variantId), qty: { kind: p.kind, base }, unit: unit ?? p.unit, quote: null, reference: snap, source: 'assistant', addedAt: 0 }
    const total = lineTotal({ basis: 'rate', rate: snap.rate }, line.qty)
    return out(two((x) => (x === 'en' ? `At the listed rate, ${quantityText(line.qty, x)} of ${line.name[0]} should cost ${rs(total ?? 0, x)}.` : `سرکاری نرخ سے ${line.name[1]} ${quantityText(line.qty, x)} کے ${rs(total ?? 0, x)} بنتے ہیں۔`)), {
      cards: [{ type: 'compare', line, result: compareLine(line), preview: true }],
      facts: { ...compareFacts(line, compareLine(line)), preview: true },
      opens: [{ screen: 'slip', draft: { productId: id } }],
    })
  }
  const u = unit ?? (l.qty.kind === 'mass' ? (base >= 1000 ? 'kg' : 'g') : l.unit)
  const next: Line = { ...l, qty: { kind: l.qty.kind, base }, unit: u }
  const r = compareLine(next)
  const known = inBasket(c, l)
  return out(join(sentence(next, r), known ? UNTOUCHED : ['', '']), {
    cards: [{ type: 'compare', line: next, result: r, preview: true }],
    facts: { ...compareFacts(next, r), preview: true, basket_changed: false },
    changes: known ? [{ label: two((x) => (x === 'en' ? `Change to ${quantityText(next.qty, x)}` : `${quantityText(next.qty, x)} کر دیں`)), change: { kind: 'qty', lineId: l.id, qty: next.qty, unit: u } }] : [],
  })
}

export function previewPrice(c: Context, id: string | null, quote: Quote, qty?: { value: Quantity; unit: Unit } | null): Outcome {
  const l = subject(c, id)
  if (!l || (id && l.productId !== id)) {
    if (!id) return out(['Which item is this price for?', 'یہ قیمت کس چیز کی ہے؟'])
    const p = product(id)!
    const snap = reference(c.book, id)
    const line: Line = { id: 'preview', productId: id, variantId: snap?.variantId ?? p.variants[0]!.id, grade: snap?.grade ?? null, name: itemName(id, snap?.variantId ?? p.variants[0]!.id), qty: qty?.value ?? { kind: p.kind, base: UNITS[PRICE_UNIT[p.kind]].factor }, unit: qty?.unit ?? PRICE_UNIT[p.kind], quote, reference: snap, source: 'assistant', addedAt: 0 }
    const r = compareLine(line)
    return out(sentence(line, r), { cards: [{ type: 'compare', line, result: r, preview: true }], facts: { ...compareFacts(line, r), preview: true }, opens: [{ screen: 'slip', draft: draftOf(line) }] })
  }
  const next: Line = { ...l, quote, ...(qty ? { qty: qty.value, unit: qty.unit } : {}) }
  const r = compareLine(next)
  const known = inBasket(c, l)
  return out(join(sentence(next, r), known ? UNTOUCHED : ['', '']), {
    cards: [{ type: 'compare', line: next, result: r, preview: true }],
    facts: { ...compareFacts(next, r), preview: true, basket_changed: false },
    changes: known ? [{ label: ['The seller agreed to this price', 'دکاندار اس قیمت پر مان گیا'], change: { kind: 'quote', lineId: l.id, quote } }] : [],
    opens: known ? [] : [{ screen: 'slip', draft: draftOf(next) }],
  })
}
const draftOf = (l: Line): Partial<Draft> & { productId: string | null } => ({
  productId: l.productId,
  variantId: l.variantId,
  grade: l.grade,
  unit: l.unit,
  qtyText: String(l.qty.base / UNITS[l.unit].factor),
  basis: l.quote?.basis ?? 'rate',
  quoteText: l.quote ? String((l.quote.basis === 'whole' ? l.quote.paisa : l.quote.rate.paisa) / 100) : '',
})

/** `also` lists other items named in the same question, such as tea that still has to be paid for. */
export function fits(c: Context, id: string, also: string[] = []): Outcome {
  if (!c.budget.set) return out(['Set a monthly budget first, then I can work out what fits.', 'پہلے ماہانہ بجٹ لکھیں، پھر میں بتا سکتا ہوں کہ کتنا آ سکتا ہے۔'])
  let l = findLine(c, id)
  const seen = (pid: string) => c.observations.find((o) => o.productId === pid && o.storeId === c.trip.store?.id) ?? c.observations.find((o) => o.productId === pid)
  if (!l || !l.quote) {
    const o = seen(id)
    const p = product(id)!
    const snap = reference(c.book, id)
    const rate = o?.rate ?? null
    if (!rate) return out([`What is the shop asking for ${p.name[0]}? I need its price to work this out.`, `دکان پر ${p.name[1]} کا کیا نرخ ہے؟ حساب کے لیے قیمت چاہیے۔`], { opens: [{ screen: 'slip', draft: { productId: id } }] })
    l = { id: 'preview', productId: id, variantId: o!.variantId, grade: o!.grade, name: itemName(id, o!.variantId), qty: { kind: p.kind, base: p.common.includes(750) ? 750 : p.common[0]! }, unit: p.unit, quote: { basis: 'rate', rate }, reference: snap, source: 'assistant', addedAt: 0 }
  }
  if (l.quote?.basis !== 'rate') return out(['I need a price per kilo for that, not a price for the whole bag.', 'اس کے لیے فی کلو قیمت چاہیے، پوری تھیلی کی نہیں۔'])
  const rate = l.quote.rate
  let extra = 0
  const counted: string[] = []
  for (const other of also) {
    if (other === id) continue
    const have = c.trip.lines.find((x) => x.productId === other)
    if (have) {
      counted.push(other)
      continue
    }
    const o = seen(other)
    const p = product(other)!
    if (!o) return out([`I do not have a price for ${p.name[0]} yet. What does it cost?`, `${p.name[1]} کی قیمت ابھی معلوم نہیں۔ وہ کتنے کی ہے؟`])
    extra += o.rate.paisa
    counted.push(other)
  }
  const fit = fitBudget({ trip: c.trip, budget: c.budget, line: l, extra })!
  const total = lineTotal(l.quote, l.qty)!
  const cards: Card[] = [{ type: 'fit', line: l, fit, total }]
  const others = counted.length ? two((x) => counted.map((o) => nm(o)[x === 'en' ? 0 : 1]).join(x === 'en' ? ' and ' : ' اور ')) : null
  const facts = {
    item: l.name[0],
    money_left_this_month: money(c.budget.remaining),
    left_for_this_item: money(fit.room),
    already_counted_once: others?.[0] ?? null,
    shop_rate: `${money(l.quote.rate.paisa)} ${perText(l.quote.rate, 'en')}`,
    fits: quantityText({ kind: l.qty.kind, base: fit.grams }, 'en').replace(/[⁨⁩]/g, ''),
    current_quantity: quantityText(l.qty, 'en').replace(/[⁨⁩]/g, ''),
    current_total: money(total),
    if_seller_agrees_to_listed_rate: fit.keepAtRef ? `${quantityText(l.qty, 'en').replace(/[⁨⁩]/g, '')} costs ${money(fit.keepAtRef.total)}, leaving ${money(fit.keepAtRef.left)}` : null,
  }
  if (fit.room <= 0) return out(two((x) => (x === 'en' ? `The other items already use this month's money, so nothing is left for ${l!.name[0]}.` : `باقی چیزیں اس مہینے کی رقم پوری کر دیتی ہیں، ${l!.name[1]} کے لیے کچھ نہیں بچتا۔`)), { cards, facts })
  const enough = fit.grams >= l.qty.base
  const q = { kind: l.qty.kind, base: fit.grams }
  const text = two((x) => {
    const lead = others ? (x === 'en' ? `With ${others[0]} counted once, ` : `${others[1]} ایک بار گن کر `) : ''
    const main =
      x === 'en'
        ? `${lead}${rs(fit.room, x)} is left for ${l!.name[0]}. At ${rs(rate.paisa, x)} ${perText(rate, x)} that buys up to ${quantityText(q, x)}.`
        : `${lead}${l!.name[1]} کے لیے ${rs(fit.room, x)} بچتے ہیں۔ ${rs(rate.paisa, x)} ${perText(rate, x)} پر ${quantityText(q, x)} تک آ سکتے ہیں۔`
    const keep =
      !enough && fit.keepAtRef && fit.keepAtRef.left >= 0
        ? x === 'en'
          ? ` Or keep ${quantityText(l!.qty, x)} and ask for a recheck: at the listed rate ${rs(fit.keepAtRef.left, x)} would be left.`
          : ` یا ${quantityText(l!.qty, x)} ہی رکھیں اور نرخ دوبارہ دیکھنے کو کہیں: سرکاری نرخ پر ${rs(fit.keepAtRef.left, x)} بچیں گے۔`
        : ''
    return main + keep
  })
  const known = inBasket(c, l)
  return out([text[0].replace(/^./, (s) => s.toUpperCase()), text[1]], {
    cards,
    facts,
    changes: known && !enough && fit.grams > 0 ? [{ label: two((x) => (x === 'en' ? `Change to ${quantityText(q, x)}` : `${quantityText(q, x)} کر دیں`)), change: { kind: 'qty', lineId: l.id, qty: q, unit: l.qty.kind === 'mass' ? 'g' : l.unit } }] : [],
    opens: known && fit.keepAtRef ? [{ screen: 'show-shopkeeper', lineId: l.id }] : [],
  })
}

export function budgetState(c: Context): Outcome {
  const t = totals(c.trip.lines)
  const b = c.budget
  const cards: Card[] = [{ type: 'budget', view: b, missing: t.missing, count: t.count }]
  const facts = { monthly_budget: b.set ? money(b.budget) : 'not set', paid_this_month: money(b.spent), left_now: b.set ? money(b.remaining) : null, basket: c.trip.lines.map((l) => `${l.name[0]}, ${quantityText(l.qty, 'en').replace(/[⁨⁩]/g, '')}, ${money(compareLine(l).shop) ?? 'no price yet'}`), basket_total: money(t.subtotal), items_without_price: t.missing, left_after_basket: b.set ? money(b.projectedRemaining) : null, over_budget_by: b.over ? money(b.over) : null }
  if (!b.set) return out(two((x) => (x === 'en' ? `Your basket is ${rs(t.subtotal, x)}. You have not set a monthly budget.` : `آپ کی ٹوکری ${rs(t.subtotal, x)} کی ہے۔ ماہانہ بجٹ ابھی نہیں لکھا۔`)), { cards, facts })
  const miss: Bi = t.missing ? [` ${t.missing} item${t.missing > 1 ? 's have' : ' has'} no price yet.`, ` ${t.missing} چیز کی قیمت ابھی نہیں لکھی۔`] : ['', '']
  return out(
    two((x) => {
      const i = x === 'en' ? 0 : 1
      const now = x === 'en' ? `${rs(b.remaining, x)} is left this month.` : `اس مہینے ${rs(b.remaining, x)} باقی ہیں۔`
      if (!t.count) return now
      const then = b.over ? (x === 'en' ? ` This basket is ${rs(t.subtotal, x)}, which is ${rs(b.over, x)} over budget.` : ` یہ ٹوکری ${rs(t.subtotal, x)} کی ہے، یعنی بجٹ سے ${rs(b.over, x)} زیادہ۔`) : x === 'en' ? ` After this basket of ${rs(t.subtotal, x)}, ${rs(b.projectedRemaining, x)} would remain.` : ` ${rs(t.subtotal, x)} کی اس ٹوکری کے بعد ${rs(b.projectedRemaining, x)} بچیں گے۔`
      return now + then + miss[i]
    }),
    { cards, facts, opens: [{ screen: 'basket' }] },
  )
}

export function storesNear(c: Context): Outcome {
  const plan = c.trip.plan.length ? c.trip.plan : c.trip.lines.filter((l) => l.productId).map((l) => ({ productId: l.productId!, variantId: l.variantId!, grade: l.grade, qty: l.qty, unit: l.unit }))
  const refs = new Map(plan.map((p) => [keyOf(p), reference(c.book, p.productId, p.variantId, p.grade)]))
  const ranking = rankStores({ stores: c.stores, plan, observations: c.observations, references: refs, origin: c.trip.origin, sort: 'lowest' })
  const rows = ranking.list.filter((r) => r.priced).slice(0, 3).map((r) => ({ r, why: reasonFor(r, ranking) }))
  const facts = { shops: rows.map(({ r }) => ({ name: r.store.name[0], total: money(r.total), items_priced: `${r.priced} of ${r.offers.length}`, metres: r.distance === null ? null : Math.round(r.distance / 10) * 10, price_age_days: r.ageDays })), distances_are: 'straight line' }
  if (!rows.length) return out(['No shop prices are saved for these items yet. Record a price you see, and I can compare next time.', 'ان چیزوں کی کسی دکان کی قیمت ابھی محفوظ نہیں۔ جو نرخ دیکھیں وہ لکھیں، اگلی بار موازنہ ہو جائے گا۔'], { facts, opens: [{ screen: 'shops' }] })
  const best = rows[0]!
  return out(
    two((x) => {
      const i = x === 'en' ? 0 : 1
      if (best.why.kind === 'cheaper') {
        const far = best.why.metres === null ? '' : best.why.metres > 0 ? (x === 'en' ? `, ${Math.round(best.why.metres / 10) * 10} m farther` : `، ⁨${Math.round(best.why.metres / 10) * 10}⁩ میٹر دور`) : ''
        return x === 'en' ? `${best.r.store.name[i]} has the lowest recorded total, ${rs(best.r.total, x)}. That is ${rs(best.why.paisa, x)} less for the same items${far}.` : `${best.r.store.name[i]} پر سب سے کم لکھا گیا میزان ${rs(best.r.total, x)} ہے، انہی چیزوں پر ${rs(best.why.paisa, x)} کم${far}۔`
      }
      return x === 'en' ? `${best.r.store.name[i]} is the only shop with recorded prices for ${best.r.priced} of your ${best.r.offers.length} items: ${rs(best.r.total, x)}.` : `صرف ${best.r.store.name[i]} پر آپ کی ⁨${best.r.offers.length}⁩ میں سے ⁨${best.r.priced}⁩ چیزوں کی قیمت موجود ہے: ${rs(best.r.total, x)}۔`
    }),
    { facts, cards: [{ type: 'stores', rows, ranking }], opens: [{ screen: 'shops' }] },
  )
}

export function scanDetails(c: Context, id: string | null): Outcome {
  const l = id ? findLine(c, id) : c.open?.dates ? c.open : (c.trip.lines.find((x) => x.dates) ?? null)
  if (!l) return out(['I have no scan for that. Scan the item or its label first.', 'اس کا کوئی سکین موجود نہیں۔ پہلے چیز یا اس کا لیبل سکین کریں۔'], { opens: [{ screen: 'scan' }] })
  const d = l.dates
  if (!d) return out([`${l.name[0]} has no label dates. A photo can show marks on the skin, but it cannot tell you if food is safe.`, `${l.name[1]} پر کوئی تاریخ نہیں۔ تصویر سے چھلکے کے نشان دکھ سکتے ہیں، یہ نہیں کہ چیز کھانے کے لیے محفوظ ہے۔`], { opens: [{ screen: 'scan' }] })
  const s = dateState(d.end)
  const kind: Bi = d.endKind === 'best-before' ? ['best before', 'بہتر استعمال کی تاریخ'] : d.endKind === 'expiry' ? ['expiry', 'میعاد ختم ہونے کی تاریخ'] : ['end date', 'آخری تاریخ']
  const facts = { item: l.name[0], manufactured: d.mfg ?? 'not read', end_date: d.end ?? 'could not be read', end_date_type: d.endKind, state: s, confirmed_by_shopper: d.confirmed }
  if (!d.end) return out([`The ${kind[0]} on ${l.name[0]} could not be read. Check the pack yourself or scan that side again.`, `${l.name[1]} کی ${kind[1]} پڑھی نہیں جا سکی۔ پیکٹ خود دیکھیں یا وہ حصہ دوبارہ سکین کریں۔`], { facts, cards: [{ type: 'dates', line: l }], opens: [{ screen: 'scan' }] })
  const when = two((x) => (d.end!.length === 7 ? d.end! : dayText(d.end!, x)))
  const state: Record<typeof s, Bi> = { past: ['That date has passed.', 'یہ تاریخ گزر چکی ہے۔'], today: ['That is today.', 'یہ آج کی تاریخ ہے۔'], upcoming: ['That date has not passed.', 'یہ تاریخ ابھی نہیں گزری۔'], unknown: ['', ''] }
  return out([`The label on ${l.name[0]} shows ${kind[0]} ${when[0]}. ${state[s][0]}${d.confirmed ? '' : ' Please confirm it on the pack.'}`, `${l.name[1]} کے لیبل پر ${kind[1]} ${when[1]} ہے۔ ${state[s][1]}${d.confirmed ? '' : ' پیکٹ پر خود تصدیق کر لیں۔'}`], { facts, cards: [{ type: 'dates', line: l }] })
}

export function suggestionList(c: Context): Outcome {
  const list = c.suggestions.slice(0, 3)
  const facts = { options: list.map((s) => ({ id: s.id, kind: s.kind, item: s.productId ? nm(s.productId)[0] : null, basket_after: money(s.after), change: money(Math.abs(s.delta)), left_after: money(s.remainingAfter) })) }
  if (!list.length) return out(['Nothing useful to suggest right now. Your basket looks fine as it is.', 'ابھی کوئی مفید مشورہ نہیں۔ آپ کی ٹوکری ٹھیک لگ رہی ہے۔'], { facts })
  return out(['Here is what could help with this basket.', 'اس ٹوکری کے لیے یہ باتیں کام آ سکتی ہیں۔'], { facts, cards: [{ type: 'suggestions', list }], changes: list.filter((s) => s.kind === 'fit' && s.change).map((s) => ({ label: two((x) => (x === 'en' ? `Change to ${quantityText(s.quantity!, x)}` : `${quantityText(s.quantity!, x)} کر دیں`)), change: s.change! })) })
}

/** Runs a tool named by a live model. Unknown names and ids are refused. */
export function runTool(c: Context, name: string, args: Record<string, unknown>): Outcome {
  const id = typeof args.product === 'string' && product(args.product) ? args.product : null
  const bad = out(['That item is not in the catalogue.', 'یہ چیز فہرست میں نہیں ہے۔'])
  switch (name) {
    case 'listed_rate':
      return id ? listedRate(c, id) : bad
    case 'explain_difference':
      return id ? explain(c, id) : bad
    case 'preview_quantity': {
      const n = Number(args.base_quantity)
      return id && Number.isInteger(n) && n > 0 && n <= 1_000_000 ? previewQuantity(c, id, n) : bad
    }
    case 'preview_price': {
      const p = Math.round(Number(args.rupees) * 100)
      if (!id || !(p > 0) || p > 100_000_000) return bad
      const kind = findLine(c, id)?.qty.kind ?? product(id)!.kind
      return previewPrice(c, id, args.basis === 'whole-bag' ? { basis: 'whole', paisa: p } : { basis: 'rate', rate: rateFor(p, PRICE_UNIT[kind]) })
    }
    case 'fit_budget':
      return id ? fits(c, id) : bad
    case 'basket_and_budget':
      return budgetState(c)
    case 'nearby_stores':
      return storesNear(c)
    case 'scan_details':
      return scanDetails(c, id)
    case 'suggestions':
      return suggestionList(c)
    case 'open_screen':
      return out(['A button for that screen is shown.', 'اس صفحے کا بٹن دکھا دیا گیا ہے۔'], { opens: [{ screen: args.screen as Screen, lineId: c.open?.id }] })
    default:
      return out(['No such function.', 'ایسا کوئی کام موجود نہیں۔'])
  }
}
