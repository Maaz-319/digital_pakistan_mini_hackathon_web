import { expect, test } from "vitest";
import { assumptions, dayAfter, sampleInput, today, towns } from "@/test/matching-input";
import { rankLots, type OfferedLot } from "./coverage";

const lot = (id: string, changes: Partial<OfferedLot> = {}): OfferedLot => ({
  id,
  townCode: "sheikhupura",
  cropCode: "wheat",
  grade: "B",
  harvestDate: today,
  availableKg: 8_000,
  ...changes,
});
const [requirement] = sampleInput(4).requirements;

function rank(lots: OfferedLot[]) {
  if (!requirement) throw new Error("No sample requirement");
  return rankLots({ today, requirement, lots, towns, assumptions });
}

test("three wheat harvests cover the buyer of 500 maund", () => {
  const { lots, coveredKg, lotCount } = rank([
    lot("H6", { townCode: "faisalabad", availableKg: 10_000 }),
    lot("H5", { townCode: "nankana_sahib", availableKg: 6_000 }),
    lot("H4", { grade: "A" }),
  ]);
  expect(lots).toHaveLength(3);
  expect([coveredKg, lotCount]).toEqual([20_000, 3]);
});

test("harvests that cannot be bought are left out", () => {
  const { lots, lotCount } = rank([
    lot("crop", { cropCode: "rice" }),
    lot("grade", { grade: "C" }),
    lot("late", { harvestDate: dayAfter(26) }),
    lot("small", { availableKg: 799 }),
    lot("sold", { availableKg: 0 }),
  ]);
  expect(lots).toEqual([]);
  expect(lotCount).toBe(0);
});

test("the nearer harvest is first, and only as many as needed are counted", () => {
  const { lots, lotCount } = rank([
    lot("far", { townCode: "multan", availableKg: 30_000 }),
    lot("near", { availableKg: 30_000 }),
  ]);
  expect(lots.map(({ id }) => id)).toEqual(["near", "far"]);
  expect(lotCount).toBe(1);
});
