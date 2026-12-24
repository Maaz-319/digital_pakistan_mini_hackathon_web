// The first seconds: the ready-made opening, taps made before the app is ready, addresses opened directly, and the lens.
import { expect, see, test } from './helpers.ts'

test.describe('before any script has loaded', () => {
  test.use({ prefs: { langChosen: false, seenTribute: false } })
  test('the quotation, portrait and controls are already on the page', async ({ page }) => {
    await page.route('**/assets/*.js', () => {})
    await page.goto('/', { waitUntil: 'commit' })
    await expect(page.locator('.quote')).toContainText('Black-marketing')
    await expect(page.locator('.portrait picture img')).toBeVisible()
    await expect(page.locator('.langsw button')).toHaveCount(2)
    // A rate depends on the date, so none may be baked into the page.
    await expect(page.locator('body')).not.toContainText(/official rate|No internet/)
    expect(await page.locator('.tab:not(.to-home)').first().getAttribute('href')).toBe('/prices')
  })
  test('a price typed and a tap made too early are carried out, not lost', async ({ page }) => {
    let let_go = () => {}
    const wait = new Promise<void>((ok) => (let_go = ok))
    await page.route('**/assets/index-*.js', async (r) => (await wait, r.continue()))
    await page.goto('/', { waitUntil: 'commit' })
    await page.locator('.strip input').fill('160')
    await page.locator('.strip .btn.main').click()
    let_go()
    await expect(page.locator('.slip .input.big').nth(1)).toHaveValue('160')
    await see(page, '.slip-out', /Rs 120 .*Rs 60/)
  })
})
test('a returning shopper still lands on the homepage with the portrait', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveURL(/\/$/)
  await expect(page.locator('.portrait picture img')).toBeVisible()
  await page.locator('.tab:not(.to-home)').first().click()
  await expect(page.locator('.rows')).toBeVisible()
  await page.locator('.to-home').click()
  await expect(page.locator('.portrait picture img')).toBeVisible()
})
test('every address opens directly, and unknown ones do not pretend to exist', async ({ page, request }) => {
  for (const [path, seen] of [['/prices', 'What are you buying?'], ['/shops', 'Where to buy'], ['/basket', 'Your basket'], ['/receipts', 'Receipts']] as const) {
    await page.goto(path)
    await expect(page.locator('main h1')).toHaveText(seen)
    await page.reload()
    await expect(page.locator('main h1')).toHaveText(seen)
  }
  expect((await request.get('/secret')).status()).toBe(404)
  expect((await request.get('/..%2f.env')).status()).toBe(404)
  expect((await request.get('/server/config.ts')).status()).toBe(404)
})
test.describe('the lens', () => {
  test.use({ prefs: { glass: 'on' } })
  test('it can see the page behind it, so lines really bend', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'other browsers get the solid control')
    await page.goto('/prices')
    const lens = page.locator('.dock [data-glass=refracting]')
    await expect(lens).toBeVisible()
    // A blended child would make Chrome isolate the group, and the lens would bend nothing.
    expect(await lens.evaluate((e) => [...e.querySelectorAll('*')].filter((x) => getComputedStyle(x).mixBlendMode !== 'normal').length)).toBe(0)
    expect(await lens.evaluate((e) => [...e.querySelectorAll('*')].some((x) => getComputedStyle(x).backdropFilter !== 'none' && getComputedStyle(x).filter.startsWith('url')))).toBe(true)
    // Its words sit on a solid layer.
    expect(await lens.locator('.lens-in').evaluate((e) => getComputedStyle(e).backgroundColor)).not.toMatch(/rgba|transparent|\/ 0/)
  })
})
test.describe('the lens steps aside', () => {
  test.use({ prefs: { glass: 'auto' }, contextOptions: { forcedColors: 'active' } })
  test('high contrast mode gets a plain bordered control of the same size', async ({ page }) => {
    await page.goto('/prices')
    const dock = page.locator('.dock [data-glass]')
    await expect(dock).toHaveAttribute('data-glass', 'solid')
    const box = (await dock.boundingBox())!
    expect([Math.round(box.width), Math.round(box.height)]).toEqual([430, 78])
    expect(await dock.evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe('1px')
  })
})

test('the voice message shows the speaker while it plays and brings the portrait back after it', async ({ page }) => {
  await page.goto('/')
  const live = page.locator('.portrait[data-live]')
  await expect(page.locator('.orator')).toBeAttached()
  await expect(live).toHaveCount(0)
  await page.locator('.vnote-play').click()
  await expect(live).toHaveCount(1)
  await expect(page.locator('.portrait figcaption')).toHaveText(/illustration/)
  // Sliding moves within the message and does not stop it.
  await page.locator('.vnote-wave input').fill('60')
  await page.waitForTimeout(400)
  await expect(live).toHaveCount(1)
  expect(Number(await page.locator('.vnote-wave input').inputValue())).toBeGreaterThan(50)
  await page.locator('.vnote-play').click()
  await expect(live).toHaveCount(0)
  // At its end the message goes back to the start by itself.
  await page.locator('.vnote-wave input').fill('97')
  await page.locator('.vnote-play').click()
  await expect(live).toHaveCount(1)
  await expect(live).toHaveCount(0)
  await expect(page.locator('.vnote-wave input')).toHaveValue('0')
})
