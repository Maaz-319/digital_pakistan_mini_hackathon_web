// The single source of state. Screens, speech, suggestions, reports and receipts all read from here.
import { useSyncExternalStore } from 'react'
import { applyChange, isStale, type Change, type Preview } from '../core/change.ts'
import { budgetView, snapshot, spentIn, totals, type BudgetView, type Totals } from '../core/compare.ts'
import { dayKey, monthKey, now, setClock } from '../core/dates.ts'
import { editable, editablePaisa, PRICE_UNIT, rateFor, type Lang, type Quantity } from '../core/money.ts'
import type { Draft, Feedback, Grade, Line, Mode, Observation, PlanItem, Purchase, Report, Store, Trip } from '../core/types.ts'
import { itemName, product } from '../data/catalog.ts'
import { bookFor, defaultGrade, findRow, noticeOf, reference, type RateBook } from '../data/rates.ts'
import { newTrip, SAMPLE_BUDGET, SAMPLE_ORIGIN, SAMPLE_PLAN, SAMPLE_STORES, sampleObservations, samplePurchases, sampleReadyTrip } from '../data/sample.ts'
import { openRepo, type Imported, type PayResult, type Repo } from './db.ts'

export type Prefs = {
  lang: Lang
  langChosen: boolean
  voice: boolean
  /** Agreement to send a photo or question to the live AI provider. */
  cloud: boolean | null
  seenTribute: boolean
  /** Our lists cover Lahore only. Anywhere else a listed rate is never applied. */
  district: 'lahore' | 'other'
  /** Auto follows the system's transparency setting. */
  glass: 'auto' | 'on' | 'off'
  /** Which look these preferences were saved under. */
  look?: number
}
export type State = {
  ready: boolean
  mode: Mode
  persistent: boolean
  saveFailed: boolean
  prefs: Prefs
  budgets: Record<string, number>
  trip: Trip
  purchases: Purchase[]
  observations: Observation[]
  reports: Report[]
  stores: Store[]
  imported: Imported[]
  book: RateBook
  undo: { line: Line; index: number; plan: PlanItem[] } | null
  online: boolean
}

const PREFS = 'sahi-daam:prefs'
const MODE = 'sahi-daam:mode'
const CLOCK = 'sahi-daam:clock'
const read = <T>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key)
    return v ? { ...fallback, ...JSON.parse(v) } : fallback
  } catch {
    return fallback
  }
}
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* Preferences then last for this session only. */
  }
}
const defaults: Prefs = { lang: 'en', langChosen: false, voice: false, cloud: null, seenTribute: false, district: 'lahore', glass: 'on', look: 2 }

/** The glass look became the standard one. Anybody who had only ever seen the automatic setting gets it once, and can still switch it off. */
function savedPrefs(): Prefs {
  if (typeof localStorage === 'undefined') return defaults
  const p = read<Prefs>(PREFS, { ...defaults, look: 1 })
  return p.look === 2 ? p : { ...p, glass: 'on', look: 2 }
}

let state: State = {
  ready: false,
  mode: 'real',
  persistent: true,
  saveFailed: false,
  prefs: savedPrefs(),
  budgets: {},
  trip: newTrip(),
  purchases: [],
  observations: [],
  reports: [],
  stores: [],
  imported: [],
  book: bookFor('real'),
  undo: null,
  online: typeof navigator === 'undefined' || navigator.onLine !== false,
}
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  for (const l of listeners) l()
}
export const getState = (): State => state
export const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
export function useApp<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state), () => select(state))
}
export const useLang = (): Lang => useApp((s) => s.prefs.lang)

// ---------- storage ----------
let repo: Repo
const channel = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('sahi-daam')
const tell = () => channel?.postMessage({ mode: state.mode })
const attempt = async (work: () => Promise<unknown>) => {
  try {
    await work()
    if (state.saveFailed) set({ saveFailed: false })
    tell()
  } catch {
    set({ saveFailed: true })
  }
}
if (channel) channel.onmessage = (e: MessageEvent<{ mode: Mode }>) => void (state.ready && e.data.mode === state.mode && reload())

