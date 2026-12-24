import "server-only";
import { z } from "zod";
import { getMatch } from "@/features/matches/queries";
import {
  createCalculator,
  daysBetween,
  readyDay,
  type StoreOption,
} from "@/features/matching/engine/costs";
import {
  getDealInput,
  getLotCosts,
  type LotCosts,
  type LotSummary,
} from "@/features/matching/queries";
import type { Named } from "@/features/reference/queries";
import { pageRange, readPage, type Page } from "@/lib/pagination";
import type { Enums } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { BookingView, Target } from "./schema";

const names = "code, name_en, name_ur, name_roman";
const facilityColumns =
  `id, name, storage_type, capacity_total_kg, capacity_external_kg, capacity_reserved_kg, capacity_available_kg, rate_per_kg_day, contact_phone, status, is_sample, updated_at, town:locations(${names}), crops:storage_facility_crops(crop:crops(${names}))` as const;

export type Facility = {
  id: string;
  name: string;
  storage_type: Enums<"storage_type">;
  capacity_total_kg: number;
  capacity_external_kg: number;
  capacity_reserved_kg: number;
  capacity_available_kg: number | null;
  rate_per_kg_day: number;
  contact_phone: string | null;
  status: Enums<"facility_status">;
  is_sample: boolean;
  updated_at: string;
  town: Named;
  crops: { crop: Named }[];
};

export async function listFacilities(
  organizationId: string,
  page: number,
): Promise<Page<Facility>> {
  const supabase = await createClient();
  return readPage<Facility>(
    await supabase
      .from("storage_facilities")
      .select(facilityColumns, { count: "exact" })
      .eq("organization_id", organizationId)
      .order("name")
      .order("id")
      .range(...pageRange(page)),
  );
}

