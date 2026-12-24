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
import { createClient } from "@/lib/supabase/server";
import { vehicleSchema } from "./schema";

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

function invalidField(field: string, problem: ValidationKey): Failure {
  return { ok: false, code: "VALIDATION", fieldErrors: { [field]: problem } };
}

function writeError(error: { code: string; message: string }): Failure {
  if (error.code === FOREIGN_KEY_VIOLATION) return invalidField("townCode", "invalid");
  if (error.code === UNIQUE_VIOLATION) {
    // Otherwise the id exists, but belongs to someone else.
    return error.message.includes("registration")
      ? invalidField("registration", "registrationTaken")
      : fail("NOT_FOUND");
  }
  return databaseError(error);
}

/** Changes the vehicle, or adds it when it is new. Sending twice leaves one. */
export async function saveVehicle(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requireRole("transport_provider");
  if (!user.ok) return user;
  const parsed = vehicleSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { id, ...value } = parsed.data;
  const values = {
    registration_number: value.registration,
    vehicle_type: value.type,
    capacity_kg: value.capacityKg,
    base_location_code: value.townCode,
    rate_per_km: value.ratePerKm,
    base_charge: value.baseCharge,
    is_refrigerated: value.isRefrigerated,
    status: value.isAvailable ? ("available" as const) : ("unavailable" as const),
  };
  const supabase = await createClient();
  const updated = await supabase
    .from("vehicles")
    .update(values)
    .eq("id", id)
    .select("id");
  if (updated.error) return writeError(updated.error);
  if (updated.data.length === 0) {
    const { error } = await supabase
      .from("vehicles")
      .insert({ id, organization_id: user.session.organization.id, ...values });
    if (error) return writeError(error);
  }
  revalidatePath("/[locale]/(app)", "layout");
  return { ok: true, data: { id } };
}
