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
  expectNoClippedUrdu,
  phone,
} from "../support/page-checks";

const roles = ["agent", "buyer", "storage_provider", "transport_provider"] as const;
const accounts = {} as Record<(typeof roles)[number], Account>;

function pakistanDay(offset = 0): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(
    Date.now() + offset * 24 * 60 * 60 * 1000,
  );
}

/** Records that every dashboard has to count. Their own screens come in later phases. */
async function createWork(): Promise<void> {
  const [agent, buyer, storage, transport] = roles.map(
    (role) => accounts[role].organizationId,
  ) as [string, string, string, string];
  const [lot_id, requirement_id, match_id, facility_id, farmer_id, farm_id] = Array.from(
    { length: 6 },
    () => crypto.randomUUID(),
  ) as [string, string, string, string, string, string];
  const steps = [
    () =>
      service.from("harvest_lots").insert({
        id: lot_id,
        organization_id: agent,
        crop_code: "potato",
        location_code: "okara",
        quantity_total_kg: 10_000,
        grade: "B",
        harvest_date: pakistanDay(),
        status: "available",
      }),
    // Every harvest has a farmer. Without one there is nobody to find a buyer for.
    () =>
      service.from("farmers").insert({
        id: farmer_id,
        organization_id: agent,
        full_name: `Farmer ${run}`,
      }),
    () =>
      service.from("farms").insert({
        id: farm_id,
        organization_id: agent,
        farmer_id,
        location_code: "okara",
      }),
    () =>
      service
        .from("harvest_lot_private")
        .insert({ lot_id, organization_id: agent, farmer_id, farm_id }),
    () =>
      service.from("buyer_requirements").insert({
        id: requirement_id,
        organization_id: buyer,
        crop_code: "potato",
        quantity_required_kg: 20_000,
        min_grade: "C",
        offered_price_per_kg: 50,
        delivery_location_code: "lahore",
        needed_from: pakistanDay(),
        purchase_deadline: pakistanDay(2),
      }),
    () =>
      service.from("matches").insert({
        id: match_id,
        lot_id,
        requirement_id,
        agent_org_id: agent,
        buyer_org_id: buyer,
        initiated_by: "agent",
        quantity_kg: 10_000,
        price_per_kg: 50,
      }),
    () =>
      service.from("storage_facilities").insert({
        id: facility_id,
        organization_id: storage,
        name: `${run} store`,
        location_code: "okara",
        storage_type: "cold",
        capacity_total_kg: 50_000,
        capacity_external_kg: 20_000,
        rate_per_kg_day: 0.1,
      }),
    () =>
      service.from("storage_allocations").insert({
        facility_id,
        storage_org_id: storage,
        agent_org_id: agent,
        lot_id,
        crop_code: "potato",
        quantity_kg: 10_000,
        start_date: pakistanDay(),
        end_date: pakistanDay(5),
        rate_per_kg_day: 0.1,
      }),
    () =>
      service.from("vehicles").insert({
        organization_id: transport,
        registration_number: run.toUpperCase(),
        vehicle_type: "mini_truck",
        capacity_kg: 10_000,
        base_location_code: "okara",
        rate_per_km: 100,
      }),
    () =>
      service.from("shipments").insert(
        (["pending", "assigned"] as const).map((status) => ({
          lot_id,
          match_id,
          agent_org_id: agent,
          buyer_org_id: buyer,
          transport_org_id: status === "assigned" ? transport : null,
          crop_code: "potato",
          quantity_kg: 5_000,
          origin_code: "okara",
          destination_code: "lahore",
          pickup_date: pakistanDay(1),
          status,
        })),
      ),
  ];
  for (const step of steps) expect((await step()).error).toBeNull();
}

test.beforeAll(async () => {
  for (const role of roles) {
    accounts[role] = await createAccount({ role, status: "approved" });
  }
});
test.afterAll(removeAccounts);

