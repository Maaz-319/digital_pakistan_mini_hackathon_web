import { roundRupees } from "@/lib/money";
import type { Enums } from "@/lib/supabase/database.types";

export type ConfirmedCosts = { transport: number; storage: number; other: number };
export type ConfirmedResult = ConfirmedCosts & {
  deliveredKg: number;
  revenue: number;
  net: number;
};

/** docs/BUSINESS_LOGIC_AND_MATCHING.md section 14, "Estimated and confirmed". */
export function confirmedResult(
  deliveredKg: number,
  pricePerKg: number,
  costs: ConfirmedCosts,
): ConfirmedResult {
  const revenue = roundRupees(deliveredKg * pricePerKg);
  const { transport, storage, other } = costs;
  return {
    transport,
    storage,
    other,
    deliveredKg,
    revenue,
    net: roundRupees(revenue - transport - storage - other),
  };
}

export type FinishedLoad = {
  leg: Enums<"shipment_leg">;
  status: Enums<"shipment_status">;
  delivered_kg: number | null;
};

/** Whether the loads to the buyer carried the whole sale and all of them have arrived. */
export function hasArrived(
  loads: (FinishedLoad & { quantity_kg: number })[],
  soldKg: number,
): boolean {
  const active = loads.filter(({ status }) => status !== "cancelled");
  if (active.some(({ status }) => status !== "delivered")) return false;
  const sentKg = active
    .filter(({ leg }) => leg !== "farm_to_storage")
    .reduce((total, { quantity_kg }) => total + quantity_kg, 0);
  return sentKg >= soldKg;
}

/**
 * Whether everything that was sent is lost, by the same rule as private.fail_delivery().
 * Loads to the buyer decide. Without them, the loads to the store do.
 */
export function hasDeliveryFailed(loads: FinishedLoad[]): boolean {
  const active = loads.filter(({ status }) => status !== "cancelled");
  if (active.some(({ status }) => status !== "delivered")) return false;
  const toBuyer = active.filter(({ leg }) => leg !== "farm_to_storage");
  const deciding = toBuyer.length > 0 ? toBuyer : active;
  return deciding.length > 0 && deciding.every(({ delivered_kg }) => delivered_kg === 0);
}
