import { existsSync } from 'node:fs'

for (const f of ['.env.local', '.env']) if (existsSync(f)) process.loadEnvFile(f)

/** Providers that speak the common chat-completions format. Any other base URL can be set by hand. */
const COMPATIBLE: Record<string, { base: string; text: string; vision: string; keyless?: boolean }> = {
  gemini: { base: 'https://generativelanguage.googleapis.com/v1beta/openai', text: 'gemini-flash-latest', vision: 'gemini-flash-latest' },
  openai: { base: 'https://api.openai.com/v1', text: '', vision: '' },
  groq: { base: 'https://api.groq.com/openai/v1', text: '', vision: '' },
  openrouter: { base: 'https://openrouter.ai/api/v1', text: '', vision: '' },
  ollama: { base: 'http://127.0.0.1:11434/v1', text: '', vision: '', keyless: true },
  compatible: { base: '', text: '', vision: '', keyless: true },
}

export type AiConfig = {
  provider: string
  style: 'anthropic' | 'compatible'
  base: string
  key: string | null
  textModel: string
  visionModel: string
}

export function aiConfig(env: NodeJS.ProcessEnv = process.env): AiConfig | null {
  const provider = (env.AI_PROVIDER ?? '').trim().toLowerCase()
  const key = env.AI_API_KEY?.trim() || null
  if (!provider) return null
  if (provider === 'anthropic') {
    // Without a key the official SDK uses the machine's own `ant auth login` profile.
    const text = env.AI_TEXT_MODEL?.trim() || 'claude-opus-5-6'
    return { provider, style: 'anthropic', base: env.AI_BASE_URL?.trim() || 'https://api.anthropic.com', key, textModel: text, visionModel: env.AI_VISION_MODEL?.trim() || text }
  }
  const p = COMPATIBLE[provider]
  if (!p) return null
  const base = (env.AI_BASE_URL?.trim() || p.base).replace(/\/+$/, '')
  const textModel = env.AI_TEXT_MODEL?.trim() || p.text
  const visionModel = env.AI_VISION_MODEL?.trim() || p.vision || textModel
  if (!base || !textModel || (!key && !p.keyless)) return null
  return { provider, style: 'compatible', base, key, textModel, visionModel }
}

export const PORT = Number(process.env.PORT ?? 4173)
export const HOST = process.env.HOST ?? '127.0.0.1'
