import type { Bi, Quantity, Quote, Rate, Unit, UnitKind } from './money.ts'

export type Mode = 'real' | 'sample'
export type Category = 'grocery' | 'vegetable' | 'fruit'
export type Grade = 'first' | 'second'

export type Variant = { id: string; name: Bi; plain?: boolean }
export type Product = {
  id: string
  cat: Category
  name: Bi
  aliases: string[]
  kind: UnitKind
  unit: Unit
  /** Common quantities in base units. */
  common: number[]
  variants: Variant[]
}

export type Notice = {
  id: string
  origin: 'official' | 'user' | 'sample'
  title: Bi
  authority: Bi
  district: string
  /** The page that lists the notice. */
  pageUrl: string
  /** The notice itself. */
  sourceUrl: string
  /** A copy bundled for offline reading, if any. */
  copy?: string
  issueDate: string
  effectiveTo?: string
  /** A daily list is only current on its own date. */
  cadence: 'daily' | 'until-revised'
  retrievedAt: string
  verification: 'row-checked' | 'unverified' | 'fictional'
}

export type RateRow = {
  id: string
  noticeId: string
  productId: string
  variantId: string
  grade: Grade | null
  rate: Rate
  /** The item name exactly as printed on the notice. */
  printed: string
}

/** A row that is printed on the notice without a price. */
export type BlankRow = { noticeId: string; productId: string; variantId: string; printed: string }

export type RateStatus = 'current' | 'dated' | 'sample' | 'user'

/** Frozen copy of the reference used in a comparison, so later updates cannot change history. */
export type RateSnapshot = {
  rateId: string
  noticeId: string
  rate: Rate
  grade: Grade | null
  variantId: string
  district: string
  issueDate: string
  status: RateStatus
  title: Bi
  sourceUrl: string
}

export type Store = {
  id: string
  name: Bi
  kind: Bi
  area: Bi
  /** Both are null for a shop the shopper typed in, because nobody has told us where it is. */
  lat: number | null
  lng: number | null
  origin: 'osm' | 'user' | 'sample'
  /** What to look for on Google Maps. Missing when the name alone could mean several branches. */
  find?: string
  /** Only the neighbourhood is known, not the exact spot. */
  about?: boolean
  sourceUrl?: string
}

export type Observation = {
  id: string
  storeId: string
  storeName: Bi
  productId: string
  variantId: string
  grade: Grade | null
  rate: Rate
  how: 'displayed' | 'quoted' | 'paid'
  at: number
  stock: 'seen' | 'unknown' | 'out'
  origin: 'user' | 'sample'
  photoId?: string
}

export type DateKind = 'expiry' | 'best-before' | 'unknown'
export type LabelDates = {
  mfg?: string | null
  end?: string | null
  endKind?: DateKind
  confirmed: boolean
}

export type Line = {
  id: string
  productId: string | null
  variantId: string | null
  grade: Grade | null
  name: Bi
  qty: Quantity
  unit: Unit
  quote: Quote | null
  mrp?: number | null
  barcode?: string | null
  dates?: LabelDates | null
  reference: RateSnapshot | null
  source: 'manual' | 'produce-scan' | 'package-scan' | 'assistant' | 'suggestion' | 'plan'
  thumb?: string
  addedAt: number
}

export type PlanItem = { productId: string; variantId: string; grade: Grade | null; qty: Quantity; unit: Unit }

export type TripStatus = 'planning' | 'directions-opened' | 'in-store' | 'reviewing-payment' | 'paid'

export type Draft = {
  productId: string | null
  variantId: string | null
  grade: Grade | null
  customName: string
  kind: UnitKind
  qtyText: string
  unit: Unit
  quoteText: string
  basis: 'rate' | 'whole'
  /** Set when editing a line already in the basket. */
  lineId?: string
  source: Line['source']
  thumb?: string
  mrp?: number | null
  barcode?: string | null
  dates?: LabelDates | null
}

export type Trip = {
  id: string
  /** Created with the trip, so confirming twice can only ever write one receipt. */
  purchaseId: string
  status: TripStatus
  revision: number
  createdAt: number
  plan: PlanItem[]
  store: Store | null
  origin: { lat: number; lng: number; label: string } | null
  pendingArrival: boolean
  lines: Line[]
  draft: Draft | null
}

export type Purchase = {
  id: string
  tripId: string
  at: number
  month: string
  store: Store | null
  lines: Line[]
  total: number
  history?: boolean
}

export type ReportKind = 'price' | 'no-price' | 'hoarding'
export type Report = {
  id: string
  kind: ReportKind
  createdAt: number
  updatedAt: number
  status: 'draft' | 'saved' | 'corrected'
  storeName: string
  place: string
  /** Urdu shop details, kept until the shopper types her own. */
  storeUr?: string
  placeUr?: string
  district: string
  itemName: Bi
  grade: Grade | null
  qty: Quantity | null
  quote: Quote | null
  how: 'displayed' | 'quoted' | 'paid'
  reference: RateSnapshot | null
  observedAt: number
  comments: string
  text: { en: string; ur: string }
  textOrigin: 'template' | 'live-ai' | 'edited'
  photoIds: string[]
  sample: boolean
}

export type Feedback = { id: string; at: number; purchaseId: string; helped: 'yes' | 'no'; comment: string }
