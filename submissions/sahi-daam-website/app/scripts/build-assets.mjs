// Rebuilds everything in public/ that is derived from assets-src/ and node_modules/.
import sharp from 'sharp'
import { gunzipSync } from 'node:zlib'
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
for (const d of ['img', 'samples', 'notices', 'ocr', 'vision', 'icons']) mkdirSync(`public/${d}`, { recursive: true })
const P = 'assets-src/produce/'
const only = process.argv[2]
const step = async (name, fn) => { if (!only || only === name) { await fn(); console.log('built', name) } }

/** Tone only. The face is never retouched, moved or reshaped. */
async function duotone(input, dark, mid, light) {
  const { data, info } = await sharp(input).greyscale().normalise({ lower: 1, upper: 99 }).raw().toBuffer({ resolveWithObject: true })
  const out = Buffer.alloc(info.width * info.height * 3)
  const ch = info.channels
  for (let i = 0; i < info.width * info.height; i++) {
    const t = data[i * ch] / 255
    const [a, b, k] = t < 0.5 ? [dark, mid, t * 2] : [mid, light, (t - 0.5) * 2]
    for (let c = 0; c < 3; c++) out[i * 3 + c] = Math.round(a[c] + (b[c] - a[c]) * k)
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } })
}

/** Removes a plain light background from the outside in, keeping soft shadows. */
async function cutout(file, { t = 214, sat = 34, white = 246, width = 720, mask, clip, hole, shadow = 1, floor = 0.05, lift = 0, trim = 1, feather = 0.6 }) {
  const img = sharp(P + file).rotate().resize({ width, withoutEnlargement: true }).removeAlpha()
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  const alpha = Buffer.alloc(w * h, 255)
  const rgb = Buffer.from(data)
  if (mask) {
    const m = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none" width="${w}" height="${h}"><path fill="#fff" d="${mask}"/></svg>`)).resize(w, h, { fit: 'fill' }).ensureAlpha().extractChannel('alpha').blur(0.8).toColourspace('b-w').raw().toBuffer({ resolveWithObject: true })
    for (let i = 0; i < w * h; i++) alpha[i] = m.data[i * m.info.channels]
  } else {
    const out = new Uint8Array(w * h)
    const stack = []
    const light = (i) => { const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2]; const lo = Math.min(r, g, b); return lo > t && Math.max(r, g, b) - lo < sat }
    for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x)
    for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1)
    while (stack.length) {
      const i = stack.pop()
      if (out[i] || !light(i)) continue
      out[i] = 1
      const x = i % w
      if (x) stack.push(i - 1)
      if (x < w - 1) stack.push(i + 1)
      if (i >= w) stack.push(i - w)
      if (i < w * (h - 1)) stack.push(i + w)
    }
    for (let i = 0; i < w * h; i++) if (out[i]) {
      const lo = Math.min(data[i * 3], data[i * 3 + 1], data[i * 3 + 2])
      alpha[i] = Math.max(0, Math.min(255, Math.round((1 - lo / white - floor) * 255 * shadow)))
      rgb[i * 3] = 52; rgb[i * 3 + 1] = 48; rgb[i * 3 + 2] = 40
    }
    // Pull the edge in, so no pale fringe is left from the original background.
    for (let k = 0; k < trim; k++) {
      const edge = []
      for (let i = w; i < w * (h - 1); i++) if (!out[i] && (out[i - 1] || out[i + 1] || out[i - w] || out[i + w])) edge.push(i)
      for (const i of edge) {
        alpha[i] = k === trim - 1 ? 96 : 0
        if (k < trim - 1) out[i] = 1
      }
    }
  }
  if (hole) {
    // Background showing between the stems.
    const [x0, y0, x1, y1] = hole.map((v, k) => Math.round((v / 100) * (k % 2 ? h : w)))
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (Math.min(data[(y * w + x) * 3], data[(y * w + x) * 3 + 1], data[(y * w + x) * 3 + 2]) > 168) alpha[y * w + x] = 0
  }
  if (clip) {
    // Cuts away the reflection on the table, along an outline measured on the photo.
    const m = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none" width="${w}" height="${h}"><path fill="#fff" d="${clip}"/></svg>`)).resize(w, h, { fit: 'fill' }).ensureAlpha().extractChannel('alpha').toColourspace('b-w').raw().toBuffer({ resolveWithObject: true })
    for (let i = 0; i < w * h; i++) alpha[i] = Math.round((alpha[i] * m.data[i * m.info.channels]) / 255)
  }
  const soft = await sharp(alpha, { raw: { width: w, height: h, channels: 1 } }).blur(feather).toColourspace('b-w').extractChannel(0).raw().toBuffer()
  let r = sharp(rgb, { raw: { width: w, height: h, channels: 3 } })
  if (lift) r = sharp(await r.linear(1 + lift, -lift * 40).raw().toBuffer(), { raw: { width: w, height: h, channels: 3 } })
  return sharp(await r.joinChannel(soft, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer()).trim({ threshold: 8 })
}

