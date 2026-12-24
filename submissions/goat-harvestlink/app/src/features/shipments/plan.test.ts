import { describe, expect, it } from "vitest";
import { countLoads, planRoutes, type PlanInput, type PlanShipment } from "./plan";

const sale = { id: "sale", quantityKg: 10_000, isPickup: false };
const booking = { id: "store", matchId: "sale", quantityKg: 10_000 };
const load = (changes: Partial<PlanShipment>): PlanShipment => ({
  leg: "farm_to_buyer",
  matchId: "sale",
  allocationId: null,
  quantityKg: 4_000,
  isCancelled: false,
  ...changes,
});
/** Leg and quantity are enough to compare. */
const plan = (input: Partial<PlanInput>) =>
  planRoutes({ sale, bookings: [], shipments: [], ...input }).map(
    ({ leg, leftKg }) => `${leg} ${leftKg}`,
  );
const toStore = load({ leg: "farm_to_storage", allocationId: "store" });
const fromStore = load({ leg: "storage_to_buyer", allocationId: "store" });

describe("planRoutes", () => {
  it("sends a sale without storage straight to the buyer", () => {
    expect(plan({})).toEqual(["farm_to_buyer 10000"]);
    expect(plan({ shipments: [load({})] })).toEqual(["farm_to_buyer 6000"]);
  });

  it("offers a cancelled load again", () => {
    expect(plan({ shipments: [load({ isCancelled: true })] })).toEqual([
      "farm_to_buyer 10000",
    ]);
  });

  it("plans both roads of a sale with storage", () => {
    expect(plan({ bookings: [booking] })).toEqual([
      "farm_to_storage 10000",
      "storage_to_buyer 10000",
      "farm_to_buyer 10000",
    ]);
  });

  it("does not send stored goods from the farm again", () => {
    const stored = { ...toStore, quantityKg: 10_000 };
    expect(plan({ bookings: [booking], shipments: [stored] })).toEqual([
      "storage_to_buyer 10000",
    ]);
    expect(
      plan({
        bookings: [booking],
        shipments: [stored, { ...fromStore, quantityKg: 10_000 }],
      }),
    ).toEqual([]);
  });

  it("counts a part in the store and a part on the direct road", () => {
    expect(plan({ bookings: [booking], shipments: [toStore, load({})] })).toEqual([
      "farm_to_storage 6000",
      "storage_to_buyer 6000",
      "farm_to_buyer 2000",
    ]);
  });

  it("plans no road to a buyer who collects the goods", () => {
    expect(plan({ sale: { ...sale, isPickup: true }, bookings: [booking] })).toEqual([
      "farm_to_storage 10000",
    ]);
  });

  it("ignores space booked for another sale", () => {
    expect(plan({ bookings: [{ ...booking, matchId: "other" }] })).toEqual([
      "farm_to_buyer 10000",
    ]);
  });

  it("brings a harvest without a buyer to its store only", () => {
    expect(plan({ sale: null, bookings: [{ ...booking, matchId: null }] })).toEqual([
      "farm_to_storage 10000",
    ]);
  });

  it("leaves no rest from binary fractions", () => {
    const shipments = [0.1, 0.2].map((quantityKg) => load({ quantityKg }));
    expect(plan({ sale: { ...sale, quantityKg: 0.3 }, shipments })).toEqual([]);
  });
});

describe("countLoads", () => {
  it.each([
    [10_000, 10_000, 1],
    [10_000.001, 10_000, 2],
    [25_000, 10_000, 3],
    [10_000, 0, 1],
  ])("needs for %s kg with %s kg vehicles %s loads", (quantity, vehicle, loads) => {
    expect(countLoads(quantity, vehicle)).toBe(loads);
  });
});
