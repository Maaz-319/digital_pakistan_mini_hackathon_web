import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";

export const phone = { width: 360, height: 740 };

// Next.js keeps the pages visited before in the document, hidden. These two skip them.
export function field(page: Page, label: string | RegExp): Locator {
  const options = { exact: typeof label === "string" };
  return page.getByRole("main").getByLabel(label, options).filter({ visible: true });
}

export async function expectText(page: Page, text: string): Promise<void> {
  const found = page.getByRole("main").getByText(text).filter({ visible: true });
  await expect(found.first()).toBeVisible();
}

/** Where the sale or the load on this page stands now. */
export function currentStep(page: Page): Locator {
  return page
    .getByRole("main")
    .locator('[aria-current="step"]')
    .filter({ visible: true });
}

export async function pageOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

export async function expectNoAccessibilityViolations(page: Page): Promise<void> {
  // Next.js adds the title of the next page a moment after the page itself.
  await expect(page).toHaveTitle(/./);
  // A colour in the middle of its 150 ms transition is not the colour people read.
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(({ effect }) => effect?.getTiming().iterations !== Infinity)
        .map(({ finished }) => finished),
    ),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // Next.js adds its own development button to the page.
    .exclude("nextjs-portal")
    .analyze();
  expect(
    violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html)}`),
  ).toEqual([]);
}

/** docs/UI_UX_DESIGN_SYSTEM.md section 3, "Rules for Nastaliq". */
export async function expectNoClippedUrdu(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  expect(await pageOverflow(page)).toBe(0);

  const problems = await page.evaluate(() => {
    const found: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const element = walker.currentNode.parentElement;
      const text = walker.currentNode.textContent?.trim() ?? "";
      if (!element || !/[\u0600-\u06FF]/.test(text)) continue;
      if (element.closest("script, style, .sr-only")) continue;
      const style = getComputedStyle(element);
      if (!style.fontFamily.includes("Nastaliq")) found.push(`font: ${text}`);
      if (parseFloat(style.lineHeight) < 2.2 * parseFloat(style.fontSize)) {
        found.push(`line height: ${text}`);
      }
      for (
        let box: HTMLElement | null = element;
        box && box !== document.body;
        box = box.parentElement
      ) {
        const { overflowX, overflowY } = getComputedStyle(box);
        const clipsX = overflowX !== "visible" && box.scrollWidth > box.clientWidth;
        const clipsY = overflowY !== "visible" && box.scrollHeight > box.clientHeight;
        if (clipsX || clipsY) found.push(`clipped: ${text}`);
      }
    }
    return found;
  });
  expect(problems).toEqual([]);
}