await step('portrait', async () => {
  const src = await sharp('assets-src/jinnah-1945c.jpg').png().toBuffer()
  const base = await (await duotone(src, [30, 12, 6], [176, 104, 52], [255, 226, 178])).png().toBuffer()
  for (const w of [400, 650]) {
    await sharp(base).resize({ width: w }).avif({ quality: 52 }).toFile(`public/img/quaid-${w}.avif`)
    await sharp(base).resize({ width: w }).webp({ quality: 74 }).toFile(`public/img/quaid-${w}.webp`)
  }
})
// The owner's illustration, shown while the voice message plays. Only made smaller.
await step('orator', () => sharp('assets-src/quaid-speech.webp').resize({ width: 700 }).webp({ quality: 80, alphaQuality: 88 }).toFile('public/img/quaid-speech.webp'))
await step('produce', async () => {
  const jobs = {
    flour: ['flour.jpg', { lift: 0.2, mask: 'M16.8 37 C16.8 20 36 8.6 57 8.6 C80 8.6 98.5 22 98.5 40 C98.5 50 97 58 90 70 C82 84 74 95.3 56 95.6 C42 95.3 32 84 26 71 C19.4 60 17 50 16.8 37 Z' }],
    milk: ['milk.jpg', { mask: 'M25 13 C26 9 76 9 77 13 L75 60 L71.5 91 C70 97 34 97 32 91 L28 60 Z' }],
  }
  for (const [n, [f, o]] of Object.entries(jobs)) {
    const im = await (await cutout(f, o)).png().toBuffer()
    await sharp(im).resize({ width: 520, withoutEnlargement: true }).webp({ quality: 80, alphaQuality: 86 }).toFile(`public/img/${n}.webp`)
  }
})
await step('notices', async () => {
  for (const n of ['lahore-vegetables-2026-12-23', 'lahore-fruit-2026-12-23', 'lahore-dc-2026-08-03']) await sharp(`assets-src/notices/${n}.jpg`).webp({ quality: 72 }).toFile(`public/notices/${n}.webp`)
})

