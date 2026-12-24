// Four workspaces plus a stack of focused views. The browser's Back button always closes the top view first.
import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'

export type Workspace = 'home' | 'prices' | 'shops' | 'basket' | 'receipts'
export type LayerName = 'slip' | 'show' | 'source' | 'scan' | 'ask' | 'report' | 'observe' | 'pay' | 'why' | 'settings' | 'budget' | 'offline'
export type Layer = { name: LayerName; id?: string; mode?: string }
type Entry = { at: Workspace; layers: Layer[]; depth: number }

const PATHS: Record<Workspace, string> = { home: '/', prices: '/prices', shops: '/shops', basket: '/basket', receipts: '/receipts' }
const fromPath = (p: string): Workspace => (Object.keys(PATHS) as Workspace[]).find((k) => PATHS[k] === p.replace(/\/+$/, '')) ?? 'home'
export const pathOf = (w: Workspace) => PATHS[w]

const initial = (): Entry => {
  const s = history.state as Entry | null
  return s && 'layers' in s ? s : { at: fromPath(location.pathname), layers: [], depth: 0 }
}
let entry: Entry = typeof history === 'undefined' ? { at: 'home', layers: [], depth: 0 } : initial()
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
const ORDER: Record<Workspace, number> = { home: 0, prices: 1, shops: 2, basket: 3, receipts: 4 }
/** Pages slide the way the menu reads: onwards to a later one, back to an earlier one. The address changes at once either way. */
function show(from: Workspace, after?: () => void) {
  const draw = () => {
    flushSync(emit)
    after?.()
  }
  if (from === entry.at || !('startViewTransition' in document) || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    emit()
    return after?.()
  }
  const way = ORDER[entry.at] > ORDER[from] ? 1 : -1
  document.documentElement.style.setProperty('--go', String(document.documentElement.dir === 'rtl' ? -way : way))
  const page = document.documentElement
  page.classList.add('moving')
  const v = document.startViewTransition(draw)
  void v.finished.catch(() => {}).then(() => document.activeViewTransition || page.classList.remove('moving'))
  // A second tap simply skips the first movement.
  for (const p of [v.ready, v.finished, v.updateCallbackDone]) p.catch(() => {})
}

if (typeof history !== 'undefined') {
  history.replaceState(entry, '')
  addEventListener('popstate', (e) => {
    const from = entry.at
    entry = ((e as PopStateEvent).state as Entry | null) ?? { at: fromPath(location.pathname), layers: [], depth: 0 }
    show(from)
  })
}
const push = (next: Omit<Entry, 'depth'>, replace = false, after?: () => void) => {
  const from = entry.at
  entry = { ...next, depth: replace ? entry.depth : entry.depth + 1 }
  history[replace ? 'replaceState' : 'pushState'](entry, '', PATHS[entry.at])
  show(from, after)
}

export function go(at: Workspace, replace = false) {
  if (entry.at === at && !entry.layers.length) return
  push({ at, layers: [] }, replace, () => scrollTo({ top: 0, behavior: 'instant' }))
}
export function openLayer(layer: Layer, replace = false) {
  const layers = replace ? [...entry.layers.slice(0, -1), layer] : [...entry.layers, layer]
  push({ at: entry.at, layers }, replace)
}
/** Goes back when this app opened the view, so the history stays tidy. */
export function closeLayer() {
  if (!entry.layers.length) return
  if (entry.depth > 0) history.back()
  else push({ at: entry.at, layers: entry.layers.slice(0, -1) }, true)
}
export const closeAll = (at: Workspace = entry.at) => push({ at, layers: [] }, true)
export const useNav = (): Entry =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => entry,
    () => entry,
  )
export const currentNav = () => entry