/** Everything one set of records holds, ready to be shown in a single step. */
async function contents(r: Repo, mode: Mode) {
  const [trips, purchases, observations, reports, stores, imported, budgets, active] = await Promise.all([
    r.all('trips'),
    r.all('purchases'),
    r.all('observations'),
    r.all('reports'),
    r.all('stores'),
    r.all('imported'),
    r.get('settings', 'budgets'),
    r.get('settings', 'trip'),
  ])
  let trip = trips.find((t) => t.id === active?.value) ?? trips.filter((t) => t.status !== 'paid').sort((a, b) => b.createdAt - a.createdAt)[0]
  if (!trip) {
    trip = newTrip()
    await r.saveTrip(trip)
  }
  return {
    trip,
    purchases: purchases.sort((a, b) => b.at - a.at),
    observations: observations.sort((a, b) => b.at - a.at),
    reports: reports.sort((a, b) => b.updatedAt - a.updatedAt),
    stores,
    imported,
    budgets: (budgets?.value as Record<string, number> | undefined) ?? {},
    book: bookFor(mode, imported),
  }
}
async function reload() {
  const from = repo
  const data = await contents(from, state.mode)
  // The shopper may have moved between the sample and their own records while this was being read.
  if (from === repo) set(data)
}

// The sample and the real records each keep their own connection for as long as the page is open.
const repos = new Map<Mode, Promise<Repo>>()
const repoFor = (mode: Mode): Promise<Repo> => {
  let r = repos.get(mode)
  if (!r) repos.set(mode, (r = openRepo(mode)))
  return r
}
let asked = 0
/** Loads the other records first, then swaps in one step, so nothing can be saved to the wrong side. */
async function open(mode: Mode, prepare?: (r: Repo) => Promise<void>) {
  const mine = ++asked
  const next = await repoFor(mode)
  if (prepare) await prepare(next)
  else if (mode === 'sample' && !(await next.all('purchases')).length) await seedSample(next, false)
  const data = await contents(next, mode)
  if (mine !== asked) return
  repo = next
  set({ mode, persistent: next.persistent, undo: null, ...data })
  write(MODE, JSON.stringify({ mode }))
}

export async function start() {
  setClock(read<{ iso: string | null }>(CLOCK, { iso: null }).iso)
  await open(read<{ mode: Mode }>(MODE, { mode: 'real' }).mode)
  set({ ready: true })
  addEventListener('online', () => void reach())
  addEventListener('offline', () => set({ online: false }))
  addEventListener('visibilitychange', () => document.visibilityState === 'visible' && void reach())
  // Only while offline, and only while the page is being looked at.
  setInterval(() => !state.online && document.visibilityState === 'visible' && void reach(), 15_000)
  void reach()
}
/** Phones often report "online" on Wi-Fi with no internet, so this asks our own server instead. */
async function reach() {
  let online = navigator.onLine
  try {
    await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(8000) })
    online = true
  } catch (e) {
    // A slow answer is not the same as no connection.
    if ((e as Error).name !== 'TimeoutError') online = false
  }
  if (online !== state.online) set({ online })
}

// ---------- preferences ----------
export function setPrefs(p: Partial<Prefs>) {
  const prefs = { ...state.prefs, ...p }
  write(PREFS, JSON.stringify(prefs))
  set({ prefs })
}

export function setBudget(paisa: number | null) {
  const budgets = { ...state.budgets }
  if (paisa === null) delete budgets[monthKey()]
  else budgets[monthKey()] = paisa
  set({ budgets })
  void attempt(() => repo.put('settings', { key: 'budgets', value: budgets }))
}
/** This month's budget. A new month starts from the last one that was set, until it is changed. */
export function budgetNow(s: State): number | null {
  const m = monthKey()
  if (m in s.budgets) return s.budgets[m]!
  const earlier = Object.keys(s.budgets).filter((k) => k < m).sort().at(-1)
  return earlier ? s.budgets[earlier]! : null
}
let last: { s: State; m: string; v: { totals: Totals; budget: BudgetView } } | null = null
export function money(s: State): { totals: Totals; budget: BudgetView } {
  const m = monthKey()
  if (last && last.m === m && last.s.trip === s.trip && last.s.purchases === s.purchases && last.s.budgets === s.budgets && last.s.prefs.district === s.prefs.district) return last.v
  const t = totals(s.trip.lines, s.prefs.district)
  const v = { totals: t, budget: budgetView(budgetNow(s), spentIn(s.purchases, m), t.subtotal) }
  last = { s, m, v }
  return v
}