const EAN = { L: ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P: ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'] }
export function ean13(twelve) {
  const d = [...twelve].map(Number)
  const check = (10 - (d.reduce((s, x, i) => s + x * (i % 2 ? 3 : 1), 0) % 10)) % 10
  const all = [...d, check]
  const R = (n) => [...EAN.L[n]].map((b) => (b === '1' ? '0' : '1')).join('')
  const G = (n) => [...R(n)].reverse().join('')
  let bits = '101'
  for (let i = 1; i <= 6; i++) bits += EAN.P[all[0]][i - 1] === 'L' ? EAN.L[all[i]] : G(all[i])
  bits += '01010'
  for (let i = 7; i <= 12; i++) bits += R(all[i])
  return { code: all.join(''), bits: bits + '101' }
}
// The opening and the category tiles show these large.
await step('large cutouts', async () => {
  const jobs = { tomato: ['tomato.jpg', { t: 150, sat: 92, white: 236, shadow: 0, hole: [66, 14, 76, 31], clip: 'M0 0H100V46L87 46C86.5 55 80 64 70.6 66.6C70 76 63 85.6 53.500 85.8C44 85.6 36.500 79 34.900 70.4C24 70.2 12.700 60 12.700 48L0 48Z' }], onion: ['onion.jpg', { t: 176, sat: 44, shadow: 0 }], apple: ['apple.jpg', { mask: 'M47 12C62 12 76 19.500 82.600 32.500C87.600 42 88 56 84 67C79.500 80 66 93.400 49 93.400C35 93.400 24.500 85.500 18 74C12.500 63 10.200 50 13 39.500C17.500 22.500 31 12 47 12Z' }], banana: ['bananas.jpg', { t: 226, sat: 24, shadow: 0 }] }
  for (const [n, [f, o]] of Object.entries(jobs)) {
    const im = await (await cutout(f, { ...o, width: 1000, trim: 2, feather: 1 })).png().toBuffer()
    for (const [w, name] of [[860, `${n}-860`], [520, n]]) await sharp(im).resize({ width: w, withoutEnlargement: true }).webp({ quality: 78, alphaQuality: 84 }).toFile(`public/img/${name}.webp`)
  }
})
// Phones show these at about 110 px, so they get a much smaller file.
await step('small cutouts', async () => {
  for (const n of ['apple', 'banana', 'flour', 'milk', 'onion', 'tomato']) await sharp(`public/img/${n}.webp`).resize({ width: 280, withoutEnlargement: true }).webp({ quality: 78, alphaQuality: 80 }).toFile(`public/img/${n}-280.webp`)
})
await step('labels', async () => {
  // 200 to 299 is the range shops use for their own internal codes, so this cannot be a real product.
  const { code, bits } = ean13('200000162060')
  const bars = (x, y, w, h) => [...bits].map((b, i) => (b === '1' ? `<rect x="${x + i * w}" y="${y}" width="${w}" height="${h}" fill="#111"/>` : '')).join('')
  const label = (dates) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
  <rect width="1200" height="1500" fill="#6f7f76"/><rect x="60" y="50" width="1080" height="1400" fill="#fffdf6"/>
  <rect x="60" y="50" width="1080" height="250" fill="#0b4a3f"/>
  <text x="600" y="165" font-family="Georgia, serif" font-size="96" font-weight="700" fill="#fffdf6" text-anchor="middle">SUBAH TEA</text>
  <text x="600" y="245" font-family="Arial" font-size="46" fill="#fffdf6" text-anchor="middle">Strong black tea</text>
  <g font-family="Arial" fill="#141414" font-size="58">
  <text x="120" y="410" font-weight="700">NET WEIGHT: 250 g</text>
  <text x="120" y="510" font-weight="700">MRP Rs. 620.00</text>
  ${dates}
  <text x="120" y="810">BATCH NO: SB 1126</text>
  </g>
  <text x="120" y="905" font-family="Arial" font-size="38" fill="#333">Store in a cool, dry place.</text>
  <rect x="170" y="960" width="860" height="330" fill="#fff"/>${bars(220, 985, 8, 230)}
  <text x="600" y="1270" font-family="Arial" font-size="50" fill="#111" text-anchor="middle" letter-spacing="10">${code}</text>
  <text x="600" y="1390" font-family="Arial" font-size="42" font-weight="700" fill="#9c341f" text-anchor="middle">SAMPLE LABEL. NOT A REAL PRODUCT</text></svg>`
  const good = label('<text x="120" y="610">MFG DATE: 10 NOV 2026</text><text x="120" y="710" font-weight="700">EXPIRY DATE: 09 NOV 2028</text>')
  await sharp(Buffer.from(good)).jpeg({ quality: 84 }).toFile('public/samples/tea-label.jpg')
  const bad = label('<text x="120" y="610">MFG DATE: 10 NOV 2026</text><text x="120" y="710" font-weight="700">EXPIRY DATE:</text>')
  const smear = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="520" height="110"><text x="10" y="78" font-family="Arial" font-weight="700" font-size="58" fill="#141414">09 NOV 2028</text></svg>')).blur(15).png().toBuffer()
  const wipe = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="560" height="110"><path d="M0 60 Q140 10 280 58 T560 40 V84 Q400 100 280 78 T0 90Z" fill="#fffdf6" opacity=".9"/></svg>')
  await sharp(await sharp(Buffer.from(bad)).png().toBuffer()).composite([{ input: smear, left: 560, top: 640 }, { input: wipe, left: 550, top: 645 }]).jpeg({ quality: 84 }).toFile('public/samples/tea-label-smudged.jpg')
  writeFileSync('public/samples/README.txt', `Fictional label "Subah Tea". Barcode ${code} is in the in-store range and belongs to no product.\n`)
})
await step('samples', async () => {
  for (const [n, f] of Object.entries({ tomato: 'tomato', apple: 'apple', 'apple-decayed': 'rotapple', banana: 'banana', onion: 'onion', potato: 'potato' })) await sharp(`${P}${f}.jpg`).rotate().resize({ width: 900, height: 900, fit: 'inside' }).jpeg({ quality: 78 }).toFile(`public/samples/${n}.jpg`)
  await sharp(`${P}tomato.jpg`).resize({ width: 700 }).blur(16).jpeg({ quality: 70 }).toFile('public/samples/blurred.jpg')
})
await step('icons', async () => {
  const mark = (pad, bg = '#063C30') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${bg}"/><g transform="translate(${pad} ${pad}) scale(${(64 - 2 * pad) / 64})"><path d="M10 6H42L56 20V58H10Z" fill="#FAF7ED"/><path d="M42 6V20H56Z" fill="#B28B47"/><path d="M18 33H48M18 43H48" stroke="#063C30" stroke-width="4.5"/></g></svg>`
  writeFileSync('public/icons/icon.svg', mark(4))
  for (const [n, s, p] of [['icon-192', 192, 4], ['icon-512', 512, 4], ['maskable-512', 512, 11], ['apple-touch', 180, 6]]) await sharp(Buffer.from(mark(p))).resize(s, s).png().toFile(`public/icons/${n}.png`)
})
await step('runtime', async () => {
  for (const l of ['eng', 'urd']) writeFileSync(`public/ocr/${l}.traineddata`, gunzipSync(readFileSync(`assets-src/ocr/${l}.traineddata.gz`)))
  copyFileSync('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js')
  for (const v of ['simd-lstm', 'lstm', 'relaxedsimd-lstm']) copyFileSync(`node_modules/tesseract.js-core/tesseract-core-${v}.wasm.js`, `public/ocr/tesseract-core-${v}.wasm.js`)
  copyFileSync('node_modules/zxing-wasm/dist/reader/zxing_reader.wasm', 'public/vision/zxing_reader.wasm')
})
// The sunset is graded by brightness: shadows go to plum, middle tones to crimson and lights to gold, with more violet towards the top.
async function sunset(png) {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const top = [[0, [5, 3, 14]], [0.22, [36, 16, 66]], [0.45, [104, 28, 92]], [0.65, [206, 62, 84]], [0.85, [255, 150, 90]], [1, [255, 216, 160]]]
  const low = [[0, [8, 3, 8]], [0.22, [74, 16, 34]], [0.45, [196, 44, 36]], [0.65, [250, 110, 30]], [0.85, [255, 190, 70]], [1, [255, 238, 170]]]
  const ramp = (stops) => Array.from({ length: 256 }, (_, v) => {
    const x = v / 255
    const i = Math.max(1, stops.findIndex(([at]) => at >= x))
    const [[from, a], [to, b]] = [stops[i - 1], stops[i]]
    return a.map((c, k) => c + ((b[k] - c) * (x - from)) / (to - from))
  })
  const [A, B] = [ramp(top), ramp(low)]
  const out = Buffer.alloc(data.length)
  for (let i = 0; i < data.length; i += 3) {
    const f = Math.min(1, Math.max(0, (i / data.length - 0.08) / 0.6))
    const light = Math.round(255 * ((0.35 * data[i] + 0.55 * data[i + 1] + 0.1 * data[i + 2]) / 255) ** 1.14)
    for (let k = 0; k < 3; k++) out[i + k] = (A[light][k] * (1 - f) + B[light][k] * f) * 0.78 + data[i + k] * 0.2
  }
  return sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer()
}
// Page backgrounds. Crops leave out faces, foreign prices and shop names, and the tone is deepened so text stays readable.
await step('backgrounds', async () => {
  const jobs = {
    home: { box: [0, 0.06, 1, 0.9], b: 1, sunset: true, tall: 0.6 },
    shops: { box: [0, 0.04, 1, 0.86], b: 0.8, tall: 0.56 },
    basket: { box: [0, 0.03, 1, 0.9], b: 0.95, tall: 0.6 },
    receipts: { box: [0, 0.04, 1, 0.94], b: 0.86, tall: 0.5 },
    vegetable: { box: [0, 0.13, 1, 0.84], b: 0.86, tall: 0.36 },
    fruit: { box: [0.44, 0.34, 0.5, 0.26], b: 0.8, tall: 0.5, soft: 9 },
    grocery: { box: [0, 0.12, 0.57, 0.72], b: 0.8, tall: 0.4 },
  }
  for (const [n, j] of Object.entries(jobs)) {
    const src = `assets-src/bg/${n}.jpg`
    const { data, info } = await sharp(src).rotate().toBuffer({ resolveWithObject: true })
    const [x, y, w, h] = j.box.map((v, i) => Math.round(v * (i % 2 ? info.height : info.width)))
    let cut = await sharp(data).extract({ left: x, top: y, width: Math.min(w, info.width - x), height: Math.min(h, info.height - y) }).modulate({ brightness: j.b, saturation: 1.1 }).blur(j.soft ?? 0.3).toBuffer()
    if (j.sunset) cut = await sunset(await sharp(cut).resize({ width: 2600 }).png().toBuffer())
    await sharp(cut).resize(1760, 1060, { fit: 'cover' }).avif({ quality: 46 }).toFile(`public/bg/${n}.avif`)
    const c = await sharp(cut).metadata()
    const tw = Math.min(c.width, Math.round(c.height * 0.5))
    await sharp(cut).extract({ left: Math.round((c.width - tw) * j.tall), top: 0, width: tw, height: c.height }).resize(760, 1520, { fit: 'cover' }).avif({ quality: 44 }).toFile(`public/bg/${n}-tall.avif`)
  }
})
