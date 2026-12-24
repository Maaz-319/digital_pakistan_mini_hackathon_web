/// <reference lib="webworker" />
// TinyCLIP (MIT licence) runs here, on the shopper's own device. The photo never leaves it.
import * as ort from 'onnxruntime-web/wasm'

type Packed = { id: string; s: number; v: string }
type Labels = { dim: number; products: Packed[]; other: Packed[]; condition: Record<string, Record<string, Packed>>; decay: Packed[] }
type Vec = { id: string; v: Float32Array }

const MEAN = [0.48145466, 0.4578275, 0.40821073]
const STD = [0.26862954, 0.26130258, 0.27577711]
const open = (p: Packed): Vec => {
  const raw = atob(p.v)
  const v = new Float32Array(raw.length)
  for (let i = 0; i < raw.length; i++) v[i] = ((raw.charCodeAt(i) << 24) >> 24) * p.s
  return { id: p.id, v }
}
const dot = (a: Float32Array, b: Float32Array) => {
  let s = 0
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!
  return s
}
const softmax = (v: number[]) => {
  const m = Math.max(...v)
  const e = v.map((x) => Math.exp(x - m))
  const t = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / t)
}

let ready: Promise<{ session: ort.InferenceSession; labels: Labels }> | null = null
const load = () =>
  (ready ??= (async () => {
    ort.env.wasm.numThreads = 1
    const [labels, model] = await Promise.all([fetch('/vision/labels.json').then((r) => r.json() as Promise<Labels>), fetch('/vision/tinyclip-vision.onnx').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('model'))))])
    return { labels, session: await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] }) }
  })().catch((e) => {
    ready = null
    throw e
  }))

export type VisionReply = {
  id: number
  ok: boolean
  error?: string
  products?: { id: string; p: number }[]
  other?: { id: string; p: number }
  decayed?: number
  condition?: { sound: number; marks: number; decay: number; unripe: number } | null
  ms?: number
}

onmessage = async (e: MessageEvent<{ id: number; pixels: Uint8ClampedArray } | { warm: true }>) => {
  if ('warm' in e.data) return void load().catch(() => {})
  const { id, pixels } = e.data
  try {
    const { session, labels } = await load()
    const start = performance.now()
    const n = 224 * 224
    const x = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) x[c * n + i] = (pixels[i * 4 + c]! / 255 - MEAN[c]!) / STD[c]!
    const out = await session.run({ pixel_values: new ort.Tensor('float32', x, [1, 3, 224, 224]) })
    const raw = Float32Array.from(out.image_embeds!.data as Float32Array)
    const len = Math.hypot(...raw)
    const v = raw.map((a) => a / len)
    const all = [...labels.products.map(open).map((l) => ({ ...l, group: 'p' })), ...labels.other.map(open).map((l) => ({ ...l, group: 'o' })), ...labels.decay.map(open).map((l) => ({ ...l, group: 'd' }))]
    const p = softmax(all.map((l) => 100 * dot(v, l.v)))
    const sum = new Map<string, number>()
    let other = { id: '', p: 0 }
    let otherSum = 0
    let decayed = 0
    all.forEach((l, i) => {
      if (l.group === 'd') decayed += p[i]!
      else if (l.group === 'o') {
        otherSum += p[i]!
        if (p[i]! > other.p) other = { id: l.id, p: p[i]! }
      } else {
        sum.set(l.id, (sum.get(l.id) ?? 0) + p[i]!)
      }
    })
    const products = [...sum].map(([k, q]) => ({ id: k, p: q })).sort((a, b) => b.p - a.p)
    const set = labels.condition[products[0]!.id]
    let condition: VisionReply['condition'] = null
    if (set) {
      const keys = ['sound', 'marks', 'decay', 'unripe'] as const
      const c = softmax(keys.map((k) => 100 * dot(v, open(set[k]!).v)))
      condition = { sound: c[0]!, marks: c[1]!, decay: c[2]!, unripe: c[3]! }
    }
    postMessage({ id, ok: true, products: products.slice(0, 4), other: { id: other.id, p: otherSum }, decayed, condition, ms: Math.round(performance.now() - start) } satisfies VisionReply)
  } catch (err) {
    postMessage({ id, ok: false, error: err instanceof Error ? err.message : 'failed' } satisfies VisionReply)
  }
}
