// Spoken help. Urdu is never read aloud with an English voice.
import { useSyncExternalStore } from 'react'
import type { Lang } from '../core/money.ts'
import { getState } from '../store/app.ts'

type Voice = { speaking: boolean; en: boolean; ur: boolean; loaded: boolean; last: { text: string; lang: Lang } | null; missing: Lang | null }
let state: Voice = { speaking: false, en: false, ur: false, loaded: false, last: null, missing: null }
const listeners = new Set<() => void>()
const set = (p: Partial<Voice>) => {
  state = { ...state, ...p }
  listeners.forEach((l) => l())
}
const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis

function find(lang: Lang): SpeechSynthesisVoice | null {
  const all = synth?.getVoices() ?? []
  if (lang === 'ur') return all.find((v) => /^ur[-_]PK/i.test(v.lang)) ?? all.find((v) => /^ur/i.test(v.lang)) ?? null
  return all.find((v) => /^en[-_](PK|IN|GB)/i.test(v.lang)) ?? all.find((v) => /^en/i.test(v.lang)) ?? null
}
const look = () => set({ en: !!find('en'), ur: !!find('ur'), loaded: (synth?.getVoices().length ?? 0) > 0 })
if (synth) {
  look()
  synth.addEventListener?.('voiceschanged', look)
  setTimeout(look, 1500)
}

export function stop() {
  synth?.cancel()
  if (state.speaking) set({ speaking: false })
}
let saying: SpeechSynthesisUtterance | null = null
/** Returns false when this device cannot speak the language. */
export function speak(text: string, lang: Lang = getState().prefs.lang): boolean {
  const clean = text.replace(/[\u2066-\u2069\u200e\u200f]/g, '').replace(/−/g, lang === 'ur' ? 'منفی ' : 'minus ').replace(/\bRs (\d[\d,.]*)/g, '$1 rupees').replace(/(\d),(?=\d)/g, '$1')
  set({ last: { text, lang } })
  const voice = synth && find(lang)
  if (!voice) {
    set({ missing: lang })
    return false
  }
  synth.cancel()
  const u = (saying = new SpeechSynthesisUtterance(clean))
  u.voice = voice
  u.lang = voice.lang
  u.rate = 0.95
  // The end of a sentence that was cut short must not silence the one that replaced it.
  u.onstart = () => saying === u && set({ speaking: true })
  u.onend = u.onerror = () => saying === u && set({ speaking: false })
  set({ speaking: true, missing: null })
  synth.speak(u)
  return true
}
export const repeat = () => state.last && speak(state.last.text, state.last.lang)
/** Speaks only when the shopper has switched voice assistance on. */
export function announce(text: string) {
  if (getState().prefs.voice) speak(text)
}
export const dismissMissing = () => set({ missing: null })
export const useVoice = (): Voice =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => state,
    () => state,
  )

// ---------- listening ----------
type Recognition = { lang: string; interimResults: boolean; maxAlternatives: number; continuous: boolean; start(): void; abort(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }
const Ctor = (typeof window === 'undefined' ? undefined : ((window as unknown as Record<string, unknown>).SpeechRecognition ?? (window as unknown as Record<string, unknown>).webkitSpeechRecognition)) as (new () => Recognition) | undefined
export const canListen = !!Ctor
export type HearError = 'denied' | 'nothing' | 'failed'
export function listen(lang: Lang, on: { text: (s: string, final: boolean) => void; end: (error?: HearError) => void }): () => void {
  const r = new Ctor!()
  let failed: HearError | undefined
  let heard = false
  r.lang = lang === 'ur' ? 'ur-PK' : 'en-PK'
  r.interimResults = true
  r.maxAlternatives = 1
  r.continuous = false
  r.onresult = (e) => {
    const parts = Array.from(e.results)
    heard = true
    on.text(parts.map((p) => p[0]!.transcript).join(' ').trim(), parts.every((p) => p.isFinal))
  }
  r.onerror = (e) => (failed = e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : e.error === 'no-speech' ? 'nothing' : e.error === 'aborted' ? undefined : 'failed')
  r.onend = () => on.end(failed ?? (heard ? undefined : 'nothing'))
  stop()
  r.start()
  return () => r.abort()
}
