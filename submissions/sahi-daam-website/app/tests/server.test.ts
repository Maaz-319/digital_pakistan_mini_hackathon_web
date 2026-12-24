// The live adapters are exercised against a local stand-in for each provider's wire format. This proves the code path, not a real model.
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { handleApi, newestNotice, resetAi } from '../server/api.ts'
import { aiConfig } from '../server/config.ts'

type Reply = { status?: number; body: unknown; delay?: number }
let queue: Reply[] = []
const seen: { url: string; headers: Record<string, unknown>; body: any }[] = []
let fake: Server
let app: Server
const listen = (s: Server) => new Promise<string>((ok) => s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${(s.address() as AddressInfo).port}`)))
let base = ''
let site = ''
beforeAll(async () => {
  fake = createServer((req, res) => {
    let b = ''
    req.on('data', (c) => (b += c)).on('end', () => {
      seen.push({ url: req.url!, headers: req.headers, body: JSON.parse(b) })
      const r = queue.shift() ?? { status: 500, body: {} }
      setTimeout(() => res.writeHead(r.status ?? 200, { 'content-type': 'application/json' }).end(JSON.stringify(r.body)), r.delay ?? 0)
    })
  })
  app = createServer((req, res) => void handleApi(req, res).then((d) => d || res.writeHead(404).end()))
  base = await listen(fake)
  site = await listen(app)
})
afterAll(() => { fake.close(); app.close() })
beforeEach(() => { queue = []; seen.length = 0; for (const k of ['AI_PROVIDER', 'AI_API_KEY', 'AI_BASE_URL', 'AI_TEXT_MODEL', 'AI_VISION_MODEL']) delete process.env[k]; resetAi() })
const use = (env: Record<string, string>) => { Object.assign(process.env, env); resetAi() }
const compatible = () => use({ AI_PROVIDER: 'compatible', AI_BASE_URL: base, AI_API_KEY: 'k-test', AI_TEXT_MODEL: 'text-1', AI_VISION_MODEL: 'eye-1' })
const claude = () => use({ AI_PROVIDER: 'anthropic', AI_BASE_URL: base, AI_API_KEY: 'k-test' })
const post = async (route: string, body: object, headers = {}) => { const r = await fetch(`${site}/api/ai/${route}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ requestId: crypto.randomUUID(), tripRevision: 3, ...body }) }); return { status: r.status, json: (await r.json()) as any } }
const chat = (content: unknown, extra = {}) => ({ body: { choices: [{ message: { role: 'assistant', content: typeof content === 'string' ? content : JSON.stringify(content), ...extra }, finish_reason: 'stop' }] } })
const message = (content: unknown[], stop = 'end_turn') => ({ body: { id: 'm', type: 'message', role: 'assistant', model: 'claude-opus-5-6', content, stop_reason: stop, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } })
const PX = 'data:image/jpeg;base64,/9j/4AAQSkZJRg=='
const PRODUCE = { productId: 'tomato', otherName: null, confidence: 'high', image: 'good', ripeness: 'ripe', quality: 'good', observations: [{ kind: 'clean', en: 'Smooth red skin', ur: 'ہموار سرخ چھلکا' }], alternatives: [] }

