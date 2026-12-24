import "server-only";
import { z } from "zod";
import type { Named } from "@/features/reference/queries";
import type { AppLocale } from "@/i18n/routing";
import { pakistanDay } from "@/lib/dates";
import type { Enums } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import type { CostInput } from "./engine/costs";
import { rankLots, type Coverage } from "./engine/coverage";
import type { Assumptions, RequirementInput, Town } from "./engine/types";

const names = "code, name_en, name_ur, name_roman";
const place = `${names}, latitude, longitude` as const;
/** More buyers than this for one crop is beyond the first version. */
const MAX_ROWS = 500;

type Place = Named & { latitude: number; longitude: number };
type Result = { data: unknown; error: { code: string } | null };

async function read<Answer extends Result>(
  what: string,
  request: PromiseLike<Answer>,
): Promise<Answer["data"]> {
  const { data, error } = await request;
  if (error) throw new Error(`Could not read ${what} (${error.code})`);
  return data;
}

function toTowns(places: Place[]): Town[] {
  const byCode = new Map(places.map((item) => [item.code, item]));
  return [...byCode.values()].map(({ code, latitude, longitude }) => ({
    code,
    latitude,
    longitude,
  }));
}

/** The harvest as the pages for its own agent show it. */
export type LotSummary = {
  id: string;
  crop: Named;
  town: Named;
  grade: Enums<"quality_grade">;
  availableKg: number;
  unit: Enums<"quantity_unit">;
  status: Enums<"lot_status">;
  isSample: boolean;
  farmer: { name: string; locale: AppLocale };
};

export type LotCosts = { lot: LotSummary; costs: CostInput; places: Place[] };

async function getAssumptions(): Promise<Assumptions> {
  const supabase = await createClient();
  const row = await read(
    "the assumptions",
    supabase
      .from("matching_assumptions")
      .select(
        "road_factor, min_haul_km, average_speed_kmh, fallback_rate_per_tonne_km, handling_cost_per_kg, commission_pct, max_loss_pct",
      )
      .single(),
  );
  if (!row) throw new Error("There are no matching assumptions");
  return {
    roadFactor: row.road_factor,
    minHaulKm: row.min_haul_km,
    averageSpeedKmh: row.average_speed_kmh,
    fallbackRatePerTonneKm: row.fallback_rate_per_tonne_km,
    handlingCostPerKg: row.handling_cost_per_kg,
    commissionPct: row.commission_pct,
    maxLossPct: row.max_loss_pct,
  };
}

