// Turns OCR text into package fields. Every value keeps the text it came from.
import { dayKey, isRealDate } from './dates.ts'
import { asciiDigits, parsePaisa } from './money.ts'
import type { DateKind } from './types.ts'

export type Field<T> = { value: T | null; snippet: string | null; problem?: 'ambiguous' | 'invalid' | 'month-only' | 'missing' }
export type PackageFields = {
  name: Field<string>
  size: Field<string>
  mrp: Field<number>
  mfg: Field<string>
  end: Field<string> & { kind: DateKind }
  batch: Field<string>
  barcode: Field<string>
  /** Dates found without a label. They are shown, never guessed at. */
  loose: string[]
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const pad = (n: number) => String(n).padStart(2, '0')

export type DateRead = { value: string | null; problem?: 'ambiguous' | 'invalid' | 'month-only'; options?: string[]; text: string }

const year = (s: string) => (s.length === 2 ? 2000 + Number(s) : Number(s))
const make = (y: number, m: number, d: number) => (y >= 2000 && y <= 2099 && isRealDate(y, m, d) ? `${y}-${pad(m)}-${pad(d)}` : null)

/** Reads one date. Day and month are never swapped silently when both readings are possible. */
export function readDate(raw: string): DateRead | null {
  const s = asciiDigits(raw).toLowerCase()
  let m = /(\d{1,2})[\s.\-/]*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s.,\-/]*(\d{4}|\d{2})(?!\d)/.exec(s)
  if (m) {
    const v = make(year(m[3]!), MONTHS.indexOf(m[2]!) + 1, Number(m[1]))
    return v ? { value: v, text: m[0] } : { value: null, problem: 'invalid', text: m[0] }
  }
  m = /(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})(?!\d)/.exec(s)
  if (m) {
    const v = make(Number(m[1]), Number(m[2]), Number(m[3]))
    return v ? { value: v, text: m[0] } : { value: null, problem: 'invalid', text: m[0] }
  }
  m = /(?<!\d)(\d{1,2})[.\-/ ](\d{1,2})[.\-/ ](\d{4}|\d{2})(?!\d)/.exec(s)
  if (m) {
    const [a, b, y] = [Number(m[1]), Number(m[2]), year(m[3]!)]
    const dm = make(y, b, a)
    const md = make(y, a, b)
    if (dm && md && dm !== md) return { value: null, problem: 'ambiguous', options: [dm, md], text: m[0] }
    if (dm || md) return { value: dm ?? md, text: m[0] }
    return { value: null, problem: 'invalid', text: m[0] }
  }
  m = /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s.,\-/]*(20\d{2}|\d{2})(?!\d)/.exec(s)
  if (m) return { value: `${year(m[2]!)}-${pad(MONTHS.indexOf(m[1]!) + 1)}`, problem: 'month-only', text: m[0] }
  m = /(?<!\d)(0?[1-9]|1[0-2])[.\-/](20\d{2})(?!\d)/.exec(s)
  if (m) return { value: `${m[2]}-${pad(Number(m[1]))}`, problem: 'month-only', text: m[0] }
  return null
}

const MFG = /\b(m\.?f\.?[gd]\.?|mfg|mfd|manufactur\w*|production|prod\.?|packed|pkd)\b|تیاری|تاریخ تیاری/i
const EXP = /\b(e\.?x\.?p\.?|exp\w*|use[ -]?by)\b|ایکسپائری|میعاد|معیاد|تاریخ تنسیخ/i
const BEST = /\bbest[ -]?before\b|\bb\.?b\.?[de]?\b|بہتر ہے/i
const PRICE = /\b(m\.?\s?r\.?\s?p\.?|retail price|max\.? ?retail|price)\b|قیمت|خوردہ/i
const BATCH = /\b(batch|lot|b\.? ?no)\b/i

const none = <T>(): Field<T> => ({ value: null, snippet: null, problem: 'missing' })

