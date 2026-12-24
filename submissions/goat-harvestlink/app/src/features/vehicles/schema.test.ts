import { describe, expect, it } from "vitest";
import { validationError } from "@/lib/errors";
import { vehicleSchema } from "./schema";

const vehicle = {
  id: "5a3b1e00-0000-4000-8000-000000000001",
  registration: " les  1234 ",
  type: "medium_truck",
  capacity: "10",
  townCode: "okara",
  ratePerKm: "190",
  baseCharge: "0",
  isAvailable: "on",
};

describe("vehicleSchema", () => {
  it("writes a registration in one way and stores kilograms", () => {
    expect(vehicleSchema.parse(vehicle)).toMatchObject({
      registration: "LES 1234",
      capacityKg: 10_000,
      baseCharge: 0,
      isAvailable: true,
      isRefrigerated: false,
    });
  });

  it("names every field that is wrong", () => {
    const { error } = vehicleSchema.safeParse({
      ...vehicle,
      registration: "A1",
      type: "camel",
      capacity: "0",
      ratePerKm: "0",
      baseCharge: "-1",
    });
    expect(error && validationError(error).fieldErrors).toEqual({
      registration: "registration",
      type: "required",
      capacity: "positive",
      ratePerKm: "positive",
      baseCharge: "notNegative",
    });
  });
});