const homes = {
  agent: {
    intro: "Your farmers' harvests, offers and loads.",
    empty: "Offers that need a farmer's decision",
    work: ["1 offer needs the farmer's decision", "1 load has no vehicle yet"],
    figure: "250 maund",
    links: [
      "/en/harvests/new",
      "/en/harvests",
      "/en/requirements",
      "/en/storage",
      "/en/network",
      "/en/matches",
      "/en/shipments",
      "/en/harvests",
      "/en/harvests/[id]/matches",
      "/en/matches",
      "/en/matches/[id]",
    ],
  },
  buyer: {
    intro: "What you need, what is agreed and what has arrived.",
    empty: "Offers to answer",
    work: ["1 offer needs your answer", "1 requirement ends within 3 days"],
    figure: "500 maund",
    links: [
      "/en/requirements/new",
      "/en/harvests",
      "/en/requirements",
      "/en/matches",
      "/en/shipments",
      "/en/matches",
      "/en/requirements",
      "/en/matches",
      "/en/matches/[id]",
    ],
  },
  storage_provider: {
    intro: "Requests for your storage and the space in use.",
    empty: "Requests to store produce",
    work: ["1 storage request needs your answer"],
    figure: "20 tonnes of 50 tonnes in use",
    links: [
      "/en/storage/facilities/new",
      "/en/storage",
      "/en/storage",
      "/en/storage",
      "/en/storage/requests",
    ],
  },
  transport_provider: {
    intro: "Loads for your vehicles, from pickup to delivery.",
    empty: "Loads given to your vehicles",
    work: ["1 load to pick up"],
    figure: "Vehicles available today1",
    links: [
      "/en/vehicles/new",
      "/en/vehicles",
      "/en/vehicles",
      "/en/shipments",
      "/en/shipments",
      "/en/shipments",
      "/en/shipments/[id]",
    ],
  },
};

test("each role has its own home, first empty and then with its own work", async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const pages = await Promise.all(
    roles.map(async () => (await browser.newContext()).newPage()),
  );
  for (const [index, role] of roles.entries()) {
    const page = pages[index]!;
    await openAs(page, accounts[role].email);
    const main = page.getByRole("main");
    await expect(main).toContainText(homes[role].intro);
    await expect(main).toContainText("Nothing is waiting for you");
    await expect(main).toContainText(homes[role].empty);
  }

  await createWork();
  for (const [index, role] of roles.entries()) {
    const page = pages[index]!;
    await page.reload();
    const main = page.getByRole("main");
    for (const text of homes[role].work) await expect(main).toContainText(text);
    await expect(main).toContainText(homes[role].figure);
    await expect(main).not.toContainText("Nothing is waiting for you");
    // Every link of the home, in order: a figure or a list leads to its own page.
    await expect
      .poll(() =>
        main
          .getByRole("link")
          .evaluateAll((items) =>
            items.map((item) =>
              item.getAttribute("href")?.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/, "[id]"),
            ),
          ),
      )
      .toEqual(homes[role].links);

    await page.setViewportSize(phone);
    await page.goto("/ur/dashboard");
    await expect(page.getByRole("main").locator("dl").first()).toBeVisible();
    await expectNoAccessibilityViolations(page);
    await expectNoClippedUrdu(page);
    await page.context().close();
  }
});

test("a waiting account can edit its details and language, but not its status", async ({
  page,
}) => {
  const { email, userId, organizationId } = await createAccount({ role: "buyer" });
  await openAs(page, email, "/settings");
  await waitUntilReady(page, "fullName");
  await page.getByLabel("Your name").fill("");
  await page.getByRole("button", { name: "Save your details" }).click();
  await expect(page.getByLabel("Your name")).toBeFocused();

  await page.getByLabel("Business name").fill(`${run} renamed`);
  await page.getByLabel("Town").selectOption({ label: "Multan" });
  await page.getByLabel("Business phone number").fill("0301 7654321");
  await page.getByRole("button", { name: "Save your business" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.getByLabel("Your name").fill("Sana Tariq");
  await page.getByLabel("Your phone number (optional)").fill("");
  await page.getByRole("combobox", { name: "Language" }).selectOption("ur");
  await page.getByRole("button", { name: "Save your details" }).click();
  await expect(page).toHaveURL("/ur/settings");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  const profile = await service
    .from("profiles")
    .select("full_name, phone, preferred_locale")
    .eq("id", userId)
    .single();
  expect(profile.data).toEqual({
    full_name: "Sana Tariq",
    phone: null,
    preferred_locale: "ur",
  });
  const organization = await service
    .from("organizations")
    .select("name, location_code, contact_phone, status")
    .eq("id", organizationId)
    .single();
  expect(organization.data).toEqual({
    name: `${run} renamed`,
    location_code: "multan",
    contact_phone: "+923017654321",
    status: "pending",
  });
});
