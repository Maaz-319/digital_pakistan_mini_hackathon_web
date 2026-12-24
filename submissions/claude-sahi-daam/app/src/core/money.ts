// Money and quantity rules. Everything is an integer: paisa for money, base units for quantity.
// Rounding happens once per line, half up.

export type Lang = 'en' | 'ur'
export type Bi = readonly [en: string, ur: string]
export type UnitKind = 'mass' | 'volume' | 'count' | 'pack'
export type Unit = 'g' | 'kg' | 'ml' | 'l' | 'piece' | 'dozen' | 'pack'

export const UNITS: Record<Unit, { kind: UnitKind; factor: number; name: Bi; short: Bi }> = {
  g: { kind: 'mass', factor: 1, name: ['grams', 'گرام'], short: ['g', 'گرام'] },
  kg: { kind: 'mass', factor: 1000, name: ['kilograms', 'کلو'], short: ['kg', 'کلو'] },
  ml: { kind: 'volume', factor: 1, name: ['millilitres', 'ملی لیٹر'], short: ['ml', 'ملی لیٹر'] },
  l: { kind: 'volume', factor: 1000, name: ['litres', 'لیٹر'], short: ['L', 'لیٹر'] },
  piece: { kind: 'count', factor: 1, name: ['pieces', 'عدد'], short: ['pcs', 'عدد'] },
  dozen: { kind: 'count', factor: 12, name: ['dozen', 'درجن'], short: ['dozen', 'درجن'] },
  pack: { kind: 'pack', factor: 1, name: ['packs', 'پیکٹ'], short: ['pack', 'پیکٹ'] },
}

export const UNITS_OF: Record<UnitKind, Unit[]> = {
  mass: ['g', 'kg'],
  volume: ['ml', 'l'],
  count: ['piece', 'dozen'],
  pack: ['pack'],
}

/** The unit a price is normally quoted in for each kind of quantity. */
export const PRICE_UNIT: Record<UnitKind, Unit> = { mass: 'kg', volume: 'l', count: 'dozen', pack: 'pack' }

export type Quantity = { kind: UnitKind; base: number }
/** paisa for `per` base units, for example 16000 paisa per 1000 g. */
export type Rate = { paisa: number; per: number; kind: UnitKind }
export type Quote = { basis: 'rate'; rate: Rate } | { basis: 'whole'; paisa: number }

export const MAX_PAISA = 100_000_000 // Rs 1,000,000
export const MAX_BASE = 1_000_000 // 1,000 kg

export type NumberError = 'empty' | 'invalid' | 'negative' | 'zero' | 'precise' | 'large'
export type Parsed = { ok: true; value: number } | { ok: false; error: NumberError }

const URDU = '۰۱۲۳۴۵۶۷۸۹'
const ARABIC = '٠١٢٣٤٥٦٧٨٩'

/** Converts Urdu and Arabic digits and separators to plain ASCII. */
export function asciiDigits(input: string): string {
  let out = ''
  for (const ch of input) {
    const u = URDU.indexOf(ch)
    const a = ARABIC.indexOf(ch)
    out += u >= 0 ? String(u) : a >= 0 ? String(a) : ch === '٫' ? '.' : ch === '٬' ? ',' : ch === '−' ? '-' : ch
  }
  return out
}

/** Parses a typed decimal and multiplies by `factor`, refusing any value that is not a whole result. */
export function parseScaled(input: string, factor: number, max: number): Parsed {
  let s = asciiDigits(input)
    .replace(/[‎‏‪-‮⁦-⁩]/g, '')
    .replace(/^(rs\.?|pkr|روپے|₨)\s*/i, '')
    .replace(/\s*(\/-|روپے|rupees?|rs\.?)$/i, '')
    .trim()
  if (!s) return { ok: false, error: 'empty' }
  if (s.startsWith('-')) return { ok: false, error: 'negative' }
  if (s.includes(',')) {
    if (!/^\d{1,3}(,\d{2,3})*,\d{3}(\.\d+)?$/.test(s)) return { ok: false, error: 'invalid' }
    s = s.replaceAll(',', '')
  }
  const m = /^(\d*)(?:\.(\d*))?$/.exec(s)
  if (!m || (!m[1] && !m[2])) return { ok: false, error: 'invalid' }
  const whole = m[1] || '0'
  const frac = (m[2] ?? '').replace(/0+$/, '')
  if (whole.length > 9 || frac.length > 6) return { ok: false, error: whole.length > 9 ? 'large' : 'precise' }
  const den = 10n ** BigInt(frac.length)
  const num = (BigInt(whole) * den + BigInt(frac || '0')) * BigInt(factor)
  if (num % den !== 0n) return { ok: false, error: 'precise' }
  const value = Number(num / den)
  if (value === 0) return { ok: false, error: 'zero' }
  if (value > max) return { ok: false, error: 'large' }
  return { ok: true, value }
}

