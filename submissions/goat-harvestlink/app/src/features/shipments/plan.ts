import type { Enums } from "@/lib/supabase/database.types";

// Which loads a sale or a booking still needs. Plain data in and out. The database checks
// the same limits again in private.create_shipment().
export type Leg = Enums<"shipment_leg">;

export type PlanBooking = { id: string; matchId: string | null; quantityKg: number };
export type PlanShipment = {
  leg: Leg;
  matchId: string | null;
  allocationId: string | null;
  quantityKg: number;
  isCancelled: boolean;
};
export type PlanInput = {
  sale: { id: string; quantityKg: number; isPickup: boolean } | null;
  bookings: PlanBooking[];
  shipments: PlanShipment[];
};

export type RoutePlan = {
  leg: Leg;
  matchId: string | null;
  allocationId: string | null;
  /** What can still be planned on this road. */
  leftKg: number;
};

const GRAMS = 1000;
/** Sums of kilograms with three decimals, without the noise of binary fractions. */
const toGram = (kilograms: number): number => Math.round(kilograms * GRAMS) / GRAMS;

export function planRoutes({ sale, bookings, shipments }: PlanInput): RoutePlan[] {
  const active = shipments.filter(({ isCancelled }) => !isCancelled);
  const sum = (matches: (shipment: PlanShipment) => boolean) =>
    active.reduce(
      (total, shipment) => total + (matches(shipment) ? shipment.quantityKg : 0),
      0,
    );
  const usable = bookings
    .filter(({ matchId }) => !sale || matchId === null || matchId === sale.id)
    .map((booking) => ({
      ...booking,
      sentKg: sum(
        ({ leg, allocationId }) =>
          leg === "farm_to_storage" && allocationId === booking.id,
      ),
      takenKg: sum(
        ({ leg, allocationId }) =>
          leg === "storage_to_buyer" && allocationId === booking.id,
      ),
    }));

  const routes: RoutePlan[] = usable.map(({ id, matchId, quantityKg, sentKg }) => ({
    leg: "farm_to_storage",
    matchId,
    allocationId: id,
    leftKg: quantityKg - sentKg,
  }));
  // A buyer who collects the goods arranges the last road.
  if (sale && !sale.isPickup) {
    const saleLeftKg =
      sale.quantityKg -
      sum(({ leg, matchId }) => leg !== "farm_to_storage" && matchId === sale.id);
    // What went into a store for this sale is not on the farm any more.
    const storedKg = usable
      .filter(({ matchId }) => matchId === sale.id)
      .reduce((total, { sentKg, takenKg }) => total + Math.max(0, sentKg - takenKg), 0);
    routes.push(
      ...usable.map(({ id, quantityKg, takenKg }) => ({
        leg: "storage_to_buyer" as const,
        matchId: sale.id,
        allocationId: id,
        leftKg: Math.min(saleLeftKg, quantityKg - takenKg),
      })),
      {
        leg: "farm_to_buyer",
        matchId: sale.id,
        allocationId: null,
        leftKg: saleLeftKg - storedKg,
      },
    );
  }
  return routes
    .map((route) => ({ ...route, leftKg: toGram(route.leftKg) }))
    .filter(({ leftKg }) => leftKg > 0);
}

/** How many loads the largest vehicle needs. 1 when it fits, or when there is no vehicle. */
export function countLoads(quantityKg: number, largestVehicleKg: number): number {
  return largestVehicleKg > 0 ? Math.max(1, Math.ceil(quantityKg / largestVehicleKg)) : 1;
}
