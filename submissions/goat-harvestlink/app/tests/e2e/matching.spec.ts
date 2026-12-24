import { expect, test } from "@playwright/test";
import { pakistanDay } from "@/lib/dates";
import {
  createAccount,
  openAs,
  removeAccounts,
  run,
  type Account,
} from "../support/accounts";
import { addHarvest, addRequirement, addStore, addVehicle } from "../support/market";
import {
  expectNoAccessibilityViolations,
  expectNoClippedUrdu,
  expectText,
  pageOverflow,
  phone,
} from "../support/page-checks";

const towns = ["Faisalabad", "Lahore", "Multan", "Sahiwal"];
const nameIn = (town: string) => `${town} ${run}`;
const farmerName = `Secret ${run}`;
let agent: Account;
let lahore: Account;
let lotId: string;
let requirementId: string;

// The four potato buyers of docs/BUSINESS_LOGIC_AND_MATCHING.md section 10, and one that
// needs a better quality.
test.beforeAll(async () => {
  test.setTimeout(120_000);
  const buyer = (town: string) =>
    createAccount({
      role: "buyer",
      status: "approved",
      organizationName: nameIn(town),
    });
  agent = await createAccount({ status: "approved" });
  const storage = await createAccount({ role: "storage_provider", status: "approved" });
  const transport = await createAccount({
    role: "transport_provider",
    status: "approved",
  });
  const faisalabad = await buyer("Faisalabad");
  lahore = await buyer("Lahore");
  const multan = await buyer("Multan");
  const sahiwal = await buyer("Sahiwal");
  await addStore(storage.organizationId);
  await addVehicle(transport.organizationId);
  lotId = await addHarvest(agent.organizationId, { farmerName, minPricePerKg: 47.77 });
  requirementId = await addRequirement(lahore.organizationId, "lahore", 2130);
  await addRequirement(multan.organizationId, "multan", 2200);
  await addRequirement(sahiwal.organizationId, "sahiwal", 2080, {
    quantity_required_kg: 4_000,
    min_grade: "C",
  });
  await addRequirement(faisalabad.organizationId, "faisalabad", 2190, {
    needed_from: pakistanDay(9),
    purchase_deadline: pakistanDay(16),
  });
  await addRequirement(lahore.organizationId, "lahore", 2350, { min_grade: "A" });
});
test.afterAll(removeAccounts);

test("an agent sees buyers ranked by what the farmer keeps", async ({ browser }) => {
  test.setTimeout(180_000);
  const page = await (await browser.newContext({ viewport: phone })).newPage();
  const main = page.getByRole("main");
  await openAs(page, agent.email, `/harvests/${lotId}`);
  await main.getByRole("link", { name: "Find buyers" }).click();
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(
    "Buyers for this harvest",
  );

  // Other records may be on the list as well, so only these four are compared.
  const own = async () =>
    (await main.getByRole("heading", { level: 3 }).allTextContents())
      .filter((name) => name.endsWith(run))
      .map((name) => name.split(" ")[0]);
  expect(await own()).toEqual(towns);

  const multan = main.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: nameIn("Multan") }),
  });
  await expect(multan.getByText(/Highest price, but transport costs Rs/)).toBeVisible();
  const first = main.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: nameIn("Faisalabad") }),
  });
  await expect(first.getByText(/Needs 9 days in storage/)).toBeVisible();
  await first.locator("summary").click();
  await expect(first.getByRole("row", { name: /Transport cost/ })).toBeVisible();
  await expectText(page, "Needs a better quality");
  expect(await pageOverflow(page)).toBe(0);
  await expectNoAccessibilityViolations(page);

  await main.getByRole("link", { name: "Show the best options to the farmer" }).click();
  await expect(page).toHaveURL(/\/ur\/harvests\/.*\/farmer\?from=en/);
  await expect(main.getByRole("heading", { level: 2 })).toHaveCount(3);
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expectNoClippedUrdu(page);
  await expectNoAccessibilityViolations(page);
  await main.getByRole("link", { name: "واپس" }).click();
  await expect(page).toHaveURL(`/en/harvests/${lotId}/matches`);

  await page.goto(`/ur/harvests/${lotId}/matches`);
  await expect(main.getByRole("heading", { level: 3 }).first()).toBeVisible();
  await expectNoClippedUrdu(page);
});

test("a buyer finds harvests without anything private", async ({ browser }) => {
  test.setTimeout(180_000);
  const page = await (await browser.newContext({ viewport: phone })).newPage();
  const main = page.getByRole("main");
  await openAs(page, lahore.email, `/requirements/${requirementId}`);
  await main.getByRole("link", { name: "See harvests that fit" }).click();
  await expect(page).toHaveURL(`/en/harvests?requirement=${requirementId}`);
  await expect(main.getByText(/250 maund of 250 maund/)).toBeVisible();
  await expect(main.getByText("154.3 km").first()).toBeVisible();
  await expectNoAccessibilityViolations(page);

  const response = await page.goto(`/en/harvests/${lotId}?requirement=${requirementId}`);
  await expect(main.getByRole("button", { name: "Send request" })).toBeVisible();
  const html = (await response!.text()) + (await page.content());
  for (const secret of [farmerName, "47.77"]) {
    expect(html).not.toContain(secret);
  }
  await expect(main).not.toContainText("Net to farmer");
  await expectNoAccessibilityViolations(page);
  await page.goto(`/en/harvests/${lotId}/matches`);
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Page not found");

  for (const path of ["harvests", `harvests/${lotId}`, "matches"]) {
    await page.goto(`/ur/${path}`);
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoClippedUrdu(page);
  }
});
