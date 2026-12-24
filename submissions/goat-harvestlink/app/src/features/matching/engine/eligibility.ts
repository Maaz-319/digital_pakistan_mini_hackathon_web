import { readyDay } from "./costs";
import type { Grade, RankInput, RejectionCode, RequirementInput } from "./types";

const gradeValue: Record<Grade, number> = { A: 3, B: 2, C: 1 };

export const gradesAbove = (grade: Grade, minimum: Grade): number =>
  gradeValue[grade] - gradeValue[minimum];

/**
 * The first rule that does not hold, docs/BUSINESS_LOGIC_AND_MATCHING.md section 4. Storage
 * is the last rule and depends on the costs, so the caller checks it.
 */
export function findProblem(
  { today, lot }: Pick<RankInput, "today" | "lot">,
  requirement: RequirementInput,
  distanceKm: number,
): Exclude<RejectionCode, "NO_STORAGE"> | null {
  const { remainingKg, minLotKg, maxDistanceKm, deadline } = requirement;
  if (requirement.cropCode !== lot.cropCode) return "CROP";
  if (gradesAbove(lot.grade, requirement.minGrade) < 0) return "GRADE";
  if (deadline < today) return "EXPIRED";
  if (readyDay({ today, lot }) > deadline) return "NOT_READY";
  const quantityKg = Math.min(lot.availableKg, remainingKg);
  if (quantityKg < Math.min(minLotKg, remainingKg)) return "MIN_LOT";
  if (maxDistanceKm !== null && distanceKm > maxDistanceKm) return "TOO_FAR";
  return null;
}
