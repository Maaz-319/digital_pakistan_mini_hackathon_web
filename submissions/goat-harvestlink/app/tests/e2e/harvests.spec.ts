import { expect, test, type Page } from "@playwright/test";
import {
  createAccount,
  openAs,
  removeAccounts,
  run,
  service,
  waitUntilReady,
  type Account,
} from "../support/accounts";
import {
  expectNoAccessibilityViolations,
  expectText,
  field,
  expectNoClippedUrdu,
  pageOverflow,
  phone,
} from "../support/page-checks";

let agent: Account;
let buyer: Account;
let waiting: Account;

test.beforeAll(async () => {
  agent = await createAccount({ status: "approved" });
  buyer = await createAccount({ role: "buyer", status: "approved" });
  waiting = await createAccount();
});
test.afterAll(removeAccounts);

async function pick(page: Page, field: RegExp, search: string, option: RegExp) {
  await page.getByRole("combobox", { name: field }).click();
  await page.getByPlaceholder("Type to search").fill(search);
  await page.getByRole("option", { name: option }).click();
}

test("an agent registers, edits, finds and withdraws a harvest on a phone", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const page = await (await browser.newContext({ viewport: phone })).newPage();
  await openAs(page, agent.email, "/harvests");
  await page.getByRole("link", { name: "Register new harvest" }).click();
  await waitUntilReady(page, "quantity");

  // The crop comes first here, to prove that adding a farmer keeps it.
  await field(page, "Crop").selectOption("potato");
  await field(page, "Available quantity").fill("250");
  await expectText(page, "250 maund = 10,000 kg");
  await field(page, "Quality grade").selectOption("B");
  await field(page, /Minimum price per maund/).fill("2000");

  await page.getByRole("button", { name: "Add farmer" }).click();
  const dialog = page.getByRole("dialog", { name: "Add farmer" });
  await dialog.getByLabel("Farmer's name").fill(`Aslam ${run}`);
  await pick(page, /^Town/, "اوکا", /Okara/);
  await dialog.getByRole("button", { name: "Save farmer" }).click();
  await expect(dialog).toBeHidden();
  await expect(field(page, "Available quantity")).toHaveValue("250");
  expect(await pageOverflow(page)).toBe(0);
  await expectNoAccessibilityViolations(page);

  await page.getByRole("button", { name: "Publish harvest" }).dblclick();
  await expect(page).toHaveURL(/\/en\/harvests\/[0-9a-f-]{36}$/);
  const main = page.getByRole("main");
  await expectText(page, "Rs 2,000 per maund");
  await expectText(page, "Private. Buyers never see this.");
  await expect(main.getByText("Sample", { exact: true })).toHaveCount(0);
  await expectNoAccessibilityViolations(page);

  const id = page.url().split("/").at(-1)!;
  const lots = await service
    .from("harvest_lots")
    .select("id, quantity_total_kg, status, is_sample, location_code")
    .eq("organization_id", agent.organizationId);
  expect(lots.data).toEqual([
    {
      id,
      quantity_total_kg: 10_000,
      status: "available",
      is_sample: false,
      location_code: "okara",
    },
  ]);

  await main.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  await waitUntilReady(page, "quantity");
  await field(page, "Available quantity").fill("0");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(field(page, "Available quantity")).toBeFocused();
  await field(page, "Available quantity").fill("300");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page).toHaveURL(`/en/harvests/${id}`);
  await expectText(page, "300 maund = 12,000 kg");

  await page.goto("/en/harvests?crop=potato&sort=quantity");
  await expect(main.getByRole("link", { name: "Potato" })).toBeVisible();
  await waitUntilReady(page, "farmer");
  await field(page, "Status").selectOption("draft");
  await main.getByRole("button", { name: "Show results" }).click();
  await expect(page).toHaveURL(/crop=potato.*status=draft/);
  await expectText(page, "Nothing matches");
  await main.getByRole("link", { name: "Clear filters" }).click();
  await expect(main.getByRole("link", { name: "Potato" })).toBeVisible();
  await expectNoAccessibilityViolations(page);

  await main.getByRole("link", { name: "Potato" }).click();
  await main.getByRole("button", { name: "Withdraw" }).click();
  const question = page.getByRole("dialog", { name: "Withdraw this harvest?" });
  await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused();
  await question.getByRole("button", { name: "Withdraw" }).click();
  await expect(main.getByRole("button", { name: "Publish" })).toBeVisible();

  for (const path of [
    "harvests",
    "harvests/new",
    `harvests/${id}`,
    `harvests/${id}/edit`,
  ]) {
    await page.goto(`/ur/${path}`);
    await expect(
      main.locator("form:visible, dl:visible, table:visible").first(),
    ).toBeVisible();
    await expectNoClippedUrdu(page);
  }
});

test("farmers are found, changed and archived", async ({ browser }) => {
  test.setTimeout(180_000);
  const page = await (await browser.newContext({ viewport: phone })).newPage();
  const main = page.getByRole("main");
  const name = `Rehmat ${run}`;
  await openAs(page, agent.email, "/farmers/new");
  await waitUntilReady(page, "fullName");
  await field(page, "Farmer's name").fill(name);
  await pick(page, /^Town/, "pak", /Pakpattan/);
  await page.getByRole("button", { name: "Save farmer" }).click();
  await expect(page).toHaveURL(/\/en\/farmers\/[0-9a-f-]{36}$/);
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(name);
  await expectNoAccessibilityViolations(page);
  const path = new URL(page.url()).pathname;

  await main.getByRole("link", { name: "Add farm" }).click();
  await expect(main.getByRole("heading", { name: "Add farm" })).toBeVisible();
  await waitUntilReady(page, "village");
  await pick(page, /^Town/, "okara", /Okara/);
  await field(page, "Village (optional)").fill("Chak 5");
  await main.getByRole("button", { name: "Save", exact: true }).click();
  await expectText(page, "Chak 5, Okara");

  await page.goto(`/ur${path.slice(3)}`);
  await expectText(page, "زمینیں");
  await expectNoClippedUrdu(page);
  await page.goto("/ur/farmers");
  await expectText(page, name);
  await expectNoClippedUrdu(page);

  await page.goto(path);
  await main.getByRole("button", { name: "Archive", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Archive" }).click();
  await expect(main.getByRole("button", { name: "Restore" })).toBeVisible();
  await page.goto(`/en/farmers?q=${encodeURIComponent(name)}`);
  await expectText(page, "Nothing matches");
  await field(page, "Show").selectOption("archived");
  await main.getByRole("button", { name: "Show results" }).click();
  await expect(main.getByRole("link", { name })).toBeVisible();
});

test("a buyer has no agent pages, and a waiting agent cannot register", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const buyerPage = await (await browser.newContext()).newPage();
  await openAs(buyerPage, buyer.email, "/farmers");
  await expect(buyerPage.getByRole("heading", { name: "Page not found" })).toBeVisible();

  const page = await (await browser.newContext()).newPage();
  await openAs(page, waiting.email, "/harvests");
  const main = page.getByRole("main");
  await expectText(page, "An administrator will check it.");
  await expectText(page, "No harvests yet");
  await expect(main.getByRole("link", { name: "Register new harvest" })).toHaveCount(0);
  await page.goto("/en/harvests/new");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
