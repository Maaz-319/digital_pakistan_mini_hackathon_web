import { describe, expect, it } from "vitest";
import { compareMessages, findPlaceholders } from "./check-messages";

describe("findPlaceholders", () => {
  it("finds values, tags and values inside plural branches, but not branch text", () => {
    const message =
      "<n>{value}</n> {count, plural, one {tonne of {crop}} other {tonnes}}";

    expect(findPlaceholders(message)).toEqual(["<n>", "{count}", "{crop}", "{value}"]);
  });
});

describe("compareMessages", () => {
  const source = { errors: { short: "Only {available} left" } };

  it("accepts a complete translation", () => {
    const translation = { errors: { short: "صرف {available} باقی ہے" } };
    expect(compareMessages(source, translation, "ur.json")).toEqual([]);
  });

  it.each([
    ["a missing key", { errors: {} }, "missing"],
    ["an empty text", { errors: { short: " " } }, "empty"],
    ["a lost placeholder", { errors: { short: "باقی ہے" } }, "instead of"],
    ["an extra key", { errors: { short: "{available}", old: "x" } }, "not in en.json"],
    ["an Arabic letter", { errors: { short: "{available} باقي" } }, "Arabic letter"],
  ])("reports %s", (_name, translation, problem) => {
    expect(compareMessages(source, translation, "ur.json").join()).toContain(problem);
  });
});
