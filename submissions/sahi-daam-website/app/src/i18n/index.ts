import { useCallback } from 'react'
import type { Bi, Lang } from '../core/money.ts'
import { getState, useLang } from '../store/app.ts'
import { DICT, type Key } from './dict.ts'

export type Vars = Record<string, string | number>
/** Values are wrapped so that numbers and names keep their own direction inside a sentence. */
export function translate(lang: Lang, key: Key, vars?: Vars): string {
  const s: string = DICT[key][lang === 'ur' ? 1 : 0]
  return vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? `⁨${vars[k]}⁩` : `{${k}}`)) : s
}
export const pick = (b: Bi, lang: Lang): string => b[lang === 'ur' ? 1 : 0]
export const now = (key: Key, vars?: Vars): string => translate(getState().prefs.lang, key, vars)

/** The list comma of the language in use. */
export const comma = (lang: Lang): string => (lang === 'ur' ? '، ' : ', ')

export type T = (key: Key, vars?: Vars) => string
export function useT(): { t: T; lang: Lang; p: (b: Bi) => string } {
  const lang = useLang()
  const t = useCallback<T>((key, vars) => translate(lang, key, vars), [lang])
  const p = useCallback((b: Bi) => pick(b, lang), [lang])
  return { t, lang, p }
}
export type { Key }
