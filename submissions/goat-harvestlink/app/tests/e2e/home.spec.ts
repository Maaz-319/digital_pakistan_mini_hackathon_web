import { expect, test } from "@playwright/test";

test("opens the landing page with the security headers", async ({ page }) => {
  const response = await page.goto("/");

  await expect(page).toHaveURL("/en");
  await expect(page).toHaveTitle("HarvestLink");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  const headers = response?.headers() ?? {};
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["content-security-policy"]).toBe("frame-ancestors 'none'");
  expect(headers["permissions-policy"]).toContain("camera=()");
});
