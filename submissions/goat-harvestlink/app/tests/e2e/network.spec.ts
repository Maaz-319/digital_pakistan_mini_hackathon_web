import { expect, test, type Page } from "@playwright/test";
import { pakistanDay } from "@/lib/dates";
import {
  createAccount,
  openAs,
  removeAccounts,
  run,
  service,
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
  expectNoAccessibilityViolations,
  expectNoClippedUrdu,
  expectText,
  pageOverflow,
  phone,
} from "../support/page-checks";

const farmerName = `Hidden Farmer ${run}`;
const routeName = "Okara to Faisalabad: Potato";
let agent: Account;
let buyer: Account;
let carrier: Account;
let shipmentId: string;

/** H1 of the documents: nine days in the store of Okara, and now on the way to Faisalabad. */
test.beforeAll(async () => {
  test.setTimeout(120_000);
  agent = await createAccount({ status: "approved" });
  buyer = await createAccount({ role: "buyer", status: "approved" });
  carrier = await createAccount({ role: "transport_provider", status: "approved" });
  const owner = await createAccount({ role: "storage_provider", status: "approved" });
  const parties = {
    agent_org_id: agent.organizationId,
    crop_code: "potato",
    quantity_kg: 10_000,
  };
  const lotId = await addHarvest(agent.organizationId, { farmerName });
  const requirementId = await addRequirement(buyer.organizationId, "faisalabad", 2130);
  const saleId = await addSale({
    agentOrgId: agent.organizationId,
    buyerOrgId: buyer.organizationId,
    lotId,
    requirementId,
  });
  const booking = await service
    .from("storage_allocations")
    .insert({
      ...parties,
      facility_id: await addStore(owner.organizationId),
      storage_org_id: owner.organizationId,
      lot_id: lotId,
      match_id: saleId,
      start_date: pakistanDay(),
      end_date: pakistanDay(9),
      rate_per_kg_day: 0.05,
      status: "approved",
    })
    .select("id")
    .single();
  expect(booking.error).toBeNull();
  const shipment = await service
    .from("shipments")
    .insert({
      ...parties,
      leg: "storage_to_buyer",
      lot_id: lotId,
      match_id: saleId,
      allocation_id: booking.data!.id,
      buyer_org_id: buyer.organizationId,
      transport_org_id: carrier.organizationId,
      origin_code: "okara",
      destination_code: "faisalabad",
      pickup_date: pakistanDay(),
      status: "in_transit",
      departed_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  expect(shipment.error).toBeNull();
  shipmentId = shipment.data!.id;
  await addVehicle(carrier.organizationId);
});
test.afterAll(removeAccounts);

const picture = (page: Page) =>
  page.getByRole("main").getByRole("group", { name: "Supply network in 3D" });
const signs = (page: Page) => picture(page).locator("button[aria-pressed]");
const rows = (page: Page) =>
  page.getByRole("main").locator("tbody tr").filter({ visible: true });

test("the 3D view shows the moving load, and the list has the same (E7)", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const page = await (await browser.newContext()).newPage();
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  let hasThree = false;
  page.on("response", async (response) => {
    if (response.request().resourceType() !== "script") return;
    const text = await response.text().catch(() => "");
    if (text.includes("WebGLRenderer")) hasThree = true;
  });
  const main = page.getByRole("main");

  // Three.js is not part of the other pages.
  await openAs(page, agent.email);
  for (const path of ["harvests", "matches", "shipments", "storage", "dashboard"]) {
    await page.goto(`/en/${path}`);
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
  }
  expect(hasThree).toBe(false);

  await page.goto("/en/network?mine=on");
  await expect(picture(page).locator("canvas")).toBeVisible();
  await expect(signs(page).first()).toBeVisible();
  expect(hasThree).toBe(true);
  // The harvest, the buyer, the store and one route.
  await expect(signs(page)).toHaveCount(4);
  await expectText(page, "Choose a sign in the picture");
  await expectNoAccessibilityViolations(page);

  // The marker moves without anybody touching the picture.
  const canvas = picture(page).locator("canvas");
  const first = await canvas.screenshot();
  await page.waitForTimeout(1500);
  expect(first.equals(await canvas.screenshot())).toBe(false);

  // The keyboard reaches a route, and it opens its shipment.
  await signs(page)
    .and(page.getByRole("button", { name: routeName }))
    .focus();
  await page.keyboard.press("Enter");
  await expectText(page, "In transit");
  await expect(main.getByRole("link", { name: "Open the record" })).toHaveAttribute(
    "href",
    `/en/shipments/${shipmentId}`,
  );
  await page.getByRole("button", { name: /^Storage: Store/ }).click();
  await expectText(page, "Free space");

  // The list has the same elements, with and without a filter.
  for (const query of ["?mine=on", "?crop=potato", "?kind=route"]) {
    await page.goto(`/en/network${query}`);
    await expect(signs(page).first()).toBeVisible();
    const count = await signs(page).count();
    await main.getByRole("button", { name: "List" }).click();
    await expect(rows(page)).toHaveCount(count);
  }
  await expect(main.getByRole("link", { name: "Okara to Faisalabad" })).toHaveAttribute(
    "href",
    `/en/shipments/${shipmentId}`,
  );
  await expectNoAccessibilityViolations(page);
  expect(await page.content()).not.toContain(farmerName);

  await main.getByLabel("Show", { exact: true }).selectOption("vehicle");
  await main.getByRole("button", { name: "Show results" }).click();
  await expect(page).toHaveURL("/en/network?kind=vehicle");
  await expect(main.getByRole("link", { name: "Okara to Faisalabad" })).toHaveCount(0);
  await expect(rows(page).first()).toContainText("Vehicle");
  expect(problems).toEqual([]);
});

test("a phone starts with the list and downloads no 3D code", async ({ browser }) => {
  test.setTimeout(120_000);
  const page = await (await browser.newContext({ viewport: phone })).newPage();
  let hasThree = false;
  page.on("response", async (response) => {
    if (response.request().resourceType() !== "script") return;
    if ((await response.text().catch(() => "")).includes("WebGLRenderer"))
      hasThree = true;
  });
  const main = page.getByRole("main");
  await openAs(page, carrier.email, "/network");
  // A transporter sees the route, but neither the harvest nor the buyer's requirement.
  await expect(rows(page)).toHaveCount(2);
  await expect(main.getByRole("link", { name: "Okara to Faisalabad" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(hasThree).toBe(false);
  expect(await pageOverflow(page)).toBe(0);

  await main.getByRole("button", { name: "3D view" }).click();
  await expect(signs(page)).toHaveCount(2);
  expect(await pageOverflow(page)).toBe(0);
  await expectNoAccessibilityViolations(page);
  await page.goto("/ur/network");
  await expect(rows(page)).toHaveCount(2);
  await expectNoClippedUrdu(page);
});

test("without WebGL the list explains itself, and less motion means a still picture", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const plain = await (await browser.newContext()).newPage();
  await plain.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await openAs(plain, buyer.email, "/network?mine=on");
  await expect(rows(plain).first()).toBeVisible();
  await plain.getByRole("main").getByRole("button", { name: "3D view" }).click();
  await expectText(plain, "This device cannot show the 3D view.");
  await expect(plain.getByRole("main").getByRole("table").first()).toBeVisible();

  const context = await browser.newContext({ reducedMotion: "reduce" });
  const still = await context.newPage();
  await openAs(still, buyer.email, "/network?mine=on");
  await expect(signs(still).first()).toBeVisible();
  const canvas = picture(still).locator("canvas");
  await still.waitForTimeout(1000);
  const first = await canvas.screenshot();
  await still.waitForTimeout(1500);
  expect(first.equals(await canvas.screenshot())).toBe(true);
});
