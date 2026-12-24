import { expect, test } from "vitest";
import { validationError } from "@/lib/errors";
import { pakistanDay } from "@/lib/dates";
import { harvestFilterSchema, harvestSchema, shownLotStatus } from "./schema";

const valid = {
  id: crypto.randomUUID(),
  farmId: crypto.randomUUID(),
  cropCode: "potato",
  quantity: "250",
  unit: "maund",
  grade: "B",
  harvestDate: pakistanDay(),
  minPrice: "2000",
  notes: "  ",
  status: "available",
};

test("is stored in kilograms and rupees per kilogram", () => {
  expect(harvestSchema.parse(valid)).toMatchObject({
    quantityKg: 10_000,
    minPricePerKg: 50,
    unit: "maund",
    notes: null,
  });
  expect(harvestSchema.parse({ ...valid, unit: "tonne", quantity: "1.5" })).toMatchObject(
    { quantityKg: 1500, minPricePerKg: 2 },
  );
  expect(harvestSchema.parse({ ...valid, minPrice: "" }).minPricePerKg).toBeNull();
});

test.each([
  [{ farmId: "" }, "farmId", "required"],
  [{ cropCode: undefined }, "cropCode", "required"],
  [{ quantity: "" }, "quantity", "required"],
  [{ quantity: "0" }, "quantity", "positive"],
  [{ quantity: "-5" }, "quantity", "positive"],
  [{ quantity: "many" }, "quantity", "number"],
  [{ quantity: "1001", unit: "tonne" }, "quantity", "positive"],
  [{ grade: undefined }, "grade", "required"],
  [{ harvestDate: "2006-01-01" }, "harvestDate", "date"],
  [{ harvestDate: "" }, "harvestDate", "required"],
  [{ minPrice: "0" }, "minPrice", "positive"],
  [{ notes: "x".repeat(1001) }, "notes", "tooLong"],
])("refuses %j", (change, field, problem) => {
  const { error } = harvestSchema.safeParse({ ...valid, ...change });
  expect(validationError(error!).fieldErrors).toEqual({ [field]: problem });
});

test("unknown filters in the address mean everything", () => {
  const all = { crop: "", status: "", farmer: "", sort: "newest" };
  expect(harvestFilterSchema.parse({})).toEqual(all);
  expect(
    harvestFilterSchema.parse({
      crop: "potato,or(id.gt.0)",
      status: "stolen",
      farmer: "1",
      sort: ["quantity", "newest"],
    }),
  ).toEqual(all);
  expect(harvestFilterSchema.parse({ crop: "rice", status: "draft" })).toEqual({
    ...all,
    crop: "rice",
    status: "draft",
  });
});

test("a published harvest with nothing left is sold out, a draft is not", () => {
  const shown = (
    status: "available" | "draft" | "withdrawn",
    quantity_available_kg: number | null,
  ) => shownLotStatus({ status, quantity_available_kg });
  expect(shown("available", 0)).toBe("sold");
  expect(shown("available", 0.001)).toBe("available");
  expect(shown("draft", 0)).toBe("draft");
  expect(shown("withdrawn", 0)).toBe("withdrawn");
});
