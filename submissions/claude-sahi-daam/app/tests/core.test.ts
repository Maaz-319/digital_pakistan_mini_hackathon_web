import { beforeEach, describe, expect, it } from 'vitest'
import { budgetView, compare, compareLine, rateStatus, snapshot, spentIn, totals } from '../src/core/compare.ts'
import { dayKey, monthKey, setClock } from '../src/core/dates.ts'
import { amount, divHalfUp, lineTotal, parsePaisa, parseQuantity, quantityFor, quantityText, rateFor, rs } from '../src/core/money.ts'
import { directionsUrl, rankStores, reasonFor, keyOf } from '../src/core/rank.ts'
import { bookFor, defaultGrade, isBlank, reference } from '../src/data/rates.ts'
import { SAMPLE_ORIGIN, SAMPLE_PLAN, SAMPLE_STORES, sampleObservations, samplePurchases, sampleReadyTrip } from '../src/data/sample.ts'
import { applyChange, isStale, preview } from '../src/core/change.ts'
import { fitBudget, suggest } from '../src/core/suggest.ts'
import type { Line } from '../src/core/types.ts'

beforeEach(() => setClock('2026-12-23T12:00:00+05:00'))
const mass = (g: number) => ({ kind: 'mass' as const, base: g })
const perKg = (r: number) => ({ basis: 'rate' as const, rate: rateFor(r * 100, 'kg') })

describe('money and quantity', () => {
  it('works out the tomato example exactly', () => {
    expect(lineTotal(perKg(160), mass(750))).toBe(12000)
    expect(lineTotal(perKg(120), mass(750))).toBe(9000)
    expect(lineTotal(perKg(160), mass(500))).toBe(8000)
  })
  it('rounds halves up, once per line', () => {
    expect(divHalfUp(1, 2)).toBe(1)
    expect(divHalfUp(149, 100)).toBe(1)
    expect(lineTotal({ basis: 'rate', rate: { paisa: 9999, per: 1000, kind: 'mass' } }, mass(333))).toBe(3330)
    expect(lineTotal({ basis: 'rate', rate: { paisa: 1, per: 1000, kind: 'mass' } }, mass(500))).toBe(1)
  })
  it('uses a whole-bag quote once', () => expect(lineTotal({ basis: 'whole', paisa: 12000 }, mass(750))).toBe(12000))
  it('refuses incompatible units', () => expect(lineTotal(perKg(160), { kind: 'count', base: 12 })).toBeNull())
  it('reads localized numbers', () => {
    expect(parseQuantity('0.75', 'kg')).toEqual({ ok: true, value: 750 })
    expect(parseQuantity('۷۵۰', 'g')).toEqual({ ok: true, value: 750 })
    expect(parseQuantity('۰٫۷۵', 'kg')).toEqual({ ok: true, value: 750 })
    expect(parsePaisa('Rs 1,250.50')).toEqual({ ok: true, value: 125050 })
    expect(parsePaisa('1,00,000')).toEqual({ ok: true, value: 10000000 })
    expect(parsePaisa('۱۶۰ روپے')).toEqual({ ok: true, value: 16000 })
  })
  it('rejects bad input with a reason', () => {
    const err = (s: string) => { const r = parsePaisa(s); return r.ok ? null : r.error }
    expect([err(''), err('-5'), err('0'), err('abc'), err('1,5'), err('1.234'), err('99999999')]).toEqual(['empty', 'negative', 'zero', 'invalid', 'invalid', 'precise', 'large'])
  })
  it('finds how much a balance buys', () => {
    expect(quantityFor(10000, rateFor(16000, 'kg'))).toBe(625)
    expect(quantityFor(10000, rateFor(20000, 'kg'))).toBe(500)
    expect(quantityFor(0, rateFor(16000, 'kg'))).toBe(0)
  })
  it('writes amounts in both languages', () => {
    expect(amount(3002000)).toBe('30,020')
    expect(rs(3000, 'en')).toContain('Rs 30')
    expect(rs(-2000, 'ur')).toContain('−20')
    expect(quantityText(mass(1500), 'en')).toContain('1.5')
  })
})

