import { gradesAbove } from "./eligibility";
import type { Estimate, RankInput, Reason, RequirementInput } from "./types";

// docs/BUSINESS_LOGIC_AND_MATCHING.md section 12.
const MAX_REASONS = 4;
const NOTABLE_LOSS_PCT = 2;
const SOON_DAYS = 2;
const DAY_MS = 24 * 60 * 60 * 1000;

export type Candidate = {
  requirement: RequirementInput;
  estimate: Estimate;
  fit: number;
};

const cautions = new Set<Reason["code"]>([
  "HIGHEST_PRICE_NOT_BEST",
  "NEEDS_STORAGE",
  "PERISHABLE_RISK",
  "DEADLINE_SOON",
  "BELOW_MINIMUM",
  "STANDARD_RATE",
]);

export const isCaution = ({ code }: Reason): boolean => cautions.has(code);

/** Cautions first, then strengths, at most four. `ranked` is in its final order. */
export function explain(
  { today, lot }: Pick<RankInput, "today" | "lot">,
  ranked: Candidate[],
  index: number,
): Reason[] {
  const best = ranked[0];
  const current = ranked[index];
  if (!best || !current) return [];
  const { requirement, estimate } = current;
  const highestPrice = Math.max(...ranked.map((other) => other.estimate.pricePerKg));
  const nearest = Math.min(...ranked.map((other) => other.estimate.distanceKm));
  const lastSoonDay = new Date(Date.parse(today) + SOON_DAYS * DAY_MS)
    .toISOString()
    .slice(0, 10);
  // The best-paying option that still leaves the farmer with less.
  const beaten = ranked
    .slice(index + 1)
    .filter(
      (other) =>
        other.estimate.pricePerKg > estimate.pricePerKg &&
        other.estimate.net < estimate.net,
    )
    .sort((a, b) => b.estimate.pricePerKg - a.estimate.pricePerKg)[0];

  const reasons: (Reason | false | null | undefined)[] = [
    estimate.pricePerKg === highestPrice &&
      best.estimate.pricePerKg < highestPrice && {
        code: "HIGHEST_PRICE_NOT_BEST",
        cost: estimate.transport,
      },
    lot.minPricePerKg !== null &&
      estimate.netPerKg < lot.minPricePerKg && { code: "BELOW_MINIMUM" },
    estimate.facility && {
      code: "NEEDS_STORAGE",
      days: estimate.waitDays,
      facility: estimate.facility.name,
    },
    estimate.lossPct >= NOTABLE_LOSS_PCT && {
      code: "PERISHABLE_RISK",
      loss: estimate.lossPct,
    },
    requirement.deadline <= lastSoonDay && {
      code: "DEADLINE_SOON",
      date: requirement.deadline,
    },
    estimate.usesStandardRate && { code: "STANDARD_RATE" },
    index === 0 && { code: "BEST_NET" },
    beaten && {
      code: "LOWER_PRICE_BETTER_NET",
      townCode: beaten.requirement.townCode,
      amount: estimate.net - beaten.estimate.net,
    },
    estimate.quantityKg === lot.availableKg
      ? { code: "FULL_QUANTITY" }
      : {
          code: "PARTIAL_QUANTITY",
          quantityKg: estimate.quantityKg,
          restKg: lot.availableKg - estimate.quantityKg,
        },
    ranked.length > 1 &&
      estimate.distanceKm === nearest && { code: "NEAREST", km: estimate.distanceKm },
    gradesAbove(lot.grade, requirement.minGrade) === 0
      ? { code: "EXACT_GRADE" }
      : { code: "ABOVE_GRADE" },
  ];
  return reasons
    .filter((reason) => reason !== false && reason !== null && reason !== undefined)
    .slice(0, MAX_REASONS);
}
