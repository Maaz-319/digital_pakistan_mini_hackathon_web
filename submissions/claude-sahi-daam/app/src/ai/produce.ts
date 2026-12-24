// Produce recognition. The device model answers first and works offline. The live provider is used only with consent.
import type { ProduceResult } from './contracts.ts'
import { measure, type Light, type Photo } from './image.ts'
import type { VisionReply } from './vision.worker.ts'

let worker: Worker | null = null
let next = 1
const waiting = new Map<number, (r: VisionReply) => void>()
function start(): Worker {
  if (worker) return worker
  worker = new Worker(new URL('./vision.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (e: MessageEvent<VisionReply>) => {
    waiting.get(e.data.id)?.(e.data)
    waiting.delete(e.data.id)
  }
  worker.onerror = () => {
    for (const [id, f] of waiting) f({ id, ok: false, error: 'worker' })
    waiting.clear()
    worker?.terminate()
    worker = null
  }
  return worker
}
export const warmVision = () => start().postMessage({ warm: true })
/** One-time download for the on-device model, in megabytes. */
export const VISION_MB = 13

export type DeviceProduce = ProduceResult & { light: Light; ms: number }
export class VisionError extends Error {}

export async function analyseOnDevice(photo: Photo, signal: AbortSignal): Promise<DeviceProduce> {
  const light = measure(photo)
  const c = document.createElement('canvas')
  c.width = c.height = 224
  const g = c.getContext('2d', { willReadFrequently: true })!
  const s = Math.min(photo.width, photo.height)
  g.imageSmoothingQuality = 'high'
  g.drawImage(photo.canvas, (photo.width - s) / 2, (photo.height - s) / 2, s, s, 0, 0, 224, 224)
  const pixels = g.getImageData(0, 0, 224, 224).data
  const id = next++
  const reply = await new Promise<VisionReply>((ok, no) => {
    const stop = () => {
      waiting.delete(id)
      no(new DOMException('cancelled', 'AbortError'))
    }
    if (signal.aborted) return stop()
    signal.addEventListener('abort', stop, { once: true })
    const timer = setTimeout(() => {
      waiting.delete(id)
      no(new VisionError('timeout'))
    }, 90_000)
    waiting.set(id, (r) => {
      clearTimeout(timer)
      signal.removeEventListener('abort', stop)
      ok(r)
    })
    start().postMessage({ id, pixels })
  })
  if (!reply.ok) throw new VisionError(reply.error)
  return { ...judge(reply, light), light, ms: reply.ms ?? 0 }
}

/** Turns model scores into careful statements. Thresholds are set so that doubt shows as doubt. */
export function judge(r: VisionReply, light: Light): ProduceResult {
  const top = r.products![0]!
  const second = r.products![1]
  const other = r.other!
  const base: ProduceResult = { productId: null, otherName: null, confidence: 'low', image: 'good', ripeness: 'unclear', quality: 'unable', observations: [], alternatives: [] }
  if (light.dark) base.image = 'poor-light'
  else if (light.blurred || (other.id === 'blurred' && other.p > 0.4)) base.image = 'blurred'
  if (other.p > 0.5 && other.id !== 'blurred') return { ...base, image: base.image === 'good' ? 'not-produce' : base.image }
  if (base.image === 'blurred' && top.p < 0.6) return { ...base, alternatives: r.products!.slice(0, 3).filter((x) => x.p > 0.02).map((x) => x.id) }
  const confidence = top.p > 0.75 ? 'high' : top.p > 0.45 ? 'medium' : 'low'
  // Decay hides what the item is, so the name is left to the shopper instead of being guessed.
  const decayed = r.decayed! > 0.35
  const out: ProduceResult = {
    ...base,
    productId: !decayed && top.p > 0.35 ? top.id : null,
    confidence,
    alternatives: (!decayed && top.p > 0.35 ? r.products!.slice(1) : r.products!).filter((x) => x.p > (decayed ? 0.01 : 0.06)).map((x) => x.id),
  }
  if (!second || base.image !== 'good' || (!r.condition && !decayed)) return out
  const c = r.condition ?? { sound: 0, marks: 0, decay: 1, unripe: 0 }
  if (decayed || c.decay > 0.7) {
    out.quality = 'poor'
    // Decay changes shape and colour, so the name is less certain too.
    if (out.confidence === 'high') out.confidence = 'medium'
    out.ripeness = 'overripe'
    out.observations.push({ kind: 'discoloration', en: 'Large brown or wrinkled areas that look like decay', ur: 'بڑے بھورے یا جھریوں والے حصے جو گلنے جیسے لگتے ہیں' })
  } else if (c.unripe > 0.6) {
    out.quality = 'fair'
    out.ripeness = 'unripe'
    out.observations.push({ kind: 'discoloration', en: 'Mostly green, which can mean it is not ripe yet', ur: 'زیادہ تر سبز ہے، ممکن ہے ابھی پکا نہ ہو' })
  } else if (c.marks > 0.6) {
    out.quality = 'fair'
    out.ripeness = 'ripe'
    out.observations.push({ kind: 'blemish', en: 'Some darker marks on the skin', ur: 'چھلکے پر کچھ گہرے نشان' })
  } else if (c.sound > 0.5) {
    out.quality = 'good'
    out.ripeness = 'ripe'
  }
  return out
}
