import type { SupabaseClient } from "@supabase/supabase-js";
import { expect, inject } from "vitest";
import type { Database, TablesInsert } from "@/lib/supabase/database.types";
import { createAdminClient, createUserClient, type Client } from "../support/supabase";
import type { PersonName } from "./global-setup";

type Functions = Database["public"]["Functions"];
type FunctionName = keyof Functions;
/** The generated types do not know that these parameters accept null. */
type Args<Name extends FunctionName> = {
  [Key in keyof Functions[Name]["Args"]]: Functions[Name]["Args"][Key] | null;
};

export const people = inject("people");
export const service = createAdminClient();
export const signedOut = createUserClient();

const clients = new Map<PersonName, Client>();
export function as(name: PersonName): Client {
  const client = clients.get(name) ?? createUserClient(people[name].accessToken);
  clients.set(name, client);
  return client;
}

/** Calls a function as this person. Returns the error code, or null when it worked. */
export async function call<Name extends FunctionName>(
  name: PersonName,
  functionName: Name,
  args: Args<Name>,
): Promise<string | null> {
  const { error } = await as(name).rpc(functionName, args as never);
  return error && (error.code === "P0001" ? error.message : `${error.code}`);
}

async function mustWork(result: PromiseLike<{ error: unknown }>): Promise<void> {
  expect((await result).error).toBeNull();
}

