import { describe, expect, it } from "vitest";
import { formatQuantity, fromKilograms, toKilograms } from "@/lib/units";

describe("units", () => {
  it.each([
    [250, "maund", 10_000],
    [3.5, "tonne", 3500],
    [12.345, "kg", 12.345],
    [0.1, "maund", 4],
  ] as const)("converts %s %s to %s kg", (quantity, unit, kilograms) => {
    expect(toKilograms(quantity, unit)).toBe(kilograms);
  });

  it("keeps three decimals of a kilogram", () => {
    expect(toKilograms(1.0005, "kg")).toBe(1.001);
  });

  it.each(["kg", "maund", "tonne"] as const)(
    "returns the entered %s unchanged",
    (unit) => {
      for (const quantity of [0.5, 1, 7.25, 250, 1234.56]) {
        expect(fromKilograms(toKilograms(quantity, unit), unit)).toBeCloseTo(quantity, 9);
      }
    },
  );

  it("groups thousands with Western digits", () => {
    expect(formatQuantity(10_000)).toBe("10,000");
    expect(formatQuantity(12.5)).toBe("12.5");
  });
});
