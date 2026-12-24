import { expect, test } from "vitest";
import { requirementId, sampleInput } from "@/test/matching-input";
import { createCalculator } from "./costs";

const input = sampleInput(1);
const buyer = input.requirements.find(({ id }) => id === requirementId(4));
const QUANTITY_KG = 10_000;
const DAYS = 9;
if (!buyer) throw new Error("The potato buyer in Faisalabad is missing");

test("the first store is the one that the estimate uses, at the same cost", () => {
  const calculator = createCalculator(input);
  const [first] = calculator.stores(buyer, QUANTITY_KG, DAYS);
  const estimate = calculator.estimate(buyer, QUANTITY_KG);
  expect(first?.facility.name).toBe(estimate?.facility?.name);
  expect(first?.storage).toBe(4500);
  expect([first?.transport, first?.storage]).toEqual([
    estimate?.transport,
    estimate?.storage,
  ]);
});

test("only stores that take the crop and have room are offered, cheapest first", () => {
  const [store] = input.facilities;
  if (!store) throw new Error("No sample storage");
  const facilities = [
    { ...store, id: "dear", ratePerKgDay: 9 },
    { ...store, id: "exact", availableKg: QUANTITY_KG },
    { ...store, id: "full", availableKg: QUANTITY_KG - 0.001 },
    { ...store, id: "other crop", cropCodes: ["wheat"] },
  ];
  const { stores } = createCalculator({ ...input, facilities });
  const ids = stores(buyer, QUANTITY_KG, DAYS).map(({ facility }) => facility.id);
  expect(ids).toEqual(["exact", "dear"]);
});

test("without a buyer, or when the buyer collects, only the first road counts", () => {
  const { stores } = createCalculator(input);
  const [toBuyer] = stores(buyer, QUANTITY_KG, DAYS);
  const [noBuyer] = stores(null, QUANTITY_KG, DAYS);
  const [pickup] = stores({ ...buyer, isPickup: true }, QUANTITY_KG, DAYS);
  expect(noBuyer?.transport).toBeLessThan(toBuyer?.transport ?? 0);
  expect(pickup).toEqual(noBuyer);
});
