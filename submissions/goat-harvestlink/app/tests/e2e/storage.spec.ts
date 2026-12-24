import { expect, test } from "@playwright/test";
import { pakistanDay } from "@/lib/dates";
import {
  createAccount,
  openAs,
  removeAccounts,
  run,
  service,
  waitUntilReady,
  type Account,
} from "../support/accounts";
import { addHarvest, addRequirement, addSale, addStore } from "../support/market";
import {
  expectNoAccessibilityViolations,
  expectNoClippedUrdu,
  expectText,
  field,
  pageOverflow,
  phone,
} from "../support/page-checks";

const storeName = `Cold ${run}`;
let agent: Account;
let buyer: Account;
let owner: Account;
let other: Account;
let lotId: string;
let saleId: string;

test.beforeAll(async () => {
  test.setTimeout(120_000);
  agent = await createAccount({ status: "approved" });
  buyer = await createAccount({ role: "buyer", status: "approved" });
  owner = await createAccount({ role: "storage_provider", status: "approved" });
  other = await createAccount({ role: "storage_provider", status: "approved" });
  lotId = await addHarvest(agent.organizationId);
  const requirementId = await addRequirement(buyer.organizationId, "faisalabad", 2190, {
    needed_from: pakistanDay(9),
    purchase_deadline: pakistanDay(16),
  });
  saleId = await addSale({
    agentOrgId: agent.organizationId,
    buyerOrgId: buyer.organizationId,
    lotId,
    requirementId,
  });
  await addStore(other.organizationId, {
    name: `Small ${run}`,
    capacity_total_kg: 9_999,
  });
  await addStore(other.organizationId, { name: `Closed ${run}`, status: "inactive" });
});
test.afterAll(removeAccounts);

async function getStore() {
  const { data } = await service
    .from("storage_facilities")
    .select("id, capacity_reserved_kg, capacity_available_kg, rate_per_kg_day")
    .eq("organization_id", owner.organizationId)
    .single();
  return data!;
}

