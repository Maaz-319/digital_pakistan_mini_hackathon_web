import { roundHalfUp } from "@/lib/rounding";
import type { Assumptions, Town } from "./types";

// docs/BUSINESS_LOGIC_AND_MATCHING.md section 5.
const EARTH_RADIUS_KM = 6371;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

function haversineKm(from: Town, to: Town): number {
  const latitude = toRadians(to.latitude - from.latitude);
  const longitude = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(latitude / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(longitude / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export type DistanceKm = (fromCode: string, toCode: string) => number;

/** Estimated road distance between towns. Each pair is calculated once. */
export function createDistance(
  towns: Town[],
  { roadFactor, minHaulKm }: Pick<Assumptions, "roadFactor" | "minHaulKm">,
): DistanceKm {
  const byCode = new Map(towns.map((town) => [town.code, town]));
  const known = new Map<string, number>();
  return (fromCode, toCode) => {
    const key = `${fromCode} ${toCode}`;
    const saved = known.get(key);
    if (saved !== undefined) return saved;
    const from = byCode.get(fromCode);
    const to = byCode.get(toCode);
    if (!from || !to) throw new Error(`Unknown town: ${key}`);
    const distance = Math.max(
      minHaulKm,
      roundHalfUp(haversineKm(from, to) * roadFactor, 1),
    );
    known.set(key, distance);
    return distance;
  };
}