describe('comparison', () => {
  const book = bookFor('sample')
  const ref = reference(book, 'tomato', 'tomato-1', 'first')!
  const base = { qty: mass(750), quote: perKg(160), reference: ref, district: 'lahore', variantId: 'tomato-1', grade: 'first' as const }
  it('gives the difference for the actual bag, not per kilo', () => {
    expect(compare(base)).toMatchObject({ verdict: 'above', shop: 12000, ref: 9000, diff: 3000 })
    expect(compare({ ...base, qty: mass(500) })).toMatchObject({ shop: 8000, ref: 6000, diff: 2000 })
  })
  it('handles lower, equal and missing', () => {
    expect(compare({ ...base, quote: perKg(100) }).verdict).toBe('below')
    expect(compare({ ...base, quote: perKg(120) })).toMatchObject({ verdict: 'equal', diff: 0 })
    expect(compare({ ...base, quote: null }).verdict).toBe('no-price')
    expect(compare({ ...base, reference: null }).verdict).toBe('no-reference')
  })
  it('will not compare across district, variety, grade or unit', () => {
    expect(compare({ ...base, district: 'multan' }).mismatch).toBe('district')
    expect(compare({ ...base, variantId: 'tomato-2' }).mismatch).toBe('variant')
    expect(compare({ ...base, grade: 'second' }).mismatch).toBe('grade')
    expect(compare({ ...base, qty: { kind: 'count', base: 3 } }).mismatch).toBe('unit')
  })
  it('compares a whole-bag quote for the same weight', () => expect(compare({ ...base, quote: { basis: 'whole', paisa: 12000 } }).diff).toBe(3000))
})

describe('official Lahore lists', () => {
  const book = bookFor('real')
  it('holds the checked rows', () => {
    expect(reference(book, 'tomato', 'tomato-1', 'first')?.rate.paisa).toBe(8000)
    expect(reference(book, 'tomato', 'tomato-1', 'second')?.rate.paisa).toBe(7300)
    expect(reference(book, 'onion', 'onion', 'first')?.rate.paisa).toBe(8000)
    expect(reference(book, 'banana', 'banana-1', 'first')?.rate).toEqual({ paisa: 16000, per: 12, kind: 'count' })
    expect(reference(book, 'milk', 'milk')?.rate).toEqual({ paisa: 17000, per: 1000, kind: 'volume' })
    expect(book.rates.length).toBe(130)
  })
  it('gives the seller the benefit of the doubt on grade', () => expect(defaultGrade(book, 'tomato', 'tomato-1')).toBe('first'))
  it('says when an item is printed without a price', () => {
    expect(isBlank(book, 'flour', 'flour-bag')).toBeTruthy()
    expect(reference(book, 'flour', 'flour-bag')).toBeNull()
    expect(reference(book, 'sugar', 'sugar')).toBeNull()
  })
  it('is current only on its own date', () => {
    const n = book.notices.find((x) => x.id === 'lhr-veg-2026-12-23')!
    expect(rateStatus(n)).toBe('current')
    setClock('2026-12-25T10:00:00+05:00')
    expect(rateStatus(n)).toBe('dated')
    const r = book.rates.find((x) => x.productId === 'onion')!
    expect(compare({ qty: mass(1000), quote: perKg(100), reference: snapshot(r, n) })).toMatchObject({ verdict: 'above', conclusive: false })
  })
})