/** A calendar day in Pakistan, like private.today_pk(). */
export function day(offset = 0): string {
  const date = new Date(Date.now() + offset * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(date);
}

export const newId = (): string => crypto.randomUUID();

export async function createFarm(name: PersonName = "agent"): Promise<string> {
  const organization_id = people[name].organizationId;
  const farmerId = newId();
  const farmId = newId();
  await mustWork(
    as(name)
      .from("farmers")
      .insert({ id: farmerId, organization_id, full_name: "Test Farmer" }),
  );
  await mustWork(
    as(name).from("farms").insert({
      id: farmId,
      organization_id,
      farmer_id: farmerId,
      location_code: "okara",
    }),
  );
  return farmId;
}

let sharedFarm: Promise<string> | undefined;

export async function lotArgs(
  changes: Partial<Args<"save_harvest_lot">> = {},
): Promise<Args<"save_harvest_lot">> {
  sharedFarm ??= createFarm();
  return {
    p_id: newId(),
    p_farm_id: await sharedFarm,
    p_crop_code: "potato",
    p_quantity_kg: 1000,
    p_display_unit: "maund",
    p_grade: "B",
    p_harvest_date: day(),
    p_min_price_per_kg: 40,
    p_notes: null,
    p_status: "available",
    ...changes,
  };
}

/** Returns the arguments too, so that a test can save the same lot again with a change. */
export async function createLot(changes: Partial<Args<"save_harvest_lot">> = {}) {
  const args = await lotArgs(changes);
  expect(await call("agent", "save_harvest_lot", args)).toBeNull();
  return { id: args.p_id as string, args };
}

export async function createRequirement(
  changes: Partial<TablesInsert<"buyer_requirements">> = {},
  name: PersonName = "buyer",
): Promise<string> {
  const id = newId();
  await mustWork(
    as(name)
      .from("buyer_requirements")
      .insert({
        id,
        organization_id: people[name].organizationId,
        crop_code: "potato",
        quantity_required_kg: 1000,
        min_lot_kg: 100,
        min_grade: "C",
        offered_price_per_kg: 50,
        delivery_location_code: "lahore",
        needed_from: day(),
        purchase_deadline: day(10),
        ...changes,
      }),
  );
  return id;
}

export async function createProposal(lotId: string, requirementId: string, kg = 1000) {
  const id = newId();
  const result = await call("agent", "create_match", {
    p_id: id,
    p_lot_id: lotId,
    p_requirement_id: requirementId,
    p_quantity_kg: kg,
    p_price_per_kg: 50,
  });
  expect(result).toBeNull();
  return id;
}

export function farmerDecides(
  matchId: string,
  changes: Partial<Args<"record_farmer_decision">> = {},
  name: PersonName = "agent",
): Promise<string | null> {
  return call(name, "record_farmer_decision", {
    p_match_id: matchId,
    p_decision: "accepted",
    p_method: "in_person",
    p_note: null,
    p_expected_price: 50,
    p_expected_quantity: 1000,
    p_estimate: { netTotal: 1 },
    p_engine_version: "test",
    ...changes,
  });
}

export function buyerDecides(
  matchId: string,
  changes: Partial<Args<"record_buyer_decision">> = {},
  name: PersonName = "buyer",
): Promise<string | null> {
  return call(name, "record_buyer_decision", {
    p_match_id: matchId,
    p_decision: "accepted",
    p_expected_price: 50,
    p_expected_quantity: 1000,
    ...changes,
  });
}

/** A sale of 1,000 kg that both sides have accepted. */
export async function createSale(
  changes: Partial<TablesInsert<"buyer_requirements">> = {},
) {
  const [lot, requirementId] = await Promise.all([
    createLot(),
    createRequirement(changes),
  ]);
  const matchId = await createProposal(lot.id, requirementId);
  expect(await farmerDecides(matchId)).toBeNull();
  expect(await buyerDecides(matchId)).toBeNull();
  return { lot, requirementId, matchId };
}

export async function createFacility(capacityKg = 1000): Promise<string> {
  const id = newId();
  await mustWork(
    as("storage").from("storage_facilities").insert({
      id,
      organization_id: people.storage.organizationId,
      name: "Test store",
      location_code: "okara",
      storage_type: "cold",
      capacity_total_kg: capacityKg,
      rate_per_kg_day: 0.1,
    }),
  );
  await mustWork(
    as("storage")
      .from("storage_facility_crops")
      .insert({ facility_id: id, crop_code: "potato" }),
  );
  return id;
}

export function storageArgs(
  facilityId: string,
  lotId: string,
  changes: Partial<Args<"request_storage">> = {},
): Args<"request_storage"> {
  return {
    p_id: newId(),
    p_facility_id: facilityId,
    p_lot_id: lotId,
    p_match_id: null,
    p_quantity_kg: 1000,
    p_start_date: day(),
    p_end_date: day(5),
    ...changes,
  };
}

export async function createStorageRequest(facilityId: string, lotId: string, kg = 1000) {
  const args = storageArgs(facilityId, lotId, { p_quantity_kg: kg });
  expect(await call("agent", "request_storage", args)).toBeNull();
  return args.p_id as string;
}

export async function createVehicle(capacityKg = 1000): Promise<string> {
  const id = newId();
  await mustWork(
    as("transport")
      .from("vehicles")
      .insert({
        id,
        organization_id: people.transport.organizationId,
        registration_number: `T-${id.slice(0, 12)}`,
        vehicle_type: "mini_truck",
        capacity_kg: capacityKg,
        base_location_code: "okara",
        rate_per_km: 100,
      }),
  );
  return id;
}

export function shipmentArgs(
  matchId: string | null,
  changes: Partial<Args<"create_shipment">> = {},
): Args<"create_shipment"> {
  return {
    p_id: newId(),
    p_leg: "farm_to_buyer",
    p_match_id: matchId,
    p_allocation_id: null,
    p_quantity_kg: 1000,
    p_pickup_date: day(1),
    ...changes,
  };
}

export async function createShipment(
  matchId: string | null,
  changes: Partial<Args<"create_shipment">> = {},
): Promise<string> {
  const args = shipmentArgs(matchId, changes);
  expect(await call("agent", "create_shipment", args)).toBeNull();
  return args.p_id as string;
}

export function assign(shipmentId: string, vehicleId: string): Promise<string | null> {
  return call("agent", "assign_vehicle", {
    p_shipment_id: shipmentId,
    p_vehicle_id: vehicleId,
  });
}

export function advance(
  shipmentId: string,
  to: "in_transit" | "delivered" | "cancelled",
  deliveredKg: number | null = null,
  name: PersonName = "transport",
): Promise<string | null> {
  return call(name, "advance_shipment", {
    p_shipment_id: shipmentId,
    p_to: to,
    p_delivered_kg: deliveredKg,
    p_note: null,
  });
}

type Tables = Database["public"]["Tables"];
export type TableName = keyof Tables;

/** For reads where the table is a parameter, which the generated types cannot follow. */
export const withoutTypes = (client: Client) => client as unknown as SupabaseClient;

/** Reads one row with full access, to check what was really stored. */
export async function stored<Name extends TableName>(
  table: Name,
  id: string,
  key = "id",
): Promise<Tables[Name]["Row"]> {
  const { data, error } = await withoutTypes(service)
    .from(table)
    .select("*")
    .eq(key, id)
    .single();
  expect(error).toBeNull();
  return data as Tables[Name]["Row"];
}
