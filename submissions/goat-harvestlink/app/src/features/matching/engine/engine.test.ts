import { describe, expect, test } from "vitest";
import {
  assumptions,
  dayAfter,
  requirementId,
  sampleInput,
  today,
  towns,
} from "@/test/matching-input";
import { createDistance } from "./distance";
import { matchingEngine } from "./engine";
import { isCaution } from "./reasons";
import type { RankInput, RankedOption, RequirementInput } from "./types";

const { rank, split } = matchingEngine;

/** Potato at Okara with one requirement, changed as each test needs. */
function single(
  changes: Partial<RequirementInput> = {},
  input: Partial<Omit<RankInput, "lot">> & { lot?: Partial<RankInput["lot"]> } = {},
): RankInput {
  const sample = sampleInput(1);
  const [first] = sample.requirements;
  if (!first) throw new Error("No sample requirement");
  return {
    ...sample,
    ...input,
    lot: { ...sample.lot, ...input.lot },
    requirements: [{ ...first, ...changes }],
  };
}

function only(input: RankInput): RankedOption {
  const [option] = rank(input).options;
  if (!option) throw new Error("Nothing was ranked");
  return option;
}

const rejection = (input: RankInput) => rank(input).rejected.map(({ reason }) => reason);
const nets = (options: RankedOption[]) =>
  options.map(({ requirementId: id, estimate }) => [id, estimate.net]);

describe("the documented results, to the paisa", () => {
  test.each([
    [
      1,
      [
        [4, 482_155.55],
        [1, 476_939.93],
        [2, 473_439.03],
        [3, 186_854.69],
      ],
    ],
    [
      2,
      [
        [7, 212_180.38],
        [6, 206_340.91],
      ],
    ],
    [
      3,
      [
        [9, 502_631.48],
        [8, 364_347.86],
        [10, 270_674.53],
      ],
    ],
    [4, [[11, 796_010.64]]],
    [5, [[11, 586_620.44]]],
    [6, [[11, 988_993.61]]],
    [7, [[12, 2_083_519.14]]],
    [8, [[13, 670_152.59]]],
  ])("H%i", (harvest, expected) => {
    const { options } = rank(sampleInput(harvest));
    expect(nets(options)).toEqual(
      expected.map(([number, net]) => [requirementId(number ?? 0), net]),
    );
  });

  test("H1 with every cost and the fit", () => {
    const { options, rejected } = rank(sampleInput(1));
    const rows = options.map(({ estimate, fit }) => [
      estimate.distanceKm,
      estimate.revenue,
      estimate.transport,
      estimate.storage,
      estimate.other,
      Number((estimate.netPerKg * 40).toFixed(2)),
      fit,
    ]);
    expect(rows).toEqual([
      [100.5, 536_564.67, 28_995, 4500, 20_914.12, 1928.62, 84],
      [154.3, 531_032.75, 33_317, 0, 20_775.82, 1907.76, 90],
      [257.1, 547_474.9, 52_849, 0, 21_186.87, 1893.76, 84],
      [46.2, 207_828.4, 12_778, 0, 8195.71, 1868.55, 79],
    ]);
    expect(rejected).toEqual([{ requirementId: requirementId(5), reason: "GRADE" }]);
  });

  test("H3 is split over two buyers", () => {
    const plan = split(sampleInput(3));
    expect(
      plan.parts.map(({ requirementId: id, estimate }) => [id, estimate.net]),
    ).toEqual([
      [requirementId(9), 502_631.48],
      [requirementId(8), 364_347.86],
    ]);
    expect(plan.totalNet).toBe(866_979.34);
    expect(plan.leftKg).toBe(0);
  });
});

