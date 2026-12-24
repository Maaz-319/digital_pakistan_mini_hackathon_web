// Local storage. Real and sample data live in separate databases, so a demonstration can never touch real history.
import { deleteDB, openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { monthKey, now } from '../core/dates.ts'
import { totals } from '../core/compare.ts'
import type { Feedback, Mode, Notice, Observation, Purchase, RateRow, Report, Store, Trip } from '../core/types.ts'

export type Setting = { key: string; value: unknown }
export type Photo = { id: string; type: string; bytes: ArrayBuffer; at: number }
export type Imported = { id: string; notice: Notice; rates: RateRow[] }

interface Schema extends DBSchema {
  settings: { key: string; value: Setting }
  trips: { key: string; value: Trip }
  purchases: { key: string; value: Purchase; indexes: { month: string } }
  observations: { key: string; value: Observation }
  reports: { key: string; value: Report }
  photos: { key: string; value: Photo }
  feedback: { key: string; value: Feedback }
  stores: { key: string; value: Store }
  imported: { key: string; value: Imported }
}
type Name = 'settings' | 'trips' | 'purchases' | 'observations' | 'reports' | 'photos' | 'feedback' | 'stores' | 'imported'
const NAMES: Name[] = ['settings', 'trips', 'purchases', 'observations', 'reports', 'photos', 'feedback', 'stores', 'imported']
const VERSION = 1

export type PayResult = { ok: true; purchase: Purchase; repeated: boolean } | { ok: false; error: 'empty' | 'incomplete' | 'changed' | 'storage' }

export interface Repo {
  readonly persistent: boolean
  all<N extends Name>(name: N): Promise<Schema[N]['value'][]>
  get<N extends Name>(name: N, key: string): Promise<Schema[N]['value'] | undefined>
  put<N extends Name>(name: N, value: Schema[N]['value']): Promise<void>
  remove(name: Name, key: string): Promise<void>
  /** Saves a trip unless another tab already finished it. */
  saveTrip(trip: Trip): Promise<boolean>
  /** One transaction: write the receipt and close the basket, or do neither. */
  pay(tripId: string, expected: { revision: number; total: number }): Promise<PayResult>
  replaceImported(items: Imported[]): Promise<void>
  clear(): Promise<void>
  close(): void
}

const receipt = (t: Trip): Purchase => {
  const at = now()
  return { id: t.purchaseId, tripId: t.id, at, month: monthKey(at), store: t.store, lines: t.lines, total: totals(t.lines).subtotal }
}
const check = (t: Trip | undefined, e: { revision: number; total: number }): PayResult | null => {
  if (!t || t.status === 'paid') return { ok: false, error: 'changed' }
  if (!t.lines.length) return { ok: false, error: 'empty' }
  const sum = totals(t.lines)
  if (!sum.complete) return { ok: false, error: 'incomplete' }
  if (t.revision !== e.revision || sum.subtotal !== e.total) return { ok: false, error: 'changed' }
  return null
}

class IdbRepo implements Repo {
  readonly persistent = true
  private db: IDBPDatabase<Schema>
  constructor(db: IDBPDatabase<Schema>) {
    this.db = db
  }
  all<N extends Name>(name: N) {
    return this.db.getAll(name)
  }
  get<N extends Name>(name: N, key: string) {
    return this.db.get(name, key)
  }
  async put<N extends Name>(name: N, value: Schema[N]['value']) {
    await this.db.put(name, value)
  }
  async remove(name: Name, key: string) {
    await this.db.delete(name, key)
  }
  async saveTrip(trip: Trip) {
    const tx = this.db.transaction('trips', 'readwrite')
    const old = await tx.store.get(trip.id)
    const allowed = old?.status !== 'paid'
    if (allowed) await tx.store.put(trip)
    await tx.done
    return allowed
  }
  async pay(tripId: string, expected: { revision: number; total: number }): Promise<PayResult> {
    try {
      const tx = this.db.transaction(['trips', 'purchases'], 'readwrite', { durability: 'strict' })
      const trips = tx.objectStore('trips')
      const purchases = tx.objectStore('purchases')
      const trip = await trips.get(tripId)
      const already = trip && (await purchases.get(trip.purchaseId))
      if (already) {
        await tx.done
        return { ok: true, purchase: already, repeated: true }
      }
      const problem = check(trip, expected)
      if (problem) {
        await tx.done
        return problem
      }
      const p = receipt(trip!)
      await Promise.all([purchases.add(p), trips.put({ ...trip!, status: 'paid', lines: [], draft: null, revision: trip!.revision + 1 }), tx.done])
      return { ok: true, purchase: p, repeated: false }
    } catch {
      return { ok: false, error: 'storage' }
    }
  }
  async replaceImported(items: Imported[]) {
    const tx = this.db.transaction('imported', 'readwrite')
    await tx.store.clear()
    for (const i of items) await tx.store.put(i)
    await tx.done
  }
  async clear() {
    const tx = this.db.transaction(NAMES, 'readwrite')
    await Promise.all([...NAMES.map((n) => tx.objectStore(n).clear()), tx.done])
  }
  close() {
    this.db.close()
  }
}

/** Used when the browser refuses storage. The app then says plainly that nothing will be kept. */
class MemoryRepo implements Repo {
  readonly persistent = false
  private data = new Map<Name, Map<string, unknown>>(NAMES.map((n) => [n, new Map()]))
  private at(name: Name) {
    return this.data.get(name)!
  }
  async all<N extends Name>(name: N) {
    return structuredClone([...this.at(name).values()]) as Schema[N]['value'][]
  }
  async get<N extends Name>(name: N, key: string) {
    return structuredClone(this.at(name).get(key)) as Schema[N]['value'] | undefined
  }
  async put<N extends Name>(name: N, value: Schema[N]['value']) {
    this.at(name).set(name === 'settings' ? (value as Setting).key : (value as { id: string }).id, structuredClone(value))
  }
  async remove(name: Name, key: string) {
    this.at(name).delete(key)
  }
  async saveTrip(trip: Trip) {
    if ((this.at('trips').get(trip.id) as Trip | undefined)?.status === 'paid') return false
    await this.put('trips', trip)
    return true
  }
  async pay(tripId: string, expected: { revision: number; total: number }): Promise<PayResult> {
    const trip = this.at('trips').get(tripId) as Trip | undefined
    const already = trip && (this.at('purchases').get(trip.purchaseId) as Purchase | undefined)
    if (already) return { ok: true, purchase: already, repeated: true }
    const problem = check(trip, expected)
    if (problem) return problem
    const p = receipt(trip!)
    this.at('purchases').set(p.id, p)
    this.at('trips').set(tripId, { ...trip!, status: 'paid', lines: [], draft: null, revision: trip!.revision + 1 })
    return { ok: true, purchase: p, repeated: false }
  }
  async replaceImported(items: Imported[]) {
    this.data.set('imported', new Map(items.map((i) => [i.id, i])))
  }
  async clear() {
    for (const n of NAMES) this.at(n).clear()
  }
  close() {}
}

export const dbName = (mode: Mode): string => (mode === 'sample' ? 'sahi-daam-sample' : 'sahi-daam')

export async function openRepo(mode: Mode): Promise<Repo> {
  try {
    if (typeof indexedDB === 'undefined') return new MemoryRepo()
    const opening = openDB<Schema>(dbName(mode), VERSION, {
      upgrade(db) {
        for (const n of NAMES) {
          if (db.objectStoreNames.contains(n)) continue
          const store = db.createObjectStore(n, { keyPath: n === 'settings' ? 'key' : 'id' })
          if (n === 'purchases') (store as unknown as { createIndex(a: string, b: string): void }).createIndex('month', 'month')
        }
      },
      blocking(_c, _b, event) {
        ;(event.target as IDBDatabase).close()
      },
    })
    const timeout = new Promise<never>((_, no) => setTimeout(() => no(new Error('storage timeout')), 5000))
    const repo = new IdbRepo(await Promise.race([opening, timeout]))
    // A write test: some private modes open a database and then refuse to write to it.
    await repo.put('settings', { key: 'opened', value: now() })
    return repo
  } catch {
    return new MemoryRepo()
  }
}

export const destroy = (mode: Mode): Promise<void> => deleteDB(dbName(mode))
