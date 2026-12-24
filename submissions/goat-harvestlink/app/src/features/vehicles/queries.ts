import "server-only";
import { z } from "zod";
import type { Named } from "@/features/reference/queries";
import { pageRange, readPage, type Page } from "@/lib/pagination";
import type { Enums } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

const names = "code, name_en, name_ur, name_roman";
const columns =
  `id, registration_number, vehicle_type, capacity_kg, rate_per_km, base_charge, is_refrigerated, status, is_sample, updated_at, base:locations!inner(${names}, latitude, longitude)` as const;

export type Vehicle = {
  id: string;
  registration_number: string;
  vehicle_type: Enums<"vehicle_type">;
  capacity_kg: number;
  rate_per_km: number;
  base_charge: number;
  is_refrigerated: boolean;
  status: Enums<"vehicle_status">;
  is_sample: boolean;
  updated_at: string;
  base: Named & { latitude: number; longitude: number };
};

export async function listVehicles(
  organizationId: string,
  page: number,
): Promise<Page<Vehicle>> {
  const supabase = await createClient();
  return readPage<Vehicle>(
    await supabase
      .from("vehicles")
      .select(columns, { count: "exact" })
      .eq("organization_id", organizationId)
      .order("registration_number")
      .range(...pageRange(page)),
  );
}

/** Null when it does not exist or belongs to others. */
export async function getVehicle(
  organizationId: string,
  id: string,
): Promise<Vehicle | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vehicles")
    .select(columns)
    .eq("organization_id", organizationId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not read the vehicle (${error.code})`);
  return data;
}

export type AvailableVehicle = Vehicle & { owner: { name: string } };
const MAX_VEHICLES = 500;

/** For agents: every vehicle that approved transporters offer now. */
export async function listAvailableVehicles(): Promise<AvailableVehicle[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vehicles")
    .select(`${columns}, owner:organizations!inner(name)`)
    .eq("status", "available")
    .order("capacity_kg")
    .limit(MAX_VEHICLES);
  if (error) throw new Error(`Could not read the vehicles (${error.code})`);
  return data;
}