describe("eligibility", () => {
  test.each<[string, Partial<RequirementInput>, Parameters<typeof single>[1]]>([
    ["CROP", { cropCode: "onion", minGrade: "A" }, {}],
    ["GRADE", { minGrade: "A", deadline: dayAfter(-1) }, {}],
    ["EXPIRED", { deadline: dayAfter(-1), neededFrom: dayAfter(-3) }, {}],
    ["NOT_READY", { deadline: dayAfter(2) }, { lot: { harvestDate: dayAfter(3) } }],
    ["MIN_LOT", { minLotKg: 10_001, remainingKg: 20_000, maxDistanceKm: 1 }, {}],
    ["TOO_FAR", { maxDistanceKm: 154.2 }, {}],
    [
      "NO_STORAGE",
      { neededFrom: dayAfter(8), deadline: dayAfter(9) },
      { facilities: [] },
    ],
  ])("%s is the first rule that fails", (reason, changes, input) => {
    expect(rejection(single(changes, input))).toEqual([reason]);
  });

  test("the last day, the exact distance and a small remaining need still fit", () => {
    const input = single({
      neededFrom: today,
      deadline: today,
      maxDistanceKm: 154.3,
      minLotKg: 800,
      remainingKg: 700,
    });
    expect(only(input).estimate.quantityKg).toBe(700);
  });

  test("a sold harvest and a filled requirement give nothing", () => {
    expect(rank(single({}, { lot: { availableKg: 0 } })).options).toEqual([]);
    expect(rank(single({ remainingKg: 0 }))).toEqual({
      options: [],
      notWorthwhile: [],
      rejected: [],
    });
  });
});

describe("distance", () => {
  const distance = createDistance(towns, assumptions);
  test.each([
    ["okara", "sahiwal", 46.2],
    ["okara", "faisalabad", 100.5],
    ["okara", "multan", 257.1],
    ["lahore", "gujranwala", 90.5],
    ["okara", "okara", 10],
  ])("%s to %s", (from, to, km) => {
    expect(distance(from, to)).toBe(km);
    expect(distance(to, from)).toBe(km);
  });
  test("an unknown town is an error, not a wrong estimate", () => {
    expect(() => distance("okara", "atlantis")).toThrow("Unknown town");
  });
});

describe("transport", () => {
  const truck = {
    id: "v",
    capacityKg: 10_000,
    baseTownCode: "okara",
    ratePerKm: 100,
    baseCharge: 1000,
  };
  const transport = (input: RankInput) => only(input).estimate.transport;

  test("exactly the capacity is one trip, one kilogram more is two", () => {
    const vehicles = [truck];
    expect(transport(single({}, { vehicles }))).toBe(1000 + 100 * 154.3);
    const more = single(
      { remainingKg: 20_000 },
      { vehicles, lot: { availableKg: 10_001 } },
    );
    expect(transport(more)).toBe(2 * 1000 + 100 * 3 * 154.3);
  });

  test("a vehicle from another town first drives to the farm", () => {
    const vehicles = [{ ...truck, baseTownCode: "sahiwal" }];
    expect(transport(single({}, { vehicles }))).toBe(1000 + 100 * (46.2 + 154.3));
  });

  test("without a vehicle the standard rate is used and said", () => {
    const option = only(single({}, { vehicles: [] }));
    expect(option.estimate.transport).toBe(10 * 25 * 154.3);
    expect(option.reasons).toContainEqual({ code: "STANDARD_RATE" });
  });

  test("a buyer who collects pays the road and its loss", () => {
    const { estimate, reasons } = only(single({ isPickup: true }, { vehicles: [] }));
    expect(estimate).toMatchObject({ transport: 0, lossPct: 0, usesStandardRate: false });
    expect(reasons).not.toContainEqual({ code: "STANDARD_RATE" });
  });
});

