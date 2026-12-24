import { createDistance } from "./distance";
import { findProblem } from "./eligibility";
import { fitScore } from "./fit";
import type { Assumptions, Grade, RequirementInput, Town } from "./types";

/** What a buyer may know about a harvest. Nothing private and no net return. */
export type OfferedLot = {
  id: string;
  townCode: string;
  cropCode: string;
  grade: Grade;
  harvestDate: string;
  availableKg: number;
};

export type LotFit = { id: string; fit: number; distanceKm: number; quantityKg: number };

export type Coverage = {
  lots: LotFit[];
  /** How much of the need the first `lotCount` harvests fill together. */
  coveredKg: number;
  lotCount: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** The buyer's list for one requirement: best fit first, then the nearest. */
export function rankLots(input: {
  today: string;
  requirement: RequirementInput;
  lots: OfferedLot[];
  towns: Town[];
  assumptions: Assumptions;
}): Coverage {
  const { today, requirement, assumptions } = input;
  const distance = createDistance(input.towns, assumptions);
  const lots: LotFit[] = [];
  for (const lot of input.lots) {
    const quantityKg = Math.min(lot.availableKg, requirement.remainingKg);
    const distanceKm = distance(lot.townCode, requirement.townCode);
    const offered = { today, lot: { ...lot, minPricePerKg: null } };
    if (quantityKg <= 0 || findProblem(offered, requirement, distanceKm)) continue;
    const ready = lot.harvestDate > today ? lot.harvestDate : today;
    const wait = (Date.parse(requirement.neededFrom) - Date.parse(ready)) / DAY_MS;
    const fit = fitScore({
      quantityKg,
      availableKg: lot.availableKg,
      remainingKg: requirement.remainingKg,
      distanceKm,
      grade: lot.grade,
      minGrade: requirement.minGrade,
      waitDays: Math.max(0, wait),
    });
    lots.push({ id: lot.id, fit: Math.round(fit), distanceKm, quantityKg });
  }
  lots.sort(
    (a, b) => b.fit - a.fit || a.distanceKm - b.distanceKm || (a.id < b.id ? -1 : 1),
  );

  let coveredKg = 0;
  let lotCount = 0;
  for (const { quantityKg } of lots) {
    if (coveredKg >= requirement.remainingKg) break;
    coveredKg = Math.min(requirement.remainingKg, coveredKg + quantityKg);
    lotCount++;
  }
  return { lots, coveredKg, lotCount };
}
