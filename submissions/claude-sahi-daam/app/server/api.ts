// Same-origin API. Secrets stay here, inputs are checked, and nothing private is ever written to a log.
import type { IncomingMessage, ServerResponse } from 'node:http'
import type { z } from 'zod'
import type { ApiError, Envelope, Health, NoticeCheck } from '../src/ai/contracts.ts'
import { aiConfig, type AiConfig } from './config.ts'
import { ask, DRAFT, PACKAGE, PRODUCE, RANK, TOOLS } from './prompts.ts'
import { AiFailure, providerFor, type Provider } from './providers.ts'
import { askIn, draftIn, draftOut, imageIn, packageOut, produceOut, rankIn, rankOut } from './schemas.ts'

const BODY_LIMIT = 6_000_000
const TIMEOUT = { vision: 40_000, text: 25_000 }

let cached: { config: AiConfig; provider: Provider } | null | undefined
export function ai(): { config: AiConfig; provider: Provider } | null {
  if (cached === undefined) {
    const config = aiConfig()
    cached = config && { config, provider: providerFor(config) }
  }
  return cached
}
export const resetAi = () => void (cached = undefined)

const send = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' })
  res.end(JSON.stringify(body))
}

/** Behind Vercel every request comes from its own proxy, which names the visitor in a header nobody else can set. */
const visitor = (req: IncomingMessage) => (process.env.VERCEL && String(req.headers['x-real-ip'] ?? '')) || (req.socket.remoteAddress ?? '')
const buckets = new Map<string, { n: number; at: number }>()
function limited(ip: string): boolean {
  const t = Date.now()
  if (buckets.size > 5000) buckets.clear()
  const b = buckets.get(ip)
  if (!b || t - b.at > 60_000) {
    buckets.set(ip, { n: 1, at: t })
    return false
  }
  return ++b.n > 40
}

async function body(req: IncomingMessage): Promise<unknown> {
  const parts: Buffer[] = []
  let size = 0
  for await (const c of req) {
    size += (c as Buffer).length
    if (size > BODY_LIMIT) throw new AiFailure('bad-input')
    parts.push(c as Buffer)
  }
  try {
    return JSON.parse(Buffer.concat(parts).toString('utf8'))
  } catch {
    throw new AiFailure('bad-input')
  }
}
const read = <T>(schema: z.ZodType<T>, v: unknown): T => {
  const r = schema.safeParse(v)
  if (!r.success) throw new AiFailure('bad-input')
  return r.data
}
const picture = (u: string) => {
  const m = /^data:(image\/\w+);base64,(.+)$/.exec(u)!
  return { mime: m[1]!, data: m[2]! }
}

type Run = (p: Provider, signal: AbortSignal, input: unknown) => Promise<unknown>
const ROUTES: Record<string, { vision?: boolean; run: Run }> = {
  produce: {
    vision: true,
    run: (p, signal, i) => p.json({ system: PRODUCE, text: 'Describe the produce in this photo.', images: read(imageIn, i).images.map(picture), schema: produceOut, name: 'produce', signal }),
  },
  package: {
    vision: true,
    run: (p, signal, i) => p.json({ system: PACKAGE, text: 'Read this label. If there are two photos, they show the same package.', images: read(imageIn, i).images.map(picture), schema: packageOut, name: 'package', signal }),
  },
  rank: {
    run: async (p, signal, i) => {
      const v = read(rankIn, i)
      const text = `Language for reasons: ${v.lang === 'ur' ? 'Urdu script' : 'English'}\nOver budget: ${v.over ? 'yes' : 'no'}\nIn the basket: ${v.basket.join('; ') || 'nothing yet'}\nOptions:\n${v.candidates.map((c) => `- ${c.id}: ${c.facts}`).join('\n')}`
      const out = await p.json({ system: RANK, text, schema: rankOut, name: 'ranking', signal })
      const known = new Set(v.candidates.map((c) => c.id))
      return { ranked: out.ranked.filter((r, n, all) => known.has(r.id) && all.findIndex((x) => x.id === r.id) === n) }
    },
  },
  draft: {
    run: (p, signal, i) => {
      const v = read(draftIn, i)
      return p.json({ system: DRAFT, text: `Type of report: ${v.kind}\nFacts:\n${Object.entries(v.facts).map(([k, x]) => `- ${k}: ${x}`).join('\n')}`, schema: draftOut, name: 'report', signal })
    },
  },
  ask: {
    run: (p, signal, i) => {
      const v = read(askIn, i)
      return p.step({ system: ask(v.lang, v.situation), turns: v.turns as never, tools: TOOLS, signal })
    },
  },
}

const running = new Map<string, Promise<Envelope<unknown>>>()