describe("storage", () => {
  const waiting = (days: number, input: Parameters<typeof single>[1] = {}) =>
    single({ neededFrom: dayAfter(days), deadline: dayAfter(days + 1) }, input);

  test("the limit needs none, one more day does", () => {
    expect(only(waiting(7)).estimate).toMatchObject({ facility: null, storage: 0 });
    const { estimate } = only(waiting(8));
    expect(estimate.facility?.name).toBe("Okara Cold Store");
    expect(estimate.lossPct).toBeCloseTo(0.2 * 8 + 1.5 * ((10 + 154.3) / 35 / 24), 10);
  });

  test("the cheapest store counts the way there, not only its charge", () => {
    // The shed in Sahiwal charges less per day, but is farther away.
    const cheap = only(waiting(8)).estimate;
    const facilities = sampleInput(1).facilities.filter(
      ({ townCode }) => townCode !== "okara",
    );
    const other = only(waiting(8, { facilities })).estimate;
    expect(other.storage).toBeLessThan(cheap.storage);
    expect(other.net).toBeLessThan(cheap.net);
  });

  test("equal stores: the lower id", () => {
    const [store] = sampleInput(1).facilities;
    if (!store) throw new Error("No sample store");
    const facilities = [
      { ...store, id: "b" },
      { ...store, id: "a" },
    ];
    expect(only(waiting(8, { facilities })).estimate.facility?.id).toBe("a");
  });

  test("a full store is not used", () => {
    const facilities = sampleInput(1).facilities.map((store) => ({
      ...store,
      availableKg: 9_999,
    }));
    expect(rejection(waiting(8, { facilities }))).toEqual(["NO_STORAGE"]);
  });

  test("when the buyer collects, the way to the store is still paid", () => {
    const input = waiting(8);
    const requirements = input.requirements.map((item) => ({ ...item, isPickup: true }));
    const { estimate } = only({ ...input, requirements });
    expect(estimate.transport).toBe(4000 + 190 * 10);
    expect(estimate.lossPct).toBeCloseTo(1.6 + 1.5 * (10 / 35 / 24), 10);
  });
});

test("loss is never counted above the limit", () => {
  const crop = { transitLossPctPerDay: 50, storageLossPctPerDay: 1, maxDaysUnstored: 30 };
  const input = single({ neededFrom: dayAfter(5), deadline: dayAfter(6) }, { crop });
  expect(only(input).estimate.lossPct).toBe(60);
});

describe("ranking", () => {
  const twice = (
    a: Partial<RequirementInput>,
    b: Partial<RequirementInput>,
  ): RankInput => {
    const input = single();
    const [base] = input.requirements;
    if (!base) throw new Error("No sample requirement");
    return {
      ...input,
      requirements: [
        { ...base, id: "a", ...a },
        { ...base, id: "b", ...b },
      ],
    };
  };
  const order = (input: RankInput) =>
    rank(input).options.map((option) => option.requirementId);

  test("a near-tie goes to the better fit", () => {
    // B pays a few rupees more in total, but A takes exactly this quality.
    const input = twice({ minGrade: "B" }, { minGrade: "C", pricePerKg: 53.255 });
    const [first, second] = rank(input).options;
    expect(first?.requirementId).toBe("a");
    expect(second?.estimate.net).toBeGreaterThan(first?.estimate.net ?? Infinity);
  });

  test("identical options keep a stable order", () => {
    const input = twice({}, {});
    expect(order(input)).toEqual(["a", "b"]);
    expect(order({ ...input, requirements: input.requirements.toReversed() })).toEqual([
      "a",
      "b",
    ]);
  });

  test("a loss is kept apart", () => {
    const { options, notWorthwhile } = rank(twice({}, { pricePerKg: 1 }));
    expect(options.map(({ requirementId: id }) => id)).toEqual(["a"]);
    expect(notWorthwhile.map(({ requirementId: id }) => id)).toEqual(["b"]);
  });
});

describe("split", () => {
  test("never exceeds a buyer, respects minimum lots and stops at a loss", () => {
    const input = sampleInput(3);
    const requirements = input.requirements.map((item) => ({
      ...item,
      ...(item.id === requirementId(8) && { minLotKg: 6_000 }),
      ...(item.id === requirementId(10) && { pricePerKg: 1 }),
    }));
    const lot = { ...input.lot, availableKg: 13_000 };
    const plan = split({ ...input, lot, requirements });
    expect(plan.parts.map(({ requirementId: id }) => id)).toEqual([requirementId(9)]);
    expect(plan.leftKg).toBe(5_000);
  });
});

