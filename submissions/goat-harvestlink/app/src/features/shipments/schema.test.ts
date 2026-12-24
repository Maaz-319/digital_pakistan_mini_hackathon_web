import { describe, expect, it } from "vitest";
import { pakistanDay } from "@/lib/dates";
import { validationError } from "@/lib/errors";
import {
  deliveryFormSchema,
  deliverySchema,
  reasonFormSchema,
  shipmentSchema,
  sourceSchema,
} from "./schema";

const id = "5a3b1e00-0000-4000-8000-000000000001";
const load = {
  id,
  leg: "farm_to_buyer",
  matchId: id,
  allocationId: null,
  quantity: "250",
  unit: "maund",
  pickupDate: pakistanDay(),
};
type Schema = { safeParse: typeof shipmentSchema.safeParse };
const problems = (schema: Schema, input: unknown) => {
  const { success, error } = schema.safeParse(input);
  return success ? {} : validationError(error).fieldErrors;
};

describe("shipmentSchema", () => {
  it("stores kilograms", () => {
    expect(shipmentSchema.parse(load)).toMatchObject({ quantityKg: 10_000, matchId: id });
  });
  it("refuses a day that has passed and an empty load", () => {
    expect(
      problems(shipmentSchema, { ...load, pickupDate: pakistanDay(-1), quantity: "0" }),
    ).toEqual({ pickupDate: "dayPast", quantity: "positive" });
  });
});

describe("delivery", () => {
  const delivery = { quantity: "245", unit: "maund", note: "" };
  it("accepts less than was loaded, and nothing at all", () => {
    expect(deliverySchema.parse({ ...delivery, id }).deliveredKg).toBe(9_800);
    expect(deliverySchema.parse({ ...delivery, id, quantity: "0" }).deliveredKg).toBe(0);
  });
  it("needs a weight, not more than was loaded", () => {
    const schema = deliveryFormSchema(10_000);
    expect(schema.safeParse({ ...delivery, quantity: "250" }).success).toBe(true);
    const over = schema.safeParse({ ...delivery, quantity: "250.1" });
    expect(over.success ? {} : validationError(over.error).fieldErrors).toEqual({
      quantity: "moreThanLoaded",
    });
    expect(schema.safeParse({ ...delivery, quantity: "" }).success).toBe(false);
  });
});

it("wants a reason before a vehicle leaves a load", () => {
  expect(reasonFormSchema.safeParse({ reason: "  " }).success).toBe(false);
  expect(reasonFormSchema.parse({ reason: " Broken axle " }).reason).toBe("Broken axle");
});

it("reads what is planned from the address", () => {
  expect(sourceSchema.parse(`sale:${id}`)).toEqual({ matchId: id });
  expect(sourceSchema.parse(`booking:${id}`)).toEqual({ allocationId: id });
  expect(sourceSchema.safeParse(`harvest:${id}`).success).toBe(false);
  expect(sourceSchema.safeParse(undefined).success).toBe(false);
});
