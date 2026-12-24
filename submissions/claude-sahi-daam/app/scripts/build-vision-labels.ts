// Builds the text half of the on-device vision model once, so phones only download the image half.
// Run: node scripts/build-vision-labels.ts
import { readFileSync, writeFileSync } from 'node:fs'
import * as ort from 'onnxruntime-web'
import { loadTokenizer } from './clip-tokenizer.ts'

ort.env.wasm.numThreads = 1
const tok = loadTokenizer('assets-src/model/tokenizer.json')
const session = await ort.InferenceSession.create(readFileSync('assets-src/model/text.onnx'))
const norm = (v: number[]) => {
  const n = Math.hypot(...v)
  return v.map((x) => x / n)
}
async function embed(texts: string[]): Promise<number[]> {
  const sum: number[] = []
  for (const t of texts) {
    const ids = tok(t)
    const shape = [1, ids.length]
    const out = await session.run({
      input_ids: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), shape),
      attention_mask: new ort.Tensor('int64', BigInt64Array.from(ids.map(() => 1n)), shape),
    })
    norm([...(out.text_embeds!.data as Float32Array)]).forEach((x, i) => (sum[i] = (sum[i] ?? 0) + x))
  }
  return norm(sum)
}

const T = ['a photo of a {}.', 'a close-up photo of a {}.', 'a photo of {}s at a market.', '{}']
const say = (names: string[]) => names.flatMap((n) => T.map((t) => t.replace('{}', n)))
// Each product can have several looks. The best look counts.
const PRODUCTS: Record<string, string[][]> = {
  apple: [['apple', 'red apple'], ['green apple']],
  banana: [['banana'], ['bunch of bananas']],
  tomato: [['tomato', 'ripe red tomato']],
  potato: [['potato', 'brown potato'], ['red potato']],
  onion: [['onion', 'red onion', 'purple onion with papery skin'], ['yellow onion']],
  kinnow: [['orange', 'mandarin orange']],
  carrot: [['carrot']],
  garlic: [['garlic bulb']],
  ginger: [['ginger root']],
  chilli: [['green chili pepper']],
  cauliflower: [['cauliflower']],
  cabbage: [['cabbage']],
  lemon: [['lemon']],
  cucumber: [['cucumber']],
  brinjal: [['eggplant']],
  grapes: [['bunch of grapes']],
  pomegranate: [['pomegranate']],
  guava: [['guava']],
  pear: [['pear']],
  capsicum: [['green bell pepper']],
  okra: [['okra']],
  peas: [['green peas in pods']],
  spinach: [['spinach leaves']],
}
const DECAYED: string[] = []
const OTHER: Record<string, string[]> = {
  person: ['a person', 'a photo of a person', 'a portrait of a man', 'a face'],
  document: ['a printed document with text', 'a photo of a printed price list'],
  package: ['a packaged product box with a label', 'a photo of a tea box', 'a product label with a barcode'],
  blurred: ['a blurry unrecognizable image', 'a very blurry photo'],
  place: ['a room', 'a street', 'a photo of a building'],
  empty: ['an empty table', 'a blank wall'],
  animal: ['a photo of an animal', 'a cat', 'a dog'],
  screen: ['a screenshot of a phone', 'a computer keyboard', 'a notebook page with handwriting'],
}
const CONDITION = {
  sound: (n: string) => [`a fresh ${n} with smooth clean skin`, `a perfect ${n}`, `a healthy ${n}`],
  marks: (n: string) => [`a ${n} with dark spots and blemishes on the skin`, `a bruised ${n}`],
  decay: (n: string) => [`a rotten ${n}`, `a moldy decaying ${n}`, `a spoiled ${n} with mold`],
  unripe: (n: string) => [`an unripe green ${n}`],
}

const pack = (v: number[]) => {
  const m = Math.max(...v.map(Math.abs))
  return { s: m / 127, v: Buffer.from(Int8Array.from(v.map((x) => Math.round((x / m) * 127))).buffer).toString('base64') }
}
const out = { dim: 0, products: [] as object[], other: [] as object[], condition: {} as Record<string, object>, decay: [] as object[] }
for (const [id, looks] of Object.entries(PRODUCTS)) {
  for (const l of looks) out.products.push({ id, ...pack(await embed(say(l))) })
  if (DECAYED.includes(id)) {
    const n = looks[0]![0]!
    out.products.push({ id, decayed: true, ...pack(await embed([`a rotten ${n}`, `a photo of a rotten ${n}.`, `a decaying ${n} with brown wrinkled skin`, `an old shrivelled ${n}`])) })
  }
  const n = looks[0]![0]!
  out.condition[id] = Object.fromEntries(await Promise.all(Object.entries(CONDITION).map(async ([k, f]) => [k, pack(await embed(f(n)))])))
}
out.decay = await Promise.all([['rotten fruit', 'a photo of rotten fruit on the ground', 'mouldy rotten fruit'], ['a shrivelled brown rotten fruit', 'decaying fruit with wrinkled brown skin'], ['rotten vegetable', 'a mouldy vegetable']].map(async (x) => pack(await embed(x))))
for (const [id, texts] of Object.entries(OTHER)) out.other.push({ id, ...pack(await embed(texts)) })
out.dim = (await embed(['x'])).length
writeFileSync('public/vision/labels.json', JSON.stringify(out))
console.log('labels', out.products.length, 'dim', out.dim, 'bytes', JSON.stringify(out).length)
