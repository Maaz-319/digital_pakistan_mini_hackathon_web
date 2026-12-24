import { expect, test, vi } from "vitest";
import { pakistanDay } from "@/lib/dates";
import { validationError } from "@/lib/errors";
import type { Requirement } from "./queries";
import { newRequirementFormSchema, requirementSchema, shownStatus } from "./schema";
import { toCopyValues, toFormValues } from "./values";

vi.mock("server-only", () => ({}));

const typed = {
  cropCode: "potato",
  quantity: "250",
  unit: "maund",
  minLot: "20",
  minGrade: "B",
  price: "2130",
  townCode: "lahore",
  deliveryMode: "delivered",
  maxDistanceKm: "",
  neededFrom: pakistanDay(),
  deadline: pakistanDay(7),
  notes: "",
};
const valid = { id: crypto.randomUUID(), ...typed };

test("is stored in kilograms and rupees per kilogram", () => {
  expect(requirementSchema.parse(valid)).toMatchObject({
    quantityKg: 10_000,
    minLotKg: 800,
    pricePerKg: 53.25,
    maxDistanceKm: null,
  });
  expect(requirementSchema.parse({ ...valid, minLot: "" }).minLotKg).toBe(1);
  const tiny = { ...valid, minLot: "", quantity: "0.5", unit: "kg" };
  expect(requirementSchema.parse(tiny).minLotKg).toBe(0.5);
});

test.each([
  [{ minLot: "251" }, "minLot", "minLotTooLarge"],
  [{ price: "0" }, "price", "positive"],
  [{ townCode: "" }, "townCode", "required"],
  [{ maxDistanceKm: "0" }, "maxDistanceKm", "positive"],
  [{ neededFrom: pakistanDay(8) }, "deadline", "deadlineBeforeStart"],
  [{ neededFrom: pakistanDay(-3), deadline: pakistanDay(-1) }, "deadline", "dayPast"],
])("refuses %j", (change, field, problem) => {
  const { error } = requirementSchema.safeParse({ ...valid, ...change });
  expect(validationError(error!).fieldErrors).toEqual({ [field]: problem });
});

test("only a new one has to start today or later", () => {
  const started = { ...valid, neededFrom: pakistanDay(-2) };
  expect(requirementSchema.safeParse(started).success).toBe(true);
  const { error } = newRequirementFormSchema.safeParse(started);
  expect(validationError(error!).fieldErrors).toEqual({ neededFrom: "dayPast" });
});

test("an open requirement ends the day after its last date", () => {
  const status = (value: "open" | "paused", offset: number) =>
    shownStatus({ status: value, purchase_deadline: pakistanDay(offset) });
  expect(status("open", 0)).toBe("open");
  expect(status("open", -1)).toBe("expired");
  expect(status("paused", -1)).toBe("paused");
});

const town = { code: "lahore", name_en: "", name_ur: "", name_roman: "" };
const stored: Requirement = {
  id: valid.id,
  quantity_required_kg: 10_000,
  quantity_committed_kg: 0,
  quantity_remaining_kg: 10_000,
  min_lot_kg: 800,
  display_unit: "maund",
  min_grade: "B",
  offered_price_per_kg: 53.25,
  delivery_mode: "delivered",
  max_distance_km: null,
  needed_from: pakistanDay(-5),
  purchase_deadline: pakistanDay(-1),
  notes: null,
  status: "closed",
  is_sample: true,
  updated_at: "",
  crop: { ...town, code: "potato" },
  town,
  buyer: { id: "", name: "" },
};

test("the form shows what was typed, and a copy gets days that can be used", () => {
  expect(toFormValues(stored)).toEqual({
    ...typed,
    neededFrom: pakistanDay(-5),
    deadline: pakistanDay(-1),
  });
  expect(toCopyValues(stored, pakistanDay())).toEqual({
    ...typed,
    neededFrom: pakistanDay(),
    deadline: "",
  });
});
