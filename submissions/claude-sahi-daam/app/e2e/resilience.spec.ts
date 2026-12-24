// What happens when things go wrong. Provider replies here are stand-ins, so failures can be repeated.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import type { Page } from '@playwright/test'
import { allowLostConnection, back, expect, jumpToCheckout, plain, see, setQuote, test } from './helpers.ts'

const LIVE = { ai: { configured: true, provider: 'standin', textModel: 't', visionModel: 'v' } }
const live = async (page: Page, answers: Record<string, (body: any, n: number) => unknown>) => {
  const calls: { route: string; body: any }[] = []
  await page.route('**/api/health', (r) => r.fulfill({ json: LIVE }))
  await page.route('**/api/ai/*', async (r) => {
    const route = r.request().url().split('/').at(-1)!
    const body = r.request().postDataJSON()
    calls.push({ route, body })
    const a = await answers[route]!(body, calls.filter((c) => c.route === route).length)
    await r.fulfill({ json: 'error' in (a as object) ? { ok: false, requestId: body.requestId, ...(a as object) } : { ok: true, requestId: body.requestId, tripRevision: body.tripRevision, provider: 'standin', model: 'v', ms: 5, result: a } })
  })
  return calls
}
const openScan = async (page: Page) => {
  await page.goto('/prices')
  await page.locator('.dock button').first().click()
  await page.locator('.scan').waitFor()
}

test('the scanner follows the pixels, not the file name', async ({ page }) => {
  await openScan(page)
  const as = (file: string) => ({ name: 'tomato.jpg', mimeType: 'image/jpeg', buffer: readFileSync(`public/samples/${file}.jpg`) })
  const input = page.locator('.stage input[type=file]')
  await input.setInputFiles(as('banana'))
  await see(page, '.found-name', /^Bananas$/)
  await input.setInputFiles(as('apple'))
  await see(page, '.found-name', /^Apples$/)
  await input.setInputFiles(as('blurred'))
  await see(page, '.found', /The photo is blurred.*Unable to assess/)
  await input.setInputFiles(as('tea-label'))
  await see(page, '.found', /could not tell.*do not see a fruit or vegetable/)
  await input.setInputFiles(as('apple-decayed'))
  await see(page, '.look-word', /Marked or decaying/)
  await see(page, '.look', /cannot show whether food is safe/)
})

