"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import { databaseError, fail, validationError, type ActionResult } from "@/lib/errors";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { getHarvest } from "./queries";
import { harvestSchema, harvestStatusSchema } from "./schema";

type SaveArgs = Database["public"]["Functions"]["save_harvest_lot"]["Args"];
type NullableArg = "p_min_price_per_kg" | "p_notes";
type LotInput = Omit<SaveArgs, NullableArg> & {
  [Key in NullableArg]: SaveArgs[Key] | null;
};

/** Writes both halves of the lot in one transaction. */
async function saveLot(input: LotInput): Promise<ActionResult<{ id: string }>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(
    "save_harvest_lot",
    // The generated types do not know that these two parameters accept null.
    input as SaveArgs,
  );
  if (error?.code === "23503") {
    return { ok: false, code: "VALIDATION", fieldErrors: { cropCode: "invalid" } };
  }
  if (error) return databaseError(error);
  revalidatePath("/[locale]/(app)/harvests", "layout");
  return { ok: true, data: { id: data } };
}

export async function saveHarvest(input: unknown): Promise<ActionResult<{ id: string }>> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = harvestSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const lot = parsed.data;
  return saveLot({
    p_id: lot.id,
    p_farm_id: lot.farmId,
    p_crop_code: lot.cropCode,
    p_quantity_kg: lot.quantityKg,
    p_display_unit: lot.unit,
    p_grade: lot.grade,
    p_harvest_date: lot.harvestDate,
    p_min_price_per_kg: lot.minPricePerKg,
    p_notes: lot.notes,
    p_status: lot.status,
  });
}

/** Publishes or withdraws. Everything else stays as it is stored. */
export async function setHarvestStatus(input: unknown): Promise<ActionResult> {
  const user = await requireRole("agent");
  if (!user.ok) return user;
  const parsed = harvestStatusSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const lot = await getHarvest(user.session.organization.id, parsed.data.id);
  if (!lot) return fail("NOT_FOUND");
  const result = await saveLot({
    p_id: lot.id,
    p_farm_id: lot.farmId,
    p_crop_code: lot.crop.code,
    p_quantity_kg: lot.quantity_total_kg,
    p_display_unit: lot.display_unit,
    p_grade: lot.grade,
    p_harvest_date: lot.harvest_date,
    p_min_price_per_kg: lot.minPricePerKg,
    p_notes: lot.notes,
    p_status: parsed.data.status,
  });
  return result.ok ? { ok: true, data: undefined } : result;
}
