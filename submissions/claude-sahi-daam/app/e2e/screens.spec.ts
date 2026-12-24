// Layout, accessibility and keyboard checks on every main screen, in both languages.
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { back, expect, jumpToCheckout, noOverflow, see, setQuote, test } from './helpers.ts'

/** `depth` is how many views should be open, so a view that is still loading is never skipped. */
const audit = async (page: Page, name: string, depth = 0) => {
  await expect(page.locator('dialog[open]')).toHaveCount(depth)
  // Views still fade in under reduced motion, so wait until the colours are at full strength.
  await page.waitForFunction(() => [...document.querySelectorAll('dialog[open] .panel, .toast')].every((e) => getComputedStyle(e).opacity === '1'))
  const axe = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
  // With a view open, the page behind it cannot be reached and has its own audit.
  if (depth) axe.include('dialog[open]:last-of-type')
  const r = await axe.analyze()
  expect.soft(r.violations.map((v) => `${name}: ${v.id} (${v.impact}) ${v.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} ${n.any[0]?.message ?? ''}`).join(' | ')}`)).toEqual([])
}
for (const lang of ['en', 'ur'] as const) {
  test.describe(lang, () => {
    // Reduced motion shows final states at once, so colours are measured at full strength.
    test.use({ prefs: { lang }, contextOptions: { reducedMotion: 'reduce' } })
    test(`pages and focused views pass the automated accessibility audit (${lang})`, async ({ page }) => {
      test.setTimeout(100_000)
      await page.goto('/')
      await page.locator('.brand').click()
      await expect(page.locator('.tribute')).toBeVisible()
      await audit(page, 'opening')
      await page.locator('.principle .btn').click()
      await audit(page, 'why', 1)
      await back(page)
      await page.locator('.tab:not(.to-home)').first().click()
      await page.locator('.rows').waitFor()
      await audit(page, 'prices')
      await page.locator('.prow-open').first().click()
      await setQuote(page, '110')
      await audit(page, 'slip', 1)
      await page.locator('.slip-acts .btn.line').click()
      await audit(page, 'show', 2)
      await back(page)
      await page.locator('.sourceline .link').click()
      await audit(page, 'source', 2)
      await back(page)
      await back(page)
      await page.locator('.dock button').first().click()
      await page.locator('.samples-row button').first().click()
      await page.locator('.found').waitFor()
      await audit(page, 'scan', 1)
      await back(page)
      await page.locator('.head-tools .icon-btn').last().click()
      await audit(page, 'settings', 1)
    })
    test(`the sample trip screens pass the audit (${lang})`, async ({ page }) => {
      test.setTimeout(100_000)
      await jumpToCheckout(page)
      await audit(page, 'basket')
      await page.locator('.dock button').nth(1).click()
      await page.locator('.ask-in .chip').first().click()
      await page.locator('.helper').waitFor()
      await audit(page, 'ask', 1)
      await back(page)
      await page.locator('.line-main').nth(1).click()
      await page.locator('.acts-more .link').first().click()
      await page.locator('.report').waitFor()
      await audit(page, 'report', 2)
      await back(page)
      await back(page)
      await page.locator('.receipt-foot .pay').click()
      await audit(page, 'pay', 1)
      await page.locator('.pay-layer .btn.main').click()
      await page.locator('.pay-layer .btn.main').click()
      await page.getByTestId('paid-left').waitFor()
      await audit(page, 'paid', 1)
      await page.locator('.pay-layer .link').last().click()
      await page.locator('.receipts').waitFor()
      await audit(page, 'receipts')
      await page.locator('.tab:not(.to-home)').nth(1).click()
      await page.locator('.slist li').first().waitFor()
      await audit(page, 'shops')
    })
  })
}

test('nothing scrolls sideways at any required size', async ({ page }) => {
  test.setTimeout(100_000)
  await jumpToCheckout(page)
  for (const lang of [0, 1]) {
    await page.locator('.langsw button').nth(lang).click()
    for (const [w, h] of [[320, 640], [360, 800], [390, 844], [768, 1024], [844, 390], [1366, 768], [1440, 900]] as const) {
      await page.setViewportSize({ width: w, height: h })
      for (const tab of [0, 1, 2, 3]) {
        await page.locator('.tab:not(.to-home)').nth(tab).click()
        await page.waitForTimeout(120)
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect.soft(over, `tab ${tab} at ${w}x${h}, language ${lang}`).toBeLessThanOrEqual(0)
      }
      await page.locator('.brand').click()
      // While pages change, the browser shows a picture of both, so the real page is checked after it.
      await expect(page.locator('html')).not.toHaveClass(/moving/)
      await noOverflow(page)
      // Nothing may lie over the portrait, and the header may not grow a third row.
      const [head, face] = await Promise.all([page.locator('.head').boundingBox(), page.locator('.portrait picture img').boundingBox()])
      const over = await page.locator('.portrait picture img').evaluate((img) => {
        const r = img.getBoundingClientRect()
        const seen = [0.3, 0.5, 0.7].flatMap((x) => [0.12, 0.3, 0.5].map((y) => document.elementFromPoint(r.x + r.width * x, r.y + r.height * y)))
        return seen.filter((e) => e && !e.closest('.portrait')).map((e) => e!.className.toString())
      })
      expect.soft(head!.height, `header at ${w}x${h}, language ${lang}`).toBeLessThanOrEqual(120)
      expect.soft(face!.y, `portrait below the header at ${w}x${h}, language ${lang}`).toBeGreaterThanOrEqual(head!.y + head!.height - 1)
      expect.soft(over, `over the portrait at ${w}x${h}`).toEqual([])
    }
  }
})

test('large text at 200% still fits', async ({ page }) => {
  await jumpToCheckout(page)
  await page.locator('.langsw button').nth(1).click()
  // Browser zoom halves the layout width.
  await page.setViewportSize({ width: 683, height: 384 })
  await noOverflow(page)
  await page.locator('.line-main').first().click()
  const cut = await page.evaluate(() => {
    const b = document.querySelector('.panel-body')!
    return b.scrollWidth - b.clientWidth
  })
  expect(cut).toBeLessThanOrEqual(0)
})

test('a price can be checked with the keyboard alone', async ({ page }, info) => {
  test.skip(info.project.name === 'phone', 'keyboard journey is for laptops')
  await page.goto('/prices')
  await page.locator('.rows').waitFor()
  await page.keyboard.press('Tab')
  await expect(page.locator('.skip')).toBeFocused()
  await page.locator('.search input').focus()
  await page.keyboard.type('tamatar')
  await page.locator('.prow-open').first().focus()
  await page.keyboard.press('Enter')
  await page.locator('.slip').waitFor()
  // Focus stays inside the open view.
  for (let i = 0; i < 30; i++) await page.keyboard.press('Tab')
  expect(await page.evaluate(() => !!document.activeElement?.closest('dialog') || document.activeElement === document.body)).toBe(true)
  await page.locator('.slip .input.big').nth(1).focus()
  await page.keyboard.type('100')
  await see(page, '.slip-out', /\+Rs 15/)
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog')).toHaveCount(0)
  await expect(page.locator('.prow-open').first()).toBeFocused()
})