test('bad files are explained and can be replaced', async ({ page }) => {
  await openScan(page)
  const input = page.locator('.stage input[type=file]')
  await input.setInputFiles({ name: 'x.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a picture') })
  await see(page, '.problem', /could not be opened/)
  await input.setInputFiles({ name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF') })
  await see(page, '.problem', /not a photo/)
  await input.setInputFiles('public/samples/onion.jpg')
  await see(page, '.found-name', /^Onions$/)
})

test('an unreadable date stays unknown, and a correction survives another scan', async ({ page }) => {
  await openScan(page)
  await page.locator('.stage .seg label').nth(1).click()
  await page.locator('.samples-row button').nth(1).click()
  await expect(page.getByTestId('field-mfg')).toHaveValue('2026-11-10', { timeout: 50_000 })
  await expect(page.getByTestId('field-end')).toHaveValue('')
  await see(page, '[data-testid=date-state]', /Date unknown/)
  await page.getByTestId('field-name').fill('My corrected tea')
  await page.getByTestId('field-end').fill('2028-11-30')
  await page.locator('.samples-row button').first().click()
  await expect(page.getByTestId('field-name')).toHaveValue('My corrected tea', { timeout: 45_000 })
  await expect(page.getByTestId('field-end')).toHaveValue('2028-11-30')
})

test('the camera works, and a blocked or missing camera is explained', async ({ page, context }) => {
  await context.grantPermissions(['camera'])
  await openScan(page)
  await page.getByRole('button', { name: 'Open camera' }).click()
  await page.locator('.shutter:not(:disabled)').click()
  await page.locator('.found').waitFor()
  await back(page)
  expect(await page.evaluate(() => [...document.querySelectorAll('video')].length)).toBe(0)
  for (const [name, text] of [['NotAllowedError', /camera is blocked/], ['NotFoundError', /No camera was found/], ['NotReadableError', /Another app is using/]] as const) {
    await page.evaluate((n) => (navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', n))), name)
    await page.locator('.dock button').first().click()
    await page.getByRole('button', { name: 'Open camera' }).click()
    await see(page, '.problem', text)
    await back(page)
  }
})

test('location: allowed, refused, and outside Lahore', async ({ page, context }) => {
  await page.goto('/shops')
  await page.evaluate(() => (navigator.geolocation.watchPosition = (_ok, no) => (no!({ code: 1, PERMISSION_DENIED: 1 } as GeolocationPositionError), 1)))
  await page.getByRole('button', { name: 'Use my live location' }).click()
  await see(page, '.private', /Location is off/)
  await page.locator('.areapick select').selectOption('Gulberg')
  await expect(page.locator('.slist li')).toHaveCount(8)
  await see(page, '.private', /Measuring from Gulberg/)
  await context.grantPermissions(['geolocation'])
  await context.setGeolocation({ latitude: 24.86, longitude: 67.0 })
  await page.reload()
  await page.getByRole('button', { name: 'Use my live location' }).click()
  await see(page, '.private', /outside Lahore/)
  await context.setGeolocation({ latitude: 31.512, longitude: 74.343 })
  await page.getByRole('button', { name: 'Use my live location' }).click()
  await see(page, '.private', /Measuring from your location/)
  // One press also opens the map at the shopper's own place.
  await expect(page.locator('.map .pin.me.live')).toBeVisible()
  await see(page, '.map .me-tip', /You are here/)
  await page.locator('.slist li button').first().click()
  const u = new URL((await page.getByTestId('directions').getAttribute('href'))!)
  // The shop goes to Google by name. The shopper's own position is not sent: Google finds it by itself.
  expect(u.searchParams.has('origin')).toBe(false)
  expect(decodeURIComponent(u.href).replaceAll('+', ' ')).toContain((await page.locator('.slist li.on b').first().innerText()).trim())
  // The device moves, and the page follows without another tap.
  const before = await page.locator('.slist li b').first().innerText()
  await context.setGeolocation({ latitude: 31.5679, longitude: 74.3074 })
  await expect(page.locator('.slist li b').first()).not.toHaveText(before)
  // Everything listed is in town, near the shopper.
  for (const d of await page.locator('.slist-fig').allInnerTexts()) expect(Number(/([\d.]+) km/.exec(d)?.[1] ?? 0)).toBeLessThanOrEqual(5)
  // Real shops never carry a made-up price.
  await see(page, '.slist', /No prices saved/)
})

test('two tabs cannot pay twice, and a changed basket must be checked again', async ({ page, context }) => {
  await jumpToCheckout(page)
  const other = await context.newPage()
  await other.goto('/basket')
  await other.locator('.lines').waitFor()
  await page.bringToFront()
  await page.locator('.receipt-foot .pay').click()
  await page.locator('.pay-layer .btn.main').click()
  await other.bringToFront()
  await other.locator('.bline .icon-btn').first().click()
  await see(other, '[data-testid=basket-total]', /^Rs 120$/)
  await page.bringToFront()
  await page.getByRole('button', { name: 'I paid the cashier' }).click()
  await see(page, '.pay-layer .error', /changed in another tab/)
  await page.locator('.pay-layer .btn.main').click()
  await page.getByRole('button', { name: 'I paid the cashier' }).click()
  await page.getByTestId('paid-left').waitFor()
  await expect(other.locator('.empty')).toBeVisible()
  await other.goto('/receipts')
  await expect(other.locator('.rcpt')).toHaveCount(3)
})

test('moving quickly between the sample and real records never mixes them', async ({ page }) => {
  await page.goto('/prices')
  await page.locator('.rows').waitFor()
  // Edits are fired in the same instant as each switch, which is when a slip would happen.
  await page.locator('.head-tools .icon-btn').last().click()
  await page.locator('.settings').getByRole('button', { name: /sample trip/ }).click()
  await page.locator('.note.sample').waitFor()
  for (let i = 0; i < 6; i++) {
    await page.locator('.tab:not(.to-home)').first().click()
    await page.locator('.prow .mark').first().waitFor()
    await page.evaluate(() => {
      const mark = () => document.querySelectorAll<HTMLElement>('.prow .mark')[1]!.click()
      mark()
      ;[...document.querySelectorAll<HTMLElement>('.note.sample button')].at(-1)!.click()
      mark()
      setTimeout(mark)
    })
    await expect(page.locator('.note.sample')).toHaveCount(0)
    await page.locator('.head-tools .icon-btn').last().click()
    await page.locator('.settings').getByRole('button', { name: /sample trip/ }).click()
    await page.locator('.note.sample').waitFor()
  }
  await page.waitForTimeout(400)
  const real = await page.evaluate(
    () =>
      new Promise<{ trips: { origin?: { label?: string }; lines: { reference?: { status?: string } }[] }[]; purchases: unknown[]; observations: unknown[] }>((ok) => {
        const r = indexedDB.open('sahi-daam')
        r.onsuccess = () => {
          const tx = r.result.transaction(['trips', 'purchases', 'observations'])
          const get = (n: string) => new Promise((done) => ((tx.objectStore(n).getAll() as IDBRequest).onsuccess = (e) => done((e.target as IDBRequest).result)))
          void Promise.all(['trips', 'purchases', 'observations'].map(get)).then(([trips, purchases, observations]) => ok({ trips, purchases, observations } as never))
        }
      }),
  )
  expect(real.purchases).toEqual([])
  expect(real.observations).toEqual([])
  expect(real.trips.filter((t) => t.origin?.label === 'sample' || t.lines.some((l) => l.reference?.status === 'sample'))).toEqual([])
})

test('drafts, undo and reload keep the shopper’s work', async ({ page }) => {
  await jumpToCheckout(page)
  await page.locator('.bline .icon-btn').first().click()
  await see(page, '[data-testid=basket-total]', /^Rs 120$/)
  await page.locator('.toast button').click()
  await see(page, '[data-testid=basket-total]', /^Rs 720$/)
  await page.locator('.tab:not(.to-home)').first().click()
  await page.locator('.prow-open').first().click()
  await setQuote(page, '95')
  await page.reload()
  await expect(page.locator('.slip .input.big').nth(1)).toHaveValue('95')
  await page.locator('.slip .input.big').nth(0).fill('-3')
  await see(page, '.slip-in', /cannot be less than zero/)
  await expect(page.locator('.slip-acts .btn.main')).toBeDisabled()
})

test('live AI: asks first, keeps both readings, and refuses invented figures', async ({ page }) => {
  test.setTimeout(100_000)
  const calls = await live(page, {
    package: () => ({ name: 'Subah Tea', size: '250 g', barcode: null, mrpRupees: 620, mfg: { value: '2026-11-10', text: '10 NOV 2026' }, end: { value: '2027-11-09', text: '09 NOV 2027', kind: 'expiry' }, batch: null, unreadable: [] }),
    ask: (b, n) => (n === 1 ? { raw: { a: 1 }, text: '', calls: [{ id: 'c1', name: 'explain_difference', args: { product: 'tomato' } }] } : n === 2 ? { raw: { a: 2 }, text: 'The shop total is Rs 120 and the listed total is Rs 90, so it is Rs 30 more.', calls: [] } : { raw: { a: 3 }, text: 'It should really cost Rs 55.', calls: [] }),
  })
  await jumpToCheckout(page)
  await page.locator('.dock button').first().click()
  await page.locator('.stage .seg label').nth(1).click()
  await page.locator('.samples-row button').first().click()
  await page.getByRole('button', { name: 'Check with live AI' }).click({ timeout: 50_000 })
  expect(calls).toHaveLength(0)
  await see(page, '.consent', /sent once.*Your location, budget and name are not sent/)
  await page.getByRole('button', { name: 'Send it' }).click()
  // OCR read 2028 and the stand-in says 2027, so the shopper has to choose.
  await see(page, '.clash', /On this device: 2028-11-09.*Live AI: 2027-11-09/)
  await expect(page.getByTestId('field-end')).toHaveValue('')
  await page.locator('.clash .chip').first().click()
  await expect(page.getByTestId('field-end')).toHaveValue('2028-11-09')
  expect(Object.keys(calls[0]!.body).sort()).toEqual(['images', 'requestId', 'tripRevision'])
  await back(page)

  await page.locator('.dock button').nth(1).click()
  await page.locator('.ask-in .check input').check()
  const box = page.locator('.ask-in .input')
  await box.fill('Why Rs 30?')
  await box.press('Enter')
  await see(page, '.helper >> nth=-1', /so it is Rs 30 more.*Answered by standin/)
  const sent = calls.filter((c) => c.route === 'ask')[1]!.body
  expect(sent.turns[1].raw).toEqual({ a: 1 })
  expect(JSON.parse(sent.turns[2].results[0].output)).toMatchObject({ difference: 'Rs 30' })
  expect(JSON.stringify(sent)).not.toMatch(/31\.59|74\.3/)
  await box.fill('What is the real price?')
  await box.press('Enter')
  await see(page, '.helper >> nth=-1', /could not be used, so it was not shown.*worked out on your device/)
  expect(plain(await page.locator('.ask-log').innerText())).not.toContain('Rs 55')
})

test('live AI: timeouts, late answers and declined consent leave the work intact', async ({ page }) => {
  const calls = await live(page, {
    produce: () => ({ error: 'timeout' }),
    rank: async (b) => {
      await new Promise((ok) => setTimeout(ok, 900))
      return { ranked: [{ id: b.candidates[1].id, reason: 'This keeps you inside the budget.' }] }
    },
  })
  await jumpToCheckout(page)
  await page.locator('.dock button').first().click()
  await page.locator('.samples-row button').first().click()
  await see(page, '.found-name', /^Tomatoes$/)
  await page.getByRole('button', { name: 'Check with live AI' }).click()
  await page.getByRole('button', { name: 'Keep it on this device' }).click()
  expect(calls).toHaveLength(0)
  await page.getByRole('button', { name: 'Check with live AI' }).click()
  await page.getByRole('button', { name: 'Send it' }).click()
  await see(page, '.problem', /took too long/)
  await see(page, '.found-name', /^Tomatoes$/)
  await back(page)
  // The basket changes while the ranking is on its way, so the late answer is dropped.
  await page.getByRole('button', { name: 'Ask live AI to order these' }).click()
  await page.locator('.bline .icon-btn').first().click()
  await see(page, '.suggest-by', /basket changed/)
})

test('official list check: newer, same, and unreachable', async ({ page, quiet }) => {
  const reply = { checkedAt: '', pages: [{ key: 'vegetables', page: '', newest: { date: '2026-12-31', url: 'https://lahore.punjab.gov.pk/system/files?file=x.jpeg' } }] }
  await page.route('**/api/notices', (r) => r.fulfill({ json: reply }))
  await page.goto('/prices')
  await page.locator('.rows-src .link').click()
  await page.getByRole('button', { name: 'Look for a newer list' }).first().click()
  await see(page, '.notice', /newer list dated 31 December 2026 is out/)
  await page.unroute('**/api/notices')
  await page.route('**/api/notices', (r) => r.abort())
  await page.getByRole('button', { name: 'Look for a newer list' }).nth(1).click()
  await see(page, '.notice >> nth=1', /did not answer.*23 December 2026/)
  allowLostConnection(quiet)
})

test('importing a list checks it first and never calls it official', async ({ page }) => {
  await page.goto('/prices')
  await page.locator('.rows-src .link').click()
  await page.getByText('Import a list').click()
  const file = page.locator('.source input[type=file]')
  const csv = readFileSync('data/lahore-rates.csv', 'utf8')
  const [head, ...rows] = csv.trim().split('\n')
  const onion = rows.find((r) => r.includes(',onion,') && r.includes(',first,'))!
  await file.setInputFiles({ name: 'bad.csv', mimeType: 'text/csv', buffer: Buffer.from([head, onion.replace('lahore,', 'multan,')].join('\n')) })
  await see(page, '.source', /Nothing was changed.*multan/)
  await file.setInputFiles({ name: 'dup.csv', mimeType: 'text/csv', buffer: Buffer.from([head, onion, onion].join('\n')) })
  await see(page, '.source', /duplicate/)
  await file.setInputFiles({ name: 'ok.csv', mimeType: 'text/csv', buffer: Buffer.from([head, onion.replace('lhr-veg-2026-12-23', 'mine').replaceAll('2026-12-23', '2026-12-24').replace(/80\s*$/, '95')].join('\n')) })
  await see(page, '.source', /1 rates imported/)
  await back(page)
  await page.locator('.search input').fill('onion')
  await see(page, '.rows', /Rs 95/)
  await page.locator('.prow-open').first().click()
  await see(page, '.sourceline', /Your own import, not verified/)
})

test('works with the server switched off, including both scanners, and says when it is back', async ({ page, quiet }) => {
  test.setTimeout(110_000)
  // The browser's own offline switch does not reach the background worker, so a real server is started and stopped.
  const PORT = '4199'
  const start = async () => {
    const s = spawn(process.execPath, ['server/index.ts'], { env: { ...process.env, PORT }, stdio: 'ignore' })
    await expect.poll(() => fetch(`http://127.0.0.1:${PORT}/api/health`).then((r) => r.status, () => 0)).toBe(200)
    return s
  }
  const at = `http://127.0.0.1:${PORT}`
  let server = await start()
  try {
    await page.goto(`${at}/prices`)
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.locator('.head-tools .icon-btn').last().click()
    await page.getByRole('button', { name: 'Download now' }).click()
    await expect(page.locator('.settings')).toContainText('Ready to use without internet', { timeout: 40_000 })
    await back(page)
    server.kill()
    await expect.poll(() => fetch(at).then(() => 'up', () => 'down')).toBe('down')

    await page.goto(`${at}/basket`)
    await page.goto(`${at}/prices`)
    await page.locator('.rows').waitFor()
    await see(page, '.note.offline', /No internet/)
    await page.locator('.head-tools .icon-btn').last().click()
    await page.locator('.settings').getByRole('button', { name: /sample trip/ }).click()
    await page.locator('.sketch').waitFor()
    await page.locator('.note.sample button').nth(1).click()
    await see(page, '[data-testid=basket-total]', /^Rs 720$/)
    await page.locator('.dock button').first().click()
    await page.locator('.samples-row button').first().click()
    await see(page, '.found-name', /^Tomatoes$/)
    await page.locator('.stage .seg label').nth(1).click()
    await page.locator('.samples-row button').first().click()
    await expect(page.getByTestId('field-end')).toHaveValue('2028-11-09', { timeout: 40_000 })
    await back(page)
    // Paying needs no connection either.
    await page.locator('.receipt-foot .pay').click()
    await page.locator('.pay-layer .btn.main').click()
    await page.getByRole('button', { name: 'I paid the cashier' }).click()
    await page.getByTestId('paid-left').waitFor()
    await page.reload()
    await expect(page.locator('.empty')).toBeVisible()

    server = await start()
    await expect(page.locator('.note.offline')).toHaveCount(0, { timeout: 25_000 })
  } finally {
    server.kill()
  }
  allowLostConnection(quiet)
})

test('after a reconnect, a newer official list is mentioned but no price changes', async ({ page, quiet }) => {
  let up = false
  await page.route('**/api/health', (r) => (up ? r.fulfill({ json: { ai: { configured: false, provider: null, textModel: null, visionModel: null } } }) : r.abort()))
  await page.route('**/api/notices', (r) => r.fulfill({ json: { checkedAt: '', pages: [{ key: 'vegetables', page: '', newest: { date: '2026-12-31', url: 'https://lahore.punjab.gov.pk/x.jpeg' } }] } }))
  await page.goto('/prices')
  await see(page, '.note.offline', /No internet/)
  const before = plain(await page.locator('.rows').first().innerText())
  up = true
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await see(page, '.note.newer', /newer list dated 31 December 2026/)
  expect(plain(await page.locator('.rows').first().innerText())).toBe(before)
  await page.locator('.note.newer button').click()
  await see(page, '.notice', /Retail price list for vegetables/)
  allowLostConnection(quiet)
})

test.describe('first visit', () => {
  test.use({ prefs: { langChosen: false, seenTribute: false } })
  test('language leads into the mission, and the example never enters a trip', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.quote')).toContainText('Black-marketing')
    await expect(page.locator('.cite')).toContainText('11 August 1947')
    await page.locator('.langsw button').nth(1).click()
    await expect(page.locator('html')).toHaveAttribute('lang', 'ur')
    await see(page, '.mission h2', /اس تھیلی کی قیمت/)
    await page.getByTestId('example-weight').fill('500')
    await see(page, '.mission-slip', /80.*60.*20/)
    await page.locator('.tab:not(.to-home)').nth(2).click()
    await expect(page.locator('.receipt .empty')).toBeVisible()
  })
})
test.describe('voice', () => {
  test.use({ prefs: { lang: 'ur', voice: true } })
  test('a missing Urdu voice is stated, never replaced by an English one', async ({ page }) => {
    await page.addInitScript(() => {
      const spoken: string[] = []
      Object.assign(window, { spoken })
      speechSynthesis.getVoices = () => [{ lang: 'en-US', name: 'Test English' } as SpeechSynthesisVoice]
      speechSynthesis.speak = (u) => void spoken.push(u.lang)
    })
    await jumpToCheckout(page)
    await page.locator('.dock button').nth(1).click()
    await page.locator('.ask-in .chip').first().click()
    await see(page, '.speaking', /اردو آواز موجود نہیں/)
    expect(await page.evaluate(() => (window as unknown as { spoken: string[] }).spoken)).toEqual([])
  })
})