describe('the sample trip', () => {
  const trip = () => sampleReadyTrip()
  const spent = () => spentIn(samplePurchases(), monthKey())
  it('matches the agreed figures', () => {
    const t = totals(trip().lines)
    expect(t).toMatchObject({ subtotal: 72000, matched: 1, count: 2, shopMatched: 12000, refMatched: 9000, above: 3000, below: 0 })
    expect(budgetView(3000000, spent(), t.subtotal)).toMatchObject({ remaining: 70000, projectedSpent: 3002000, over: 2000, projectedRemaining: -2000 })
  })
  it('recalculates for 500 g and for a corrected quote', () => {
    const t = trip()
    const id = t.lines[1]!.id
    const half = totals(applyChange(t.lines, { kind: 'qty', lineId: id, qty: mass(500), unit: 'g' }))
    expect(half.subtotal).toBe(68000)
    expect(budgetView(3000000, spent(), half.subtotal).projectedRemaining).toBe(2000)
    const fixed = totals(applyChange(t.lines, { kind: 'quote', lineId: id, quote: perKg(120) }))
    expect(fixed).toMatchObject({ subtotal: 69000, above: 0 })
    expect(budgetView(3000000, spent(), fixed.subtotal).projectedRemaining).toBe(1000)
  })
  it('counts the tea once and fits 625 g, or keeps 750 g at the listed rate', () => {
    const t = trip()
    const f = fitBudget({ trip: t, budget: budgetView(3000000, spent(), 72000), line: t.lines[1]! })!
    expect(f).toMatchObject({ room: 10000, grams: 625, total: 10000, keepAtRef: { total: 9000, left: 1000 } })
    const dear: Line = { ...t.lines[1]!, quote: perKg(200) }
    expect(fitBudget({ trip: { ...t, lines: [t.lines[0]!, dear] }, budget: budgetView(3000000, spent(), 75000), line: dear })!.grams).toBe(500)
  })
  it('suggests a recheck first, then a smaller bag, and nothing extra when over budget', () => {
    const t = trip()
    const s = suggest({ trip: t, budget: budgetView(3000000, spent(), 72000), observations: sampleObservations(), stores: SAMPLE_STORES, makeLine: () => t.lines[0]! })
    expect(s.map((x) => x.kind)).toEqual(['recheck', 'fit', 'elsewhere'])
    expect(s[0]).toMatchObject({ after: 69000, remainingAfter: 1000, change: null })
    expect(s[1]).toMatchObject({ quantity: { base: 625 }, basis: 'buy-less', remainingAfter: 0 })
  })
  it('rejects a proposal made for an older basket', () => {
    const t = trip()
    const p = preview(t, { kind: 'qty', lineId: t.lines[1]!.id, qty: mass(625), unit: 'g' })
    expect(p.after.subtotal).toBe(70000)
    expect(t.lines[1]!.qty.base).toBe(750)
    expect(isStale(t, p)).toBe(false)
    expect(isStale({ ...t, revision: 1 }, p)).toBe(true)
  })
})

describe('budget', () => {
  it('separates unset from zero and never divides by zero', () => {
    expect(budgetView(3000000, 500000, 0).remaining).toBe(2500000)
    expect(budgetView(null, 0, 5000)).toMatchObject({ set: false, over: 0, spentPct: null })
    expect(budgetView(0, 0, 5000)).toMatchObject({ set: true, over: 5000, spentPct: null, projectedPct: null })
  })
  it('uses the Karachi calendar month', () => {
    expect(monthKey(Date.parse('2026-12-31T18:59:00Z'))).toBe('2026-12')
    expect(monthKey(Date.parse('2026-12-31T19:00:00Z'))).toBe('2027-01')
    expect(dayKey(Date.parse('2026-12-23T20:00:00Z'))).toBe('2026-12-24')
    expect(spentIn([{ month: '2026-12', total: 5 }, { month: '2027-01', total: 7 }], '2027-01')).toBe(7)
  })
  it('keeps a missing price unknown', () => {
    const t = sampleReadyTrip()
    const sum = totals([{ ...t.lines[0]!, quote: null }, t.lines[1]!])
    expect(sum).toMatchObject({ complete: false, missing: 1, subtotal: 12000 })
    expect(compareLine({ ...t.lines[1]!, quote: null }).verdict).toBe('no-price')
  })
})

