import type { State } from '../domain/types'
import { seed } from '../domain/seed'

const KEY = 'mohalla_matters_v1'

export function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (s && s.v === 1 && Array.isArray(s.tickets)) return s as State
  } catch { /* storage blocked or corrupt: fall back to demo data */ }
  return seed()
}

export function save(s: State) {
  try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* keep working in memory */ }
}
