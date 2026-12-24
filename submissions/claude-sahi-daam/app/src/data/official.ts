// Reviewed official snapshot for Lahore. Every row was transcribed from the notice image and checked against an enlarged copy.
// Refresh it with: npm run import:rates -- <file.csv> (see docs/IMPORTING.md).
import raw from './official.json' with { type: 'json' }
import { rateFor, type Unit } from '../core/money.ts'
import type { BlankRow, Grade, Notice, RateRow } from '../core/types.ts'

export type PackedRow = {
  product: string
  variant: string
  printed: string
  unit: Unit
  first: number | null
  second?: number | null
  single?: number | null
}
export type Pack = { notice: Notice; rows: PackedRow[] }

export function unpack(p: Pack): { notice: Notice; rates: RateRow[]; blanks: BlankRow[] } {
  const rates: RateRow[] = []
  const blanks: BlankRow[] = []
  for (const r of p.rows) {
    const add = (grade: Grade | null, paisa: number | null | undefined) => {
      if (paisa == null) return
      rates.push({
        id: `${p.notice.id}:${r.variant}:${grade ?? 'one'}`,
        noticeId: p.notice.id,
        productId: r.product,
        variantId: r.variant,
        grade,
        rate: rateFor(paisa, r.unit),
        printed: r.printed,
      })
    }
    add('first', r.first)
    add('second', r.second)
    add(null, r.single)
    if (r.first == null && r.second == null && r.single == null) {
      blanks.push({ noticeId: p.notice.id, productId: r.product, variantId: r.variant, printed: r.printed })
    }
  }
  return { notice: p.notice, rates, blanks }
}

export const OFFICIAL = raw as unknown as Pack[]