/** Null when the harvest belongs to someone else. */
export async function getLotCosts(
  organizationId: string,
  lotId: string,
): Promise<LotCosts | null> {
  if (!z.uuid().safeParse(lotId).success) return null;
  const supabase = await createClient();
  const [lot, vehicles, facilities, assumptions] = await Promise.all([
    read(
      "the harvest",
      supabase
        .from("harvest_lots")
        .select(
          `id, grade, harvest_date, quantity_available_kg, display_unit, status, is_sample, crop:crops(${names}, transit_loss_pct_per_day, storage_loss_pct_per_day, max_days_unstored), town:locations(${place}), details:harvest_lot_private!inner(min_price_per_kg, farm:farms!inner(farmer:farmers!inner(full_name, preferred_locale)))`,
        )
        .eq("organization_id", organizationId)
        .eq("id", lotId)
        .maybeSingle(),
    ),
    read(
      "the vehicles",
      supabase
        .from("vehicles")
        .select(
          `id, capacity_kg, rate_per_km, base_charge, base:locations!inner(${place})`,
        )
        .eq("status", "available")
        .limit(MAX_ROWS),
    ),
    read(
      "the stores",
      supabase
        .from("storage_facilities")
        .select(
          `id, name, capacity_available_kg, rate_per_kg_day, town:locations!inner(${place}), crops:storage_facility_crops(crop_code)`,
        )
        .eq("status", "active")
        .limit(MAX_ROWS),
    ),
    getAssumptions(),
  ]);
  const [detail] = lot?.details ?? [];
  if (!lot || !detail) return null;
  const { farmer } = detail.farm;
  const places = [
    lot.town,
    ...(vehicles ?? []).map(({ base }) => base),
    ...(facilities ?? []).map(({ town }) => town),
  ];
  return {
    lot: {
      id: lot.id,
      crop: lot.crop,
      town: lot.town,
      grade: lot.grade,
      availableKg: lot.quantity_available_kg ?? 0,
      unit: lot.display_unit,
      status: lot.status,
      isSample: lot.is_sample,
      farmer: { name: farmer.full_name, locale: farmer.preferred_locale },
    },
    places,
    costs: {
      today: pakistanDay(),
      lot: {
        townCode: lot.town.code,
        cropCode: lot.crop.code,
        grade: lot.grade,
        harvestDate: lot.harvest_date,
        availableKg: lot.quantity_available_kg ?? 0,
        minPricePerKg: detail.min_price_per_kg,
      },
      vehicles: (vehicles ?? []).map((vehicle) => ({
        id: vehicle.id,
        capacityKg: vehicle.capacity_kg,
        baseTownCode: vehicle.base.code,
        ratePerKm: vehicle.rate_per_km,
        baseCharge: vehicle.base_charge,
      })),
      facilities: (facilities ?? []).map((facility) => ({
        id: facility.id,
        name: facility.name,
        townCode: facility.town.code,
        cropCodes: facility.crops.map(({ crop_code }) => crop_code),
        availableKg: facility.capacity_available_kg ?? 0,
        ratePerKgDay: facility.rate_per_kg_day,
      })),
      crop: {
        transitLossPctPerDay: lot.crop.transit_loss_pct_per_day,
        storageLossPctPerDay: lot.crop.storage_loss_pct_per_day,
        maxDaysUnstored: lot.crop.max_days_unstored,
      },
      assumptions,
      towns: toTowns(places),
    },
  };
}

const requirementColumns =
  `id, crop_code, min_grade, quantity_remaining_kg, min_lot_kg, offered_price_per_kg, delivery_mode, max_distance_km, needed_from, purchase_deadline, display_unit, is_sample, town:locations!inner(${place}), buyer:organizations!inner(name)` as const;

type RequirementRow = {
  id: string;
  crop_code: string;
  min_grade: Enums<"quality_grade">;
  quantity_remaining_kg: number | null;
  min_lot_kg: number;
  offered_price_per_kg: number;
  delivery_mode: Enums<"delivery_mode">;
  max_distance_km: number | null;
  needed_from: string;
  purchase_deadline: string;
  display_unit: Enums<"quantity_unit">;
  is_sample: boolean;
  town: Place;
  buyer: { name: string };
};

export type BuyerSummary = {
  requirementId: string;
  name: string;
  town: Named;
  pricePerKg: number;
  neededFrom: string;
  isSample: boolean;
};

const toRequirementInput = (row: RequirementRow): RequirementInput => ({
  id: row.id,
  cropCode: row.crop_code,
  townCode: row.town.code,
  minGrade: row.min_grade,
  remainingKg: row.quantity_remaining_kg ?? 0,
  minLotKg: row.min_lot_kg,
  pricePerKg: row.offered_price_per_kg,
  isPickup: row.delivery_mode === "buyer_pickup",
  maxDistanceKm: row.max_distance_km,
  neededFrom: row.needed_from,
  deadline: row.purchase_deadline,
});

export type MatchingInput = {
  lot: LotSummary;
  input: CostInput & { requirements: RequirementInput[] };
  buyers: Map<string, BuyerSummary>;
  /** Offers that already wait for an answer, by requirement. */
  openMatches: Map<string, string>;
};