// ---------- trip ----------
function saveTrip(change: (t: Trip) => Trip, bump = true) {
  const next = change(state.trip)
  if (next === state.trip) return
  const trip = bump ? { ...next, revision: state.trip.revision + 1 } : next
  set({ trip })
  void attempt(async () => {
    if (!(await repo.saveTrip(trip))) await reload()
  })
}
export const setPlan = (plan: PlanItem[]) => saveTrip((t) => ({ ...t, plan }))
export function togglePlan(item: PlanItem) {
  const same = (p: PlanItem) => p.productId === item.productId && p.variantId === item.variantId
  setPlan(state.trip.plan.some(same) ? state.trip.plan.filter((p) => !same(p)) : [...state.trip.plan, item])
}
export const setOrigin = (origin: Trip['origin']) => saveTrip((t) => ({ ...t, origin }), false)
export const chooseStore = (store: Store | null) => saveTrip((t) => ({ ...t, store }))
/** Saved before the map opens, so the trip is waiting when the shopper returns. */
export const leaveForStore = (store: Store) => saveTrip((t) => ({ ...t, store, status: 'directions-opened', pendingArrival: true }))
export const answerArrival = (here: boolean) =>
  saveTrip((t) => ({ ...t, pendingArrival: false, status: here ? 'in-store' : t.status === 'directions-opened' ? 'directions-opened' : t.status }))
export const arrive = () => saveTrip((t) => ({ ...t, status: 'in-store', pendingArrival: false }))
export const setStatus = (status: Trip['status']) => saveTrip((t) => (t.status === status ? t : { ...t, status }), false)

export const setDraft = (draft: Draft | null) => saveTrip((t) => ({ ...t, draft }), false)

export function draftFor(productId: string | null, over: Partial<Draft> = {}): Draft {
  const p = product(productId)
  const variantId = over.variantId ?? p?.variants[0]?.id ?? null
  const kind = p?.kind ?? 'mass'
  const unit = p?.unit ?? 'g'
  const first = p ? (p.common.includes(750) ? 750 : p.common[0]!) : 1000
  return {
    productId,
    variantId,
    grade: p && variantId ? defaultGrade(state.book, p.id, variantId) : null,
    customName: '',
    kind,
    unit,
    qtyText: editable(first, unit),
    quoteText: '',
    basis: 'rate',
    source: 'manual',
    ...over,
  }
}
export function draftFromLine(l: Line): Draft {
  return {
    productId: l.productId,
    variantId: l.variantId,
    grade: l.grade,
    customName: l.productId ? '' : l.name[0],
    kind: l.qty.kind,
    unit: l.unit,
    qtyText: editable(l.qty.base, l.unit),
    quoteText: l.quote ? editablePaisa(l.quote.basis === 'whole' ? l.quote.paisa : l.quote.rate.paisa) : '',
    basis: l.quote?.basis ?? 'rate',
    lineId: l.id,
    source: l.source,
    thumb: l.thumb,
    mrp: l.mrp,
    barcode: l.barcode,
    dates: l.dates,
  }
}

export const defaultGradeFor = (productId: string, variantId: string): Grade | null => defaultGrade(state.book, productId, variantId)
export const newLine = (l: Omit<Line, 'id' | 'addedAt'>): Line => ({ ...l, id: `line-${crypto.randomUUID()}`, addedAt: now() })
export const refFor = (productId: string | null, variantId: string | null, grade: Grade | null) => reference(state.book, productId, variantId, grade)

