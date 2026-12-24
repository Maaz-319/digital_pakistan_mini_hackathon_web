import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  createAccount,
  newEmail,
  openAs,
  password,
  removeAccounts,
  run,
  service,
  waitUntilReady,
  type Account,
} from "../support/accounts";
import {
  expectNoAccessibilityViolations,
  expectNoClippedUrdu,
  phone,
} from "../support/page-checks";

let admin: Account;
let adminState: Awaited<ReturnType<ReturnType<Page["context"]>["storageState"]>>;
const townName = `Testabad ${run.slice(4)}`;
const townCode = `testabad_${run.slice(4)}`;

test.beforeAll(async ({ browser }) => {
  admin = await createAccount({ role: "admin", status: "approved" });
  // One sign-in for the whole file, because Supabase limits them.
  const page = await browser.newPage();
  await openAs(page, admin.email);
  adminState = await page.context().storageState();
  await page.close();
});

test.afterAll(async () => {
  await service.from("locations").delete().eq("code", townCode);
  await removeAccounts();
});

async function openAdminPage(browser: Browser, path: string): Promise<Page> {
  const context = await browser.newContext({ storageState: adminState });
  const page = await context.newPage();
  await page.goto(path);
  return page;
}

test("approval unlocks a new buyer at once, and suspension locks them (E1)", async ({
  page: buyer,
  browser,
}) => {
  // Three people's pages, which the development server compiles on the way.
  test.setTimeout(150_000);
  const business = `${run} buyer`;
  await buyer.goto("/en/sign-up");
  await waitUntilReady(buyer);
  await buyer.getByRole("radio", { name: /Buyer/ }).check();
  await buyer.getByLabel("Your name").fill("Test Buyer");
  await buyer.getByLabel("Business name").fill(business);
  await buyer.getByLabel("Town").selectOption("faisalabad");
  await buyer.getByLabel("Phone number").fill("0300 1234567");
  await buyer.getByLabel("Email").fill(newEmail());
  await buyer.getByLabel("Password").fill(password);
  await buyer.getByRole("button", { name: "Create account" }).click();
  const title = buyer.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("Waiting for approval");

  const page = await openAdminPage(browser, "/en/dashboard");
  await expect(page.getByRole("heading", { name: "Waiting for you" })).toBeVisible();
  const row = page.getByRole("row", { name: business });
  await expect(row).toContainText("Test Buyer");
  await expect(row).toContainText("Faisalabad");
  // The buyer does nothing: the page changes by itself, without signing in again. Both pages
  // are watched from before the press, because the messages disappear after five seconds.
  await Promise.all([
    expect(buyer.getByText("Your account is approved.")).toBeVisible({ timeout: 45_000 }),
    expect(page.getByText(`${business} is approved.`)).toBeVisible({ timeout: 45_000 }),
    expect(async () => {
      await page
        .getByRole("button", { name: `Approve ${business}` })
        .click({ timeout: 1000 });
    }).toPass(),
  ]);
  await expect(row).toHaveCount(0);
  await expect(title).toHaveText("Dashboard");
  const bell = buyer.getByRole("button", { name: "Notifications, 1 new" });
  await bell.click();
  await buyer.getByRole("button", { name: "Mark all as read" }).click();
  await expect(
    buyer.getByRole("button", { name: "Notifications", exact: true }),
  ).toBeVisible();

  await page.goto("/en/admin/organizations?status=approved");
  await expect(async () => {
    // A slow click can open the dialog after its time is up. The button is then covered.
    if ((await page.getByRole("dialog").count()) === 0) {
      await page
        .getByRole("button", { name: `Suspend ${business}` })
        .click({ timeout: 1000 });
    }
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 1000 });
  }).toPass();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await dialog.getByRole("button", { name: "Suspend" }).click();
  await expect(page.getByText(`${business} is suspended.`)).toBeVisible();
  await buyer.reload();
  await expect(title).toHaveText("Your account is suspended");

  await page.goto("/en/admin/audit-log");
  const entry = page.getByRole("row", { name: business });
  await expect(entry).toHaveCount(2);
  await expect(entry.first()).toContainText("Suspended");
  await expect(entry.last()).toContainText("Approved");
  await expect(entry.first()).toContainText("Test admin");
  await page.context().close();
});

