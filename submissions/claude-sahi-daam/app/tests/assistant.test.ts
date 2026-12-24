import { beforeEach, describe, expect, it } from 'vitest'
import { answer, onlyKnownNumbers, type Memory } from '../src/core/assist.ts'
import { budgetView, spentIn, totals } from '../src/core/compare.ts'
import { monthKey, setClock } from '../src/core/dates.ts'
import { rateFor } from '../src/core/money.ts'
import { suggest } from '../src/core/suggest.ts'
import { runTool, type Context } from '../src/core/tools.ts'
import { bookFor } from '../src/data/rates.ts'
import { newTrip, SAMPLE_STORES, sampleObservations, samplePurchases, sampleReadyTrip } from '../src/data/sample.ts'
import type { Trip } from '../src/core/types.ts'

beforeEach(() => setClock('2026-12-23T12:00:00+05:00'))
const clean = (s: string) => s.replace(/[⁦-⁩]/g, '')
const ctx = (trip: Trip = sampleReadyTrip()): Context => {
  const budget = budgetView(3000000, spentIn(samplePurchases(), monthKey()), totals(trip.lines).subtotal)
  const observations = sampleObservations()
  return { mode: 'sample', trip, open: null, budget, book: bookFor('sample'), stores: SAMPLE_STORES, observations, suggestions: suggest({ trip, budget, observations, stores: SAMPLE_STORES, makeLine: () => trip.lines[0]! }) }
}
const talk = (c: Context) => {
  let memory: Memory = { focus: null, pending: null }
  return (s: string) => {
    const a = answer(s, c, memory)
    memory = a.memory
    return { ...a, en: clean(a.text[0]), ur: clean(a.text[1]) }
  }
}

describe('the offline helper', () => {
  it('answers "Why Rs 30?" then "What if I buy half a kilo?" in both languages', () => {
    for (const [why, half] of [['Why Rs 30?', 'What if I buy half a kilo?'], ['30 روپے کیوں؟', 'اگر آدھا کلو لوں تو؟'], ['yeh 30 rupay zyada kyun hain', 'agar aadha kilo loon to']]) {
      const c = ctx()
      const say = talk(c)
      const a = say(why!)
      expect(a.en).toContain('Rs 120')
      expect(a.en).toContain('Rs 90')
      expect(a.ur).toContain('30 روپے')
      const b = say(half!)
      expect(b.en).toContain('Rs 80')
      expect(b.en).toContain('Rs 60')
      expect(b.en).toContain('has not changed')
      expect(b.changes[0]!.change).toMatchObject({ kind: 'qty', qty: { base: 500 } })
      expect(c.trip.lines[1]!.qty.base).toBe(750)
    }
  })
  it('handles the tea and tomatoes question, counting the tea once', () => {
    const a = talk(ctx())('چائے بھی لینی ہے۔ باقی پیسوں میں کتنے گرام ٹماٹر لے سکتی ہوں؟')
    expect(a.en).toContain('625 g')
    expect(a.en).toContain('Rs 100 is left')
    expect(a.ur).toContain('625')
    expect(a.en).toContain('Rs 10 would be left')
    expect(a.changes[0]!.change).toMatchObject({ kind: 'qty', qty: { base: 625 } })
  })
  it('gives the same answer before the tea is in the basket', () => {
    const t = sampleReadyTrip()
    const a = talk(ctx({ ...t, lines: [t.lines[1]!] }))('tea bhi leni hai. baqi paison mein kitne gram tamatar?')
    expect(a.en).toContain('625 g')
  })
  it('follows a price change to Rs 200', () => {
    const t = sampleReadyTrip()
    t.lines[1]!.quote = { basis: 'rate', rate: rateFor(20000, 'kg') }
    expect(talk(ctx(t))('How many grams of tomatoes fit my budget?').en).toContain('500 g')
  })
  it('asks whether a price is per kilo or for the bag, and remembers the answer', () => {
    const say = talk(ctx())
    const a = say('tamatar 140')
    expect(a.en).toBe('Is Rs 140 per kg, or for the whole bag?')
    expect(a.memory.pending).toMatchObject({ kind: 'basis', paisa: 14000, product: 'tomato' })
    expect(say('per kilo').en).toContain('Rs 105')
    say('tamatar 140')
    expect(say('پوری تھیلی').en).toContain('Rs 140')
  })
  it('never makes up a price', () => {
    const say = talk(ctx({ ...newTrip() }))
    const a = say('cheeni ka rate kya hai')
    expect(a.en).toContain('no listed rate')
    expect(a.en).not.toMatch(/Rs \d/)
    const real: Context = { ...ctx(newTrip()), mode: 'real', book: bookFor('real'), observations: [], stores: [] }
    expect(clean(answer('atta ka rate', real, { focus: null, pending: null }).text[0])).toContain('without a price')
    expect(clean(answer('آج پیاز کا نرخ کیا ہے؟', real, { focus: null, pending: null }).text[1])).toContain('80')
  })
  it('compares shops and reads dates with their limits', () => {
    const say = talk(ctx())
    expect(say('sasta kahan milega').en).toMatch(/Ravi Fresh.*Rs 690.*Rs 30 less.*400 m farther/)
    expect(say('is the tea expired').en).toContain('9 November 2028')
    expect(say('is the tomato safe and fresh').en).toMatch(/cannot|no label/)
  })
  it('offers screens instead of acting', () => {
    const say = talk(ctx())
    expect(say('I want to report this').opens[0]!.screen).toBe('report')
    expect(say('pay the cashier').opens[0]!.screen).toBe('basket')
    expect(say('remove tea').changes[0]!.change.kind).toBe('remove')
    expect(say('asdf qwer').understood).toBe(false)
  })
})

describe('tools for a live model', () => {
  it('return worked-out facts only', () => {
    const c = ctx()
    expect(runTool(c, 'explain_difference', { product: 'tomato' }).facts).toMatchObject({ shop_total: 'Rs 120', listed_total: 'Rs 90', difference: 'Rs 30' })
    expect(runTool(c, 'fit_budget', { product: 'tomato' }).facts).toMatchObject({ fits: '625 g', left_for_this_item: 'Rs 100' })
    expect(runTool(c, 'preview_price', { product: 'tomato', rupees: 200, basis: 'per-unit' }).facts).toMatchObject({ shop_total: 'Rs 150' })
    expect(runTool(c, 'basket_and_budget', {}).facts).toMatchObject({ over_budget_by: 'Rs 20', left_now: 'Rs 700' })
  })
  it('refuse unknown items, wild numbers and unknown functions', () => {
    const c = ctx()
    expect(runTool(c, 'listed_rate', { product: 'gold' }).cards).toHaveLength(0)
    expect(runTool(c, 'preview_quantity', { product: 'tomato', base_quantity: -5 }).cards).toHaveLength(0)
    expect(runTool(c, 'delete_everything', {}).cards).toHaveLength(0)
  })
  it('catch a figure the app never produced', () => {
    const facts = [JSON.stringify({ shop_total: 'Rs 1,120' }), 'what about 750 g']
    expect(onlyKnownNumbers('It costs Rs 1,120 for 750 g.', facts)).toBe(true)
    expect(onlyKnownNumbers('قیمت ۱۱۲۰ روپے ہے', facts)).toBe(true)
    expect(onlyKnownNumbers('It should cost Rs 95.', facts)).toBe(false)
  })
})
