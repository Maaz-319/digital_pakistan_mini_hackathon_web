import { expect, test } from "@playwright/test";
import { expectNoClippedUrdu, pageOverflow, phone } from "../support/page-checks";

const languages = [
  { locale: "en", dir: "ltr", heading: "Sell where the farmer keeps the most" },
  { locale: "ur", dir: "rtl", heading: "وہاں بیچیں جہاں کسان کو سب سے زیادہ بچے" },
  {
    locale: "ur-Latn",
    dir: "ltr",
    heading: "Wahan Baichein Jahan Kisaan Ko Sab Se Zyada Bachay",
  },
] as const;

for (const { locale, dir, heading } of languages) {
  test(`shows ${locale} with the right language and direction`, async ({ page }) => {
    await page.setViewportSize(phone);
    await page.goto(`/${locale}`);

    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.locator("html")).toHaveAttribute("dir", dir);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    expect(await pageOverflow(page)).toBe(0);
  });
}

test("a phone number keeps its order in an Urdu sentence", async ({ page }) => {
  await page.goto("/ur/sign-up");
  const position = (text: string) =>
    page.locator('[id$="phone-note"]').evaluate((note, part) => {
      const node = note.firstChild!;
      const range = document.createRange();
      const start = node.textContent!.indexOf(part);
      range.setStart(node, start);
      range.setEnd(node, start + part.length);
      return range.getBoundingClientRect().left;
    }, text);
  expect(await position("0300")).toBeLessThan(await position("1234567"));
});

test("switching language keeps the page and its filters", async ({ page }) => {
  await page.goto("/en/gallery?crop=potato&page=2");
  await page.getByRole("link", { name: "اردو" }).click();

  await expect(page).toHaveURL("/ur/gallery?crop=potato&page=2");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ur");
});

test("remembers the chosen language on the next visit", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("link", { name: "Roman Urdu" }).click();
  await expect(page).toHaveURL("/ur-Latn");

  await page.goto("/");
  await expect(page).toHaveURL("/ur-Latn");
});

test("downloads the large Urdu font only in Urdu", async ({ page }) => {
  const urduFontIsLoaded = async () => {
    await page.evaluate(() => document.fonts.ready);
    return page.evaluate(() =>
      [...document.fonts].some(
        (font) => font.family.includes("Nastaliq") && font.status === "loaded",
      ),
    );
  };

  await page.goto("/en", { waitUntil: "load" });
  expect(await urduFontIsLoaded()).toBe(false);
  await page.goto("/ur", { waitUntil: "load" });
  expect(await urduFontIsLoaded()).toBe(true);
});

test.describe("with an Urdu browser", () => {
  test.use({ locale: "ur-PK" });

  test("opens in Urdu on the first visit", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL("/ur");
  });
});

test("an unknown page is not found, in the reader's language", async ({ page }) => {
  const response = await page.goto("/ur/nope");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("صفحہ نہیں ملا");
});

test("the signed-in navigation is on the right in Urdu", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/ur/gallery/shell/agent");

  const box = await page.getByRole("complementary").boundingBox();
  expect(box?.x).toBe(1440 - 256);
});

test("the phone menu opens from the right in Urdu and closes with Escape", async ({
  page,
}) => {
  await page.setViewportSize(phone);
  await page.goto("/ur/gallery/shell/agent");
  const menu = page.getByRole("dialog");
  // The click does nothing until React has taken over the server-rendered button.
  await expect(async () => {
    await page.getByRole("button", { name: "مزید" }).click({ timeout: 1000 });
    await expect(menu).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(menu).toContainText("سپلائی نیٹ ورک");
  await expect
    .poll(async () => {
      const box = await menu.boundingBox();
      return box && box.x + box.width;
    })
    .toBe(phone.width);

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
});

for (const path of ["", "/sign-up", "/sign-in", "/gallery", "/gallery/shell/agent"]) {
  test(`no Urdu text is clipped at 360 px on /ur${path}`, async ({ page }) => {
    await page.setViewportSize(phone);
    await page.goto(`/ur${path}`);
    await expectNoClippedUrdu(page);
  });
}