/** Everything the engine needs to rank buyers for one of the agent's own harvests. */
export async function getMatchingInput(
  organizationId: string,
  lotId: string,
): Promise<MatchingInput | null> {
  const found = await getLotCosts(organizationId, lotId);
  if (!found) return null;
  const { lot, costs, places } = found;
  const supabase = await createClient();
  const [rows, matches] = await Promise.all([
    read(
      "the requirements",
      supabase
        .from("buyer_requirements")
        .select(requirementColumns)
        .eq("status", "open")
        .eq("crop_code", lot.crop.code)
        .gt("quantity_remaining_kg", 0)
        .gte("purchase_deadline", costs.today)
        .order("offered_price_per_kg", { ascending: false })
        .limit(MAX_ROWS),
    ),
    read(
      "the offers",
      supabase
        .from("matches")
        .select("id, requirement_id")
        .eq("lot_id", lotId)
        .eq("status", "proposed"),
    ),
  ]);
  const requirements: RequirementRow[] = rows ?? [];
  return {
    lot,
    input: {
      ...costs,
      requirements: requirements.map(toRequirementInput),
      towns: toTowns([...places, ...requirements.map(({ town }) => town)]),
    },
    buyers: new Map(
      requirements.map((row) => [
        row.id,
        {
          requirementId: row.id,
          name: row.buyer.name,
          town: row.town,
          pricePerKg: row.offered_price_per_kg,
          neededFrom: row.needed_from,
          isSample: row.is_sample,
        },
      ]),
    ),
    openMatches: new Map(
      (matches ?? []).map(({ id, requirement_id }) => [requirement_id, id]),
    ),
  };
}

export type DealInput = {
  lot: LotSummary;
  costs: CostInput;
  requirement: RequirementInput;
};

/** The same data for one offer, also after its requirement was closed or filled. */
export async function getDealInput(
  organizationId: string,
  lotId: string,
  requirementId: string,
): Promise<DealInput | null> {
  const supabase = await createClient();
  const [found, row] = await Promise.all([
    getLotCosts(organizationId, lotId),
    read(
      "the requirement",
      supabase
        .from("buyer_requirements")
        .select(requirementColumns)
        .eq("id", requirementId)
        .maybeSingle(),
    ),
  ]);
  if (!found || !row) return null;
  const { lot, costs, places } = found;
  return {
    lot,
    costs: { ...costs, towns: toTowns([...places, row.town]) },
    requirement: toRequirementInput(row),
  };
}

/** What a buyer sees of a harvest. The private half is never read here. */
export type MarketLot = {
  id: string;
  crop: Named;
  town: Place;
  grade: Enums<"quality_grade">;
  availableKg: number;
  unit: Enums<"quantity_unit">;
  harvestDate: string;
  isSample: boolean;
};

export type MarketRequirement = {
  id: string;
  crop: Named;
  town: Named;
  unit: Enums<"quantity_unit">;
  remainingKg: number;
  pricePerKg: number;
};

const marketColumns =
  `id, grade, quantity_available_kg, display_unit, harvest_date, is_sample, crop:crops!inner(${names}), town:locations!inner(${place})` as const;

type MarketRow = {
  id: string;
  grade: Enums<"quality_grade">;
  quantity_available_kg: number | null;
  display_unit: Enums<"quantity_unit">;
  harvest_date: string;
  is_sample: boolean;
  crop: Named;
  town: Place;
};

const toMarketLot = (row: MarketRow): MarketLot => ({
  id: row.id,
  crop: row.crop,
  town: row.town,
  grade: row.grade,
  availableKg: row.quantity_available_kg ?? 0,
  unit: row.display_unit,
  harvestDate: row.harvest_date,
  isSample: row.is_sample,
});

