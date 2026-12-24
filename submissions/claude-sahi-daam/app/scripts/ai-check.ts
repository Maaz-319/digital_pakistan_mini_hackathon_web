// Checks every live AI feature against the configured provider. Usage: npm run test:ai
// Prints results and timings only. It never prints the key.
import { readFileSync } from 'node:fs'
import { aiConfig } from '../server/config.ts'
import { ask, DRAFT, PACKAGE, PRODUCE, RANK, TOOLS } from '../server/prompts.ts'
import { AiFailure, providerFor } from '../server/providers.ts'
import { draftOut, packageOut, produceOut, rankOut } from '../server/schemas.ts'

const c = aiConfig()
if (!c) {
  console.log('Live AI is NOT set up, so nothing was checked.\nCopy .env.example to .env, set AI_PROVIDER and AI_API_KEY, then run this again.')
  process.exit(2)
}
console.log(`Provider ${c.provider}, text model ${c.textModel}, vision model ${c.visionModel}\n`)
const p = providerFor(c)
const photo = (f: string) => [{ mime: 'image/jpeg', data: readFileSync(`public/samples/${f}.jpg`).toString('base64') }]
const signal = () => AbortSignal.timeout(60_000)
let failed = 0
const check = async (name: string, run: () => Promise<[boolean, string]>) => {
  const t = performance.now()
  try {
    const [ok, note] = await run()
    if (!ok) failed++
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(42)} ${((performance.now() - t) / 1000).toFixed(1)}s  ${note}`)
  } catch (e) {
    failed++
    console.log(`FAIL  ${name.padEnd(42)} ${((performance.now() - t) / 1000).toFixed(1)}s  ${e instanceof AiFailure ? `${e.code} ${e.message}` : 'unexpected error'}`)
  }
}
const produce = (f: string) => p.json({ system: PRODUCE, text: 'Describe the produce in this photo.', images: photo(f), schema: produceOut, name: 'produce', signal: signal() })
const label = (f: string) => p.json({ system: PACKAGE, text: 'Read this label.', images: photo(f), schema: packageOut, name: 'package', signal: signal() })

await Promise.all([
  check('Produce: tomatoes', async () => { const r = await produce('tomato'); return [r.productId === 'tomato', `${r.productId}, ${r.quality}`] }),
  check('Produce: banana', async () => { const r = await produce('banana'); return [r.productId === 'banana', `${r.productId}, ${r.quality}`] }),
  check('Produce: blurred photo is not over-read', async () => { const r = await produce('blurred'); return [r.image !== 'good' || r.confidence !== 'high', `${r.image}, ${r.confidence}`] }),
  check('Package: all fields', async () => { const r = await label('tea-label'); return [r.mrpRupees === 620 && r.mfg.value === '2026-11-10' && r.end.value === '2028-11-09', `MRP ${r.mrpRupees}, made ${r.mfg.value}, ends ${r.end.value}`] }),
  check('Package: smudged date stays empty', async () => { const r = await label('tea-label-smudged'); return [r.end.value === null, `ends ${r.end.value}`] }),
])
await Promise.all([
  check('Suggestions: ranking', async () => {
    const r = await p.json({ system: RANK, text: 'Language for reasons: Urdu script\nOver budget: yes\nIn the basket: Tea, 1 pack; Tomatoes, 750 g\nOptions:\n- recheck:1: Ask the seller to recheck the tomato rate. Basket Rs 690. Left Rs 10.\n- fit:1: Take 625 g of tomatoes. Basket Rs 700. Left Rs 0.', schema: rankOut, name: 'ranking', signal: signal() })
    return [r.ranked.length > 0 && r.ranked.every((x) => ['recheck:1', 'fit:1'].includes(x.id)), r.ranked.map((x) => x.id).join(' > ')]
  }),
  ...(['en', 'ur'] as const).map((l) =>
    check(`Helper: tool choice (${l === 'en' ? 'English' : 'Urdu'})`, async () => {
      const r = await p.step({ system: ask(l, 'Basket: Tomatoes (tomato), Tea (tea). Shop: none.'), turns: [{ role: 'user', text: l === 'en' ? 'Why is it Rs 30 more for the tomatoes?' : 'چائے بھی لینی ہے۔ باقی پیسوں میں کتنے گرام ٹماٹر لے سکتی ہوں؟' }], tools: TOOLS, signal: signal() })
      const want = l === 'en' ? 'explain_difference' : 'fit_budget'
      return [r.calls.some((x) => x.name === want && x.args.product === 'tomato'), r.calls.map((x) => x.name).join(', ') || 'no tool used']
    }),
  ),
  check('Report wording in both languages', async () => {
    const r = await p.json({ system: DRAFT, text: 'Type of report: price\nFacts:\n- Shop name: Sample Shop\n- Item (English): Tomatoes\n- Quantity: 750 g\n- Shop total: Rs 120\n- Total at listed rate: Rs 90\n- Difference: Rs 30', schema: draftOut, name: 'report', signal: signal() })
    return [/120/.test(r.en) && /[\u0600-\u06ff]/.test(r.ur), `${r.en.length} and ${r.ur.length} characters`]
  }),
])
console.log(failed ? `\n${failed} check(s) failed.` : '\nAll live checks passed.')
process.exit(failed ? 1 : 0)
