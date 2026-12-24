// Two adapters behind one interface: the official Anthropic SDK, and the common chat-completions format.
import Anthropic from '@anthropic-ai/sdk'
import { z } from 'zod'
import type { ApiError, ToolCall, Turn } from '../src/ai/contracts.ts'
import type { AiConfig } from './config.ts'

export class AiFailure extends Error {
  code: ApiError
  constructor(code: ApiError, detail?: string) {
    super(detail ?? code)
    this.code = code
  }
}
export type Tool = { name: string; description: string; input: Record<string, unknown> }
export type JsonRequest<T> = { system: string; text: string; images?: { mime: string; data: string }[]; schema: z.ZodType<T>; name: string; signal: AbortSignal }
export type StepRequest = { system: string; turns: Turn[]; tools: Tool[]; signal: AbortSignal }
export type Step = { raw: unknown; text: string; calls: ToolCall[] }
export interface Provider {
  json<T>(r: JsonRequest<T>): Promise<T>
  step(r: StepRequest): Promise<Step>
}

const parse = <T>(schema: z.ZodType<T>, text: string): T => {
  const body = text.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')
  try {
    return schema.parse(JSON.parse(body))
  } catch {
    throw new AiFailure('bad-output')
  }
}

function anthropic(c: AiConfig): Provider {
  // The address is always set here, so no unrelated variable on the machine can redirect requests.
  const client = new Anthropic({ ...(c.key ? { apiKey: c.key } : {}), baseURL: c.base, maxRetries: 1 })
  const fallback = (model: string) => (/^claude-(opus|sonnet|fable)-5/.test(model) ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {})
  const run = async (params: Record<string, unknown>, signal: AbortSignal): Promise<Anthropic.Beta.BetaMessage> => {
    try {
      return (await client.beta.messages.create(params as unknown as Anthropic.Beta.MessageCreateParamsNonStreaming, { signal })) as Anthropic.Beta.BetaMessage
    } catch (e) {
      if (signal.aborted || e instanceof Anthropic.APIUserAbortError || e instanceof Anthropic.APIConnectionTimeoutError) throw new AiFailure('timeout')
      if (e instanceof Anthropic.RateLimitError) throw new AiFailure('busy')
      if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) throw new AiFailure('not-configured', `sign-in was refused (${e.status})`)
      if (e instanceof Anthropic.APIError) throw new AiFailure('provider', `${e.status ?? ''} ${e.name}`)
      throw new AiFailure('provider', e instanceof Error ? e.name : undefined)
    }
  }
  const words = (m: Anthropic.Beta.BetaMessage) => m.content.map((b) => (b.type === 'text' ? b.text : '')).join('').trim()
  return {
    async json(r) {
      const model = r.images?.length ? c.visionModel : c.textModel
      const m = await run(
        {
          model,
          max_tokens: 6000,
          system: r.system,
          ...fallback(model),
          output_config: { effort: 'low', format: { type: 'json_schema', schema: z.toJSONSchema(r.schema) } },
          messages: [{ role: 'user', content: [...(r.images ?? []).map((i) => ({ type: 'image', source: { type: 'base64', media_type: i.mime, data: i.data } })), { type: 'text', text: r.text }] }],
        },
        r.signal,
      )
      if (m.stop_reason === 'refusal') throw new AiFailure('refused')
      if (m.stop_reason !== 'end_turn') throw new AiFailure('bad-output', String(m.stop_reason))
      return parse(r.schema, words(m))
    },
    async step(r) {
      const messages = r.turns.map((t) =>
        t.role === 'user'
          ? { role: 'user', content: t.text }
          : t.role === 'assistant'
            ? { role: 'assistant', content: t.raw }
            : { role: 'user', content: t.results.map((x) => ({ type: 'tool_result', tool_use_id: x.id, content: x.output })) },
      )
      const m = await run({ model: c.textModel, max_tokens: 6000, system: r.system, ...fallback(c.textModel), output_config: { effort: 'low' }, tools: r.tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.input, strict: true })), messages }, r.signal)
      if (m.stop_reason === 'refusal') throw new AiFailure('refused')
      if (m.stop_reason !== 'end_turn' && m.stop_reason !== 'tool_use') throw new AiFailure('bad-output', String(m.stop_reason))
      const calls = m.stop_reason === 'tool_use' ? m.content.flatMap((b) => (b.type === 'tool_use' ? [{ id: b.id, name: b.name, args: (b.input ?? {}) as Record<string, unknown> }] : [])) : []
      return { raw: m.content, text: words(m), calls }
    },
  }
}

