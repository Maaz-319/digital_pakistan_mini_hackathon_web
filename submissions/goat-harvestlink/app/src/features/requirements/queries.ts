import "server-only";
import { z } from "zod";
import type { Named } from "@/features/reference/queries";
import { pakistanDay } from "@/lib/dates";
import { pageRange, readPage, type Page } from "@/lib/pagination";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { RequirementFilters } from "./schema";

export type Requirement = Omit<
  Tables<"buyer_requirements">,
  "created_at" | "crop_code" | "delivery_location_code" | "organization_id"
> & { crop: Named; town: Named; buyer: { id: string; name: string } };

const names = "code, name_en, name_ur, name_roman";
const columns =
  `id, quantity_required_kg, quantity_committed_kg, quantity_remaining_kg, min_lot_kg, display_unit, min_grade, offered_price_per_kg, delivery_mode, max_distance_km, needed_from, purchase_deadline, notes, status, is_sample, updated_at, crop:crops(${names}), town:locations(${names}), buyer:organizations!inner(id, name)` as const;

type Reader =
  | { role: "buyer"; organizationId: string }
  /** Sees what every approved buyer needs now. */
  | { role: "agent" };

export async function listRequirements(
  reader: Reader,
  { crop, town, status, sort }: RequirementFilters,
  page: number,
): Promise<Page<Requirement>> {
  const supabase = await createClient();
  const today = pakistanDay();
  let request = supabase.from("buyer_requirements").select(columns, { count: "exact" });
  if (reader.role === "buyer") {
    request = request.eq("organization_id", reader.organizationId);
    if (status === "expired") {
      request = request.eq("status", "open").lt("purchase_deadline", today);
    } else if (status) {
      request = request.eq("status", status);
      if (status === "open") request = request.gte("purchase_deadline", today);
    }
  } else {
    request = request
      .eq("status", "open")
      .gte("purchase_deadline", today)
      .gt("quantity_remaining_kg", 0);
  }
  if (crop) request = request.eq("crop_code", crop);
  if (town) request = request.eq("delivery_location_code", town);
  switch (sort) {
    case "newest":
      break;
    case "deadline":
      request = request.order("purchase_deadline");
      break;
    case "price":
      request = request.order("offered_price_per_kg", { ascending: false });
      break;
  }
  return readPage<Requirement>(
    await request
      .order("created_at", { ascending: false })
      .order("id")
      .range(...pageRange(page)),
  );
}

/** Null when it does not exist or RLS hides it. */
export async function getRequirement(id: string): Promise<Requirement | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("buyer_requirements")
    .select(columns)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not read the requirement (${error.code})`);
  return data;
}
