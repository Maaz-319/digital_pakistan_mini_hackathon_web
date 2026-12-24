"use server";

import { refresh, updateTag } from "next/cache";
import { requireRole } from "@/lib/auth/session";
import {
  databaseError,
  fail,
  validationError,
  type ActionResult,
  type Failure,
} from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import {
  assumptionsSchema,
  codeFromName,
  cropSchema,
  organizationStatusSchema,
  townSchema,
} from "./schema";

const UNIQUE_VIOLATION = "23505";

/** The code comes from the English name, so that name is the one to change. */
function insertError(error: { code: string; message: string }): Failure {
  if (error.code !== UNIQUE_VIOLATION) return databaseError(error);
  return { ok: false, code: "VALIDATION", fieldErrors: { nameEn: "duplicate" } };
}

export async function setOrganizationStatus(input: unknown): Promise<ActionResult> {
  const user = await requireRole("admin");
  if (!user.ok) return user;
  const parsed = organizationStatusSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_organization_status", {
    p_org_id: parsed.data.organizationId,
    p_status: parsed.data.status,
  });
  if (error) return databaseError(error);
  refresh();
  return { ok: true, data: undefined };
}

export async function saveTown(input: unknown): Promise<ActionResult> {
  const user = await requireRole("admin");
  if (!user.ok) return user;
  const parsed = townSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const town = parsed.data;
  const values = {
    name_en: town.nameEn,
    name_ur: town.nameUr,
    name_roman: town.nameRoman,
    province: town.province,
    latitude: town.latitude,
    longitude: town.longitude,
    is_active: town.isActive,
  };

  const supabase = await createClient();
  if (town.code) {
    const { data, error } = await supabase
      .from("locations")
      .update(values)
      .eq("code", town.code)
      .select("code");
    if (error) return databaseError(error);
    if (data.length === 0) return fail("NOT_FOUND");
  } else {
    const { error } = await supabase
      .from("locations")
      .insert({ code: codeFromName(town.nameEn), ...values });
    if (error) return insertError(error);
  }
  updateTag("reference");
  return { ok: true, data: undefined };
}

export async function saveCrop(input: unknown): Promise<ActionResult> {
  const user = await requireRole("admin");
  if (!user.ok) return user;
  const parsed = cropSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const crop = parsed.data;
  const values = {
    name_en: crop.nameEn,
    name_ur: crop.nameUr,
    name_roman: crop.nameRoman,
    transit_loss_pct_per_day: crop.transitLoss,
    storage_loss_pct_per_day: crop.storageLoss,
    max_days_unstored: crop.maxDaysUnstored,
    preferred_storage: crop.preferredStorage,
    is_active: crop.isActive,
  };

  const supabase = await createClient();
  if (crop.code) {
    const { data, error } = await supabase
      .from("crops")
      .update(values)
      .eq("code", crop.code)
      .select("code");
    if (error) return databaseError(error);
    if (data.length === 0) return fail("NOT_FOUND");
  } else {
    const { error } = await supabase
      .from("crops")
      .insert({ code: codeFromName(crop.nameEn), ...values });
    if (error) return insertError(error);
  }
  updateTag("reference");
  return { ok: true, data: undefined };
}

export async function saveAssumptions(input: unknown): Promise<ActionResult> {
  const user = await requireRole("admin");
  if (!user.ok) return user;
  const parsed = assumptionsSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const values = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matching_assumptions")
    .update({
      road_factor: values.roadFactor,
      min_haul_km: values.minHaulKm,
      average_speed_kmh: values.averageSpeedKmh,
      fallback_rate_per_tonne_km: values.fallbackRatePerTonneKm,
      handling_cost_per_kg: values.handlingCostPerKg,
      commission_pct: values.commissionPct,
      max_loss_pct: values.maxLossPct,
    })
    .eq("id", 1)
    .select("id");
  if (error) return databaseError(error);
  if (data.length === 0) return fail("NOT_FOUND");
  updateTag("reference");
  return { ok: true, data: undefined };
}
