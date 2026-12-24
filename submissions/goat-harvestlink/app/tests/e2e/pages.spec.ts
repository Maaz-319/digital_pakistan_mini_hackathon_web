import { expect, test, type Page } from "@playwright/test";
import {
  createAccount,
  openAs,
  removeAccounts,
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
  pageOverflow,
  phone,
} from "../support/page-checks";
import en from "../../messages/en.json";
import ur from "../../messages/ur.json";

const tablet = { width: 768, height: 1024 };
const desktop = { width: 1440, height: 900 };

type Role = "agent" | "buyer" | "storage_provider" | "transport_provider" | "admin";
const accounts = {} as Record<Role, Account>;
const paths = {} as Record<Role, string[]>;

type Tree = { [key: string]: string | Tree };
const flat = (tree: Tree): string[] =>
  Object.values(tree).flatMap((value) =>
    typeof value === "string" ? [value] : flat(value),
  );
/** English texts that are written in another way in Urdu. Not what people typed. */
const urdu = new Set(flat(ur));
const englishOnly = flat(en).filter((text) => !urdu.has(text) && !/[{<]/.test(text));

test.beforeAll(async () => {
  test.setTimeout(180_000);
  for (const role of [
    "agent",
    "buyer",
    "storage_provider",
    "transport_provider",
    "admin",
  ] as const) {
    accounts[role] = await createAccount({ role, status: "approved" });
  }
  const { agent, buyer, storage_provider: owner, transport_provider: carrier } = accounts;
  const lotId = await addHarvest(agent.organizationId, { quantity_total_kg: 20_000 });
  const requirementId = await addRequirement(buyer.organizationId, "lahore", 2130, {
    quantity_required_kg: 20_000,
  });
  const saleId = await addSale({
    agentOrgId: agent.organizationId,
    buyerOrgId: buyer.organizationId,
    lotId,
    requirementId,
  });
  const storeId = await addStore(owner.organizationId);
  const vehicleId = await addVehicle(carrier.organizationId);
  const shipment = await service
    .from("shipments")
    .insert({
      lot_id: lotId,
      match_id: saleId,
      agent_org_id: agent.organizationId,
      buyer_org_id: buyer.organizationId,
      transport_org_id: carrier.organizationId,
      crop_code: "potato",
      quantity_kg: 5_000,
      origin_code: "okara",
      destination_code: "lahore",
      pickup_date: new Date().toISOString().slice(0, 10),
      status: "assigned",
    })
    .select("id")
    .single();
  expect(shipment.error).toBeNull();
  const farmer = await service
    .from("farmers")
    .select("id")
    .eq("organization_id", agent.organizationId)
    .single();
  expect(farmer.error).toBeNull();
  const loadPage = `shipments/${shipment.data!.id}`;

  paths.agent = [
    "dashboard",
    "farmers",
    "farmers/new",
    `farmers/${farmer.data!.id}`,
    "harvests",
    "harvests/new",
    `harvests/${lotId}`,
    `harvests/${lotId}/edit`,
    `harvests/${lotId}/matches`,
    `harvests/${lotId}/matches/farmer?from=en`,
    "requirements",
    `requirements/${requirementId}`,
    "matches",
    `matches/${saleId}`,
    "storage",
    `storage?for=sale:${saleId}`,
    "storage/allocations",
    "shipments",
    `shipments/new?for=sale:${saleId}`,
    loadPage,
    "network",
    "settings",
  ];
  paths.buyer = [
    "dashboard",
    "requirements",
    "requirements/new",
    `requirements/${requirementId}`,
    `requirements/${requirementId}/edit`,
    "harvests",
    `harvests/${lotId}`,
    "matches",
    `matches/${saleId}`,
    loadPage,
  ];
  paths.storage_provider = [
    "dashboard",
    "storage",
    "storage/facilities/new",
    `storage/facilities/${storeId}`,
    "storage/requests",
  ];
  paths.transport_provider = [
    "dashboard",
    "vehicles",
    "vehicles/new",
    `vehicles/${vehicleId}/edit`,
    "shipments",
    loadPage,
  ];
  paths.admin = [
    "dashboard",
    "admin/organizations",
    "admin/reference-data",
    "admin/audit-log",
  ];
});
test.afterAll(removeAccounts);

async function englishLeftIn(page: Page): Promise<string[]> {
  const texts = await page.evaluate(() => {
    const found: string[] = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const element = walker.currentNode.parentElement;
      // Names of languages are written in that language.
      if (!element || element.closest("script, style, [lang]:not(html)")) continue;
      found.push(walker.currentNode.textContent?.trim() ?? "");
    }
    return found;
  });
  return texts.filter((text) => englishOnly.includes(text));
}

for (const role of [
  "agent",
  "buyer",
  "storage_provider",
  "transport_provider",
  "admin",
] as const) {
  test(`every page of the ${role} is readable in English and Urdu, at three sizes`, async ({
    page,
  }) => {
    test.setTimeout(600_000);
    await openAs(page, accounts[role].email);
    for (const locale of ["en", "ur"] as const) {
      for (const path of paths[role]) {
        await test.step(`/${locale}/${path}`, async () => {
          await page.setViewportSize(phone);
          await page.goto(`/${locale}/${path}`);
          await expect(
            page.getByRole("main").getByRole("heading", { level: 1 }),
          ).toHaveCount(1);
          await page.waitForLoadState("networkidle");
          await expectNoAccessibilityViolations(page);
          if (locale === "ur") {
            await expectNoClippedUrdu(page);
            expect(await englishLeftIn(page)).toEqual([]);
          }
          for (const size of [phone, tablet, desktop]) {
            await page.setViewportSize(size);
            expect(await pageOverflow(page), `${size.width} px`).toBe(0);
          }
          await expectNoAccessibilityViolations(page);
        });
      }
    }
  });
}
