import { expect, it } from "vitest";
import {
  confirmedResult,
  hasArrived,
  hasDeliveryFailed,
  type FinishedLoad,
} from "./result";
import {
  collectionFormSchema,
  completionSchema,
  failureFormSchema,
  feedbackSchema,
} from "./schema";

const id = "5a3b1e00-0000-4000-8000-000000000001";
const costs = { transport: "50000", storage: "4500", other: "0" };

it("pays for what was delivered, not for what was agreed", () => {
  expect(
    confirmedResult(9_800, 53.25, { transport: 50_000, storage: 4_500, other: 20_000 }),
  ).toMatchObject({ revenue: 521_850, net: 447_350 });
});

it("can end below zero when the costs are higher", () => {
  expect(confirmedResult(100, 10, { transport: 1_500, storage: 0, other: 0 }).net).toBe(
    -500,
  );
});

it("takes 0 as a cost, but not an empty field", () => {
  expect(completionSchema.parse({ matchId: id, ...costs })).toEqual({
    matchId: id,
    transport: 50_000,
    storage: 4_500,
    other: 0,
    collectedKg: null,
  });
  expect(completionSchema.safeParse({ matchId: id, ...costs, other: "" }).success).toBe(
    false,
  );
});

it("needs the quantity when the buyer collected the goods", () => {
  expect(collectionFormSchema.safeParse(costs).success).toBe(false);
  const collected = { matchId: id, ...costs, quantity: "250", unit: "maund" };
  expect(completionSchema.parse(collected).collectedKg).toBe(10_000);
});

it("takes one rating from 1 to 5", () => {
  const rate = (rating?: string) =>
    feedbackSchema.safeParse({ id, matchId: id, rating, comment: "" });
  expect(rate("5").data).toMatchObject({ rating: 5 });
  for (const rating of ["0", "6", "4.5", undefined]) {
    expect(rate(rating).success).toBe(false);
  }
});

it("calls a delivery failed only when everything that was sent is lost", () => {
  const load = (
    delivered_kg: number | null,
    leg: FinishedLoad["leg"] = "farm_to_buyer",
    status: FinishedLoad["status"] = "delivered",
  ): FinishedLoad => ({ leg, status, delivered_kg });
  expect(hasDeliveryFailed([load(0), load(0)])).toBe(true);
  expect(hasDeliveryFailed([load(0), load(1)])).toBe(false);
  expect(hasDeliveryFailed([])).toBe(false);
  expect(hasDeliveryFailed([load(null, "farm_to_buyer", "cancelled")])).toBe(false);
  expect(hasDeliveryFailed([load(0), load(null, "farm_to_buyer", "assigned")])).toBe(
    false,
  );
  // Lost before the store, lost after it, and still waiting in it.
  expect(hasDeliveryFailed([load(0, "farm_to_storage")])).toBe(true);
  expect(
    hasDeliveryFailed([load(990, "farm_to_storage"), load(0, "storage_to_buyer")]),
  ).toBe(true);
  expect(hasDeliveryFailed([load(990, "farm_to_storage")])).toBe(false);
});

it("says the goods arrived only when the whole sale was sent and nothing is open", () => {
  const load = (
    quantity_kg: number,
    leg: FinishedLoad["leg"] = "farm_to_buyer",
    status: FinishedLoad["status"] = "delivered",
  ) => ({ leg, status, quantity_kg, delivered_kg: status === "delivered" ? 1 : null });
  expect(hasArrived([load(6_000), load(4_000)], 10_000)).toBe(true);
  expect(hasArrived([], 10_000)).toBe(false);
  expect(hasArrived([load(6_000)], 10_000)).toBe(false);
  expect(
    hasArrived([load(6_000), load(4_000, "farm_to_buyer", "in_transit")], 10_000),
  ).toBe(false);
  expect(hasArrived([load(10_000, "farm_to_buyer", "cancelled")], 10_000)).toBe(false);
  // In the store is not at the buyer.
  expect(hasArrived([load(10_000, "farm_to_storage")], 10_000)).toBe(false);
  expect(
    hasArrived(
      [load(10_000, "farm_to_storage"), load(10_000, "storage_to_buyer")],
      10_000,
    ),
  ).toBe(true);
});

it("needs a reason for a failed delivery", () => {
  expect(failureFormSchema.safeParse({ reason: "  " }).success).toBe(false);
  expect(failureFormSchema.safeParse({ reason: "x".repeat(501) }).success).toBe(false);
  expect(failureFormSchema.parse({ reason: " Truck burned " }).reason).toBe(
    "Truck burned",
  );
});
