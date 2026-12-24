import { expect, test } from "vitest";
import { validationError } from "@/lib/errors";
import { farmerFilterSchema, newFarmerSchema } from "./schema";

const smallest = {
  id: crypto.randomUUID(),
  farmId: crypto.randomUUID(),
  fullName: "Muhammad Aslam",
  phone: "",
  locale: "ur",
  notes: "",
  townCode: "okara",
  village: "",
  areaAcres: "",
};

test("a name and a town are enough", () => {
  expect(newFarmerSchema.parse(smallest)).toMatchObject({
    phone: null,
    notes: null,
    village: null,
    areaAcres: null,
  });
  expect(newFarmerSchema.parse({ ...smallest, phone: "0300 1234567" }).phone).toBe(
    "+923001234567",
  );
});

test("each missing or wrong field is named", () => {
  const { error } = newFarmerSchema.safeParse({
    ...smallest,
    fullName: "",
    townCode: "",
    phone: "12",
    areaAcres: "0",
  });
  expect(validationError(error!).fieldErrors).toEqual({
    fullName: "required",
    townCode: "required",
    phone: "phone",
    areaAcres: "positive",
  });
});

test("the list opens with current farmers", () => {
  expect(farmerFilterSchema.parse({ view: "all" })).toEqual({ q: "", view: "active" });
});
