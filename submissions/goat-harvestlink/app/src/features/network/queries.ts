import "server-only";
import { localizeName } from "@/features/reference/queries";
import type { AppLocale } from "@/i18n/routing";
import type { Session } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { buildNetwork, type Network } from "./nodes";
import type { NetworkFilters } from "./schema";

const names = "code, name_en, name_ur, name_roman";
const place = `${names}, latitude, longitude` as const;
const lot =
  `id, quantity_available_kg, is_sample, crop:crops!inner(${names}), town:locations!inner(${place}), owner:organizations(name)` as const;
const requirement =
  `id, quantity_remaining_kg, is_sample, crop:crops!inner(${names}), town:locations!inner(${place}), owner:organizations(name)` as const;
const facility =
  `id, name, capacity_total_kg, capacity_available_kg, is_sample, town:locations!inner(${place}), crops:storage_facility_crops(crop_code)` as const;

/** More than this is not read. The page shows at most 300 of them. */
const MAX_ROWS = 1000;
const MAX_ROUTES = 300;

/** Everything the user may already read, as nodes and routes. RLS is the only access rule. */
export async function getNetwork(
  { role, organization }: Session,
  filters: NetworkFilters,
  locale: AppLocale,
): Promise<Network> {
  const supabase = await createClient();
  const [home, lots, requirements, facilities, vehicles, matches, shipments, bookings] =
    await Promise.all([
      supabase
        .from("organizations")
        .select("town:locations(latitude, longitude)")
        .eq("id", organization.id)
        .maybeSingle(),
      supabase
        .from("harvest_lots")
        .select(lot)
        .eq("status", "available")
        .gt("quantity_available_kg", 0)
        .limit(MAX_ROWS),
      supabase
        .from("buyer_requirements")
        .select(requirement)
        .eq("status", "open")
        .gt("quantity_remaining_kg", 0)
        .limit(MAX_ROWS),
      supabase
        .from("storage_facilities")
        .select(facility)
        .eq("status", "active")
        .limit(MAX_ROWS),
      supabase
        .from("vehicles")
        .select(
          `id, registration_number, vehicle_type, capacity_kg, is_sample, base:locations!inner(${place}), owner:organizations(name)`,
        )
        .eq("status", "available")
        .limit(MAX_ROWS),
      supabase
        .from("matches")
        .select(
          `id, status, quantity_kg, lot:harvest_lots!inner(${lot}), requirement:buyer_requirements!inner(${requirement})`,
        )
        .in("status", ["proposed", "confirmed"])
        .order("updated_at", { ascending: false })
        .limit(MAX_ROUTES),
      supabase
        .from("shipments")
        .select(
          `id, leg, status, match_id, quantity_kg, crop:crops!inner(${names}), origin:locations!shipments_origin_code_fkey(${place}), destination:locations!shipments_destination_code_fkey(${place}), lot:harvest_lots(${lot}), match:matches(requirement:buyer_requirements(${requirement})), allocation:storage_allocations(facility:storage_facilities(${facility})), assignments:shipment_assignments(vehicle_id, is_active)`,
        )
        .neq("status", "cancelled")
        .order("created_at", { ascending: false })
        .limit(MAX_ROUTES),
      supabase
        .from("storage_allocations")
        .select("facility_id")
        .in("status", ["requested", "approved"])
        .limit(MAX_ROWS),
    ]);
  for (const { error } of [
    home,
    lots,
    requirements,
    facilities,
    vehicles,
    matches,
    shipments,
    bookings,
  ]) {
    if (error) throw new Error(`Could not read the network (${error.code})`);
  }
  return buildNetwork(
    {
      lots: lots.data ?? [],
      requirements: requirements.data ?? [],
      facilities: facilities.data ?? [],
      vehicles: vehicles.data ?? [],
      matches: matches.data ?? [],
      shipments: shipments.data ?? [],
      bookedFacilityIds: (bookings.data ?? []).map(({ facility_id }) => facility_id),
    },
    {
      role,
      filters,
      home: home.data?.town ?? null,
      localize: (item) => localizeName(item, locale),
    },
  );
}
