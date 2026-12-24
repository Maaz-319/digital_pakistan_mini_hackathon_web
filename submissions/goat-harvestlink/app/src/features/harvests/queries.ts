import "server-only";
import { z } from "zod";
import type { Named } from "@/features/reference/queries";
import { pageRange, readPage, type Page } from "@/lib/pagination";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { HarvestFilters } from "./schema";

type LotRow = Pick<
  Tables<"harvest_lots">,
  | "id"
  | "quantity_total_kg"
  | "quantity_committed_kg"
  | "quantity_available_kg"
  | "display_unit"
  | "grade"
  | "harvest_date"
  | "status"
  | "is_sample"
  | "updated_at"
> & {
  crop: Named;
  location: Named;
  details: (Pick<
    Tables<"harvest_lot_private">,
    "farm_id" | "min_price_per_kg" | "notes"
  > & {
    farm: {
      village: string | null;
      archived_at: string | null;
      farmer: { id: string; full_name: string };
    };
  })[];
};

/** A harvest with its private half. Only its own agent can read it. */
export type Harvest = Omit<LotRow, "details"> & {
  farmId: string;
  village: string | null;
  isFarmArchived: boolean;
  farmer: { id: string; full_name: string };
  minPricePerKg: number | null;
  notes: string | null;
};

const names = "code, name_en, name_ur, name_roman";
const columns =
  `id, quantity_total_kg, quantity_committed_kg, quantity_available_kg, display_unit, grade, harvest_date, status, is_sample, updated_at, crop:crops(${names}), location:locations(${names}), details:harvest_lot_private!inner(farm_id, min_price_per_kg, notes, farm:farms!inner(village, archived_at, farmer:farmers!inner(id, full_name)))` as const;

function toHarvest({ details, ...lot }: LotRow): Harvest {
  const [detail] = details;
  if (!detail) throw new Error("A harvest has no private details");
  return {
    ...lot,
    farmId: detail.farm_id,
    village: detail.farm.village,
    isFarmArchived: detail.farm.archived_at !== null,
    farmer: detail.farm.farmer,
    minPricePerKg: detail.min_price_per_kg,
    notes: detail.notes,
  };
}

export async function listHarvests(
  organizationId: string,
  { crop, status, farmer, sort }: HarvestFilters,
  page: number,
): Promise<Page<Harvest>> {
  const supabase = await createClient();
  let request = supabase
    .from("harvest_lots")
    .select(columns, { count: "exact" })
    .eq("organization_id", organizationId);
  if (crop) request = request.eq("crop_code", crop);
  if (status) request = request.eq("status", status);
  if (farmer) request = request.eq("details.farmer_id", farmer);
  switch (sort) {
    case "newest":
      break;
    case "harvestDate":
      request = request.order("harvest_date");
      break;
    case "quantity":
      request = request.order("quantity_total_kg", { ascending: false });
      break;
  }
  const { rows, pageCount } = readPage<LotRow>(
    await request
      .order("created_at", { ascending: false })
      .order("id")
      .range(...pageRange(page)),
  );
  return { rows: rows.map(toHarvest), pageCount };
}

/** Null when it does not exist or belongs to someone else. */
export async function getHarvest(
  organizationId: string,
  id: string,
): Promise<Harvest | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("harvest_lots")
    .select(columns)
    .eq("organization_id", organizationId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not read the harvest (${error.code})`);
  return data && toHarvest(data);
}