/** Null when it does not exist or belongs to others. */
export async function getFacility(
  organizationId: string,
  id: string,
): Promise<Facility | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("storage_facilities")
    .select(facilityColumns)
    .eq("organization_id", organizationId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not read the storage (${error.code})`);
  return data;
}

const bookingColumns =
  `id, lot_id, match_id, quantity_kg, start_date, end_date, rate_per_kg_day, status, created_at, crop:crops(${names}), facility:storage_facilities(name, is_sample, town:locations(${names})), agent:organizations!storage_allocations_agent_org_id_fkey(name)` as const;

export type Booking = {
  id: string;
  lot_id: string;
  match_id: string | null;
  quantity_kg: number;
  start_date: string;
  end_date: string;
  rate_per_kg_day: number;
  status: Enums<"allocation_status">;
  created_at: string;
  crop: Named;
  facility: { name: string; is_sample: boolean; town: Named } | null;
  /** Null when that business was suspended. */
  agent: { name: string } | null;
};

export type BookingReader = "agent" | "storage_provider";
const ownColumn = { agent: "agent_org_id", storage_provider: "storage_org_id" } as const;
const endedStatuses: Enums<"allocation_status">[] = ["declined", "released", "cancelled"];

/** Waiting requests come first. */
export async function listBookings(
  reader: { role: BookingReader; organizationId: string },
  { view, facilityId }: { view: BookingView; facilityId?: string },
  page: number,
): Promise<Page<Booking>> {
  const supabase = await createClient();
  let request = supabase
    .from("storage_allocations")
    .select(bookingColumns, { count: "exact" })
    .eq(ownColumn[reader.role], reader.organizationId);
  if (facilityId) request = request.eq("facility_id", facilityId);
  if (view === "ended") request = request.in("status", endedStatuses);
  else if (view !== "all") request = request.eq("status", view);
  return readPage<Booking>(
    await request
      .order("status")
      .order("created_at", { ascending: false })
      .order("id")
      .range(...pageRange(page)),
  );
}

export async function listSaleBookings(
  organizationId: string,
  matchId: string,
): Promise<Booking[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("storage_allocations")
    .select(bookingColumns)
    .eq("agent_org_id", organizationId)
    .eq("match_id", matchId)
    .order("created_at");
  if (error) throw new Error(`Could not read the bookings (${error.code})`);
  return data;
}

const MAX_CHOICES = 50;

export type StorableItem = {
  target: Target;
  crop: Named;
  town: Named;
  quantityKg: number;
  unit: Enums<"quantity_unit">;
  isSample: boolean;
  /** Only for a sale. The buyer is null when that business was suspended. */
  sale: { buyer: string | null; neededFrom: string } | null;
};

/** What an agent can store: confirmed sales, and harvests that have no buyer yet. */
export async function listStorable(organizationId: string): Promise<StorableItem[]> {
  const supabase = await createClient();
  const [sales, lots] = await Promise.all([
    supabase
      .from("matches")
      .select(
        `id, quantity_kg, lot:harvest_lots!inner(display_unit, is_sample, crop:crops!inner(${names}), town:locations!inner(${names})), requirement:buyer_requirements!inner(needed_from), buyer:organizations!matches_buyer_org_id_fkey(name)`,
      )
      .eq("agent_org_id", organizationId)
      .eq("status", "confirmed")
      .order("confirmed_at", { ascending: false })
      .limit(MAX_CHOICES),
    supabase
      .from("harvest_lots")
      .select(
        `id, quantity_available_kg, display_unit, is_sample, crop:crops(${names}), town:locations(${names})`,
      )
      .eq("organization_id", organizationId)
      .eq("status", "available")
      .gt("quantity_available_kg", 0)
      .order("created_at", { ascending: false })
      .limit(MAX_CHOICES),
  ]);
  if (sales.error) throw new Error(`Could not read the sales (${sales.error.code})`);
  if (lots.error) throw new Error(`Could not read the harvests (${lots.error.code})`);
  return [
    ...sales.data.map(({ id, quantity_kg, lot, requirement, buyer }) => ({
      target: { kind: "sale" as const, id },
      crop: lot.crop,
      town: lot.town,
      quantityKg: quantity_kg,
      unit: lot.display_unit,
      isSample: lot.is_sample,
      sale: { buyer: buyer?.name ?? null, neededFrom: requirement.needed_from },
    })),
    ...lots.data.map((lot) => ({
      target: { kind: "harvest" as const, id: lot.id },
      crop: lot.crop,
      town: lot.town,
      quantityKg: lot.quantity_available_kg ?? 0,
      unit: lot.display_unit,
      isSample: lot.is_sample,
      sale: null,
    })),
  ];
}

/** Waiting and approved bookings hold the harvest, like in private.request_storage(). */
async function getUnbookedKg(lotId: string, matchId: string | null) {
  const supabase = await createClient();
  const [lot, bookings] = await Promise.all([
    supabase.from("harvest_lots").select("quantity_total_kg").eq("id", lotId).single(),
    supabase
      .from("storage_allocations")
      .select("quantity_kg, match_id")
      .eq("lot_id", lotId)
      .in("status", ["requested", "approved"]),
  ]);
  if (lot.error) throw new Error(`Could not read the harvest (${lot.error.code})`);
  if (bookings.error) {
    throw new Error(`Could not read the bookings (${bookings.error.code})`);
  }
  const sum = (rows: { quantity_kg: number }[]) =>
    rows.reduce((total, { quantity_kg }) => total + quantity_kg, 0);
  return {
    lotKg: lot.data.quantity_total_kg - sum(bookings.data),
    bookedForSaleKg: sum(
      bookings.data.filter(({ match_id }) => matchId !== null && match_id === matchId),
    ),
  };
}

export type StorageNeed = {
  lot: LotSummary;
  matchId: string | null;
  sale: { buyer: string | null; neededFrom: string } | null;
  /** 0 when everything already has a booking or a waiting request. */
  quantityKg: number;
  from: string;
  until: string;
  costs: LotCosts["costs"];
  destination: { townCode: string; isPickup: boolean } | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const dayAfter = (day: string, days: number) =>
  new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);
/** Only a first suggestion for a harvest without a buyer. */
const DEFAULT_DAYS = 7;

/** What has to be stored, with a suggestion for how much and how long. */
export async function getStorageNeed(
  organizationId: string,
  { kind, id }: Target,
): Promise<StorageNeed | null> {
  if (kind === "sale") {
    const match = await getMatch({ role: "agent", organizationId }, id);
    if (match?.status !== "confirmed") return null;
    const [deal, unbooked] = await Promise.all([
      getDealInput(organizationId, match.lot_id, match.requirement_id),
      getUnbookedKg(match.lot_id, id),
    ]);
    if (!deal) return null;
    const from = readyDay(deal.costs);
    const { needed_from } = match.requirement;
    return {
      lot: deal.lot,
      matchId: id,
      sale: { buyer: match.buyer?.name ?? null, neededFrom: needed_from },
      quantityKg: Math.max(
        0,
        Math.min(unbooked.lotKg, match.quantity_kg - unbooked.bookedForSaleKg),
      ),
      from,
      until: needed_from > from ? needed_from : dayAfter(from, 1),
      costs: deal.costs,
      destination: deal.requirement,
    };
  }
  const [found, unbooked] = await Promise.all([
    getLotCosts(organizationId, id),
    getUnbookedKg(id, null).catch(() => null),
  ]);
  if (!found || !unbooked) return null;
  const from = readyDay(found.costs);
  return {
    lot: found.lot,
    matchId: null,
    sale: null,
    quantityKg: Math.max(0, Math.min(unbooked.lotKg, found.lot.availableKg)),
    from,
    until: dayAfter(from, DEFAULT_DAYS),
    costs: found.costs,
    destination: null,
  };
}

export type SuitableStore = Omit<StoreOption, "facility"> & {
  days: number;
  facility: Facility;
};

/** US-41: only open storage that takes the crop and has room, cheapest first. */
export async function listSuitableStores(
  need: Pick<StorageNeed, "costs" | "destination">,
  plan: { quantityKg: number; from: string; until: string },
): Promise<SuitableStore[]> {
  const days = daysBetween(plan.from, plan.until);
  const options = createCalculator(need.costs).stores(
    need.destination,
    plan.quantityKg,
    days,
  );
  if (options.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("storage_facilities")
    .select(`${facilityColumns}, owner:organizations!inner(id)`)
    .eq("status", "active")
    .in(
      "id",
      options.map(({ facility }) => facility.id),
    );
  if (error) throw new Error(`Could not read the storage (${error.code})`);
  const byId = new Map<string, Facility>(data.map((row) => [row.id, row]));
  return options.flatMap(({ facility: { id }, ...option }) => {
    const facility = byId.get(id);
    return facility ? [{ ...option, days, facility }] : [];
  });
}
