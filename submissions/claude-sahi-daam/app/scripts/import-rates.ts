// Replaces the reviewed official snapshot. Usage: npm run import:rates -- data/lahore-rates.csv --reviewed
// Use --reviewed only after checking every row against the notice image.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { readRates } from '../src/core/rates-import.ts'
import type { Pack, PackedRow } from '../src/data/official.ts'
import { UNITS, type Unit } from '../src/core/money.ts'

const [file, flag] = process.argv.slice(2)
const OUT = 'src/data/official.json'
if (!file || !existsSync(file)) {
  console.error('Give a CSV or JSON file, for example: npm run import:rates -- data/lahore-rates.csv --reviewed')
  process.exit(1)
}
const r = readRates(readFileSync(file, 'utf8'), { reviewed: true })
if (!r.ok) {
  console.error(`Nothing was changed.\n- ${r.errors.join('\n- ')}`)
  process.exit(1)
}
const old = JSON.parse(readFileSync(OUT, 'utf8')) as Pack[]
const packs: Pack[] = r.lists.map(({ notice, rates }) => {
  const rows = new Map<string, PackedRow>()
  for (const x of rates) {
    const unit = (Object.keys(UNITS) as Unit[]).find((u) => UNITS[u].kind === x.rate.kind && UNITS[u].factor === x.rate.per)!
    const row = rows.get(x.variantId) ?? { product: x.productId, variant: x.variantId, printed: x.printed, unit, first: null }
    if (x.grade === 'first') row.first = x.rate.paisa
    else if (x.grade === 'second') row.second = x.rate.paisa
    else row.single = x.rate.paisa
    rows.set(x.variantId, row)
  }
  const before = old.find((p) => p.notice.id === notice.id)
  // Rows printed without a price are not in a CSV, so they are carried over for the same notice.
  for (const b of before?.rows ?? []) if (b.first == null && b.second == null && b.single == null) rows.set(b.variant, b)
  return { notice: before?.notice.copy ? { ...notice, copy: before.notice.copy } : notice, rows: [...rows.values()] }
})
console.log(`${file} is valid: ${r.count} rates in ${packs.length} lists.`)
for (const p of packs) console.log(`  ${p.notice.issueDate}  ${p.notice.title[0]}  (${p.rows.length} items)`)
if (flag !== '--reviewed') {
  console.log('\nThis was only a check. To replace the snapshot, compare every row with the notice, then add --reviewed.')
  process.exit(0)
}
// Written beside the old file and swapped in one step, so a crash can never leave half a list.
writeFileSync(`${OUT}.new`, JSON.stringify(packs, null, 1) + '\n')
renameSync(`${OUT}.new`, OUT)
console.log('\nThe snapshot was replaced. Run npm run build to use it.')
