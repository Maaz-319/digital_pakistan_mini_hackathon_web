import { describe, expect, it } from "vitest";
import { formatDate } from "@/lib/dates";

describe("formatDate", () => {
  it.each([
    ["en", "23 December 2026"],
    ["ur", "23 دسمبر 2026"],
    ["ur-Latn", "23 December 2026"],
  ] as const)("writes day, month name and year in %s", (locale, expected) => {
    expect(formatDate("2026-12-23", locale)).toBe(expected);
  });

  it("uses the day in Pakistan for a moment in time", () => {
    expect(formatDate("2026-12-23T20:00:00Z", "en")).toBe("24 December 2026");
  });
});
