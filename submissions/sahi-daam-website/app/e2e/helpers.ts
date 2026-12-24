import { expect, test as base, type Page } from '@playwright/test'

export type Prefs = Partial<{ lang: 'en' | 'ur'; langChosen: boolean; voice: boolean; cloud: boolean | null; seenTribute: boolean; district: string; glass: string }>
/** Fails a test on any uncaught error, console error or failed request to our own server. */
export const test = base.extend<{ prefs: Prefs; quiet: string[] }>({
  prefs: [{}, { option: true }],
  quiet: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('pageerror', (e) => problems.push(`uncaught: ${e.message}`))
      // Safari's engine mentions a page setting it does not know. It then ignores it, as intended.
      page.on('console', (m) => m.type() === 'error' && !m.text().includes('interactive-widget') && problems.push(`console: ${m.text()}`))
      page.on('response', (r) => r.status() >= 400 && r.url().includes('127.0.0.1') && problems.push(`${r.status()} ${r.url()}`))
      await use(problems)
      expect(problems).toEqual([])
    },
    { auto: true },
  ],
  page: async ({ page, prefs }, use) => {
    await page.addInitScript((p) => {
      if (!localStorage.getItem('sahi-daam:prefs')) localStorage.setItem('sahi-daam:prefs', JSON.stringify({ lang: 'en', langChosen: true, voice: false, cloud: null, seenTribute: true, district: 'lahore', glass: 'off', look: 2, ...p }))
    }, prefs)
    await use(page)
  },
})
export { expect }
/** Browsers log every failed request. Drops only those lines, and only where a test cuts the connection on purpose. */
export const allowLostConnection = (quiet: string[]) => void quiet.splice(0, quiet.length, ...quiet.filter((x) => !/net::ERR_(FAILED|CONNECTION_REFUSED|CONNECTION_RESET|EMPTY_RESPONSE)/.test(x)))
/** Text without the invisible direction marks. */
export const plain = (s: string | null) => (s ?? '').replace(/[\u2066-\u2069\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim()
export const see = async (page: Page, selector: string, text: string | RegExp) => expect.poll(async () => plain(await page.locator(selector).first().innerText())).toMatch(text)
export const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
export const startSample = async (page: Page) => {
  await page.goto('/prices')
  await page.locator('.head-tools .icon-btn').last().click()
  await page.locator('.settings').getByRole('button', { name: /sample trip|نمونہ خریداری آزمائیں/ }).click()
  await page.locator('.sketch').waitFor()
}
export const jumpToCheckout = async (page: Page) => {
  await startSample(page)
  await page.locator('.note.sample button').nth(1).click()
  await page.locator('.lines').waitFor()
}
/** Closes the top view and waits until it has really gone. */
export const back = async (page: Page) => {
  const n = await page.locator('dialog').count()
  await page.goBack()
  await expect(page.locator('dialog')).toHaveCount(Math.max(0, n - 1))
}
export const setQuote = async (page: Page, price: string) => {
  await page.locator('.slip .input.big').nth(1).fill(price)
}
