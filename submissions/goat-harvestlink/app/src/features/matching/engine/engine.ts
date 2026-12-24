import { roundRupees } from "@/lib/money";
import { createCalculator, type CostInput, type Terms } from "./costs";
import { findProblem } from "./eligibility";
import { fitScore } from "./fit";
import { explain, type Candidate } from "./reasons";
import type {
  Estimate,
  MatchingEngine,
  RankInput,
  RankResult,
  RankedOption,
  RequirementInput,
  SplitPlan,
} from "./types";

/** Differences below this are smaller than the error of the estimate itself. */
const NEAR_TIE_RUPEES = 1000;

type Evaluated = Pick<RankResult, "rejected"> & { candidates: Candidate[] };

function evaluate(input: RankInput, requirements: RequirementInput[]): Evaluated {
  const { lot } = input;
  const calculator = createCalculator(input);
  const result: Evaluated = { candidates: [], rejected: [] };
  if (lot.availableKg <= 0) return result;
  for (const requirement of requirements) {
    if (requirement.remainingKg <= 0) continue;
    const distanceKm = calculator.distanceKm(lot.townCode, requirement.townCode);
    const quantityKg = Math.min(lot.availableKg, requirement.remainingKg);
    const problem = findProblem(input, requirement, distanceKm);
    const estimate = problem ? null : calculator.estimate(requirement, quantityKg);
    if (!estimate) {
      const reason = problem ?? "NO_STORAGE";
      result.rejected.push({ requirementId: requirement.id, reason });
      continue;
    }
    const fit = fitScore({
      quantityKg,
      availableKg: lot.availableKg,
      remainingKg: requirement.remainingKg,
      distanceKm,
      grade: lot.grade,
      minGrade: requirement.minGrade,
      waitDays: estimate.waitDays,
    });
    result.candidates.push({ requirement, estimate, fit });
  }
  return result;
}

const compareIds = (a: Candidate, b: Candidate) =>
  a.requirement.id < b.requirement.id ? -1 : a.requirement.id > b.requirement.id ? 1 : 0;

/** docs/BUSINESS_LOGIC_AND_MATCHING.md section 9. */
function compare(a: Candidate, b: Candidate): number {
  const level = ({ estimate }: Candidate) => Math.floor(estimate.net / NEAR_TIE_RUPEES);
  return (
    level(b) - level(a) ||
    b.fit - a.fit ||
    b.estimate.net - a.estimate.net ||
    compareIds(a, b)
  );
}

function rank(input: RankInput): RankResult {
  const { candidates, rejected } = evaluate(input, input.requirements);
  const ranked = candidates.sort(compare);
  const worthwhile = ranked.filter(({ estimate }) => estimate.net > 0);
  const rest = ranked.filter(({ estimate }) => estimate.net <= 0);
  const toOption =
    (list: Candidate[]) =>
    ({ requirement, estimate, fit }: Candidate, index: number): RankedOption => ({
      requirementId: requirement.id,
      rank: index + 1,
      fit: Math.round(fit),
      estimate,
      reasons: explain(input, list, index),
    });
  return {
    options: worthwhile.map(toOption(worthwhile)),
    notWorthwhile: rest.map((candidate) => ({
      ...toOption([candidate])(candidate, 0),
      reasons: [],
    })),
    rejected,
  };
}

/** Greedy by net per kilogram, docs/BUSINESS_LOGIC_AND_MATCHING.md section 11. */
function split(input: RankInput): SplitPlan {
  const parts: SplitPlan["parts"] = [];
  let leftKg = input.lot.availableKg;
  let open = input.requirements;
  while (leftKg > 0) {
    const lot = { ...input.lot, availableKg: leftKg };
    const [best] = evaluate({ ...input, lot }, open)
      .candidates.filter(({ estimate }) => estimate.net > 0)
      .sort((a, b) => b.estimate.netPerKg - a.estimate.netPerKg || compareIds(a, b));
    if (!best) break;
    parts.push({ requirementId: best.requirement.id, estimate: best.estimate });
    leftKg = roundKilograms(leftKg - best.estimate.quantityKg);
    open = open.filter(({ id }) => id !== best.requirement.id);
  }
  const totalNet = roundRupees(parts.reduce((sum, part) => sum + part.estimate.net, 0));
  return { parts, totalNet, leftKg };
}

const roundKilograms = (quantityKg: number) => Math.round(quantityKg * 1000) / 1000;

/** The cost of one agreed or suggested deal. Null when no store has room for the wait. */
export function estimateDeal(
  input: CostInput,
  terms: Terms,
  quantityKg: number,
): Estimate | null {
  return createCalculator(input).estimate(terms, quantityKg);
}

/** The version is stored with each decision, so an old estimate can always be explained. */
export const matchingEngine: MatchingEngine = { version: "net-return-1", rank, split };