/** The buyer's own requirements that can still be filled. */
export async function listOpenRequirements(
  organizationId: string,
): Promise<MarketRequirement[]> {
  const supabase = await createClient();
  const rows = await read(
    "the requirements",
    supabase
      .from("buyer_requirements")
      .select(
        `id, quantity_remaining_kg, offered_price_per_kg, display_unit, crop:crops!inner(${names}), town:locations!inner(${names})`,
      )
      .eq("organization_id", organizationId)
      .eq("status", "open")
      .gt("quantity_remaining_kg", 0)
      .gte("purchase_deadline", pakistanDay())
      .order("purchase_deadline")
      .limit(MAX_ROWS),
  );
  return (rows ?? []).map((row) => ({
    id: row.id,
    crop: row.crop,
    town: row.town,
    unit: row.display_unit,
    remainingKg: row.quantity_remaining_kg ?? 0,
    pricePerKg: row.offered_price_per_kg,
  }));
}

export type RankedMarketLot = MarketLot & { distanceKm: number; fit: number };
export type RequirementCoverage = Pick<Coverage, "coveredKg" | "lotCount"> & {
  lots: RankedMarketLot[];
};

/** Harvests that can fill one of the buyer's own requirements, best fit first. */
export async function listLotsForRequirement(
  organizationId: string,
  requirementId: string,
): Promise<RequirementCoverage | null> {
  if (!z.uuid().safeParse(requirementId).success) return null;
  const supabase = await createClient();
  const requirement = await read(
    "the requirement",
    supabase
      .from("buyer_requirements")
      .select(requirementColumns)
      .eq("organization_id", organizationId)
      .eq("id", requirementId)
      .maybeSingle(),
  );
  if (!requirement) return null;
  const [rows, assumptions] = await Promise.all([
    read(
      "the harvests",
      supabase
        .from("harvest_lots")
        .select(marketColumns)
        .eq("status", "available")
        .eq("crop_code", requirement.crop_code)
        .gt("quantity_available_kg", 0)
        .order("created_at", { ascending: false })
        .limit(MAX_ROWS),
    ),
    getAssumptions(),
  ]);
  const lots = new Map((rows ?? []).map((row) => [row.id, toMarketLot(row)]));
  const coverage = rankLots({
    today: pakistanDay(),
    requirement: toRequirementInput(requirement),
    lots: [...lots.values()].map((lot) => ({
      id: lot.id,
      townCode: lot.town.code,
      cropCode: lot.crop.code,
      grade: lot.grade,
      harvestDate: lot.harvestDate,
      availableKg: lot.availableKg,
    })),
    towns: toTowns([requirement.town, ...[...lots.values()].map(({ town }) => town)]),
    assumptions,
  });
  return {
    coveredKg: coverage.coveredKg,
    lotCount: coverage.lotCount,
    lots: coverage.lots.flatMap(({ id, distanceKm, fit }) => {
      const lot = lots.get(id);
      return lot ? [{ ...lot, distanceKm, fit }] : [];
    }),
  };
}

/** The town of the reader's own business, to measure distances from. */
export async function getOwnTown(organizationId: string): Promise<Town | null> {
  const supabase = await createClient();
  const row = await read(
    "the organization",
    supabase
      .from("organizations")
      .select(`town:locations(${place})`)
      .eq("id", organizationId)
      .single(),
  );
  return row?.town ?? null;
}

export { getAssumptions };

export async function listMarketLots(
  crop: string,
  [from, to]: [from: number, to: number],
): Promise<{
  data: MarketLot[] | null;
  count: number | null;
  error: { code: string } | null;
}> {
  const supabase = await createClient();
  let request = supabase
    .from("harvest_lots")
    .select(marketColumns, { count: "exact" })
    .eq("status", "available")
    .gt("quantity_available_kg", 0);
  if (crop) request = request.eq("crop_code", crop);
  const { data, count, error } = await request
    .order("created_at", { ascending: false })
    .order("id")
    .range(from, to);
  return { data: data?.map(toMarketLot) ?? null, count, error };
}

/** Null when it does not exist or is not on the market for this buyer. */
export async function getMarketLot(id: string): Promise<MarketLot | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const row = await read(
    "the harvest",
    supabase.from("harvest_lots").select(marketColumns).eq("id", id).maybeSingle(),
  );
  return row && toMarketLot(row);
}
