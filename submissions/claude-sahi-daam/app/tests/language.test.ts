import { describe, expect, it } from 'vitest'
import { findProducts, understand } from '../src/core/understand.ts'
import { dateState, parseLabel, readDate, reconcile, validEan } from '../src/core/label.ts'

describe('everyday questions', () => {
  const grams = (s: string) => understand(s).qty?.value.base
  it('reads weights in three ways of writing', () => {
    expect(grams('pauna kilo tamatar')).toBe(750)
    expect(grams('پونا کلو ٹماٹر')).toBe(750)
    expect(grams('aadha kilo aloo')).toBe(500)
    expect(grams('آدھا کلو')).toBe(500)
    expect(grams('What if I buy half a kilo?')).toBe(500)
    expect(grams('dhai kilo cheeni')).toBe(2500)
    expect(grams('ek pao pyaaz')).toBe(250)
    expect(grams('۷۵۰ گرام')).toBe(750)
    expect(grams('1.5 kg potatoes')).toBe(1500)
  })
  it('never mistakes a price for a weight', () => {
    const u = understand('tamatar 160 rupay kilo')
    expect(u.quote).toEqual({ basis: 'rate', rate: { paisa: 16000, per: 1000, kind: 'mass' } })
    expect(u.qty).toBeNull()
    expect(understand('Rs 160 per kg for 750 g tomatoes')).toMatchObject({ quote: { basis: 'rate' }, qty: { value: { base: 750 } } })
    expect(understand('ٹماٹر ۱۶۰ روپے کلو').quote).toMatchObject({ rate: { paisa: 16000 } })
  })
  it('asks when the basis is missing', () => {
    expect(understand('tamatar 160')).toMatchObject({ intent: 'quote', quote: null, bareAmount: 16000 })
    expect(understand('whole bag 120 rupees').quote).toEqual({ basis: 'whole', paisa: 12000 })
    expect(understand('per kilo')).toMatchObject({ intent: 'basis', basisOnly: 'rate' })
    expect(understand('پوری تھیلی')).toMatchObject({ intent: 'basis', basisOnly: 'whole' })
  })
  it('understands the budget question', () => {
    const u = understand('چائے بھی لینی ہے۔ باقی پیسوں میں کتنے گرام ٹماٹر لے سکتی ہوں؟')
    expect(u.intent).toBe('fit')
    expect(u.products).toEqual(['tea', 'tomato'])
    expect(understand('baqi paison mein kitne gram tamatar le sakti hoon').intent).toBe('fit')
    expect(understand('How many grams of tomatoes fit my remaining budget?').intent).toBe('fit')
  })
  it('finds the intent', () => {
    const cases: [string, string][] = [
      ['Why Rs 30?', 'why'], ['30 روپے کیوں؟', 'why'], ['yeh farq kyun hai', 'why'],
      ['What if I buy half a kilo?', 'what-if'], ['اگر آدھا کلو لوں تو؟', 'what-if'],
      ['aaj pyaaz ka rate kya hai', 'rate'], ['آج پیاز کا نرخ کیا ہے؟', 'rate'],
      ['where is it cheaper', 'stores'], ['سستا کہاں ملے گا؟', 'stores'],
      ['is the tea expired', 'dates'], ['چائے کی میعاد کب تک ہے', 'dates'],
      ['I want to report this', 'report'], ['شکایت کرنی ہے', 'report'],
      ['budget kitna baqi hai', 'budget'], ['میرا بجٹ کتنا باقی ہے', 'budget'],
      ['where does this price come from source', 'source'], ['what else should I buy', 'suggest'],
      ['add 1 kg onions', 'add'], ['salam', 'greet'],
    ]
    for (const [s, want] of cases) expect([s, understand(s).intent]).toEqual([s, want])
  })
  it('picks the longest product name', () => {
    expect(findProducts('sweet potato')).toEqual(['sweet-potato'])
    expect(findProducts('سبز مرچ اور آلو')).toEqual(['chilli', 'potato'])
  })
})

describe('package labels', () => {
  const text = 'SUBAH TEA\nStrong black tea\nNET WEIGHT: 250 g\nMRP Rs. 620.00\nMFG DATE: 10 NOV 2026\nEXPIRY DATE: 09 NOV 2028\nBATCH NO: SB 1126'
  it('separates dates, price and batch', () => {
    const f = parseLabel(text)
    expect(f).toMatchObject({ name: { value: 'SUBAH TEA' }, size: { value: '250 g' }, mrp: { value: 62000 }, mfg: { value: '2026-11-10' }, end: { value: '2028-11-09', kind: 'expiry' }, batch: { value: 'SB 1126' } })
    expect(f.end.snippet).toContain('EXPIRY')
  })
  it('never infers an expiry from the manufacturing date', () => {
    const f = parseLabel('MFG DATE: 10 NOV 2026\nEXPIRY DATE: ~~~')
    expect(f.end).toMatchObject({ value: null, problem: 'missing', kind: 'expiry' })
    expect(f.mfg.value).toBe('2026-11-10')
  })
  it('keeps two dates on one line apart', () => expect(parseLabel('MFG 10/11/2026 EXP 25/11/2028')).toMatchObject({ mfg: { problem: 'ambiguous' }, end: { value: '2028-11-25' } }))
  it('tells best before from expiry', () => expect(parseLabel('BEST BEFORE 25 DEC 2026').end.kind).toBe('best-before'))
  it('is careful with dates', () => {
    expect(readDate('05/06/2027')).toMatchObject({ value: null, problem: 'ambiguous', options: ['2027-06-05', '2027-05-06'] })
    expect(readDate('31/02/2027')).toMatchObject({ value: null, problem: 'invalid' })
    expect(readDate('NOV 2028')).toMatchObject({ value: '2028-11', problem: 'month-only' })
    expect(readDate('۲۵/۱۲/۲۰۲۶')).toMatchObject({ value: '2026-12-25' })
    expect(dateState('2026-12-22', '2026-12-23')).toBe('past')
    expect(dateState('2026-12-23', '2026-12-23')).toBe('today')
    expect(dateState('2026-12', '2026-12-23')).toBe('upcoming')
    expect(dateState(null)).toBe('unknown')
  })
  it('keeps both readings when they disagree', () => {
    expect(reconcile('2028-11-09', '2026-11-09')).toEqual({ value: null, conflict: true })
    expect(reconcile('Subah Tea', 'SUBAH TEA').conflict).toBe(false)
  })
  it('checks barcodes', () => { expect(validEan('2000001620601')).toBe(true); expect(validEan('2000001620602')).toBe(false) })
})
