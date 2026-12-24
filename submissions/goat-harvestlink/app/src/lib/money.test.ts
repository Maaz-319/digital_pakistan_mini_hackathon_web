import { describe, expect, it } from "vitest";
import { formatRupees, fromPricePerKg, roundRupees, toPricePerKg } from "@/lib/money";
import { roundHalfUp } from "@/lib/rounding";

describe("rounding", () => {
  it.each([
    [1.005, 1.01],
    [2.675, 2.68],
    [1.004, 1],
    [482_155.555, 482_155.56],
    [-1.005, -1.01],
    [-0.001, 0],
  ])("rounds %s to %s rupees, halves away from zero", (value, expected) => {
    expect(roundRupees(value)).toBe(expected);
  });

  it("rounds every half paisa up", () => {
    for (let paisa = 0; paisa < 20_000; paisa++) {
      expect(roundHalfUp(Number(`${paisa}.5`) / 100, 2)).toBe((paisa + 1) / 100);
    }
  });
});

describe("prices", () => {
  it("converts a price per maund to a price per kilogram", () => {
    expect(toPricePerKg(2130, "maund")).toBe(53.25);
    expect(toPricePerKg(0.01, "maund")).toBe(0.00025);
  });

  it.each(["kg", "maund", "tonne"] as const)(
    "loses no paisa of a price per %s",
    (unit) => {
      // 7919 paisa steps cover prices up to about Rs 240,000 with every last digit.
      for (let paisa = 1; paisa < 24_000_000; paisa += 7919) {
        const price = paisa / 100;
        expect(fromPricePerKg(toPricePerKg(price, unit), unit)).toBe(price);
      }
    },
  );
});

describe("formatRupees", () => {
  it("shows whole rupees unless paisa are asked for", () => {
    expect(formatRupees(482_155.55)).toBe("482,156");
    expect(formatRupees(482_155.5, true)).toBe("482,155.50");
  });
});
