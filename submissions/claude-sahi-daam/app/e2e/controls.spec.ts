// Presses every kind of control, in odd orders, to find crashes that a tidy journey would miss.
import type { Page } from '@playwright/test'
import { back, expect, jumpToCheckout, see, setQuote, test } from './helpers.ts'

test('every action on a real price slip opens its view', async ({ page }) => {
  await page.goto('/prices')
  await page.locator('.prow-open').first().click()
  await setQuote(page, '70')
  await see(page, '.slip-out', /Below the list/)
  for (const [name, view] of [['Show shopkeeper', '.show'], ['Report to PERA', '.report'], ['Save this price', ''], ['Ask about this price', '.ask'], ['See the source', '.source']] as const) {
    await page.locator('dialog[open]').getByRole('button', { name, exact: true }).click()
    await expect(page.locator('dialog[open]')).toHaveCount(2)
    if (view) await expect(page.locator(view)).toBeVisible()
    await back(page)
  }
  await page.getByRole('button', { name: 'Save this price' }).click()
  const box = page.locator('dialog[open]').last()
  await box.locator('.btn.main').click()
  await expect(box).toContainText('Write the name of the shop.')
  await box.locator('input.input').first().fill('Chacha Sabzi')
  await box.locator('.btn.main').click()
  await expect(page.locator('dialog[open]')).toHaveCount(1)
  await back(page)
  await page.locator('.tab:not(.to-home)').nth(3).click()
  await see(page, '.receipts', /Tomatoes.*Rs 70 per kg.*Chacha Sabzi/)
  // Nobody said where this shop is, so no distance is shown and Google Maps searches for the name.
  await page.locator('.tab:not(.to-home)').nth(1).click()
  await page.locator('.areapick select').selectOption('Gulberg')
  await page.getByRole('button', { name: /Chacha Sabzi/ }).click()
  await see(page, '.slist', /Chacha Sabzi.*location not known/)
  expect(new URL((await page.getByTestId('directions').getAttribute('href'))!).searchParams.get('destination')).toBe('Chacha Sabzi, Lahore')
})

/** Presses random visible controls inside the page, which allows hundreds of presses in twenty seconds. */
const wander = async (page: Page, seed: number, ms: number) => {
  let x = seed
  const random = (n: number) => ((x = (x * 48271) % 2147483647), x % n)
  const trail: string[] = []
  const end = Date.now() + ms
  while (Date.now() < end) {
    const roll = [random(100000), random(100), random(7)]
    const name = await page
      .evaluate(([pick, dice, value]) => {
        const top = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body
        const seen = (e: Element) => (e as HTMLElement).checkVisibility({ opacityProperty: false, visibilityProperty: true }) && !(e as HTMLButtonElement).disabled
        // Links that leave the app, printing, downloads and the camera belong to other tests.
        const all = [...top.querySelectorAll<HTMLElement>('button, a[href]:not([target]), input[type=radio], input[type=checkbox], summary, select')].filter((e) => seen(e) && !/print|download|camera|show the map|پرنٹ|ڈاؤن لوڈ|کیمرہ|نقشہ دکھائیں/i.test(e.textContent + (e.getAttribute('aria-label') ?? '')))
        const box = [...top.querySelectorAll<HTMLInputElement>('input[inputmode], input[type=search], textarea')].filter(seen)
        if (dice! < 25 && box.length) {
          const e = box[pick! % box.length]!
          const text = ['750', '0', '-4', '١٢٠', '1.5', '99999999', ''][value!]!
          Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, text)
          e.dispatchEvent(new Event('input', { bubbles: true }))
          return `typed "${text}"`
        }
        // Back is allowed only while there is still a page of ours behind this one.
        const behind = (window as unknown as { navigation: { currentEntry: { index: number } } }).navigation.currentEntry.index > 1
        if (behind && (dice! < 34 || !all.length)) return history.back(), 'back'
        if (!all.length) return 'nothing'
        const e = all[pick! % all.length]!
        if (e instanceof HTMLSelectElement) {
          e.selectedIndex = pick! % e.options.length
          e.dispatchEvent(new Event('change', { bubbles: true }))
        } else e.click()
        return (e.getAttribute('aria-label') || e.closest('label')?.textContent || e.textContent || '?').replace(/\s+/g, ' ').slice(0, 40)
      }, roll)
      .catch(() => 'moved')
    trail.push(name)
    await page.waitForTimeout(25)
    if (!page.url().startsWith('http://127.0.0.1')) await page.goto('/prices')
    if (await page.getByText(/This part did not load|یہ حصہ نہیں کھل سکا/).count()) throw new Error(`A screen crashed after: ${trail.slice(-8).join(' > ')}`)
  }
  return trail
}
for (const [i, lang] of (['en', 'ur'] as const).entries()) {
  test.describe(`wandering in ${lang}`, () => {
    test.use({ prefs: { lang }, contextOptions: { reducedMotion: 'reduce' } })
    for (const mode of ['real', 'sample'] as const) {
      test(`${mode} records`, async ({ page, quiet }) => {
        test.setTimeout(80_000)
        await page.route(/^https:/, (r) => r.abort())
        await page.route('**/api/notices', (r) => r.fulfill({ json: { checkedAt: '', pages: [] } }))
        if (mode === 'sample') await jumpToCheckout(page)
        else await page.goto('/prices')
        const trail = await wander(page, 7001 + i * 911 + (mode === 'real' ? 0 : 37), 20_000)
        console.log(`${lang} ${mode}: ${trail.length} controls pressed`)
        expect(quiet, `after: ${trail.slice(-8).join(' > ')}`).toEqual([])
      })
    }
  })
}
