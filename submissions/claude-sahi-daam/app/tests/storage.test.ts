import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { destroy, openRepo, type Repo } from '../src/store/db.ts'
import { samplePurchases, sampleReadyTrip } from '../src/data/sample.ts'
import { spentIn, totals } from '../src/core/compare.ts'
import { monthKey } from '../src/core/dates.ts'
import { rateFor } from '../src/core/money.ts'

let a: Repo
beforeEach(async () => { a?.close(); await destroy('sample'); a = await openRepo('sample') })
const ready = async () => {
  const t = sampleReadyTrip()
  t.lines[1]!.quote = { basis: 'rate', rate: rateFor(12000, 'kg') }
  for (const p of samplePurchases()) await a.put('purchases', p)
  await a.saveTrip(t)
  return t
}
const want = (t: ReturnType<typeof sampleReadyTrip>) => ({ revision: t.revision, total: totals(t.lines).subtotal })

describe('checkout', () => {
  it('writes one receipt and closes the basket together', async () => {
    const t = await ready()
    const first = await a.pay(t.id, want(t))
    const again = await a.pay(t.id, want(t))
    expect(first).toMatchObject({ ok: true, repeated: false, purchase: { total: 69000 } })
    expect(again).toMatchObject({ ok: true, repeated: true })
    const all = await a.all('purchases')
    expect(all.filter((p) => p.tripId === t.id)).toHaveLength(1)
    expect(spentIn(all, monthKey())).toBe(2999000)
    expect((await a.get('trips', t.id))!).toMatchObject({ status: 'paid', lines: [] })
  })
  it('survives two tabs confirming at once', async () => {
    const t = await ready()
    const b = await openRepo('sample')
    const r = await Promise.all([a.pay(t.id, want(t)), b.pay(t.id, want(t))])
    expect(r.filter((x) => x.ok && !x.repeated)).toHaveLength(1)
    expect((await a.all('purchases')).filter((p) => p.tripId === t.id)).toHaveLength(1)
    b.close()
  })
  it('stops when the basket changed in another tab', async () => {
    const t = await ready()
    await a.saveTrip({ ...t, revision: 1, lines: t.lines.slice(0, 1) })
    expect(await a.pay(t.id, want(t))).toEqual({ ok: false, error: 'changed' })
    expect(await a.all('purchases')).toHaveLength(2)
  })
  it('refuses an incomplete or empty basket', async () => {
    const t = await ready()
    t.lines[0]!.quote = null
    await a.saveTrip(t)
    expect(await a.pay(t.id, want(t))).toEqual({ ok: false, error: 'incomplete' })
    await a.saveTrip({ ...t, lines: [] })
    expect(await a.pay(t.id, { revision: 0, total: 0 })).toEqual({ ok: false, error: 'empty' })
  })
  it('never reopens a paid trip', async () => {
    const t = await ready()
    await a.pay(t.id, want(t))
    expect(await a.saveTrip(t)).toBe(false)
  })
})
describe('separation', () => {
  it('keeps sample and real data in different databases', async () => {
    await ready()
    const real = await openRepo('real')
    expect(await real.all('purchases')).toHaveLength(0)
    await real.put('settings', { key: 'x', value: 1 })
    await a.clear()
    expect(await a.all('purchases')).toHaveLength(0)
    expect((await real.get('settings', 'x'))?.value).toBe(1)
    real.close()
  })
  it('falls back to memory and says so', async () => {
    const keep = globalThis.indexedDB
    // @ts-expect-error storage switched off on purpose
    globalThis.indexedDB = undefined
    const m = await openRepo('real')
    globalThis.indexedDB = keep
    expect(m.persistent).toBe(false)
    const t = sampleReadyTrip()
    await m.saveTrip(t)
    expect(await m.pay(t.id, want(t))).toMatchObject({ ok: true })
  })
})