describe('AI server', () => {
  it('says plainly when nothing is configured', async () => {
    expect((await (await fetch(`${site}/api/health`)).json()).ai).toEqual({ configured: false, provider: null, textModel: null, visionModel: null })
    expect((await post('produce', { images: [PX] })).json).toMatchObject({ ok: false, error: 'not-configured' })
  })
  it('sends the image and validates the reply', async () => {
    compatible()
    queue = [chat(PRODUCE)]
    const r = await post('produce', { images: [PX] })
    expect(r.json).toMatchObject({ ok: true, tripRevision: 3, provider: 'compatible', model: 'eye-1', result: { productId: 'tomato' } })
    expect(seen[0]!.body.messages[1].content[1].image_url.url).toBe(PX)
    expect(seen[0]!.headers.authorization).toBe('Bearer k-test')
  })
  it('works through the official Anthropic SDK', async () => {
    claude()
    queue = [message([{ type: 'text', text: JSON.stringify(PRODUCE) }])]
    const r = await post('produce', { images: [PX] })
    expect(r.json).toMatchObject({ ok: true, provider: 'anthropic', model: 'claude-opus-5-6', result: { productId: 'tomato' } })
    expect(seen[0]!.url).toContain('/v1/messages')
    expect(seen[0]!.body).toMatchObject({ model: 'claude-opus-5-6', output_config: { effort: 'low', format: { type: 'json_schema' } }, messages: [{ content: [{ type: 'image', source: { media_type: 'image/jpeg' } }, { type: 'text' }] }] })
    expect(seen[0]!.body).not.toHaveProperty('temperature')
  })
  it('runs a tool step and passes the provider message back untouched', async () => {
    claude()
    const raw = [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'tool_use', id: 't1', name: 'explain_difference', input: { product: 'tomato' } }]
    queue = [message(raw, 'tool_use'), message([{ type: 'text', text: 'Rs 30 more.' }])]
    const first = await post('ask', { lang: 'en', situation: 'x', turns: [{ role: 'user', text: 'Why Rs 30?' }] })
    expect(first.json.result.calls).toEqual([{ id: 't1', name: 'explain_difference', args: { product: 'tomato' } }])
    const second = await post('ask', { lang: 'en', situation: 'x', turns: [{ role: 'user', text: 'Why Rs 30?' }, { role: 'assistant', raw: first.json.result.raw }, { role: 'tool', results: [{ id: 't1', name: 'explain_difference', output: '{"difference":"Rs 30"}' }] }] })
    expect(second.json.result).toMatchObject({ text: 'Rs 30 more.', calls: [] })
    expect(seen[1]!.body.messages[1].content[0]).toMatchObject({ type: 'thinking', signature: 's' })
    expect(seen[1]!.body.messages[2].content[0]).toMatchObject({ type: 'tool_result', tool_use_id: 't1' })
  })
  it('supports tool calls in the common format too', async () => {
    compatible()
    queue = [chat('', { tool_calls: [{ id: 'c1', type: 'function', function: { name: 'fit_budget', arguments: '{"product":"tomato"}' } }] })]
    expect((await post('ask', { lang: 'ur', situation: 'x', turns: [{ role: 'user', text: 'کتنے گرام؟' }] })).json.result.calls[0]).toMatchObject({ name: 'fit_budget', args: { product: 'tomato' } })
  })
  it('rejects a product or an option that does not exist', async () => {
    compatible()
    queue = [chat({ ...PRODUCE, productId: 'gold' }), chat({ ranked: [{ id: 'made-up', reason: 'x' }, { id: 'fit:1', reason: 'ok' }, { id: 'fit:1', reason: 'again' }] })]
    expect((await post('produce', { images: [PX] })).json).toMatchObject({ ok: false, error: 'bad-output' })
    expect((await post('rank', { lang: 'en', over: true, basket: [], candidates: [{ id: 'fit:1', facts: 'x' }] })).json.result.ranked).toEqual([{ id: 'fit:1', reason: 'ok' }])
  })
  it('explains refusals, limits, bad output and broken sign-in', async () => {
    claude()
    queue = [message([], 'refusal')]
    expect((await post('produce', { images: [PX] })).json.error).toBe('refused')
    compatible()
    queue = [chat('not json')]
    expect((await post('package', { images: [PX] })).json.error).toBe('bad-output')
    queue = [{ status: 401, body: {} }]
    expect((await post('package', { images: [PX] })).json.error).toBe('not-configured')
    queue = [{ status: 429, body: {} }, { status: 429, body: {} }]
    expect((await post('package', { images: [PX] })).json.error).toBe('busy')
  })
  it('falls back to plain JSON mode when a service has no schema support', async () => {
    compatible()
    queue = [{ status: 400, body: {} }, chat({ en: 'a', ur: 'ب' })]
    expect((await post('draft', { kind: 'price', facts: { Item: 'Tomatoes' } })).json.result).toEqual({ en: 'a', ur: 'ب' })
    expect(seen[1]!.body.response_format.type).toBe('json_object')
  })
  it('refuses bad images, oversized text and other origins', async () => {
    compatible()
    expect((await post('produce', { images: ['https://example.com/x.jpg'] })).json.error).toBe('bad-input')
    expect((await post('ask', { lang: 'en', situation: 'x', turns: [{ role: 'user', text: 'a'.repeat(900) }] })).json.error).toBe('bad-input')
    expect((await post('produce', { images: [PX] }, { origin: 'https://evil.example' })).status).toBe(403)
    expect(seen).toHaveLength(0)
  })
  it('never needs a key in the browser and reads settings strictly', () => {
    expect(aiConfig({ AI_PROVIDER: 'gemini' })).toBeNull()
    expect(aiConfig({ AI_PROVIDER: 'gemini', AI_API_KEY: 'k' })).toMatchObject({ textModel: 'gemini-flash-latest', style: 'compatible' })
    expect(aiConfig({ AI_PROVIDER: 'nonsense', AI_API_KEY: 'k' })).toBeNull()
  })
})
describe('official notice check', () => {
  it('finds the newest dated file on a listing page', () => {
    const html = '<td>Dec 21, 2026</td><td><a href="/system/files?file=A.jpeg">View</a></td><td>Dec 23, 2026</td><td><a href="/system/files?file=B%20C.jpeg">View</a></td>'
    expect(newestNotice(html)).toEqual({ date: '2026-12-23', url: 'https://lahore.punjab.gov.pk/system/files?file=B%20C.jpeg' })
    expect(newestNotice('<p>nothing</p>')).toBeNull()
  })
})
