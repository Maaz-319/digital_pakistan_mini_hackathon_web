import { expect, test, type Page } from "@playwright/test";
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
import {
  addHarvest,
  addRequirement,
  addSale,
  addStore,
  addVehicle,
} from "../support/market";
import {
  currentStep,
  expectNoAccessibilityViolations,
  expectNoClippedUrdu,
  expectText,
  field,
  pageOverflow,
  phone,
} from "../support/page-checks";

const registration = `K${run}`.toUpperCase();
/** What the farmer decided on, as recordFarmerDecision() stores it. */
const estimate = {
  quantityKg: 10_000,
  pricePerKg: 53.25,
  distanceKm: 130,
  waitDays: 9,
  lossPct: 0,
  revenue: 532_500,
  transport: 45_000,
  storage: 4_500,
  other: 20_000,
  net: 463_000,
  netPerKg: 46.3,
  usesStandardRate: false,
  facility: null,
};
let agent: Account;
let buyer: Account;
let carrier: Account;
let stranger: Account;

test.beforeAll(async () => {
  test.setTimeout(120_000);
  agent = await createAccount({ status: "approved" });
  buyer = await createAccount({ role: "buyer", status: "approved" });
  carrier = await createAccount({ role: "transport_provider", status: "approved" });
  stranger = await createAccount({ role: "transport_provider", status: "approved" });
});
test.afterAll(removeAccounts);

async function addAgreedSale(
  quantityKg: number,
  requirement: Parameters<typeof addRequirement>[3] = {},
) {
  const lotId = await addHarvest(agent.organizationId, {
    quantity_total_kg: quantityKg,
  });
  const requirementId = await addRequirement(buyer.organizationId, "faisalabad", 2130, {
    quantity_required_kg: quantityKg,
    ...requirement,
  });
  const saleId = await addSale(
    {
      agentOrgId: agent.organizationId,
      buyerOrgId: buyer.organizationId,
      lotId,
      requirementId,
    },
    quantityKg,
  );
  const { error } = await service
    .from("match_private")
    .update({ estimate })
    .eq("match_id", saleId);
  expect(error).toBeNull();
  return { lotId, requirementId, saleId };
}

const readStatus = async (id: string) =>
  (await service.from("shipments").select("status, delivered_kg").eq("id", id).single())
    .data;

/** Presses "Plan this load" for one road and returns the id of the new load. */
async function planLoad(page: Page, road: string): Promise<string> {
  const form = page.getByRole("main").getByRole("form", { name: road });
  await form.getByRole("button", { name: "Plan this load" }).dblclick();
  await expect(page).toHaveURL(/\/en\/shipments\/[0-9a-f-]{36}$/);
  return page.url().split("/").at(-1)!;
}

async function giveReason(page: Page, button: string, dialog: string, reason: string) {
  await page.getByRole("main").getByRole("button", { name: button }).click();
  const box = page.getByRole("dialog", { name: dialog });
  await box.getByRole("button", { name: button }).click();
  await expect(box).toContainText("Please fill this in.");
  await box.getByLabel("Reason").fill(reason);
  await box.getByRole("button", { name: button }).click();
  await expect(box).toBeHidden();
}

async function deliver(page: Page, maund: string, note = "") {
  await field(page, "Weight delivered").fill(maund);
  await field(page, "Note (optional)").fill(note);
  await page.getByRole("main").getByRole("button", { name: "Mark as delivered" }).click();
}

