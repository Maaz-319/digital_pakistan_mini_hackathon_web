import "server-only";
import { z } from "zod";
import { localizeName, type Choice, type Named } from "@/features/reference/queries";
import type { AppLocale } from "@/i18n/routing";
import { pageRange, readPage, type Page } from "@/lib/pagination";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { FarmerFilters } from "./schema";

export type Farm = Pick<
  Tables<"farms">,
  "id" | "village" | "area_acres" | "archived_at" | "updated_at"
> & { location: Named };

export type Farmer = Pick<
  Tables<"farmers">,
  | "id"
  | "full_name"
  | "phone"
  | "preferred_locale"
  | "notes"
  | "is_sample"
  | "archived_at"
  | "updated_at"
> & { farms: Farm[] };

const columns =
  "id, full_name, phone, preferred_locale, notes, is_sample, archived_at, updated_at, farms(id, village, area_acres, archived_at, updated_at, location:locations(code, name_en, name_ur, name_roman))";

/** "%" and "_" are ordinary characters in a name, not wildcards. */
function containsPattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, "\\$&")}%`;
}

export async function listFarmers(
  { q, view }: FarmerFilters,
  page: number,
): Promise<Page<Farmer>> {
  const supabase = await createClient();
  let request = supabase.from("farmers").select(columns, { count: "exact" });
  request =
    view === "archived"
      ? request.not("archived_at", "is", null)
      : request.is("archived_at", null);
  if (q) request = request.ilike("full_name", containsPattern(q));
  return readPage<Farmer>(
    await request
      .order("full_name")
      .order("id")
      .range(...pageRange(page)),
  );
}

/** Null when it does not exist or belongs to someone else. */
export async function getFarmer(id: string): Promise<Farmer | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("farmers")
    .select(columns)
    .eq("id", id)
    .order("created_at", { referencedTable: "farms" })
    .maybeSingle();
  if (error) throw new Error(`Could not read the farmer (${error.code})`);
  return data;
}

export type FarmChoice = {
  id: string;
  farmerId: string;
  farmerName: string;
  village: string | null;
  location: Named;
};

/** Farms that can be chosen for a harvest. PostgREST returns 1,000 rows at most. */
export async function listFarmChoices(): Promise<FarmChoice[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("farms")
    .select(
      "id, village, location:locations(code, name_en, name_ur, name_roman), farmer:farmers!inner(id, full_name, archived_at)",
    )
    .is("archived_at", null)
    .is("farmer.archived_at", null)
    .order("created_at", { ascending: false });
  if (error) throw new Error(`Could not read farms (${error.code})`);
  return data.map(({ id, village, location, farmer }) => ({
    id,
    farmerId: farmer.id,
    farmerName: farmer.full_name,
    village,
    location,
  }));
}

/** "Muhammad Aslam · Chak 5, Okara". Found by farmer, village and town in every language. */
export function toFarmChoices(farms: FarmChoice[], locale: AppLocale): Choice[] {
  return farms.map(({ id, farmerName, village, location }) => {
    const town = localizeName(location, locale);
    return {
      value: id,
      label: `${farmerName} · ${[village, town].filter(Boolean).join(", ")}`,
      keywords: [location.name_en, location.name_ur, location.name_roman],
    };
  });
}

/** Farmers for a filter, archived ones included, because their harvests remain. */
export async function listFarmerNames(): Promise<{ id: string; full_name: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("farmers")
    .select("id, full_name")
    .order("full_name");
  if (error) throw new Error(`Could not read farmers (${error.code})`);
  return data;
}