describe('shop ranking', () => {
  const refs = new Map([[keyOf(SAMPLE_PLAN[0]!), reference(bookFor('sample'), 'tomato', 'tomato-1', 'first')]])
  const input = { stores: SAMPLE_STORES, plan: SAMPLE_PLAN, observations: [] as ReturnType<typeof sampleObservations>, references: refs, origin: SAMPLE_ORIGIN }
  const run = (over = {}) => rankStores({ ...input, observations: sampleObservations(), sort: 'best', ...over })
  it('keeps partial baskets apart and explains the choice', () => {
    const r = run({ sort: 'lowest' })
    expect(r.list.map((x) => [x.store.id, x.group, x.total])).toEqual([['sample-ravi', 'complete', 69000], ['sample-gul', 'complete', 72000], ['sample-noor', 'partial', 62000]])
    expect(reasonFor(r.list[0]!, r)).toMatchObject({ kind: 'cheaper', paisa: 3000, items: 2 })
    expect(Math.round((reasonFor(r.list[0]!, r) as { metres: number }).metres / 50) * 50).toBe(400)
    expect(reasonFor(r.list[2]!, r)).toMatchObject({ kind: 'partial', priced: 1, of: 2 })
  })
  it('orders by distance and falls back when nothing is priced', () => {
    expect(run({ sort: 'nearest' }).list[0]!.store.id).toBe('sample-gul')
    expect(run({ observations: [] })).toMatchObject({ sort: 'nearest', fallback: 'no-prices' })
    expect(run({ plan: [] })).toMatchObject({ sort: 'nearest', fallback: 'no-basket' })
  })
  it('makes no cheapest claim with one priced basket', () => {
    const one = sampleObservations().filter((o) => o.storeId === 'sample-gul')
    const r = run({ observations: one, sort: 'lowest' })
    expect(reasonFor(r.list[0]!, r).kind).toBe('only')
  })
  it('breaks ties by distance, then by id', () => {
    const twin = { ...SAMPLE_STORES[0]!, id: 'sample-aaa' }
    const obs = sampleObservations()
    const copy = obs.filter((o) => o.storeId === 'sample-gul').map((o) => ({ ...o, id: o.id + 'x', storeId: 'sample-aaa' }))
    const r = rankStores({ ...input, stores: [SAMPLE_STORES[0]!, twin], observations: [...obs, ...copy], sort: 'best' })
    expect(r.list.map((x) => x.store.id)).toEqual(['sample-aaa', 'sample-gul'])
  })
  it('scores between 0 and 1', () => {
    for (const x of run().list) if (x.score !== null) expect(x.score >= 0 && x.score <= 1).toBe(true)
  })
  it('never invents a distance for a shop whose place is not known', () => {
    const own = { ...SAMPLE_STORES[0]!, id: 'own-1', origin: 'user' as const, lat: null, lng: null }
    const copy = sampleObservations().filter((o) => o.storeId === SAMPLE_STORES[0]!.id).map((o) => ({ ...o, id: `x${o.id}`, storeId: own.id }))
    const r = rankStores({ ...input, stores: [...SAMPLE_STORES, own], observations: [...sampleObservations(), ...copy], sort: 'best' })
    const mine = r.list.find((x) => x.store.id === 'own-1')!
    expect(mine.distance).toBeNull()
    expect(mine.parts.near).toBeUndefined()
    // Distance is left out for everyone in the comparison, not counted as zero for one shop.
    expect(r.list.filter((x) => x.complete).every((x) => x.parts.near === undefined)).toBe(true)
    expect(new URL(directionsUrl('Chacha Sabzi, Lahore', null)).searchParams.get('destination')).toBe('Chacha Sabzi, Lahore')
  })

  it('builds a documented directions link', () => {
    const u = new URL(directionsUrl({ lat: 31.5, lng: 74.3 }, { lat: 31.6, lng: 74.31 }))
    expect(u.searchParams.get('api')).toBe('1')
    expect(u.searchParams.get('destination')).toBe('31.5,74.3')
    expect(u.searchParams.get('origin')).toBe('31.6,74.31')
    expect(new URL(directionsUrl({ lat: 1, lng: 2 }, null)).searchParams.has('origin')).toBe(false)
  })
})
