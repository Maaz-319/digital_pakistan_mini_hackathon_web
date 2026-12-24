// The fictional trip used by "Try a sample trip" and by the tests. Nothing here is a real price, shop or person.
import { snapshot } from '../core/compare.ts'
import { dayKey, monthKey, now } from '../core/dates.ts'
import { rateFor, type Bi } from '../core/money.ts'
import type { Line, Notice, Observation, PlanItem, Purchase, RateRow, Store, Trip } from '../core/types.ts'
import { itemName } from './catalog.ts'

const RS = 100
export const SAMPLE_BUDGET = 30_000 * RS
export const SAMPLE_SPENT = 29_300 * RS

/** A public landmark, used only so that the directions link opens somewhere real. It is no shop's address. */
export const MEETING_POINT = { lat: 31.59249, lng: 74.30955, name: ['Minar-e-Pakistan (public demo meeting point)', 'مینارِ پاکستان (نمونے کے لیے عوامی مقام)'] as Bi }
export const SAMPLE_ORIGIN = { lat: 31.5903, lng: 74.3124, label: 'sample' }

export const sampleNotice = (): Notice => ({
  id: 'sample-notice',
  origin: 'sample',
  title: ['Sample price list (fictional)', 'نمونہ نرخ نامہ (فرضی)'],
  authority: ['Made up for this demonstration', 'صرف نمونے کے لیے بنایا گیا'],
  district: 'lahore',
  pageUrl: '',
  sourceUrl: '',
  issueDate: dayKey(),
  cadence: 'daily',
  retrievedAt: dayKey(),
  verification: 'fictional',
})

const row = (productId: string, variantId: string, rupees: number, unit: 'kg' | 'l' | 'dozen', printed: string): RateRow => ({
  id: `sample:${variantId}`,
  noticeId: 'sample-notice',
  productId,
  variantId,
  grade: 'first',
  rate: rateFor(rupees * RS, unit),
  printed,
})
export const SAMPLE_RATES: RateRow[] = [
  row('tomato', 'tomato-1', 120, 'kg', 'ٹماٹر اول'),
  row('onion', 'onion', 90, 'kg', 'پیاز'),
  row('potato', 'potato-new', 50, 'kg', 'آلو'),
  row('apple', 'apple-kala-plain', 240, 'kg', 'سیب'),
  row('banana', 'banana-1', 150, 'dozen', 'کیلا اول'),
  row('milk', 'milk', 170, 'l', 'دودھ'),
]

const shop = (id: string, name: Bi, kind: Bi, lat: number, lng: number): Store => ({
  id,
  name,
  kind,
  area: ['Fictional shop', 'فرضی دکان'],
  lat,
  lng,
  origin: 'sample',
})
export const SAMPLE_STORES: Store[] = [
  shop('sample-gul', ['Gul Sabzi (sample)', 'گل سبزی (نمونہ)'], ['Fruit and vegetable shop', 'پھل اور سبزی کی دکان'], 31.59235, 74.31035),
  shop('sample-ravi', ['Ravi Fresh (sample)', 'راوی فریش (نمونہ)'], ['Supermarket', 'سپر مارکیٹ'], 31.5946, 74.307),
  shop('sample-noor', ['Noor Mart (sample)', 'نور مارٹ (نمونہ)'], ['Grocery shop', 'کریانہ دکان'], 31.5885, 74.3158),
]

export const SAMPLE_PLAN: PlanItem[] = [
  { productId: 'tomato', variantId: 'tomato-1', grade: 'first', qty: { kind: 'mass', base: 750 }, unit: 'g' },
  { productId: 'tea', variantId: 'tea-250', grade: null, qty: { kind: 'pack', base: 1 }, unit: 'pack' },
]