describe("reasons", () => {
  const reasonsOf = (number: number, input = sampleInput(1)) =>
    rank(input).options.find((option) => option.requirementId === requirementId(number))
      ?.reasons ?? [];

  test("explain the four potato options", () => {
    expect(reasonsOf(4)).toEqual([
      { code: "NEEDS_STORAGE", days: 9, facility: "Okara Cold Store" },
      { code: "BEST_NET" },
      {
        code: "LOWER_PRICE_BETTER_NET",
        townCode: "multan",
        amount: expect.closeTo(8716.52, 2),
      },
      { code: "FULL_QUANTITY" },
    ]);
    expect(reasonsOf(2)[0]).toEqual({ code: "HIGHEST_PRICE_NOT_BEST", cost: 52_849 });
    expect(reasonsOf(3)).toContainEqual({ code: "NEAREST", km: 46.2 });
    expect(reasonsOf(3)).toContainEqual({
      code: "PARTIAL_QUANTITY",
      quantityKg: 4_000,
      restKg: 6_000,
    });
  });

  test("at most four, cautions first", () => {
    const { options } = rank({
      ...sampleInput(2),
      lot: { ...sampleInput(2).lot, minPricePerKg: 200 },
      vehicles: [],
    });
    for (const { reasons } of options) {
      expect(reasons.length).toBeLessThanOrEqual(4);
      const cautions = reasons.map(isCaution);
      expect(cautions).toEqual(cautions.toSorted((a, b) => Number(b) - Number(a)));
    }
  });

  test("below the farmer's minimum is a caution, not a reason to hide", () => {
    const input = sampleInput(1);
    const lot = { ...input.lot, minPricePerKg: 48 };
    expect(rank({ ...input, lot }).options).toHaveLength(4);
    expect(reasonsOf(1, { ...input, lot })).toContainEqual({ code: "BELOW_MINIMUM" });
    expect(reasonsOf(4, { ...input, lot })).not.toContainEqual({ code: "BELOW_MINIMUM" });
  });

  test("a deadline within two days is a caution", () => {
    const soon = { code: "DEADLINE_SOON", date: dayAfter(2) };
    expect(only(single({ deadline: dayAfter(2) })).reasons).toContainEqual(soon);
    expect(
      only(single({ deadline: dayAfter(3) })).reasons.map(({ code }) => code),
    ).not.toContain("DEADLINE_SOON");
  });
});

describe("properties", () => {
  test("more money never lowers the net, more distance never raises it", () => {
    let previous = -Infinity;
    for (let price = 1; price < 120; price += 7) {
      const result = rank(single({ pricePerKg: price }));
      const [option] = [...result.options, ...result.notWorthwhile];
      expect(option?.estimate.net).toBeGreaterThan(previous);
      previous = option?.estimate.net ?? NaN;
    }
    const byDistance = ["sahiwal", "faisalabad", "lahore", "multan"].map(
      (townCode) => only(single({ townCode })).estimate.net,
    );
    expect(byDistance).toEqual(byDistance.toSorted((a, b) => b - a));
  });

  test("500 requirements are ranked in under 200 ms, without NaN", () => {
    const input = sampleInput(1);
    const requirements = Array.from({ length: 500 }, (_, index) => {
      const source = input.requirements[index % input.requirements.length];
      if (!source) throw new Error("No sample requirement");
      return { ...source, id: String(index), remainingKg: 1000 + index * 10 };
    });
    const start = performance.now();
    const result = rank({ ...input, requirements });
    expect(performance.now() - start).toBeLessThan(200);
    expect(result.options.length + result.rejected.length).toBe(500);
    expect(JSON.stringify(result)).not.toMatch(/null,"r(ank|evenue)|NaN/);
    for (const { estimate } of result.options) {
      expect(
        Object.values(estimate).filter((value) => typeof value === "number"),
      ).toSatisfy((values: number[]) => values.every(Number.isFinite));
    }
  });
});
