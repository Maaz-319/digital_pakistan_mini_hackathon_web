// Talks to our own server only. Every call can be cancelled, times out, and says plainly why it failed.
import type { ApiError, AskInput, AskResult, DraftInput, DraftResult, Envelope, Health, NoticeCheck, PackageResult, ProduceResult, RankInput, RankResult } from './contracts.ts'

type Routes = {
  produce: [{ images: string[] }, ProduceResult]
  package: [{ images: string[] }, PackageResult]
  rank: [RankInput, RankResult]
  draft: [DraftInput, DraftResult]
  ask: [AskInput, AskResult]
}
const LIMIT = { produce: 45_000, package: 45_000, rank: 28_000, draft: 28_000, ask: 28_000 }

export async function callAi<K extends keyof Routes>(route: K, input: Routes[K][0], o: { tripRevision: number; signal?: AbortSignal }): Promise<Envelope<Routes[K][1]>> {
  const requestId = crypto.randomUUID()
  const fail = (error: ApiError) => ({ ok: false as const, requestId, error })
  if (!navigator.onLine && !/^(localhost|127\.|\[::1\])/.test(location.hostname)) return fail('offline')
  const limit = AbortSignal.timeout(LIMIT[route])
  try {
    const res = await fetch(`/api/ai/${route}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...input, requestId, tripRevision: o.tripRevision }),
      signal: o.signal ? AbortSignal.any([o.signal, limit]) : limit,
    })
    if (res.status === 429) return fail('busy')
    if (!res.ok) return fail(res.status === 400 ? 'bad-input' : 'provider')
    const out = (await res.json()) as Envelope<Routes[K][1]>
    if (!out || out.requestId !== requestId) return fail('bad-output')
    return out
  } catch {
    if (o.signal?.aborted) return fail('cancelled')
    return fail(limit.aborted ? 'timeout' : navigator.onLine ? 'provider' : 'offline')
  }
}

let health: Promise<Health['ai']> | null = null
const OFF: Health['ai'] = { configured: false, provider: null, textModel: null, visionModel: null }
/** Whether a live provider is set up. Asked once, and again after a failure. */
export function aiHealth(refresh = false): Promise<Health['ai']> {
  if (!health || refresh) {
    health = fetch('/api/health', { signal: AbortSignal.timeout(6000) })
      .then(async (r) => (r.ok ? ((await r.json()) as Health).ai : OFF))
      .catch(() => {
        health = null
        return OFF
      })
  }
  return health
}
export async function checkNotices(signal?: AbortSignal): Promise<NoticeCheck | null> {
  try {
    const r = await fetch('/api/notices', { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20_000)]) : AbortSignal.timeout(20_000) })
    return r.ok ? ((await r.json()) as NoticeCheck) : null
  } catch {
    return null
  }
}
