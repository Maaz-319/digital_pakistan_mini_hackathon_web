"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import {
  databaseError,
  fail,
  validationError,
  type ActionResult,
  type Failure,
  type ValidationKey,
} from "@/lib/errors";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import {
  bookingIdSchema,
  facilitySchema,
  storageAnswerSchema,
  storageRequestSchema,
} from "./schema";

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

function invalidField(field: string, problem: ValidationKey): Failure {
  return { ok: false, code: "VALIDATION", fieldErrors: { [field]: problem } };
}

function writeError(error: { code: string; message: string }): Failure {
  // The id exists, but belongs to someone else.
  if (error.code === UNIQUE_VIOLATION) return fail("NOT_FOUND");
  if (error.code === FOREIGN_KEY_VIOLATION) {
    return invalidField(
      error.message.includes("location") ? "townCode" : "crops",
      "invalid",
    );
  }
  return databaseError(error);
}

/** Space in a store changes matches, bookings and the dashboard at once. */
function refreshStorage(): void {
  revalidatePath("/[locale]/(app)", "layout");
}

/** Changes the storage, or adds it when it is new. Sending twice leaves one. */
export async function saveFacility(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireRole("storage_provider");
  if (!user.ok) return user;
  const parsed = facilitySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { id, crops, ...value } = parsed.data;
  const values = {
    name: value.name,
    location_code: value.townCode,
    storage_type: value.storageType,
    capacity_total_kg: value.totalKg,
    capacity_external_kg: value.externalKg,
    rate_per_kg_day: value.ratePerKgDay,
    contact_phone: value.phone,
    status: value.isActive ? ("active" as const) : ("inactive" as const),
  };

  const supabase = await createClient();
  const updated = await supabase
    .from("storage_facilities")
    .update(values)
    .eq("id", id)
    .select("id");
  if (updated.error) return writeError(updated.error);
  if (updated.data.length === 0) {
    const { error } = await supabase
      .from("storage_facilities")
      .insert({ id, organization_id: user.session.organization.id, ...values });
    if (error) return writeError(error);
  }

  // New crops first, so that the storage is never without any.
  const added = await supabase.from("storage_facility_crops").upsert(
    crops.map((crop_code) => ({ facility_id: id, crop_code })),
    { ignoreDuplicates: true },
  );
  if (added.error) return writeError(added.error);
  const removed = await supabase
    .from("storage_facility_crops")
    .delete()
    .eq("facility_id", id)
    .not("crop_code", "in", `(${crops.join(",")})`);
  if (removed.error) return databaseError(removed.error);

  refreshStorage();
  return { ok: true, data: { id } };
}

/** Asks for space. Nothing is reserved until the owner approves. */
export async function requestStorage(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = storageRequestSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { id, facilityId, lotId, matchId, quantityKg, from, until } = parsed.data;
  type Arguments = Database["public"]["Functions"]["request_storage"]["Args"];
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_storage", {
    p_id: id,
    p_facility_id: facilityId,
    p_lot_id: lotId,
    // The generated types do not know that this argument may be null.
    p_match_id: matchId as Arguments["p_match_id"],
    p_quantity_kg: quantityKg,
    p_start_date: from,
    p_end_date: until,
  });
  if (error) return databaseError(error);
  refreshStorage();
  return { ok: true, data: undefined };
}

/** Approving reserves the space at once, with the storage row locked. */
export async function respondToStorage(input: unknown): Promise<ActionResult> {
  const user = await requireRole("storage_provider");
  if (!user.ok) return user;
  const parsed = storageAnswerSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_to_storage", {
    p_allocation_id: parsed.data.id,
    p_decision: parsed.data.decision,
  });
  if (error) return databaseError(error);
  refreshStorage();
  return { ok: true, data: undefined };
}

/** Takes back a waiting request, or frees space that was approved. */
export async function releaseStorage(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent", "storage_provider");
  if (!user.ok) return user;
  const parsed = bookingIdSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const supabase = await createClient();
  const { error } = await supabase.rpc("release_storage", {
    p_allocation_id: parsed.data.id,
  });
  if (error) return databaseError(error);
  refreshStorage();
  return { ok: true, data: undefined };
}
