import "server-only";
import { pageRange, readPage, type Page } from "@/lib/pagination";
import type { Enums, Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type OrganizationRow = Pick<
  Tables<"organizations">,
  "id" | "name" | "kind" | "status" | "contact_phone" | "is_sample" | "created_at"
> & {
  location: Pick<
    Tables<"locations">,
    "code" | "name_en" | "name_ur" | "name_roman"
  > | null;
  profiles: { full_name: string }[];
};

/** Oldest first while waiting, so nobody is forgotten. Newest first otherwise. */
export async function listOrganizations(
  status: Enums<"org_status">,
  page = 1,
): Promise<Page<OrganizationRow>> {
  const supabase = await createClient();
  const result = await supabase
    .from("organizations")
    .select(
      "id, name, kind, status, contact_phone, is_sample, created_at, location:locations(code, name_en, name_ur, name_roman), profiles(full_name)",
      { count: "exact" },
    )
    .neq("kind", "admin")
    .eq("status", status)
    .order("created_at", { ascending: status === "pending" })
    .order("id")
    .range(...pageRange(page));
  return readPage<OrganizationRow>(result);
}

export type AuditEntry = Pick<
  Tables<"audit_logs">,
  "id" | "action" | "entity" | "entity_id" | "created_at"
> & {
  /** Null when the account was removed. */
  actorName: string | null;
  /** Only organizations have a name an administrator may see. */
  recordName: string | null;
};

export async function listAuditLog(page: number): Promise<Page<AuditEntry>> {
  const supabase = await createClient();
  const result = await supabase
    .from("audit_logs")
    .select("id, actor_id, action, entity, entity_id, created_at", { count: "exact" })
    .order("id", { ascending: false })
    .range(...pageRange(page));
  const { rows, pageCount } = readPage(result);

  // The log has no foreign keys, so that entries outlive what they describe.
  const actorIds = new Set(rows.flatMap(({ actor_id }) => actor_id ?? []));
  const organizationIds = new Set(
    rows.flatMap(({ entity, entity_id }) =>
      entity === "organization" && entity_id ? entity_id : [],
    ),
  );
  const [actors, organizations] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", [...actorIds]),
    supabase
      .from("organizations")
      .select("id, name")
      .in("id", [...organizationIds]),
  ]);
  const error = actors.error ?? organizations.error;
  if (error) throw new Error(`Could not read the audit log (${error.code})`);
  const actorNames = new Map(actors.data?.map((actor) => [actor.id, actor.full_name]));
  const recordNames = new Map(organizations.data?.map(({ id, name }) => [id, name]));

  return {
    pageCount,
    rows: rows.map(({ actor_id, ...entry }) => ({
      ...entry,
      actorName: actorNames.get(actor_id ?? "") ?? null,
      recordName: recordNames.get(entry.entity_id ?? "") ?? null,
    })),
  };
}

const townColumns =
  "code, name_en, name_ur, name_roman, province, latitude, longitude, is_active";
const cropColumns =
  "code, name_en, name_ur, name_roman, transit_loss_pct_per_day, storage_loss_pct_per_day, max_days_unstored, preferred_storage, is_active";
const assumptionColumns =
  "road_factor, min_haul_km, average_speed_kmh, fallback_rate_per_tonne_km, handling_cost_per_kg, commission_pct, max_loss_pct, updated_at";

export type Town = Tables<"locations">;
export type Crop = Tables<"crops">;
export type Assumptions = Omit<Tables<"matching_assumptions">, "id">;

/** Unlike getReferenceData, these include records that are switched off. */
export async function listTowns(): Promise<Town[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("locations")
    .select(townColumns)
    .order("name_en");
  if (error) throw new Error(`Could not read towns (${error.code})`);
  return data;
}

export async function listCrops(): Promise<Crop[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("crops")
    .select(cropColumns)
    .order("name_en");
  if (error) throw new Error(`Could not read crops (${error.code})`);
  return data;
}

export async function getAssumptions(): Promise<Assumptions> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("matching_assumptions")
    .select(assumptionColumns)
    .single();
  if (error) throw new Error(`Could not read assumptions (${error.code})`);
  return data;
}