export const parsePaisa = (input: string): Parsed => parseScaled(input, 100, MAX_PAISA)
export const parseQuantity = (input: string, unit: Unit): Parsed => parseScaled(input, UNITS[unit].factor, MAX_BASE)

/** Whole-number division with halves rounded up. */
export function divHalfUp(numerator: number, denominator: number): number {
  const n = BigInt(numerator)
  const d = BigInt(denominator)
  return Number((2n * n + d) / (2n * d))
}

export function lineTotal(quote: Quote, qty: Quantity): number | null {
  if (quote.basis === 'whole') return quote.paisa
  if (quote.rate.kind !== qty.kind) return null
  return divHalfUp(quote.rate.paisa * qty.base, quote.rate.per)
}

export const rateFor = (paisa: number, unit: Unit): Rate => ({
  paisa,
  per: UNITS[unit].factor,
  kind: UNITS[unit].kind,
})

/** Largest whole base quantity that a given amount of money buys at a rate. */
export function quantityFor(paisa: number, rate: Rate): number {
  if (paisa <= 0 || rate.paisa <= 0) return 0
  return Number((BigInt(paisa) * BigInt(rate.per)) / BigInt(rate.paisa))
}

/** Plain digits, grouped. Pakistan's printed price lists use these digits in Urdu too. */
export function amount(paisa: number): string {
  const abs = Math.abs(paisa)
  const whole = Math.floor(abs / 100)
  const rest = abs % 100
  return whole.toLocaleString('en-US') + (rest ? '.' + String(rest).padStart(2, '0') : '')
}

/** Isolated so that amounts never reorder inside Urdu sentences. */
export function rs(paisa: number, lang: Lang, sign = false): string {
  const mark = paisa < 0 ? '−' : sign && paisa > 0 ? '+' : ''
  return lang === 'ur' ? `⁨${mark}${amount(paisa)}⁩ روپے` : `⁨${mark}Rs ${amount(paisa)}⁩`
}

/** Natural units: 750 g, 1.5 kg, 2 dozen, 1 pack. */
export function quantityText(q: Quantity, lang: Lang): string {
  const i = lang === 'ur' ? 1 : 0
  const say = (n: number, u: Unit) => `⁨${trim(n)}⁩ ${UNITS[u].short[i]}`
  if (q.kind === 'mass') return q.base >= 1000 ? say(q.base / 1000, 'kg') : say(q.base, 'g')
  if (q.kind === 'volume') return q.base >= 1000 ? say(q.base / 1000, 'l') : say(q.base, 'ml')
  if (q.kind === 'count') return q.base % 12 === 0 ? say(q.base / 12, 'dozen') : say(q.base, 'piece')
  return say(q.base, 'pack')
}

export function trim(n: number): string {
  return String(Math.round(n * 1000) / 1000)
}

/** "per kg", "فی کلو". Used beside every unit price. */
export function perText(rate: Rate, lang: Lang): string {
  const i = lang === 'ur' ? 1 : 0
  const unit = (Object.keys(UNITS) as Unit[]).find((u) => UNITS[u].kind === rate.kind && UNITS[u].factor === rate.per)
  const label = unit ? UNITS[unit].short[i] : `${rate.per}`
  return lang === 'ur' ? `فی ${label}` : `per ${label === 'pcs' ? 'piece' : label}`
}

/** Text a person would type into the quantity field for a stored quantity. */
export function editable(base: number, unit: Unit): string {
  return trim(base / UNITS[unit].factor)
}
export function editablePaisa(paisa: number): string {
  return paisa % 100 ? (paisa / 100).toFixed(2) : String(paisa / 100)
}
