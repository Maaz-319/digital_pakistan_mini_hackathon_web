import { z } from 'zod'
import { OBSERVATIONS } from '../src/ai/contracts.ts'
import { CATALOG_IDS } from './prompts.ts'

const ids = CATALOG_IDS as [string, ...string[]]
export const produceOut = z.object({
  productId: z.enum(ids).nullable(),
  otherName: z.string().nullable(),
  confidence: z.enum(['high', 'medium', 'low']),
  image: z.enum(['good', 'poor-light', 'blurred', 'too-far', 'not-produce']),
  ripeness: z.enum(['unripe', 'ripe', 'overripe', 'unclear']),
  quality: z.enum(['good', 'fair', 'poor', 'unable']),
  observations: z.array(z.object({ kind: z.enum(OBSERVATIONS), en: z.string(), ur: z.string() })),
  alternatives: z.array(z.enum(ids)),
})
const dated = { value: z.string().nullable(), text: z.string().nullable() }
export const packageOut = z.object({
  name: z.string().nullable(),
  size: z.string().nullable(),
  barcode: z.string().nullable(),
  mrpRupees: z.number().nullable(),
  mfg: z.object(dated),
  end: z.object({ ...dated, kind: z.enum(['expiry', 'best-before', 'unknown']) }),
  batch: z.string().nullable(),
  unreadable: z.array(z.string()),
})
export const rankOut = z.object({ ranked: z.array(z.object({ id: z.string(), reason: z.string() })) })
export const draftOut = z.object({ en: z.string(), ur: z.string() })

const meta = { requestId: z.string().min(8).max(64), tripRevision: z.number().int().min(0) }
// About 2 MB of picture data. The browser sends a resized JPEG, normally far smaller.
const image = z.string().max(2_800_000).regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/)
export const imageIn = z.object({ ...meta, images: z.array(image).min(1).max(2) })
export const rankIn = z.object({
  ...meta,
  lang: z.enum(['en', 'ur']),
  over: z.boolean(),
  basket: z.array(z.string().max(120)).max(40),
  candidates: z.array(z.object({ id: z.string().max(120), facts: z.string().max(300) })).min(1).max(12),
})
export const draftIn = z.object({ ...meta, kind: z.enum(['price', 'no-price', 'hoarding']), facts: z.record(z.string().max(40), z.string().max(600)) })
export const askIn = z.object({
  ...meta,
  lang: z.enum(['en', 'ur']),
  situation: z.string().max(1500),
  turns: z.array(z.discriminatedUnion('role', [
    z.object({ role: z.literal('user'), text: z.string().min(1).max(800) }),
    z.object({ role: z.literal('assistant'), raw: z.unknown() }),
    z.object({ role: z.literal('tool'), results: z.array(z.object({ id: z.string().max(200), name: z.string().max(60), output: z.string().max(4000) })).max(8) }),
  ])).min(1).max(40),
})
