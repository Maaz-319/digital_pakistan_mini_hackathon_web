import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react'
import type { Action, State } from '../domain/types'
import { now, reducer } from '../domain/machine'
import { seed } from '../domain/seed'
import { load, save } from './storage'

const Ctx = createContext<{ state: State; dispatch: Dispatch<Action>; now: number } | null>(null)

const root = (s: State, a: Action): State => (a.type === 'RESET' ? { ...seed(), lang: s.lang } : reducer(s, a))

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(root, undefined, () => reducer(load(), { type: 'TICK' }))

  useEffect(() => save(state), [state])
  useEffect(() => {
    document.documentElement.lang = state.lang
    document.documentElement.dir = state.lang === 'ur' ? 'rtl' : 'ltr'
  }, [state.lang])
  useEffect(() => {
    const id = setInterval(() => dispatch({ type: 'TICK' }), 30000)
    return () => clearInterval(id)
  }, [])

  return <Ctx.Provider value={{ state, dispatch, now: now(state) }}>{children}</Ctx.Provider>
}

export function useStore() {
  const v = useContext(Ctx)
  if (!v) throw new Error('StoreProvider missing')
  return v
}
