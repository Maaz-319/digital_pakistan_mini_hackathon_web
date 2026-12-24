// Reads a CSV or JSON price list. Everything is checked before anything is replaced.
import { itemOk } from '../data/catalog.ts'
import { isRealDate } from './dates.ts'
import { asciiDigits, parsePaisa, rateFor, UNITS, type Unit } from './money.ts'
import type { Grade, Notice, RateRow } from './types.ts'

export const COLUMNS = ['notice_id', 'title_en', 'title_ur', 'authority_en', 'authority_ur', 'district', 'page_url', 'source_url', 'issue_date', 'effective_to', 'cadence', 'retrieved_at', 'product_id', 'variant_id', 'printed_name', 'unit', 'grade', 'price_rupees'] as const
type Column = (typeof COLUMNS)[number]
export type ImportResult = { ok: true; lists: { notice: Notice; rates: RateRow[] }[]; count: number } | { ok: false; errors: string[] }

export function parseCsv(text: string): string[][] {
  const rows: string[][] = [[]]
  let cell = ''
  let quoted = false
  const s = text.replace(/^\ufeff/, '')
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') {
        cell += '"'
        i++
      } else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"' && !cell) quoted = true
    else if (c === ',' || c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++
      rows.at(-1)!.push(cell.trim())
      cell = ''
      if (c !== ',') rows.push([])
    } else cell += c
  }
  rows.at(-1)!.push(cell.trim())
  return rows.filter((r) => r.some(Boolean))
}

const day = (s: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(asciiDigits(s))
  return !!m && isRealDate(+m[1]!, +m[2]!, +m[3]!)
}
const link = (s: string) => {
  try {
    return new URL(s).protocol === 'https:'
  } catch {
    return false
  }
}

/** `reviewed` is only ever true for the command-line refresh, never for a file chosen in the app. */
export function readRates(text: string, o: { reviewed: boolean }): ImportResult {
  let rows: Record<Column, string>[]
  try {
    if (/^\s*[[{]/.test(text)) {
      const j: unknown = JSON.parse(text)
      if (!Array.isArray(j)) return { ok: false, errors: ['The JSON file must be a list of rows.'] }
      rows = j.map((r) => Object.fromEntries(COLUMNS.map((c) => [c, String((r as Record<string, unknown>)?.[c] ?? '').trim()])) as Record<Column, string>)
    } else {
      const [head, ...body] = parseCsv(text)
      const missing = COLUMNS.filter((c) => c !== 'effective_to' && c !== 'grade' && !head?.includes(c))
      if (missing.length) return { ok: false, errors: [`Missing columns: ${missing.join(', ')}`] }
      rows = body.map((r) => Object.fromEntries(COLUMNS.map((c) => [c, r[head!.indexOf(c)] ?? ''])) as Record<Column, string>)
    }
  } catch {
    return { ok: false, errors: ['The file could not be read.'] }
  }
  if (!rows.length) return { ok: false, errors: ['The file has no rows.'] }
  if (rows.length > 5000) return { ok: false, errors: ['The file has more than 5,000 rows.'] }

  const errors: string[] = []
  const lists = new Map<string, { notice: Notice; rates: RateRow[] }>()
  const seen = new Set<string>()
  rows.forEach((r, i) => {
    const at = `Row ${i + 2}`
    const bad = (why: string) => void (errors.length < 12 && errors.push(`${at}: ${why}`))
    if (!/^[\w.-]{3,60}$/.test(r.notice_id)) return bad('notice_id is missing or has unusual characters')
    if (r.district.toLowerCase() !== 'lahore') return bad(`district "${r.district}" is not covered`)
    if (!day(r.issue_date)) return bad('issue_date must be YYYY-MM-DD')
    if (r.effective_to && !day(r.effective_to)) return bad('effective_to must be YYYY-MM-DD')
    if (!day(r.retrieved_at)) return bad('retrieved_at must be YYYY-MM-DD')
    if (r.cadence !== 'daily' && r.cadence !== 'until-revised') return bad('cadence must be daily or until-revised')
    if (!link(r.source_url) || !link(r.page_url)) return bad('source_url and page_url must be https links')
    if (!itemOk(r.product_id, r.variant_id)) return bad(`unknown item ${r.product_id}/${r.variant_id}`)
    if (!(r.unit in UNITS)) return bad(`unknown unit "${r.unit}"`)
    if (r.grade && r.grade !== 'first' && r.grade !== 'second') return bad('grade must be first, second or empty')
    const price = parsePaisa(r.price_rupees)
    if (!price.ok) return bad(`price "${r.price_rupees}" is not valid`)
    const id = `${r.notice_id}:${r.variant_id}:${r.grade || 'one'}`
    if (seen.has(id)) return bad(`duplicate of ${r.variant_id} ${r.grade}`)
    seen.add(id)
    let list = lists.get(r.notice_id)
    if (!list) {
      list = {
        notice: {
          id: r.notice_id,
          origin: o.reviewed ? 'official' : 'user',
          title: [r.title_en || r.notice_id, r.title_ur || r.title_en || r.notice_id],
          authority: [r.authority_en, r.authority_ur || r.authority_en],
          district: 'lahore',
          pageUrl: r.page_url,
          sourceUrl: r.source_url,
          issueDate: r.issue_date,
          ...(r.effective_to ? { effectiveTo: r.effective_to } : {}),
          cadence: r.cadence,
          retrievedAt: r.retrieved_at,
          verification: o.reviewed ? 'row-checked' : 'unverified',
        },
        rates: [],
      }
      lists.set(r.notice_id, list)
    } else if (list.notice.issueDate !== r.issue_date || list.notice.sourceUrl !== r.source_url) return bad('the same notice_id has two dates or sources')
    list.rates.push({ id, noticeId: r.notice_id, productId: r.product_id, variantId: r.variant_id, grade: (r.grade || null) as Grade | null, rate: rateFor(price.value, r.unit as Unit), printed: r.printed_name })
  })
  if (errors.length) return { ok: false, errors }
  return { ok: true, lists: [...lists.values()], count: seen.size }
}
