import { describe, expect, test } from "vitest";
import { pakistanDay } from "@/lib/dates";
import { validationError } from "@/lib/errors";
import { facilitySchema, planSchema, storageRequestSchema, targetSchema } from "./schema";

const id = "5a3b1e00-0000-4000-8000-000000006001";
const facility = {
  id,
  name: "Okara Cold Store",
  townCode: "okara",
  storageType: "cold",
  crops: "potato,tomato",
  total: "60",
  external: "10.5",
  charge: "2",
  phone: "",
  isActive: "on",
};
const problems = (
  schema: typeof facilitySchema | typeof planSchema,
  input: unknown,
): Record<string, string> | undefined => {
  const { error } = schema.safeParse(input);
  return error && validationError(error).fieldErrors;
};

describe("a storage facility", () => {
  test("is stored in kilograms and rupees per kilogram and day", () => {
    expect(facilitySchema.parse(facility)).toEqual({
      id,
      name: "Okara Cold Store",
      townCode: "okara",
      storageType: "cold",
      crops: ["potato", "tomato"],
      totalKg: 60_000,
      externalKg: 10_500,
      ratePerKgDay: 0.05,
      phone: null,
      isActive: true,
    });
    expect(facilitySchema.parse({ ...facility, isActive: undefined }).isActive).toBe(
      false,
    );
  });

  test("needs a crop, some space, and no more used than there is", () => {
    expect(problems(facilitySchema, { ...facility, crops: "" })).toEqual({
      crops: "chooseCrops",
    });
    expect(problems(facilitySchema, { ...facility, total: "0", external: "0" })).toEqual({
      total: "positive",
    });
    expect(problems(facilitySchema, { ...facility, external: "61" })).toEqual({
      external: "externalTooLarge",
    });
    expect(problems(facilitySchema, { ...facility, charge: "-1" })).toEqual({
      charge: "notNegative",
    });
  });
});

describe("a plan", () => {
  const plan = {
    quantity: "250",
    unit: "maund",
    from: pakistanDay(),
    until: pakistanDay(9),
  };

  test("starts today or later and lasts at least a day", () => {
    expect(planSchema.safeParse(plan).success).toBe(true);
    expect(problems(planSchema, { ...plan, from: pakistanDay(-1) })).toEqual({
      from: "dayPast",
    });
    expect(problems(planSchema, { ...plan, until: plan.from })).toEqual({
      until: "dayAfterStart",
    });
    expect(problems(planSchema, { ...plan, quantity: "0" })).toEqual({
      quantity: "positive",
    });
  });

  test("is requested in kilograms, with or without a sale", () => {
    const request = { ...plan, id, facilityId: id, lotId: id, matchId: null };
    expect(storageRequestSchema.parse(request)).toMatchObject({
      quantityKg: 10_000,
      matchId: null,
    });
    expect(storageRequestSchema.safeParse({ ...request, matchId: "x" }).success).toBe(
      false,
    );
  });
});

test("an address that names no sale or harvest is ignored", () => {
  expect(targetSchema.parse(`sale:${id}`)).toEqual({ kind: "sale", id });
  expect(targetSchema.parse(`harvest:${id}`)).toEqual({ kind: "harvest", id });
  for (const text of [null, "", "sale:", "sale:1", `other:${id}`, [id]]) {
    expect(targetSchema.parse(text)).toBeNull();
  }
});