test("a stored harvest goes to the store, to the buyer and into a completed sale (E6)", async ({
  browser,
}) => {
  test.setTimeout(420_000);
  const { lotId, requirementId, saleId } = await addAgreedSale(10_000, {
    needed_from: pakistanDay(9),
    purchase_deadline: pakistanDay(16),
  });
  const storeName = `Cold ${run}`;
  const owner = await createAccount({ role: "storage_provider", status: "approved" });
  const booked = await service.from("storage_allocations").insert({
    facility_id: await addStore(owner.organizationId, { name: storeName }),
    storage_org_id: owner.organizationId,
    agent_org_id: agent.organizationId,
    lot_id: lotId,
    match_id: saleId,
    crop_code: "potato",
    quantity_kg: 10_000,
    start_date: pakistanDay(),
    end_date: pakistanDay(9),
    rate_per_kg_day: 0.05,
    status: "approved",
  });
  expect(booked.error).toBeNull();

  const [carrierPage, agentPage, buyerPage] = (await Promise.all(
    [phone, phone, phone].map(async (viewport) =>
      (await browser.newContext({ viewport })).newPage(),
    ),
  )) as [Page, Page, Page];
  const carrierMain = carrierPage.getByRole("main");
  const agentMain = agentPage.getByRole("main");
  const buyerMain = buyerPage.getByRole("main");

  // The transporter lists a vehicle. The same number cannot be listed twice.
  await addVehicle(stranger.organizationId, {
    registration_number: `S${registration}`,
    capacity_kg: 3_500,
  });
  await openAs(carrierPage, carrier.email, "/vehicles");
  await carrierMain.getByRole("link", { name: "Add vehicle" }).click();
  await waitUntilReady(carrierPage, "registration");
  await field(carrierPage, "Registration number").fill(`s${registration.toLowerCase()}`);
  await field(carrierPage, "Kind of vehicle").selectOption("medium_truck");
  await field(carrierPage, "Largest load, in tonnes").fill("10");
  await carrierPage.getByRole("combobox", { name: /^Base town/ }).click();
  await carrierPage.getByPlaceholder("Type to search").fill("okara");
  await carrierPage.getByRole("option", { name: /Okara/ }).click();
  await field(carrierPage, "Rate per km, in rupees").fill("190");
  await carrierPage.getByRole("button", { name: "Save" }).click();
  await expectText(carrierPage, "This number is already listed.");
  await expectNoAccessibilityViolations(carrierPage);
  await field(carrierPage, "Registration number").fill(registration.toLowerCase());
  await carrierPage.getByRole("button", { name: "Save" }).dblclick();
  await expect(carrierPage).toHaveURL("/en/vehicles");
  await expectText(carrierPage, registration);
  await expectNoAccessibilityViolations(carrierPage);

  // Farm to storage. The small vehicle is shown, but cannot be chosen.
  await openAs(agentPage, agent.email, `/matches/${saleId}`);
  await expectText(agentPage, "You can complete the sale when every load has been");
  await agentMain.getByRole("link", { name: "Plan a load" }).click();
  await waitUntilReady(agentPage, "pickupDate");
  await expectText(agentPage, "Still to plan: 250 maund");
  await expectNoAccessibilityViolations(agentPage);
  expect(await pageOverflow(agentPage)).toBe(0);
  const first = await planLoad(agentPage, "Farm to storage: Okara to Okara");
  const { count } = await service
    .from("shipments")
    .select("id", { count: "exact", head: true })
    .eq("match_id", saleId);
  expect(count).toBe(1);
  await agentMain.getByText("Vehicles that are too small").click();
  const small = agentMain.getByRole("listitem").filter({ hasText: `S${registration}` });
  await expect(small).toContainText("Too small for this load");
  await expect(small.getByRole("button")).toHaveCount(0);
  await expectNoAccessibilityViolations(agentPage);
  const choose = agentMain.getByRole("button", {
    name: `Choose ${registration}`,
    exact: true,
  });
  await choose.click();
  await expect(currentStep(agentPage)).toContainText("Assigned");

  // The carrier's next step is one large button. The weight cannot be more than loaded.
  await carrierPage.goto(`/en/shipments/${first}`);
  await expectNoAccessibilityViolations(carrierPage);
  const start = carrierMain.getByRole("button", { name: "Start the trip" });
  expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(56);
  await start.click();
  await deliver(carrierPage, "251");
  await expectText(carrierPage, "This is more than what was loaded.");
  await deliver(carrierPage, "250");
  await expect(carrierMain.getByText("Delivered quantity")).toBeVisible();
  await expect(start).toHaveCount(0);
  expect(await readStatus(first)).toEqual({ status: "delivered", delivered_kg: 10_000 });

  // Storage to buyer. Nothing is left on the farm. The carrier declines once.
  await agentPage.goto(`/en/shipments/new?for=sale:${saleId}`);
  await expect(agentMain.getByRole("form")).toHaveCount(1);
  const second = await planLoad(agentPage, "Storage to buyer: Okara to Faisalabad");
  await choose.click();
  await expect(currentStep(agentPage)).toContainText("Assigned");
  await carrierPage.goto(`/en/shipments/${second}`);
  await giveReason(carrierPage, "Decline this load", "Decline this load?", "Broken axle");
  await expectText(carrierPage, "This load is no longer yours");
  await agentPage.reload();
  await expectText(agentPage, "Broken axle");
  await expectText(agentPage, "Recorded by the transporter");
  await choose.click();

  // The agent records the start for the driver. Less arrives than was loaded.
  await agentMain.getByRole("button", { name: "Start the trip" }).click();
  await expect(currentStep(agentPage)).toContainText("In transit");
  await carrierPage.goto(`/en/shipments/${second}`);
  await deliver(carrierPage, "245", "Some bags were wet");
  await expect(carrierMain.getByText("Some bags were wet").last()).toBeVisible();
  expect(await readStatus(second)).toEqual({ status: "delivered", delivered_kg: 9_800 });

  // Completion needs every cost, also when it was nothing.
  await agentPage.goto(`/en/matches/${saleId}`);
  await waitUntilReady(agentPage, "transport");
  await expectText(agentPage, "Delivered to the buyer: 245 maund");
  await field(agentPage, "Transport cost, in rupees").fill("50000");
  await field(agentPage, "Storage cost, in rupees").fill("4500");
  await agentMain.getByRole("button", { name: "Complete the sale" }).click();
  await expectText(agentPage, "Please fill this in.");
  await field(agentPage, "Other costs, in rupees").fill("20000");
  await agentMain.getByRole("button", { name: "Complete the sale" }).click();
  await expectText(agentPage, "What the farmer really keeps");
  const net = agentMain.getByRole("row", { name: /^Net to farmer/ }).first();
  await expect(net).toContainText("Rs 463,000");
  await expect(net).toContainText("Rs 447,350");
  await expectText(agentPage, "Rs 15,650 less than the estimate");
  await expectNoAccessibilityViolations(agentPage);
  expect(await pageOverflow(agentPage)).toBe(0);

  // The shortfall goes back to what the buyer still needs.
  const need = await service
    .from("buyer_requirements")
    .select("quantity_remaining_kg")
    .eq("id", requirementId)
    .single();
  expect(need.data?.quantity_remaining_kg).toBe(200);

  // Each side rates once. The buyer never reads the farmer's return.
  await openAs(buyerPage, buyer.email, `/matches/${saleId}`);
  await waitUntilReady(buyerPage, "comment");
  await expect(buyerMain).not.toContainText("447,350");
  expect(await buyerPage.content()).not.toContain("447350");
  await buyerMain.getByRole("button", { name: "Save rating" }).click();
  await expectText(buyerPage, "Choose a number from 1 to 5.");
  await buyerMain.getByRole("radio", { name: "4" }).check();
  await field(buyerPage, "Comment (optional)").fill("Good potatoes");
  await buyerMain.getByRole("button", { name: "Save rating" }).click();
  await expectText(buyerPage, "4 of 5");
  await expect(buyerMain.getByRole("button", { name: "Save rating" })).toHaveCount(0);
  await agentPage.reload();
  await expectText(agentPage, "Good potatoes");
  await agentMain.getByRole("radio", { name: "5" }).check();
  await agentMain.getByRole("button", { name: "Save rating" }).click();
  await expectText(agentPage, "5 of 5");

  await agentPage.goto("/en/dashboard");
  const comparison = agentMain
    .locator("section")
    .filter({ has: agentPage.getByRole("heading", { name: "Farmers' net return" }) });
  await expect(comparison.locator("dt")).toHaveText(["Estimated", "Confirmed"]);
  await expect(comparison.locator("dd")).toHaveText(["Rs 463,000", "Rs 447,350"]);

  for (const [page, paths] of [
    [carrierPage, ["vehicles", "shipments", `shipments/${second}`]],
    [agentPage, ["shipments", `shipments/${first}`, `matches/${saleId}`, "dashboard"]],
    [buyerPage, ["shipments", `shipments/${second}`, `matches/${saleId}`]],
  ] as const) {
    for (const path of paths) {
      await page.goto(`/ur/${path}`);
      await expect(
        page.getByRole("main").getByRole("heading", { level: 1 }),
      ).toBeVisible();
      await expectNoClippedUrdu(page);
      expect(await pageOverflow(page)).toBe(0);
    }
  }
});

