// One place that answers "what is the listed rate for this?" for official, imported and sample lists.
import { rateStatus, snapshot } from '../core/compare.ts'
import { dayKey } from '../core/dates.ts'
import type { BlankRow, Grade, Mode, Notice, RateRow, RateSnapshot } from '../core/types.ts'
import { OFFICIAL, unpack } from './official.ts'
import { SAMPLE_RATES, sampleNotice } from './sample.ts'

export type RateBook = {
  notices: Notice[]
  rates: RateRow[]
  blanks: BlankRow[]
}

const official = OFFICIAL.map(unpack)

export function bookFor(mode: Mode, imported: { notice: Notice; rates: RateRow[] }[] = []): RateBook {
  if (mode === 'sample') return { notices: [sampleNotice()], rates: SAMPLE_RATES, blanks: [] }
  return {
    notices: [...official.map((o) => o.notice), ...imported.map((i) => i.notice)],
    rates: [...official.flatMap((o) => o.rates), ...imported.flatMap((i) => i.rates)],
    blanks: official.flatMap((o) => o.blanks),
  }
}

export const noticeOf = (b: RateBook, id: string): Notice | undefined => b.notices.find((n) => n.id === id)

/** Newest list wins. On the same date a reviewed official list beats a personal import. */
export function findRow(b: RateBook, productId: string, variantId?: string | null, grade?: Grade | null): RateRow | null {
  const rank = (r: RateRow) => {
    const n = noticeOf(b, r.noticeId)!
    return `${n.issueDate}${n.origin === 'official' ? 1 : 0}`
  }
  const all = b.rates.filter((r) => r.productId === productId && (!variantId || r.variantId === variantId))
  const exact = all.filter((r) => r.grade === (grade ?? null) || r.grade === null)
  const pool = exact.length ? exact : grade == null ? all.filter((r) => r.grade === 'first') : []
  return [...pool].sort((x, y) => (rank(x) < rank(y) ? 1 : -1))[0] ?? null
}

export function reference(b: RateBook, productId: string | null, variantId?: string | null, grade?: Grade | null): RateSnapshot | null {
  if (!productId) return null
  const r = findRow(b, productId, variantId, grade)
  return r ? snapshot(r, noticeOf(b, r.noticeId)!) : null
}

export const hasGrades = (b: RateBook, productId: string, variantId: string): boolean =>
  b.rates.some((r) => r.productId === productId && r.variantId === variantId && r.grade === 'second')

/** The higher first-grade rate is the default, so a seller always gets the benefit of the doubt. */
export const defaultGrade = (b: RateBook, productId: string, variantId: string): Grade | null =>
  b.rates.some((r) => r.productId === productId && r.variantId === variantId && r.grade === 'first') ? 'first' : null

export const isBlank = (b: RateBook, productId: string, variantId?: string | null): BlankRow | undefined =>
  b.blanks.find((x) => x.productId === productId && (!variantId || x.variantId === variantId))

export const newestOfficial = (b: RateBook): Notice | undefined =>
  [...b.notices].filter((n) => n.origin !== 'user').sort((a, c) => (a.issueDate < c.issueDate ? 1 : -1))[0]

export { rateStatus, dayKey }
