import { expect, test } from "@playwright/test";
import { expectNoAccessibilityViolations } from "../support/page-checks";

const paths = ["", "/sign-up", "/sign-in", "/gallery", "/gallery/shell/agent"];

for (const locale of ["en", "ur", "ur-Latn"]) {
  for (const path of paths) {
    test(`/${locale}${path} has no accessibility violations`, async ({ page }) => {
      await page.goto(`/${locale}${path}`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    });
  }
}

test("a dialog takes and returns the keyboard focus", async ({ page }) => {
  await page.goto("/en/gallery");
  const opener = page.getByRole("button", { name: "More" });
  const dialog = page.getByRole("dialog");
  // The key does nothing until React has taken over the server-rendered button.
  await expect(async () => {
    await opener.press("Enter");
    await expect(dialog).toBeVisible({ timeout: 1000 });
  }).toPass();

  await expect(dialog.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
});

test("the first Tab reaches the skip link", async ({ page }) => {
  await page.goto("/en");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
});
