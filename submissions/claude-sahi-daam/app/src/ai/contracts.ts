// Shapes shared by the browser and the server. No library code, so the browser stays small.
import type { Lang } from '../core/money.ts'

export type Origin = 'live' | 'device' | 'sample' | 'manual'
export type ApiError = 'not-configured' | 'timeout' | 'busy' | 'refused' | 'bad-output' | 'bad-input' | 'offline' | 'provider' | 'cancelled'
export type Envelope<T> = { ok: true; requestId: string; tripRevision: number; provider: string; model: string; ms: number; result: T } | { ok: false; requestId: string; error: ApiError }

export type Health = { ai: { configured: boolean; provider: string | null; textModel: string | null; visionModel: string | null } }

export const OBSERVATIONS = ['clean', 'bruising', 'blemish', 'discoloration', 'wrinkling', 'mould', 'cut', 'sprouting'] as const
export type ObservationKind = (typeof OBSERVATIONS)[number]
export type ProduceResult = {
  productId: string | null
  otherName: string | null
  confidence: 'high' | 'medium' | 'low'
  image: 'good' | 'poor-light' | 'blurred' | 'too-far' | 'not-produce'
  ripeness: 'unripe' | 'ripe' | 'overripe' | 'unclear'
  quality: 'good' | 'fair' | 'poor' | 'unable'
  observations: { kind: ObservationKind; en: string; ur: string }[]
  alternatives: string[]
}
export type PackageResult = {
  name: string | null
  size: string | null
  barcode: string | null
  mrpRupees: number | null
  mfg: { value: string | null; text: string | null }
  end: { value: string | null; text: string | null; kind: 'expiry' | 'best-before' | 'unknown' }
  batch: string | null
  unreadable: string[]
}
export type RankInput = { lang: Lang; over: boolean; candidates: { id: string; facts: string }[]; basket: string[] }
export type RankResult = { ranked: { id: string; reason: string }[] }
export type DraftInput = { kind: 'price' | 'no-price' | 'hoarding'; facts: Record<string, string> }
export type DraftResult = { en: string; ur: string }

export type ToolCall = { id: string; name: string; args: Record<string, unknown> }
/** `raw` is the provider's own message, returned to it untouched on the next step. */
export type Turn = { role: 'user'; text: string } | { role: 'assistant'; raw: unknown } | { role: 'tool'; results: { id: string; name: string; output: string }[] }
export type AskInput = { lang: Lang; turns: Turn[]; situation: string }
export type AskResult = { raw: unknown; text: string; calls: ToolCall[] }

export type NoticeCheck = { checkedAt: string; pages: { key: 'vegetables' | 'fruit' | 'commodities'; page: string; newest: { date: string; url: string } | null }[] }
