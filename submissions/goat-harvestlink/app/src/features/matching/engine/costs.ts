import { roundRupees } from "@/lib/money";
import { roundHalfUp } from "@/lib/rounding";
import { createDistance, type DistanceKm } from "./distance";
import type { Estimate, FacilityInput, RankInput, RequirementInput } from "./types";

// docs/BUSINESS_LOGIC_AND_MATCHING.md sections 6 to 8.
const DAY_MS = 24 * 60 * 60 * 1000;
const HOURS_PER_DAY = 24;
const KG_PER_TONNE = 1000;
/** Section 7: the quantity that arrives is counted to the gram. */
const KILOGRAM_DECIMALS = 3;

/** Whole days between two calendar days. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

export const readyDay = ({ today, lot }: Pick<RankInput, "today" | "lot">): string =>
  lot.harvestDate > today ? lot.harvestDate : today;

type Haul = { cost: number; usesStandardRate: boolean };
export type Terms = Pick<
  RequirementInput,
  "townCode" | "neededFrom" | "isPickup" | "pricePerKg"
>;

export type Calculator = {
  distanceKm: DistanceKm;
  /** Null when the goods must wait and no store has room. */
  estimate: (terms: Terms, quantityKg: number) => Estimate | null;
  /**
   * Every store that takes the crop and has room, cheapest first. Without terms there is no
   * buyer yet, so only the way to the store counts.
   */
  stores: (
    terms: Pick<Terms, "townCode" | "isPickup"> | null,
    quantityKg: number,
    days: number,
  ) => StoreOption[];
};

/** Section 8: the way to the load, then one full road per trip and the ways back between. */
export function vehicleCost(
  { ratePerKm, baseCharge }: { ratePerKm: number; baseCharge: number },
  {
    trips,
    repositionKm,
    roadKm,
  }: { trips: number; repositionKm: number; roadKm: number },
): number {
  return trips * baseCharge + ratePerKm * (repositionKm + (2 * trips - 1) * roadKm);
}

export type StoreOption = {
  facility: FacilityInput;
  transport: number;
  storage: number;
  /** What the farmer's goods travel before the buyer takes them. */
  roadKm: number;
};

/** Everything about the harvest and its costs, without the buyers. */
export type CostInput = Omit<RankInput, "requirements">;

export function createCalculator(input: CostInput): Calculator {
  const { lot, crop, assumptions, vehicles } = input;
  const distanceKm = createDistance(input.towns, assumptions);
  const ready = readyDay(input);
  const facilities = input.facilities.filter(({ cropCodes }) =>
    cropCodes.includes(lot.cropCode),
  );
  const hauls = new Map<string, Haul>();

  /** The cheapest vehicle for this load. Each route and quantity is calculated once. */
  function haul(from: string, to: string, quantityKg: number): Haul {
    const key = `${from} ${to} ${quantityKg}`;
    const saved = hauls.get(key);
    if (saved) return saved;
    const distance = distanceKm(from, to);
    const costs = vehicles.map((vehicle) => {
      const { capacityKg, baseTownCode } = vehicle;
      return vehicleCost(vehicle, {
        trips: Math.ceil(quantityKg / capacityKg),
        repositionKm: baseTownCode === from ? 0 : distanceKm(baseTownCode, from),
        roadKm: distance,
      });
    });
    const result = {
      cost: roundRupees(
        costs.length > 0
          ? costs.reduce((lowest, cost) => Math.min(lowest, cost))
          : (quantityKg / KG_PER_TONNE) * assumptions.fallbackRatePerTonneKm * distance,
      ),
      usesStandardRate: costs.length === 0,
    };
    hauls.set(key, result);
    return result;
  }

  type Route = Omit<StoreOption, "facility"> & { facility: FacilityInput | null };

  const stores: Calculator["stores"] = (terms, quantityKg, days) => {
    // A buyer who collects the goods pays for the second road.
    const onward = terms && !terms.isPickup ? terms.townCode : null;
    return facilities
      .filter(({ availableKg }) => availableKg >= quantityKg)
      .map((facility) => ({
        facility,
        roadKm:
          distanceKm(lot.townCode, facility.townCode) +
          (onward ? distanceKm(facility.townCode, onward) : 0),
        transport: roundRupees(
          haul(lot.townCode, facility.townCode, quantityKg).cost +
            (onward ? haul(facility.townCode, onward, quantityKg).cost : 0),
        ),
        storage: roundRupees(quantityKg * facility.ratePerKgDay * days),
      }))
      .sort(
        (a, b) =>
          a.transport + a.storage - (b.transport + b.storage) ||
          (a.facility.id < b.facility.id ? -1 : 1),
      );
  };

  function estimate(terms: Terms, quantityKg: number): Estimate | null {
    const waitDays = Math.max(0, daysBetween(ready, terms.neededFrom));
    const needsStorage = waitDays > crop.maxDaysUnstored;
    const distance = distanceKm(lot.townCode, terms.townCode);
    const route: Route | null = needsStorage
      ? (stores(terms, quantityKg, waitDays)[0] ?? null)
      : {
          facility: null,
          storage: 0,
          // A buyer who collects the goods pays for the road and carries its loss.
          roadKm: terms.isPickup ? 0 : distance,
          transport: terms.isPickup
            ? 0
            : haul(lot.townCode, terms.townCode, quantityKg).cost,
        };
    if (!route) return null;

    const daysOnRoad = route.roadKm / assumptions.averageSpeedKmh / HOURS_PER_DAY;
    const waitingLoss = needsStorage
      ? crop.storageLossPctPerDay
      : crop.transitLossPctPerDay;
    const lossPct = Math.min(
      assumptions.maxLossPct,
      waitingLoss * waitDays + crop.transitLossPctPerDay * daysOnRoad,
    );
    const sellableKg = roundHalfUp(quantityKg * (1 - lossPct / 100), KILOGRAM_DECIMALS);
    // Not roundRupees: the documented results put an exact half paisa where plain
    // floating point does. See section 7 of the document.
    const revenue = Math.round(sellableKg * terms.pricePerKg * 100) / 100;
    const other = roundRupees(
      (revenue * assumptions.commissionPct) / 100 +
        quantityKg * assumptions.handlingCostPerKg,
    );
    const net = roundRupees(revenue - route.transport - route.storage - other);
    return {
      quantityKg,
      pricePerKg: terms.pricePerKg,
      distanceKm: distance,
      waitDays,
      lossPct,
      revenue,
      transport: route.transport,
      storage: route.storage,
      other,
      net,
      netPerKg: net / quantityKg,
      usesStandardRate: vehicles.length === 0 && route.transport > 0,
      facility: route.facility && { id: route.facility.id, name: route.facility.name },
    };
  }

  return { distanceKm, estimate, stores };
}
