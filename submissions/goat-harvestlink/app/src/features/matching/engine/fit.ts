import { gradesAbove } from "./eligibility";
import type { Grade } from "./types";

const FARTHEST_KM = 400;
const LONGEST_WAIT_DAYS = 14;

type FitInput = {
  quantityKg: number;
  availableKg: number;
  remainingKg: number;
  distanceKm: number;
  grade: Grade;
  minGrade: Grade;
  waitDays: number;
};

/** 0 to 100, docs/BUSINESS_LOGIC_AND_MATCHING.md section 9. Never overrides money. */
export function fitScore(input: FitInput): number {
  const { quantityKg, availableKg, remainingKg, distanceKm, waitDays } = input;
  const quantity = 0.6 * (quantityKg / availableKg) + 0.4 * (quantityKg / remainingKg);
  const distance = 1 - Math.min(distanceKm / FARTHEST_KM, 1);
  const grade = 1 - 0.2 * gradesAbove(input.grade, input.minGrade);
  const timing = 1 - Math.min(waitDays / LONGEST_WAIT_DAYS, 1);
  return 40 * quantity + 25 * distance + 20 * grade + 15 * timing;
}