export function sampleObservations(): Observation[] {
  const at = now() - 3 * 3_600_000
  const o = (store: Store, productId: string, variantId: string, rupees: number, unit: 'kg' | 'pack' | 'l'): Observation => ({
    id: `sample-obs-${store.id}-${variantId}`,
    storeId: store.id,
    storeName: store.name,
    productId,
    variantId,
    grade: productId === 'tomato' || productId === 'milk' ? 'first' : null,
    rate: rateFor(rupees * RS, unit),
    how: 'displayed',
    at,
    stock: 'seen',
    origin: 'sample',
  })
  const [gul, ravi, noor] = SAMPLE_STORES as [Store, Store, Store]
  return [
    o(gul, 'tomato', 'tomato-1', 160, 'kg'),
    o(gul, 'tea', 'tea-250', 600, 'pack'),
    o(gul, 'milk', 'milk', 180, 'l'),
    o(ravi, 'tomato', 'tomato-1', 120, 'kg'),
    o(ravi, 'tea', 'tea-250', 600, 'pack'),
    o(noor, 'tea', 'tea-250', 620, 'pack'),
  ]
}

export function samplePurchases(): Purchase[] {
  const at = now() - 60_000 * 60 * 26
  const month = monthKey()
  const paid = (id: string, rupees: number, name: Bi): Purchase => ({
    id,
    tripId: id,
    at: monthKey(at) === month ? at : now() - 60_000,
    month,
    store: null,
    total: rupees * RS,
    history: true,
    lines: [
      {
        id: `${id}-1`,
        productId: null,
        variantId: null,
        grade: null,
        name,
        qty: { kind: 'pack', base: 1 },
        unit: 'pack',
        quote: { basis: 'whole', paisa: rupees * RS },
        reference: null,
        source: 'manual',
        addedAt: at,
      },
    ],
  })
  return [
    paid('sample-paid-1', 18_500, ['Monthly groceries (sample)', 'مہینے کا راشن (نمونہ)']),
    paid('sample-paid-2', 10_800, ['Weekly shopping (sample)', 'ہفتہ وار خریداری (نمونہ)']),
  ]
}

export function newTrip(plan: PlanItem[] = []): Trip {
  return {
    id: `trip-${crypto.randomUUID()}`,
    purchaseId: `purchase-${crypto.randomUUID()}`,
    status: 'planning',
    revision: 0,
    createdAt: now(),
    plan,
    store: null,
    origin: null,
    pendingArrival: false,
    lines: [],
    draft: null,
  }
}

/** The saved state just before checkout: tea at Rs 600 and 750 g of tomatoes at Rs 160 a kilo. */
export function sampleReadyTrip(): Trip {
  const notice = sampleNotice()
  const t = newTrip(SAMPLE_PLAN)
  const line = (l: Omit<Line, 'id' | 'addedAt'>): Line => ({ ...l, id: `line-${crypto.randomUUID()}`, addedAt: now() })
  return {
    ...t,
    status: 'in-store',
    store: SAMPLE_STORES[0]!,
    origin: { ...SAMPLE_ORIGIN },
    lines: [
      line({
        productId: 'tea',
        variantId: 'tea-250',
        grade: null,
        name: ['Subah Tea, 250 g', 'صبح چائے، 250 گرام'],
        qty: { kind: 'pack', base: 1 },
        unit: 'pack',
        quote: { basis: 'rate', rate: rateFor(600 * RS, 'pack') },
        mrp: 620 * RS,
        barcode: '2000001620601',
        dates: { mfg: '2026-11-10', end: '2028-11-09', endKind: 'expiry', confirmed: true },
        reference: null,
        source: 'package-scan',
      }),
      line({
        productId: 'tomato',
        variantId: 'tomato-1',
        grade: 'first',
        name: itemName('tomato', 'tomato-1'),
        qty: { kind: 'mass', base: 750 },
        unit: 'g',
        quote: { basis: 'rate', rate: rateFor(160 * RS, 'kg') },
        reference: snapshot(SAMPLE_RATES[0]!, notice),
        source: 'produce-scan',
      }),
    ],
  }
}