test("a direct sale is split over two loads, and a vehicle has one load a day", async ({
  browser,
}) => {
  test.setTimeout(300_000);
  // Other transporters may offer larger vehicles, so the size follows the largest one.
  const { data: largest } = await service
    .from("vehicles")
    .select("capacity_kg")
    .order("capacity_kg", { ascending: false })
    .limit(1)
    .single();
  const capacityKg = largest!.capacity_kg + 1_000;
  const number = `B${registration}`;
  await addVehicle(carrier.organizationId, {
    registration_number: number,
    capacity_kg: capacityKg,
    vehicle_type: "trailer",
  });
  const { saleId } = await addAgreedSale(capacityKg + 4_000);
  const page = await (await browser.newContext()).newPage();
  const main = page.getByRole("main");
  await openAs(page, agent.email, `/shipments/new?for=sale:${saleId}`);
  await waitUntilReady(page, "quantity");
  await expectText(page, "Plan 2 loads.");
  const road = "Farm to buyer: Okara to Faisalabad";
  await expect(field(page, "Quantity of this load")).toHaveValue(String(capacityKg / 40));

  // More than was sold is refused.
  await field(page, "Quantity of this load").fill(String(capacityKg / 40 + 101));
  await main.getByRole("button", { name: "Plan this load" }).click();
  await expect(main.getByRole("form").getByRole("alert")).not.toBeEmpty();
  await field(page, "Quantity of this load").fill(String(capacityKg / 40));
  const first = await planLoad(page, road);
  await page.goto(`/en/shipments/new?for=sale:${saleId}`);
  await expect(field(page, "Quantity of this load")).toHaveValue("100");
  await waitUntilReady(page, "quantity");
  const second = await planLoad(page, road);

  // Both pages offer the vehicle. Only the first one gets it.
  const choose = { name: `Choose ${number}`, exact: true };
  const other = await page.context().newPage();
  await other.goto(`/en/shipments/${first}`);
  await other.getByRole("main").getByRole("button", choose).click();
  await expect(currentStep(other)).toContainText("Assigned");
  await main.getByRole("button", choose).click();
  await expectText(page, "This vehicle already has a load on that day.");
  expect((await readStatus(second))?.status).toBe("pending");
  await page.reload();
  await expect(main.getByText("Choose a vehicle", { exact: true })).toBeVisible();
  await expect(main.getByRole("button", choose)).toHaveCount(0);

  // A vehicle with a load cannot be switched off.
  const carrierPage = await (await browser.newContext()).newPage();
  const { data: vehicle } = await service
    .from("vehicles")
    .select("id")
    .eq("registration_number", number)
    .single();
  await openAs(carrierPage, carrier.email, `/vehicles/${vehicle!.id}/edit`);
  await waitUntilReady(carrierPage, "registration");
  await field(carrierPage, "Available for loads").uncheck();
  await carrierPage.getByRole("button", { name: "Save" }).click();
  await expectText(carrierPage, "This vehicle has an active load.");

  // A swap needs a reason. A cancelled load can be planned again.
  await giveReason(
    other,
    "Take another vehicle",
    "Take another vehicle?",
    "Needs another day",
  );
  await expect(
    other.getByRole("main").getByRole("heading", { name: "Choose a vehicle" }),
  ).toBeVisible();
  await main.getByRole("button", { name: "Cancel this load" }).click();
  await page
    .getByRole("dialog", { name: "Cancel this load?" })
    .getByRole("button", { name: "Cancel this load" })
    .click();
  await expect(main.getByText("Cancelled", { exact: true }).first()).toBeVisible();
  await page.goto(`/en/shipments/new?for=sale:${saleId}`);
  await expectText(page, "Still to plan: 100 maund");

  // The goods go straight to the buyer, and the sale is completed.
  await other.getByRole("main").getByRole("button", choose).click();
  await other.getByRole("main").getByRole("button", { name: "Start the trip" }).click();
  await deliver(other, String(capacityKg / 40));
  await expect(other.getByRole("main").getByText("Delivered quantity")).toBeVisible();
  await page.goto(`/en/matches/${saleId}`);
  await waitUntilReady(page, "transport");
  for (const cost of ["Transport", "Storage", "Other"]) {
    await field(page, new RegExp(`^${cost} costs?, in rupees`)).fill("0");
  }
  await main.getByRole("button", { name: "Complete the sale" }).click();
  await expectText(page, "What the farmer really keeps");

  // Another transporter never sees the load.
  const strangerPage = await (await browser.newContext()).newPage();
  await openAs(strangerPage, stranger.email, `/shipments/${first}`);
  await expect(
    strangerPage.getByRole("heading", { name: "Page not found" }),
  ).toBeVisible();
});

