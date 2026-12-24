"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import {
  databaseError,
  fail,
  validationError,
  type ActionResult,
  type Failure,
} from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { archiveSchema, farmerSchema, farmSchema, newFarmerSchema } from "./schema";
import type { z } from "zod";

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

type FarmerValues = z.infer<typeof farmerSchema>;
type FarmValues = z.infer<typeof farmSchema>;

/** An insert of an id that exists, but that this organization cannot change. */
function writeError(error: { code: string; message: string }): Failure {
  if (error.code === UNIQUE_VIOLATION) return fail("NOT_FOUND");
  return databaseError(error);
}

// Both functions change the record, or add it when it does not exist yet. The same form
// sent twice therefore leaves one record.
async function writeFarmer(
  organizationId: string,
  { id, fullName, phone, locale, notes }: FarmerValues,
): Promise<Failure | null> {
  const supabase = await createClient();
  const values = { full_name: fullName, phone, preferred_locale: locale, notes };
  const updated = await supabase.from("farmers").update(values).eq("id", id).select("id");
  if (updated.error) return databaseError(updated.error);
  if (updated.data.length > 0) return null;

  const { error } = await supabase
    .from("farmers")
    .insert({ id, organization_id: organizationId, ...values });
  return error && writeError(error);
}

async function writeFarm(
  organizationId: string,
  { id, farmerId, townCode, village, areaAcres }: FarmValues,
): Promise<Failure | null> {
  const supabase = await createClient();
  const values = { location_code: townCode, village, area_acres: areaAcres };
  const updated = await supabase
    .from("farms")
    .update(values)
    .eq("id", id)
    .eq("farmer_id", farmerId)
    .select("id");
  const unknownTown: Failure = {
    ok: false,
    code: "VALIDATION",
    fieldErrors: { townCode: "invalid" },
  };
  if (updated.error?.code === FOREIGN_KEY_VIOLATION) return unknownTown;
  if (updated.error) return databaseError(updated.error);
  if (updated.data.length > 0) return null;

  const { error } = await supabase
    .from("farms")
    .insert({ id, organization_id: organizationId, farmer_id: farmerId, ...values });
  if (error?.code === FOREIGN_KEY_VIOLATION) return unknownTown;
  return error && writeError(error);
}

function refreshFarmers(): void {
  revalidatePath("/[locale]/(app)/farmers", "layout");
}

/** A farmer with a first farm. Farmers never get an account. */
export async function addFarmer(
  input: unknown,
): Promise<ActionResult<{ id: string; farmId: string }>> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = newFarmerSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { id, farmId, townCode, village, areaAcres } = parsed.data;
  const organizationId = user.session.organization.id;

  const failure =
    (await writeFarmer(organizationId, parsed.data)) ??
    (await writeFarm(organizationId, {
      id: farmId,
      farmerId: id,
      townCode,
      village,
      areaAcres,
    }));
  if (failure) return failure;
  refreshFarmers();
  return { ok: true, data: { id, farmId } };
}

export async function saveFarmer(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = farmerSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const failure = await writeFarmer(user.session.organization.id, parsed.data);
  if (failure) return failure;
  refreshFarmers();
  return { ok: true, data: undefined };
}

export async function saveFarm(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = farmSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const failure = await writeFarm(user.session.organization.id, parsed.data);
  if (failure) return failure;
  refreshFarmers();
  return { ok: true, data: undefined };
}

/** A harvest on sale needs its farm, because every change of the harvest checks it. */
async function hasActiveHarvest(
  column: "farmer_id" | "farm_id",
  id: string,
): Promise<boolean | Failure> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("harvest_lots")
    .select("id, details:harvest_lot_private!inner(lot_id)", {
      count: "exact",
      head: true,
    })
    .eq(`details.${column}`, id)
    .in("status", ["draft", "available"])
    .gt("quantity_available_kg", 0);
  return error ? databaseError(error) : (count ?? 0) > 0;
}

async function setArchived(
  table: "farmers" | "farms",
  input: unknown,
): Promise<ActionResult> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = archiveSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { id, isArchived } = parsed.data;

  if (isArchived) {
    const column = table === "farmers" ? "farmer_id" : "farm_id";
    const isUsed = await hasActiveHarvest(column, id);
    if (typeof isUsed === "object") return isUsed;
    if (isUsed) return fail("HAS_ACTIVE_HARVEST");
  }
  const supabase = await createClient();
  const { data, error } = await supabase
    .from(table)
    .update({ archived_at: isArchived ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error) return databaseError(error);
  if (data.length === 0) return fail("NOT_FOUND");
  refreshFarmers();
  return { ok: true, data: undefined };
}

export async function archiveFarmer(input: unknown): Promise<ActionResult> {
  return setArchived("farmers", input);
}

export async function archiveFarm(input: unknown): Promise<ActionResult> {
  return setArchived("farms", input);
}