export function parseLabel(text: string, barcode: string | null = null): PackageFields {
  const lines = text
    .split(/\n+/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 1)
  const f: PackageFields = { name: none(), size: none(), mrp: none(), mfg: none(), end: { ...none<string>(), kind: 'unknown' }, batch: none(), barcode: barcode ? { value: barcode, snippet: barcode } : none(), loose: [] }

  const take = (line: string, label: RegExp, next?: string): DateRead | null => {
    const at = label.exec(line)
    if (!at) return null
    const rest = line.slice(at.index + at[0].length)
    // Stop at the next label on the same line, so "MFG 10 NOV EXP 09 NOV" stays two dates.
    const stop = [MFG, EXP, BEST, PRICE, BATCH].map((r) => rest.search(r)).filter((x) => x > 0)
    const own = rest.slice(0, stop.length ? Math.min(...stop) : undefined)
    const seen = readDate(own)
    if (seen) return seen
    return next && !own.replace(/[^\p{L}\p{N}]/gu, '').replace(/date|on|no/gi, '') && ![MFG, EXP, BEST, PRICE, BATCH].some((r) => r.test(next)) ? readDate(next) : null
  }
  lines.forEach((line, i) => {
    const next = lines[i + 1]
    if (MFG.test(line) && !f.mfg.value) {
      const d = take(line, MFG, next)
      f.mfg = { value: d?.value ?? null, snippet: line, problem: d ? d.problem : 'missing' }
    }
    const kind: DateKind | null = EXP.test(line) ? 'expiry' : BEST.test(line) ? 'best-before' : null
    if (kind && !f.end.value) {
      const d = take(line, kind === 'expiry' ? EXP : BEST, next)
      f.end = { value: d?.value ?? null, snippet: line, problem: d ? d.problem : 'missing', kind }
    }
    if (PRICE.test(line) && !f.mrp.value) {
      const m = /(?:rs\.?|pkr|روپے|₨|:|-|=)?\s*(\d[\d,]*(?:\.\d{1,2})?)(?!\d)/i.exec(asciiDigits(line).slice(PRICE.exec(line)!.index).replace(/m\.?\s?r\.?\s?p\.?/i, ''))
      const p = m && parsePaisa(m[1]!)
      f.mrp = p && p.ok ? { value: p.value, snippet: line } : { value: null, snippet: line, problem: 'invalid' }
    }
    if (BATCH.test(line) && !f.batch.value) {
      const m = /(?:batch|lot|b\.? ?no)\.?\s*(?:no\.?|number)?\s*[:.\-#]?\s*([A-Z0-9][A-Z0-9 \-/]{1,14})/i.exec(line)
      f.batch = m ? { value: m[1]!.trim(), snippet: line } : { value: null, snippet: line, problem: 'missing' }
    }
    const size = /(\d+(?:\.\d+)?)\s*(kg|grams?|gm|g|ml|litres?|liters?|ltr|l)\b/i.exec(asciiDigits(line))
    if (size && !f.size.value && !MFG.test(line) && !EXP.test(line)) f.size = { value: `${size[1]} ${size[2]!.toLowerCase().replace(/^gm$|^grams?$/, 'g')}`, snippet: line }
    if (![MFG, EXP, BEST, PRICE, BATCH].some((r) => r.test(line))) {
      const d = readDate(line)
      if (d?.value) f.loose.push(d.text)
    }
  })
  const title = lines.find((l) => l.replace(/[^\p{L}]/gu, '').length >= 4 && ![MFG, EXP, BEST, PRICE, BATCH].some((r) => r.test(l)) && !/net|weight|store|sample|\d{6,}/i.test(l))
  if (title) f.name = { value: title.replace(/[^\p{L}\p{N}&' -]/gu, '').trim(), snippet: title }
  return f
}

export type DateState = 'past' | 'today' | 'upcoming' | 'unknown'
/** A month-only date counts until the end of that month. */
export function dateState(value: string | null | undefined, today = dayKey()): DateState {
  if (!value) return 'unknown'
  const t = value.length === 7 ? today.slice(0, 7) : today
  return value < t ? 'past' : value === t ? (value.length === 7 ? 'upcoming' : 'today') : 'upcoming'
}

export type Reading = { ocr: string | null; model: string | null }
/** Both readings are kept when they disagree, so the shopper decides. */
export function reconcile(ocr: string | null, model: string | null): { value: string | null; conflict: boolean } {
  const same = (a: string, b: string) => a.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '') === b.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
  if (ocr && model && !same(ocr, model)) return { value: null, conflict: true }
  return { value: ocr ?? model, conflict: false }
}

export function validEan(code: string): boolean {
  if (!/^\d{8}$|^\d{12,13}$/.test(code)) return false
  const d = [...code.padStart(13, '0')].map(Number)
  return d.reduce((s, x, i) => s + x * (i % 2 ? 3 : 1), 0) % 10 === 0
}