test("a buyer who collects the goods needs no load to them", async ({ page }) => {
  test.setTimeout(120_000);
  const { saleId } = await addAgreedSale(10_000, { delivery_mode: "buyer_pickup" });
  const main = page.getByRole("main");
  await openAs(page, agent.email, `/shipments/new?for=sale:${saleId}`);
  await expectText(page, "Nothing left to plan");
  await main.getByRole("link", { name: "Go back" }).click();
  await waitUntilReady(page, "transport");
  await expectText(page, "The buyer collects the goods");
  await field(page, "Quantity the buyer collected").fill("260");
  for (const cost of ["Transport", "Storage", "Other"]) {
    await field(page, new RegExp(`^${cost} costs?, in rupees`)).fill("0");
  }
  await main.getByRole("button", { name: "Complete the sale" }).click();
  await expectText(page, "The delivered quantity is more than was agreed.");
  await field(page, "Quantity the buyer collected").fill("240");
  await main.getByRole("button", { name: "Complete the sale" }).click();
  await expectText(page, "What the farmer really keeps");
  await expect(main.getByRole("row", { name: /^Quantity/ })).toContainText("240 maund");
});

test("a sale of which nothing arrived is closed with a reason", async ({ browser }) => {
  test.setTimeout(180_000);
  const { lotId, requirementId, saleId } = await addAgreedSale(10_000);
  const load = await service.from("shipments").insert({
    leg: "farm_to_buyer",
    lot_id: lotId,
    match_id: saleId,
    agent_org_id: agent.organizationId,
    buyer_org_id: buyer.organizationId,
    transport_org_id: carrier.organizationId,
    crop_code: "potato",
    quantity_kg: 10_000,
    origin_code: "okara",
    destination_code: "faisalabad",
    pickup_date: pakistanDay(),
    status: "delivered",
    departed_at: new Date().toISOString(),
    delivered_at: new Date().toISOString(),
    delivered_kg: 0,
  });
  expect(load.error).toBeNull();
  const reason = `The truck burned ${run}`;

  // The buyer cannot close it, and nobody is offered an action that would be refused.
  const buyerPage = await (await browser.newContext()).newPage();
  const buyerMain = buyerPage.getByRole("main");
  await openAs(buyerPage, buyer.email, `/matches/${saleId}`);
  await expectText(buyerPage, "Both sides agreed.");
  await expect(buyerMain.getByRole("button", { name: /Close|Cancel/ })).toHaveCount(0);

  const page = await (await browser.newContext({ viewport: phone })).newPage();
  const main = page.getByRole("main");
  await openAs(page, agent.email, `/matches/${saleId}`);
  await expectText(page, 'Close as "Delivery failed"');
  await expect(main.getByRole("button", { name: /Complete|Cancel/ })).toHaveCount(0);
  expect(await pageOverflow(page)).toBe(0);
  await expectNoAccessibilityViolations(page);
  await page.goto(`/ur/matches/${saleId}`);
  await waitUntilReady(page, "reason");
  await expectNoClippedUrdu(page);

  await page.goto(`/en/matches/${saleId}`);
  await waitUntilReady(page, "reason");
  await main.getByRole("button", { name: "Close the sale" }).click();
  await expectText(page, "Please fill this in.");
  await field(page, "Why did nothing arrive?").fill(reason);
  await main.getByRole("button", { name: "Close the sale" }).click();
  await expectText(page, "Closed because nothing arrived");
  await expectText(page, reason);
  await expect(main.getByText("Delivery failed", { exact: true })).toBeVisible();
  await expect(main.getByRole("button", { name: "Close the sale" })).toHaveCount(0);

  // The lost crop is not for sale, and the buyer can look for the whole quantity again.
  const lot = await service
    .from("harvest_lots")
    .select("quantity_available_kg")
    .eq("id", lotId)
    .single();
  expect(lot.data?.quantity_available_kg).toBe(0);
  const requirement = await service
    .from("buyer_requirements")
    .select("quantity_remaining_kg")
    .eq("id", requirementId)
    .single();
  expect(requirement.data?.quantity_remaining_kg).toBe(10_000);

  await buyerPage.reload();
  await expectText(buyerPage, reason);
  await expect(buyerMain.getByText("Delivery failed", { exact: true })).toBeVisible();
  await buyerPage.goto("/en/matches?view=ended");
  await expect(buyerMain.getByText("Delivery failed", { exact: true })).toBeVisible();
  await buyerPage.getByRole("button", { name: /^Notifications/ }).click();
  await expect(buyerPage.getByText("Nothing arrived from a sale.")).toBeVisible();
});
