import { expect, test } from "@playwright/test";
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
  phone,
} from "../support/page-checks";

let agent: Account;
let buyer: Account;

test.beforeAll(async () => {
  agent = await createAccount({ status: "approved" });
  buyer = await createAccount({
    role: "buyer",
    status: "approved",
    organizationName: `${run} foods`,
  });
});
test.afterAll(removeAccounts);

function pakistanDay(offset = 0): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(
    Date.now() + offset * 24 * 60 * 60 * 1000,
  );
}

test("a buyer publishes, pauses, copies and closes, and agents see what is open", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const page = await (await browser.newContext({ viewport: phone })).newPage();
  const main = page.getByRole("main");
  await openAs(page, buyer.email, "/requirements");
  await expectText(page, "No requirements yet");
  await main.getByRole("link", { name: "Publish new requirement" }).click();
  await waitUntilReady(page, "quantity");

  await field(page, "Crop").selectOption("onion");
  await field(page, "Quantity needed").fill("150");
  await field(page, "Lowest quality accepted").selectOption("B");
  await field(page, "Price per maund in rupees").fill("2900");
  await field(page, /Smallest quantity in one sale/).fill("200");
  await main.getByRole("combobox", { name: /^Delivery town/ }).click();
  await page.getByPlaceholder("Type to search").fill("lah");
  await page.getByRole("option", { name: "Lahore" }).click();
  await field(page, "Last date to buy").fill(pakistanDay(6));
  await main.getByRole("button", { name: "Publish requirement" }).click();
  await expect(field(page, /Smallest quantity in one sale/)).toBeFocused();
  await expectText(page, "This cannot be more than the quantity needed.");
  await expectNoAccessibilityViolations(page);
  await field(page, /Smallest quantity in one sale/).fill("20");
  await main.getByRole("button", { name: "Publish requirement" }).click();

  await expect(page).toHaveURL(/\/en\/requirements\/[0-9a-f-]{36}$/);
  await expectText(page, "150 maund = 6,000 kg");
  await expectText(page, "Rs 2,900 per maund");
  await expect(main.getByText("Sample", { exact: true })).toHaveCount(0);
  await expectNoAccessibilityViolations(page);
  const path = new URL(page.url()).pathname;

  const agentPage = await (await browser.newContext()).newPage();
  const market = agentPage.getByRole("main");
  const row = market.getByRole("row").filter({ hasText: buyer.organizationName });
  await openAs(agentPage, agent.email, "/requirements?crop=onion&town=lahore");
  await expect(row).toContainText("150 maund");
  await expectNoAccessibilityViolations(agentPage);
  await row.getByRole("link").click();
  await expectText(agentPage, buyer.organizationName);
  await expect(market.getByRole("button")).toHaveCount(0);

  await main.getByRole("button", { name: "Pause" }).click();
  await expect(main.getByRole("button", { name: "Open again" })).toBeVisible();
  await agentPage.goto("/en/requirements?crop=onion&town=lahore");
  await expect(market.getByRole("button", { name: "Show results" })).toBeVisible();
  await expect(row).toHaveCount(0);
  await main.getByRole("button", { name: "Open again" }).click();
  await expect(main.getByRole("button", { name: "Pause" })).toBeVisible();

  await main.getByRole("link", { name: "Copy as new" }).click();
  await expect(page).toHaveURL(/\/requirements\/new\?copy=/);
  await waitUntilReady(page, "quantity");
  await expect(field(page, "Quantity needed")).toHaveValue("150");
  await expect(field(page, "Price per maund in rupees")).toHaveValue("2900");
  await expect(main.getByRole("combobox", { name: /^Delivery town/ })).toContainText(
    "Lahore",
  );

  for (const urdu of [
    "/ur/requirements",
    "/ur/requirements/new",
    `/ur${path.slice(3)}`,
  ]) {
    await page.goto(urdu);
    await expect(
      main.locator("form:visible, dl:visible, table:visible").first(),
    ).toBeVisible();
    await expectNoClippedUrdu(page);
  }

  await page.goto(path);
  await main.getByRole("button", { name: "Close requirement" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Close requirement" })
    .click();
  await expectText(page, "Closed");
  await expect(main.getByRole("link", { name: "Edit" })).toHaveCount(0);
});

test("a requirement whose last date has passed is hidden and can be renewed", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const id = crypto.randomUUID();
  const { error } = await service.from("buyer_requirements").insert({
    id,
    organization_id: buyer.organizationId,
    crop_code: "maize",
    quantity_required_kg: 4_000,
    min_grade: "C",
    offered_price_per_kg: 65,
    delivery_location_code: "faisalabad",
    needed_from: pakistanDay(-5),
    purchase_deadline: pakistanDay(-1),
  });
  expect(error).toBeNull();
  await openAs(page, buyer.email, "/requirements?status=expired");
  const main = page.getByRole("main");
  await expect(main.getByRole("table")).toContainText("Date passed");
  await main.getByRole("link", { name: "Maize" }).click();
  await expectText(page, "The last date has passed");
  await main.getByRole("link", { name: "Edit" }).click();
  await waitUntilReady(page, "quantity");
  await field(page, "Last date to buy").fill(pakistanDay(3));
  await main.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page).toHaveURL(`/en/requirements/${id}`);
  await expect(main.getByRole("button", { name: "Pause" })).toBeVisible();
});