type ChatMessage = { role: string; content?: string | null; tool_calls?: { id: string; type: 'function'; function: { name: string; arguments: string } }[] }

function compatible(c: AiConfig): Provider {
  const call = async (body: Record<string, unknown>, signal: AbortSignal, retry = 1): Promise<ChatMessage> => {
    let res: Response
    try {
      res = await fetch(`${c.base}/chat/completions`, { method: 'POST', signal, redirect: 'error', headers: { 'content-type': 'application/json', ...(c.key ? { authorization: `Bearer ${c.key}` } : {}) }, body: JSON.stringify(body) })
    } catch {
      throw new AiFailure(signal.aborted ? 'timeout' : 'provider', 'no connection')
    }
    if (!res.ok) {
      if ((res.status === 429 || res.status >= 500) && retry > 0 && !signal.aborted) {
        await new Promise((ok) => setTimeout(ok, 800))
        return call(body, signal, retry - 1)
      }
      if (res.status === 429) throw new AiFailure('busy')
      if (res.status === 401 || res.status === 403) throw new AiFailure('not-configured', `sign-in was refused (${res.status})`)
      throw new AiFailure('provider', String(res.status))
    }
    const j = (await res.json().catch(() => null)) as { choices?: { message?: ChatMessage; finish_reason?: string }[] } | null
    const m = j?.choices?.[0]?.message
    if (!m) throw new AiFailure('bad-output')
    if (j?.choices?.[0]?.finish_reason === 'content_filter') throw new AiFailure('refused')
    return m
  }
  return {
    async json(r) {
      const schema = z.toJSONSchema(r.schema)
      const content = r.images?.length ? [{ type: 'text', text: r.text }, ...r.images.map((i) => ({ type: 'image_url', image_url: { url: `data:${i.mime};base64,${i.data}` } }))] : r.text
      const base = { model: r.images?.length ? c.visionModel : c.textModel, messages: [{ role: 'system', content: r.system }, { role: 'user', content }] }
      let m: ChatMessage
      try {
        m = await call({ ...base, response_format: { type: 'json_schema', json_schema: { name: r.name, schema, strict: true } } }, r.signal)
      } catch (e) {
        // Some services only offer plain JSON mode.
        if (!(e instanceof AiFailure) || e.message !== '400') throw e
        m = await call({ ...base, messages: [{ role: 'system', content: `${r.system}\n\nReply with one JSON object that matches this schema:\n${JSON.stringify(schema)}` }, base.messages[1]], response_format: { type: 'json_object' } }, r.signal)
      }
      return parse(r.schema, m.content ?? '')
    },
    async step(r) {
      const messages: Record<string, unknown>[] = [{ role: 'system', content: r.system }]
      for (const t of r.turns) {
        if (t.role === 'user') messages.push({ role: 'user', content: t.text })
        else if (t.role === 'assistant') messages.push(t.raw as Record<string, unknown>)
        else for (const x of t.results) messages.push({ role: 'tool', tool_call_id: x.id, content: x.output })
      }
      const m = await call({ model: c.textModel, messages, tools: r.tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.input } })) }, r.signal)
      const calls = (m.tool_calls ?? []).map((x) => {
        try {
          return { id: x.id, name: x.function.name, args: JSON.parse(x.function.arguments || '{}') as Record<string, unknown> }
        } catch {
          throw new AiFailure('bad-output')
        }
      })
      return { raw: { role: 'assistant', content: m.content ?? '', ...(m.tool_calls?.length ? { tool_calls: m.tool_calls } : {}) }, text: (m.content ?? '').trim(), calls }
    },
  }
}

export const providerFor = (c: AiConfig): Provider => (c.style === 'anthropic' ? anthropic(c) : compatible(c))
