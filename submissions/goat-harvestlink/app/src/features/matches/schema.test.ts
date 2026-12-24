import { describe, expect, test } from "vitest";
import {
  agentCounterSchema,
  farmerDecisionSchema,
  matchViewSchema,
  proposalSchema,
  storedEstimateSchema,
} from "./schema";

const id = "5a3b1e00-0000-4000-8000-000000009001";
const decision = {
  matchId: id,
  quantityKg: 10_000,
  pricePerKg: 53.25,
  net: 476_939.93,
  decision: "accepted",
  method: "in_person",
  note: "",
};
const problems = (result: { error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map(({ path }) => path[0]);

describe("the farmer's decision", () => {
  test("needs an answer and how the farmer was asked", () => {
    expect(farmerDecisionSchema.safeParse(decision).success).toBe(true);
    const withoutAnswer = { ...decision, decision: undefined };
    expect(problems(farmerDecisionSchema.safeParse(withoutAnswer))).toEqual(["decision"]);
    expect(problems(farmerDecisionSchema.safeParse({ ...decision, method: "" }))).toEqual(
      ["method"],
    );
    const pending = { ...decision, decision: "pending" };
    expect(problems(farmerDecisionSchema.safeParse(pending))).toEqual(["decision"]);
  });

  test("has no place for an estimate from the browser", () => {
    const parsed = farmerDecisionSchema.parse({ ...decision, estimate: { net: 1 } });
    expect(parsed).not.toHaveProperty("estimate");
  });
});

test("terms are stored in kilograms and rupees per kilogram", () => {
  const terms = { quantity: "250", unit: "maund", price: "2130" };
  expect(
    proposalSchema.parse({ id, lotId: id, requirementId: id, ...terms }),
  ).toMatchObject({ quantityKg: 10_000, pricePerKg: 53.25 });
  expect(
    problems(agentCounterSchema.safeParse({ ...decision, ...terms, quantity: "0" })),
  ).toEqual(["quantity"]);
});

test("unknown views and broken stored estimates are harmless", () => {
  expect(matchViewSchema.parse("nonsense")).toBe("all");
  expect(storedEstimateSchema.nullable().catch(null).parse({ net: "x" })).toBeNull();
});