test("nine days of storage: added, requested, approved and released (E5)", async ({
  browser,
}) => {
  test.setTimeout(300_000);
  const ownerPage = await (await browser.newContext({ viewport: phone })).newPage();
  const agentPage = await (await browser.newContext({ viewport: phone })).newPage();
  const ownerMain = ownerPage.getByRole("main");
  const agentMain = agentPage.getByRole("main");

  // The owner adds storage. A crop is needed.
  await openAs(ownerPage, owner.email, "/storage");
  await ownerMain.getByRole("link", { name: "Add storage" }).click();
  await waitUntilReady(ownerPage, "name");
  await field(ownerPage, "Name of the storage").fill(storeName);
  await ownerPage.getByRole("combobox", { name: /^Town/ }).click();
  await ownerPage.getByPlaceholder("Type to search").fill("okara");
  await ownerPage.getByRole("option", { name: /Okara/ }).click();
  await field(ownerPage, "Kind of storage").selectOption("cold");
  await field(ownerPage, "Total space, in tonnes").fill("60");
  await field(ownerPage, "Charge per maund for one day, in rupees").fill("2");
  await ownerPage.getByRole("button", { name: "Save" }).click();
  await expectText(ownerPage, "Choose at least one crop.");
  await expectNoAccessibilityViolations(ownerPage);
  await field(ownerPage, "Potato").check();
  await ownerPage.getByRole("button", { name: "Save" }).dblclick();
  await expect(ownerPage).toHaveURL(/\/en\/storage\/facilities\/[0-9a-f-]{36}$/);
  await expect(ownerMain.locator("dl").first()).toContainText("Free60 tonnes");
  const store = await getStore();
  expect(store).toMatchObject({ rate_per_kg_day: 0.05, capacity_available_kg: 60_000 });

  // The agent finds it from the sale. The suggestion covers the nine days of waiting.
  await openAs(agentPage, agent.email, `/matches/${saleId}`);
  await agentMain.getByRole("link", { name: "Find storage" }).click();
  await waitUntilReady(agentPage, "from");
  await expect(field(agentPage, "Quantity to store")).toHaveValue("250");
  await expect(field(agentPage, "First day")).toHaveValue(pakistanDay());
  await expect(field(agentPage, "Last day")).toHaveValue(pakistanDay(9));
  const offer = agentMain.getByRole("listitem").filter({
    has: agentPage.getByRole("heading", { name: storeName }),
  });
  await expect(offer).toContainText("Storage for 9 daysRs 4,500");
  await expectText(agentPage, "Cheapest first");
  for (const hidden of ["Small", "Closed"]) {
    await expect(agentMain.getByText(`${hidden} ${run}`)).toHaveCount(0);
  }
  await expectNoAccessibilityViolations(agentPage);
  expect(await pageOverflow(agentPage)).toBe(0);

  // More than there is room for anywhere, and a last day before the first.
  await field(agentPage, "Last day").fill(pakistanDay());
  await agentMain.getByRole("button", { name: "Show storage" }).click();
  await expectText(agentPage, "The last day must be after the first day.");
  await field(agentPage, "Last day").fill(pakistanDay(9));

  await offer.getByRole("button", { name: `Ask for space: ${storeName}` }).click();
  await expect(agentPage).toHaveURL("/en/storage/allocations");
  await expectText(agentPage, "9 days");
  await expect(agentMain.getByText("Requested", { exact: true })).toBeVisible();
  await expectNoAccessibilityViolations(agentPage);
  expect((await getStore()).capacity_reserved_kg).toBe(0);

  // Nothing is left to book for this sale.
  await agentPage.goto(`/en/storage?for=sale:${saleId}`);
  await expectText(agentPage, "Nothing left to store");

  // Only the owner approves, and the space is taken at once.
  await ownerPage.goto("/en/storage/requests");
  await expectNoAccessibilityViolations(ownerPage);
  await ownerMain.getByRole("button", { name: /^Approve: Potato/ }).click();
  await expect(ownerMain.getByRole("button", { name: /^Release space/ })).toBeVisible();
  expect(await getStore()).toMatchObject({
    capacity_reserved_kg: 10_000,
    capacity_available_kg: 50_000,
  });

  // The owner cannot promise less space than is booked.
  await ownerPage.goto(`/en/storage/facilities/${store.id}/edit`);
  await waitUntilReady(ownerPage, "total");
  await field(ownerPage, "Total space, in tonnes").fill("9");
  await ownerPage.getByRole("button", { name: "Save" }).click();
  await expectText(
    ownerPage,
    "The space cannot be less than what is already in use or booked.",
  );
  expect((await getStore()).capacity_available_kg).toBe(50_000);

  // A request that no longer fits is refused when it is approved.
  const { error } = await service.from("storage_allocations").insert({
    facility_id: store.id,
    storage_org_id: owner.organizationId,
    agent_org_id: agent.organizationId,
    lot_id: lotId,
    crop_code: "potato",
    quantity_kg: 50_001,
    start_date: pakistanDay(),
    end_date: pakistanDay(1),
    rate_per_kg_day: 0.05,
  });
  expect(error).toBeNull();
  await ownerPage.goto("/en/storage/requests?view=requested");
  await ownerMain.getByRole("button", { name: /^Approve/ }).click();
  await expectText(ownerPage, "There is not enough free space.");
  expect((await getStore()).capacity_available_kg).toBe(50_000);

  // The space comes back when it is released, and the history stays.
  await ownerPage.goto(`/en/storage/facilities/${store.id}`);
  await ownerMain.getByRole("button", { name: /^Release space/ }).click();
  await ownerPage
    .getByRole("dialog", { name: "Release this space?" })
    .getByRole("button", { name: "Release space" })
    .click();
  await expect(ownerMain.getByText("Released", { exact: true })).toBeVisible();
  await expect(ownerMain.locator("dl").first()).toContainText("Free60 tonnes");
  expect((await getStore()).capacity_reserved_kg).toBe(0);

  for (const path of ["storage", "storage/requests", `storage/facilities/${store.id}`]) {
    await ownerPage.goto(`/ur/${path}`);
    await expect(ownerMain.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoClippedUrdu(ownerPage);
  }
  for (const path of [
    "storage",
    `storage?for=sale:${saleId}`,
    "storage/allocations",
    `matches/${saleId}`,
  ]) {
    await agentPage.goto(`/ur/${path}`);
    await expect(agentMain.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoClippedUrdu(agentPage);
  }
});

test("only the owner sees a storage page, and only agents ask for space", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const store = await addStore(other.organizationId, { name: `Private ${run}` });
  const ownerPage = await (await browser.newContext()).newPage();
  await openAs(ownerPage, owner.email, `/storage/facilities/${store}`);
  await expect(ownerPage.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await ownerPage.goto("/en/storage/allocations");
  await expect(ownerPage.getByRole("heading", { name: "Page not found" })).toBeVisible();

  const buyerPage = await (await browser.newContext()).newPage();
  await openAs(buyerPage, buyer.email, "/storage");
  await expect(buyerPage.getByRole("heading", { name: "Page not found" })).toBeVisible();
});