async function runAi(route: string, input: unknown, gone: AbortSignal): Promise<Envelope<unknown>> {
  const meta = input as { requestId?: string; tripRevision?: number }
  const requestId = typeof meta?.requestId === 'string' ? meta.requestId.slice(0, 64) : ''
  const fail = (error: ApiError): Envelope<unknown> => ({ ok: false, requestId, error })
  const a = ai()
  if (!a) return fail('not-configured')
  const r = ROUTES[route]!
  const key = `${route}:${requestId}`
  const same = running.get(key)
  if (same) return same
  const work = (async (): Promise<Envelope<unknown>> => {
    const started = performance.now()
    const signal = AbortSignal.any([gone, AbortSignal.timeout(r.vision ? TIMEOUT.vision : TIMEOUT.text)])
    try {
      const result = await r.run(a.provider, signal, input)
      return { ok: true, requestId, tripRevision: meta.tripRevision ?? 0, provider: a.config.provider, model: r.vision ? a.config.visionModel : a.config.textModel, ms: Math.round(performance.now() - started), result }
    } catch (e) {
      return fail(e instanceof AiFailure ? e.code : 'provider')
    }
  })()
  running.set(key, work)
  try {
    return await work
  } finally {
    running.delete(key)
  }
}

const LAHORE = 'https://lahore.punjab.gov.pk'
const PAGES = { vegetables: '/vegetables-rate-list', fruit: '/fruits-rate-list', commodities: '/commodities-rate-list' } as const
let notices: { at: number; value: NoticeCheck } | null = null

/** Reads the first dated row of an official listing page. It finds the notice; it does not read its prices. */
export function newestNotice(html: string): { date: string; url: string } | null {
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, '')
  const re = /([A-Z][a-z]{2}) (\d{2}), (20\d{2})[\s\S]{0,800}?href="(\/system\/files\?file=[^"]+)"/g
  let best: { date: string; url: string } | null = null
  for (const m of text.matchAll(re)) {
    const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].indexOf(m[1]!) + 1
    if (!month) continue
    const date = `${m[3]}-${String(month).padStart(2, '0')}-${m[2]}`
    if (!best || date > best.date) best = { date, url: LAHORE + m[4]!.replaceAll('&amp;', '&') }
  }
  return best
}
async function checkNotices(): Promise<NoticeCheck> {
  if (notices && Date.now() - notices.at < 15 * 60_000) return notices.value
  const pages = await Promise.all(
    (Object.entries(PAGES) as [keyof typeof PAGES, string][]).map(async ([key, path]) => {
      const page = LAHORE + path
      try {
        const r = await fetch(page, { signal: AbortSignal.timeout(12_000), redirect: 'error', headers: { 'user-agent': 'SahiDaam/1.0 (student prototype)' } })
        return { key, page, newest: r.ok ? newestNotice(await r.text()) : null }
      } catch {
        return { key, page, newest: null }
      }
    }),
  )
  const value: NoticeCheck = { checkedAt: new Date().toISOString(), pages }
  if (pages.some((p) => p.newest)) notices = { at: Date.now(), value }
  return value
}

/** Returns true when the request belonged to the API. */
export async function handleApi(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  const url = new URL(req.url ?? '/', 'http://local')
  if (!url.pathname.startsWith('/api/')) return false
  const origin = req.headers.origin
  if (origin && new URL(origin).host !== req.headers.host) {
    send(res, 403, { ok: false, error: 'bad-input' })
    return true
  }
  if (req.method === 'GET' && url.pathname === '/api/health') {
    const c = ai()?.config
    const h: Health = { ai: { configured: !!c, provider: c?.provider ?? null, textModel: c?.textModel ?? null, visionModel: c?.visionModel ?? null } }
    send(res, 200, h)
    return true
  }
  if (req.method === 'GET' && url.pathname === '/api/notices') {
    if (limited(visitor(req))) send(res, 429, { ok: false, error: 'busy' })
    else send(res, 200, await checkNotices())
    return true
  }
  const route = /^\/api\/ai\/(\w+)$/.exec(url.pathname)?.[1]
  if (req.method === 'POST' && route && route in ROUTES) {
    if (limited(visitor(req))) {
      send(res, 429, { ok: false, requestId: '', error: 'busy' })
      return true
    }
    const gone = new AbortController()
    res.on('close', () => !res.writableEnded && gone.abort())
    try {
      const input = await body(req)
      const out = await runAi(route, input, gone.signal)
      if (!res.destroyed) send(res, 200, out)
    } catch {
      if (!res.destroyed) send(res, 400, { ok: false, requestId: '', error: 'bad-input' })
    }
    return true
  }
  send(res, 404, { ok: false, error: 'bad-input' })
  return true
}