export function putLine(line: Line) {
  saveTrip((t) => {
    const at = t.lines.findIndex((l) => l.id === line.id)
    const lines = at < 0 ? [...t.lines, line] : t.lines.map((l) => (l.id === line.id ? line : l))
    return { ...t, lines, draft: null, status: t.status === 'planning' ? 'in-store' : t.status }
  })
}
/** Adds an item to the ones shops are compared for, or brings its amount up to date. */
export const wantItem = (item: PlanItem) => saveTrip((t) => ({ ...t, plan: [...t.plan.filter((p) => p.productId !== item.productId), item] }))
/** The plus on Prices. The shop's price is not known yet, so none is made up: the basket shows the listed one until it is typed. */
export function addToBasket(item: PlanItem) {
  const line = newLine({ ...item, name: itemName(item.productId, item.variantId), quote: null, reference: refFor(item.productId, item.variantId, item.grade), source: 'plan' })
  saveTrip((t) => ({ ...t, lines: [...t.lines, line], plan: t.plan.some((p) => p.productId === item.productId) ? t.plan : [...t.plan, item] }))
}
export function removeLine(id: string) {
  const index = state.trip.lines.findIndex((l) => l.id === id)
  if (index < 0) return
  const line = state.trip.lines[index]!
  // Taken out of the basket means no longer wanted, so it also leaves the list used to compare shops.
  const last = !state.trip.lines.some((l) => l.id !== id && l.productId === line.productId)
  const plan = last ? state.trip.plan.filter((p) => p.productId === line.productId) : []
  saveTrip((t) => ({ ...t, lines: t.lines.filter((l) => l.id !== id), plan: t.plan.filter((p) => !plan.includes(p)) }))
  set({ undo: { line, index, plan } })
}
export function undoRemove() {
  const u = state.undo
  if (!u) return
  saveTrip((t) => ({ ...t, lines: [...t.lines.slice(0, u.index), u.line, ...t.lines.slice(u.index)], plan: [...t.plan, ...u.plan] }))
  set({ undo: null })
}
export const clearUndo = () => state.undo && set({ undo: null })

/** Applies a previewed change only if the basket is still the one it was worked out for. */
export function accept(p: Preview): boolean {
  if (isStale(state.trip, p)) return false
  saveTrip((t) => ({ ...t, lines: applyChange(t.lines, p.change) }))
  return true
}
export const changeLine = (c: Change) => saveTrip((t) => ({ ...t, lines: applyChange(t.lines, c) }))

export function lineFrom(item: PlanItem, o: Observation): Line {
  return newLine({
    productId: item.productId,
    variantId: item.variantId,
    grade: item.grade,
    name: itemName(item.productId, item.variantId),
    qty: item.qty,
    unit: item.unit,
    quote: { basis: 'rate', rate: o.rate },
    reference: refFor(item.productId, item.variantId, item.grade),
    source: 'suggestion',
  })
}

// ---------- checkout ----------
export async function confirmPaid(expected: { tripId: string; revision: number; total: number }): Promise<PayResult> {
  const at = repo
  const r = await at.pay(expected.tripId, expected)
  if (r.ok) {
    const trip = newTrip()
    try {
      await at.saveTrip(trip)
      await at.put('settings', { key: 'trip', value: trip.id })
    } catch {
      /* The receipt is already safe. A fresh trip is made again on the next visit. */
    }
    tell()
  }
  await reload()
  return r
}
export async function startTrip() {
  const at = repo
  const trip = newTrip()
  set({ trip, undo: null })
  await attempt(async () => {
    await at.saveTrip(trip)
    await at.put('settings', { key: 'trip', value: trip.id })
  })
}
export const abandonTrip = async () => {
  const id = state.trip.id
  await attempt(() => repo.remove('trips', id))
  await startTrip()
}
export async function saveFeedback(f: Omit<Feedback, 'id' | 'at'>): Promise<boolean> {
  try {
    await repo.put('feedback', { ...f, id: `feedback-${f.purchaseId}`, at: now() })
    return true
  } catch {
    return false
  }
}

