import { expect } from "@playwright/test";
import { pakistanDay } from "@/lib/dates";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { run, service } from "./accounts";

type Answer = PromiseLike<{ error: { message: string } | null }>;
async function save(request: Answer): Promise<void> {
  const { error } = await request;
  expect(error?.message).toBeUndefined();
}

/** A published harvest with its farmer, like H1 of the sample data. */
export async function addHarvest(
  organizationId: string,
  changes: Partial<TablesInsert<"harvest_lots">> & {
    farmerName?: string;
    minPricePerKg?: number;
  } = {},
): Promise<string> {
  const { farmerName = `Farmer ${run}`, minPricePerKg, ...lot } = changes;
  const [farmer_id, farm_id, lot_id] = [1, 2, 3].map(() => crypto.randomUUID()) as [
    string,
    string,
    string,
  ];
  const organization_id = organizationId;
  await save(
    service
      .from("farmers")
      .insert({ id: farmer_id, organization_id, full_name: farmerName }),
  );
  await save(
    service
      .from("farms")
      .insert({ id: farm_id, organization_id, farmer_id, location_code: "okara" }),
  );
  await save(
    service.from("harvest_lots").insert({
      id: lot_id,
      organization_id,
      crop_code: "potato",
      location_code: "okara",
      quantity_total_kg: 10_000,
      grade: "B",
      harvest_date: pakistanDay(),
      status: "available",
      ...lot,
    }),
  );
  await save(
    service.from("harvest_lot_private").insert({
      lot_id,
      organization_id,
      farmer_id,
      farm_id,
      min_price_per_kg: minPricePerKg ?? null,
    }),
  );
  return lot_id;
}

/** Prices are in rupees per maund, like in the documents. */
export async function addRequirement(
  organizationId: string,
  town: string,
  pricePerMaund: number,
  changes: Partial<TablesInsert<"buyer_requirements">> = {},
): Promise<string> {
  const id = crypto.randomUUID();
  await save(
    service.from("buyer_requirements").insert({
      id,
      organization_id: organizationId,
      crop_code: "potato",
      quantity_required_kg: 10_000,
      min_lot_kg: 800,
      min_grade: "B",
      offered_price_per_kg: pricePerMaund / 40,
      delivery_location_code: town,
      needed_from: pakistanDay(),
      purchase_deadline: pakistanDay(7),
      ...changes,
    }),
  );
  return id;
}

/** Like S1: cold storage in Okara. */
export async function addStore(
  organizationId: string,
  changes: Partial<TablesInsert<"storage_facilities">> = {},
): Promise<string> {
  const id = crypto.randomUUID();
  await save(
    service.from("storage_facilities").insert({
      id,
      organization_id: organizationId,
      name: `Store ${run}`,
      location_code: "okara",
      storage_type: "cold",
      capacity_total_kg: 60_000,
      rate_per_kg_day: 0.05,
      ...changes,
    }),
  );
  await save(
    service
      .from("storage_facility_crops")
      .insert({ facility_id: id, crop_code: "potato" }),
  );
  return id;
}

/** Like V1: a medium truck in Okara. */
export async function addVehicle(
  organizationId: string,
  changes: Partial<TablesInsert<"vehicles">> = {},
): Promise<string> {
  const id = crypto.randomUUID();
  await save(
    service.from("vehicles").insert({
      id,
      organization_id: organizationId,
      registration_number: `T${id.slice(0, 8).toUpperCase()}`,
      vehicle_type: "medium_truck",
      capacity_kg: 10_000,
      base_location_code: "okara",
      rate_per_km: 190,
      base_charge: 4000,
      ...changes,
    }),
  );
  return id;
}

type SaleParties = {
  agentOrgId: string;
  buyerOrgId: string;
  lotId: string;
  requirementId: string;
};

/** A sale both sides agreed on, with its quantity reserved, as the functions leave it. */
export async function addSale(
  { agentOrgId, buyerOrgId, lotId, requirementId }: SaleParties,
  quantityKg = 10_000,
  pricePerKg = 53.25,
): Promise<string> {
  const id = crypto.randomUUID();
  await save(
    service.from("matches").insert({
      id,
      lot_id: lotId,
      requirement_id: requirementId,
      agent_org_id: agentOrgId,
      buyer_org_id: buyerOrgId,
      initiated_by: "agent",
      quantity_kg: quantityKg,
      price_per_kg: pricePerKg,
      farmer_decision: "accepted",
      buyer_decision: "accepted",
      status: "confirmed",
      confirmed_at: new Date().toISOString(),
    }),
  );
  await save(
    service.from("match_private").insert({ match_id: id, agent_org_id: agentOrgId }),
  );
  const reserved = { quantity_committed_kg: quantityKg };
  await save(service.from("harvest_lots").update(reserved).eq("id", lotId));
  await save(service.from("buyer_requirements").update(reserved).eq("id", requirementId));
  return id;
}
