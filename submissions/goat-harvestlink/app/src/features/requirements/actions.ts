"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { pakistanDay } from "@/lib/dates";
import {
  databaseError,
  fail,
  validationError,
  type ActionResult,
  type Failure,
  type ValidationKey,
} from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { requirementSchema, requirementStatusSchema, startsInPast } from "./schema";

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

function invalidField(field: string, problem: ValidationKey): Failure {
  return { ok: false, code: "VALIDATION", fieldErrors: { [field]: problem } };
}

function writeError(error: { code: string; message: string }): Failure {
  // The id exists, but belongs to someone else.
  if (error.code === UNIQUE_VIOLATION) return fail("NOT_FOUND");
  if (error.code === FOREIGN_KEY_VIOLATION) {
    return error.message.includes("location")
      ? invalidField("townCode", "invalid")
      : invalidField("cropCode", "invalid");
  }
  return databaseError(error);
}

function refreshRequirements(): void {
  revalidatePath("/[locale]/(app)/requirements", "layout");
}

/** Changes the requirement, or publishes it when it is new. Sending twice leaves one. */
export async function saveRequirement(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const user = await requireRole("buyer");
  if (!user.ok) return user;
  const parsed = requirementSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { id, ...value } = parsed.data;
  const values = {
    crop_code: value.cropCode,
    quantity_required_kg: value.quantityKg,
    min_lot_kg: value.minLotKg,
    display_unit: value.unit,
    min_grade: value.minGrade,
    offered_price_per_kg: value.pricePerKg,
    delivery_location_code: value.townCode,
    delivery_mode: value.deliveryMode,
    max_distance_km: value.maxDistanceKm,
    needed_from: value.neededFrom,
    purchase_deadline: value.deadline,
    notes: value.notes,
  };

  const supabase = await createClient();
  const updated = await supabase
    .from("buyer_requirements")
    .update(values)
    .eq("id", id)
    .select("id");
  if (updated.error) return writeError(updated.error);
  if (updated.data.length === 0) {
    if (startsInPast(value)) return invalidField("neededFrom", "dayPast");
    const { error } = await supabase
      .from("buyer_requirements")
      .insert({ id, organization_id: user.session.organization.id, ...values });
    if (error) return writeError(error);
  }
  refreshRequirements();
  return { ok: true, data: { id } };
}

/** Pauses, opens again or closes. Agreed sales are not affected. */
export async function setRequirementStatus(input: unknown): Promise<ActionResult> {
  const user = await requireRole("buyer");
  if (!user.ok) return user;
  const parsed = requirementStatusSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { id, status } = parsed.data;

  const supabase = await createClient();
  let request = supabase.from("buyer_requirements").update({ status }).eq("id", id);
  // Opening it after the last day would change nothing for the agents.
  if (status === "open") request = request.gte("purchase_deadline", pakistanDay());
  const { data, error } = await request.select("id");
  if (error) return databaseError(error);
  if (data.length === 0) {
    return fail(status === "open" ? "REQUIREMENT_EXPIRED" : "NOT_FOUND");
  }
  refreshRequirements();
  return { ok: true, data: undefined };
}