// ---------- observations, reports, photos ----------
export const allStores = (s: State): Store[] => (s.mode === 'sample' ? [...SAMPLE_STORES, ...s.stores] : s.stores)
export function addStore(store: Store) {
  if (!state.stores.some((x) => x.id === store.id)) set({ stores: [...state.stores, store] })
  void attempt(() => repo.put('stores', store))
}
export async function addObservation(o: Omit<Observation, 'id' | 'at' | 'origin'>): Promise<boolean> {
  const full: Observation = { ...o, id: `seen-${crypto.randomUUID()}`, at: now(), origin: 'user' }
  try {
    await repo.put('observations', full)
    set({ observations: [full, ...state.observations] })
    tell()
    return true
  } catch {
    set({ saveFailed: true })
    return false
  }
}
export async function saveReport(r: Report): Promise<boolean> {
  const next = { ...r, updatedAt: now() }
  try {
    await repo.put('reports', next)
    set({ reports: [next, ...state.reports.filter((x) => x.id !== r.id)] })
    tell()
    return true
  } catch {
    set({ saveFailed: true })
    return false
  }
}
export async function deleteReport(id: string) {
  const r = state.reports.find((x) => x.id === id)
  set({ reports: state.reports.filter((x) => x.id !== id) })
  const at = repo
  await attempt(async () => {
    await at.remove('reports', id)
    for (const p of r?.photoIds ?? []) await at.remove('photos', p)
  })
}
export async function savePhoto(blob: Blob): Promise<string | null> {
  const id = `photo-${crypto.randomUUID()}`
  try {
    // Raw bytes, because Safari can refuse to keep image files as they are.
    await repo.put('photos', { id, type: blob.type, bytes: await blob.arrayBuffer(), at: now() })
    return id
  } catch {
    set({ saveFailed: true })
    return null
  }
}
export const loadPhoto = async (id: string): Promise<Blob | null> => {
  const p = await repo.get('photos', id).catch(() => undefined)
  return p ? new Blob([p.bytes], { type: p.type }) : null
}
export const removePhoto = (id: string) => attempt(() => repo.remove('photos', id))

export async function applyImported(items: Imported[]): Promise<boolean> {
  try {
    await repo.replaceImported(items)
    set({ imported: items, book: bookFor(state.mode, items) })
    tell()
    return true
  } catch {
    return false
  }
}

// ---------- sample trip and clearing ----------
async function seedSample(r: Repo, ready: boolean) {
  await r.clear()
  const trip = ready ? sampleReadyTrip() : { ...newTrip(SAMPLE_PLAN), origin: { ...SAMPLE_ORIGIN } }
  await Promise.all([
    ...samplePurchases().map((p) => r.put('purchases', p)),
    ...sampleObservations().map((o) => r.put('observations', o)),
    r.saveTrip(trip),
    r.put('settings', { key: 'trip', value: trip.id }),
    r.put('settings', { key: 'budgets', value: { [monthKey()]: SAMPLE_BUDGET } }),
  ])
}
export async function startSample(ready = false) {
  await open('sample', (r) => seedSample(r, ready))
  tell()
}
export const leaveSample = () => open('real')
export async function clearEverything() {
  for (const mode of ['sample', 'real'] as const) await (await repoFor(mode)).clear()
  try {
    localStorage.removeItem(PREFS)
  } catch {
    /* nothing stored */
  }
  set({ prefs: { ...defaults, lang: state.prefs.lang, langChosen: true } })
  await open('real')
  tell()
}

// ---------- small helpers used by several screens ----------
export const quantityOf = (d: Draft, base: number): Quantity => ({ kind: d.kind, base })
export const priceUnitFor = (d: Pick<Draft, 'kind' | 'productId'>) => (d.kind === 'count' ? (product(d.productId)?.unit ?? 'dozen') : PRICE_UNIT[d.kind])
export const rowFor = (productId: string, variantId?: string | null) => {
  const r = findRow(state.book, productId, variantId)
  return r ? { row: r, notice: noticeOf(state.book, r.noticeId)!, snap: snapshot(r, noticeOf(state.book, r.noticeId)!, dayKey()) } : null
}
export { rateFor }
