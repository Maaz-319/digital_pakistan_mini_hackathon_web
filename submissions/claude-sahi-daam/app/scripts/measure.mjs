// Measures the production build like a basic phone on slow mobile data (1.6 Mbps, 150 ms delay). Needs `npm start` running.
// Usage: node scripts/measure.mjs [processor slowdown, 4 by default]
import { chromium } from '@playwright/test'
const base = 'http://127.0.0.1:4173'
const slow = Number(process.argv[2] ?? 4)
const b = await chromium.launch({ channel: 'chrome' })
const run = async (path, setup) => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block' })
  await c.addInitScript((seen) => {
    if (seen) localStorage.setItem('sahi-daam:prefs', JSON.stringify({ lang: 'en', langChosen: true, voice: false, cloud: null, seenTribute: true, district: 'lahore', glass: 'on' }))
    window.__v = { lcp: 0, cls: 0, long: 0, steps: [] }
    new PerformanceObserver((l) => l.getEntries().forEach((e) => ((__v.lcp = e.startTime), (__v.el = e.element?.className || e.element?.tagName), __v.steps.push(`${(e.startTime / 1000).toFixed(2)} s ${__v.el} "${(e.element?.textContent ?? '').slice(0, 30)}" ${e.size}`)))).observe({ type: 'largest-contentful-paint', buffered: true })
    new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (__v.cls += e.value))).observe({ type: 'layout-shift', buffered: true })
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (__v.long += Math.max(0, e.duration - 50)))).observe({ type: 'longtask', buffered: true })
  }, setup)
  const p = await c.newPage()
  const s = await c.newCDPSession(p)
  await s.send('Network.enable')
  await s.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 94_000 })
  await s.send('Emulation.setCPUThrottlingRate', { rate: slow })
  const files = new Map(); const size = new Map()
  s.on('Network.responseReceived', (e) => files.set(e.requestId, new URL(e.response.url).pathname))
  s.on('Network.loadingFinished', (e) => size.set(e.requestId, e.encodedDataLength))
  await p.goto(base + path)
  await p.waitForSelector(path === '/' ? '.console .btn.main' : '.rows', { timeout: 30_000 })
  await p.waitForLoadState('networkidle')
  await p.waitForTimeout(1500)
  const v = await p.evaluate(() => ({ ...__v, fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime }))
  const list = [...size].map(([id, n]) => [files.get(id) ?? '?', n]).filter(([f]) => f.startsWith('/') && !f.startsWith('/api')).sort((x, y) => y[1] - x[1])
  console.log(`\n${path}  first paint ${(v.fcp / 1000).toFixed(2)} s, LCP ${(v.lcp / 1000).toFixed(2)} s (${v.el}), CLS ${v.cls.toFixed(3)}, blocking ${Math.round(v.long)} ms, transfer ${Math.round(list.reduce((t, x) => t + x[1], 0) / 1024)} KB`)
  console.log(`   largest element so far: ${v.steps.join(', ')}`)
  for (const [f, n] of list.slice(0, 7)) console.log(`   ${String(Math.round(n / 1024)).padStart(4)} KB  ${f}`)
  if (path === '/prices') {
    await p.locator('.prow-open').first().click()
    const box = p.locator('.slip .input.big').nth(1)
    await box.waitFor()
    const ms = []
    for (const x of ['1', '12', '120', '125', '130', '140']) {
      ms.push(await box.evaluate((e, x) => new Promise((ok) => {
        const t = performance.now()
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, x)
        e.dispatchEvent(new Event('input', { bubbles: true }))
        requestAnimationFrame(() => setTimeout(() => ok(performance.now() - t)))
      }), x))
    }
    console.log(`   typing a price: slowest update ${Math.round(Math.max(...ms))} ms at ${slow}x slowdown`)
  }
  await c.close()
}
await run('/', false)
await run('/prices', true)
await b.close()