test("other roles do not find the administration pages", async ({ page }) => {
  const { email } = await createAccount({ status: "approved" });
  await openAs(page, email);
  await expect(page.getByRole("link", { name: "Organizations" })).toHaveCount(0);
  for (const path of ["organizations", "reference-data", "audit-log"]) {
    await page.goto(`/en/admin/${path}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
    await expect(page.getByRole("table")).toHaveCount(0);
  }
});

test("a new town can be chosen at sign-up until it is switched off", async ({
  browser,
}) => {
  const page = await openAdminPage(browser, "/en/admin/reference-data");
  const visitor = await browser.newPage();
  const option = visitor.locator("option", { hasText: townName });
  await visitor.goto("/en/sign-up");
  await expect(visitor.locator("option", { hasText: "Okara" })).toHaveCount(1);
  await expect(option).toHaveCount(0);

  await page.getByRole("link", { name: "Add a town" }).click();
  await waitUntilReady(page, "nameEn");
  await page.getByLabel("Name in English").fill(townName);
  await page.getByLabel("Name in Urdu").fill("آزمائش آباد");
  await page.getByLabel("Name in Roman Urdu").fill(townName);
  await page.getByLabel("Latitude").fill("95");
  await page.getByLabel("Longitude").fill("73.1");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByLabel("Latitude")).toBeFocused();
  await expect(page.getByText("Enter a latitude from 23 to 38")).toBeVisible();
  await page.getByLabel("Latitude").fill("30.5");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL("/en/admin/reference-data?section=towns");
  const row = page.getByRole("row", { name: townName });
  await expect(row).toContainText("In use");
  await visitor.reload();
  await expect(option).toHaveCount(1);

  await page.getByRole("link", { name: `Edit ${townName}` }).click();
  await waitUntilReady(page, "nameEn");
  await page.getByLabel("People can choose it").uncheck();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(row).toContainText("Switched off");
  await visitor.reload();
  await expect(visitor.locator("option", { hasText: "Okara" })).toHaveCount(1);
  await expect(option).toHaveCount(0);
  await visitor.close();
  await page.context().close();
});

test("crops and cost assumptions refuse impossible values and save real ones", async ({
  browser,
}) => {
  const page = await openAdminPage(
    browser,
    "/en/admin/reference-data?section=crops&add=1",
  );
  await waitUntilReady(page, "nameEn");
  await page.getByLabel("Name in English").fill("Potato");
  await page.getByLabel("Name in Urdu").fill("آلو");
  await page.getByLabel("Name in Roman Urdu").fill("Aaloo");
  await page.getByLabel("Loss on the road").fill("1.5");
  await page.getByLabel("Loss in storage").fill("0.2");
  await page.getByLabel("Days it keeps").fill("7");
  await page.getByLabel("Best storage").selectOption("cold");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("This name is already in the list.")).toBeVisible();

  const before = await service.from("matching_assumptions").select("*").single();
  expect(before.error).toBeNull();
  const { id, updated_at, ...original } = before.data!;
  expect(updated_at).toBeTruthy();
  try {
    await page.goto("/en/admin/reference-data?section=assumptions");
    await waitUntilReady(page, "commissionPct");
    await page.getByLabel("Agent's commission").fill("120");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Enter a number from 0 to 100.")).toBeVisible();
    await page.getByLabel("Agent's commission").fill("3.25");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved", { exact: true })).toBeVisible();
    const after = await service.from("matching_assumptions").select("*").single();
    expect(after.data).toMatchObject({ ...original, commission_pct: 3.25 });
  } finally {
    // The whole team shares these figures.
    await service.from("matching_assumptions").update(original).eq("id", id);
  }
  await page.context().close();
});

const adminPages = [
  "/dashboard",
  "/admin/organizations",
  "/admin/reference-data",
  "/admin/reference-data?section=crops&edit=potato",
  "/admin/reference-data?section=assumptions",
  "/admin/audit-log",
  "/settings",
];

test("the administrator's pages are accessible and fit a phone in Urdu", async ({
  browser,
}) => {
  test.setTimeout(150_000);
  await createAccount({ organizationName: `${run} waiting` });
  const page = await openAdminPage(browser, "/en/dashboard");
  for (const path of adminPages) {
    await test.step(path, async () => {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.goto(`/en${path}`);
      await expect(page.locator("main [data-slot=skeleton]")).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
      await page.setViewportSize(phone);
      await page.goto(`/ur${path}`);
      await expect(page.locator("main [data-slot=skeleton]")).toHaveCount(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoAccessibilityViolations(page);
      await expectNoClippedUrdu(page);
    });
  }
  await page.context().close();
});
