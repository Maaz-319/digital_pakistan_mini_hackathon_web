// Close-ups of the language selector: the real lens, the lens switched off, and the control used where the effect is not supported.
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'
import sharp from 'sharp'
mkdirSync('docs/captures', { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu'] })
const shots = []
for (const [name, query, scheme] of [['refracting', '?glass=on', {}], ['effect-off', '?glass=off', {}], ['reduced-transparency', '', { reducedTransparency: true }]]) {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
  const p = await c.newPage()
  if (scheme.reducedTransparency) await (await c.newCDPSession(p)).send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] })
  await p.goto(`http://127.0.0.1:4173/${query}`)
  await p.waitForTimeout(3500)
  const kind = await p.locator('.dock [data-glass]').getAttribute('data-glass')
  const box = await p.locator('.dock .lens').boundingBox()
  const clip = { x: box.x - 40, y: box.y - 46, width: box.width + 80, height: box.height + 80 }
  shots.push(await p.screenshot({ clip }))
  console.log(name, kind, `${Math.round(box.width)}x${Math.round(box.height)}`)
  await c.close()
}
await b.close()
const metas = await Promise.all(shots.map((s) => sharp(s).metadata()))
const w = Math.max(...metas.map((m) => m.width)); const h = metas[0].height + 24
await sharp({ create: { width: w, height: h * shots.length, channels: 3, background: '#808080' } }).composite(shots.map((input, i) => ({ input, left: 0, top: i * h }))).png().toFile('docs/captures/glass-comparison.png')
// The left rim, enlarged, lens above and effect off below.
const rim = await Promise.all(shots.slice(0, 2).map((s) => sharp(s).extract({ left: 60, top: 60, width: 190, height: 190 }).resize(760, 760, { kernel: 'lanczos3' }).png().toBuffer()))
await sharp({ create: { width: 1540, height: 760, channels: 3, background: '#808080' } }).composite(rim.map((input, i) => ({ input, left: i * 780, top: 0 }))).png().toFile('docs/captures/glass-close-up.png')
