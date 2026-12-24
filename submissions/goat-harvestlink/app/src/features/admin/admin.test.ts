import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { validationError } from "@/lib/errors";
import { auditActions, auditEntities } from "./audit";
import { assumptionsSchema, codeFromName, cropSchema, townSchema } from "./schema";

const town = {
  code: "",
  nameEn: "Nankana Sahib",
  nameUr: "ننکانہ صاحب",
  nameRoman: "Nankana Sahib",
  province: "Punjab",
  latitude: "31.4492",
  longitude: "73.7125",
  isActive: "on",
};

test.each([
  ["Nankana Sahib", "nankana_sahib"],
  ["  D.G. Khan ", "d_g_khan"],
  ["Café 2", "cafe_2"],
  ["اوکاڑہ", ""],
])("the code of %j is %j", (name, code) => {
  expect(codeFromName(name)).toBe(code);
});

test("a new town has no code yet, and an edited one keeps it", () => {
  expect(townSchema.parse(town)).toMatchObject({
    code: undefined,
    latitude: 31.4492,
    isActive: true,
  });
  expect(townSchema.parse({ ...town, code: "okara" }).code).toBe("okara");
  expect(townSchema.safeParse({ ...town, code: "a'; drop" }).success).toBe(false);
});

test("explains the fields that are wrong", () => {
  const { error } = townSchema.safeParse({
    ...town,
    nameEn: "اوکاڑہ",
    latitude: "50",
    longitude: "x",
  });
  expect(validationError(error!).fieldErrors).toEqual({
    nameEn: "latinName",
    latitude: "latitude",
    longitude: "number",
  });
});

test("a crop keeps for a whole number of days", () => {
  const crop = { ...town, transitLoss: "1", storageLoss: "0", preferredStorage: "cold" };
  expect(cropSchema.safeParse({ ...crop, maxDaysUnstored: "7" }).success).toBe(true);
  const { error } = cropSchema.safeParse({ ...crop, maxDaysUnstored: "7.5" });
  expect(validationError(error!).fieldErrors).toEqual({ maxDaysUnstored: "wholeNumber" });
});

test("cost assumptions stay inside the limits of the database", () => {
  const values = {
    roadFactor: "1.3",
    minHaulKm: "10",
    averageSpeedKmh: "35",
    fallbackRatePerTonneKm: "25",
    handlingCostPerKg: "0.75",
    commissionPct: "2.5",
    maxLossPct: "60",
  };
  expect(assumptionsSchema.safeParse(values).success).toBe(true);
  const { error } = assumptionsSchema.safeParse({
    ...values,
    roadFactor: "0.9",
    minHaulKm: "0",
    handlingCostPerKg: "-1",
    maxLossPct: "101",
  });
  expect(validationError(error!).fieldErrors).toEqual({
    roadFactor: "atLeastOne",
    minHaulKm: "positive",
    handlingCostPerKg: "notNegative",
    maxLossPct: "percent",
  });
});

test("the activity log has a text for everything the database records", () => {
  const folder = "supabase/migrations";
  const sql = readdirSync(folder)
    .map((file) => readFileSync(`${folder}/${file}`, "utf8"))
    .join("\n");
  const calls = [...sql.matchAll(/private\.audit\('([\w.]+)'( \|\| \w+)?, '(\w+)'/g)];
  expect(calls.length).toBeGreaterThan(8);
  for (const [, action = "", isPrefix, entity = ""] of calls) {
    const isKnown = auditActions.some((known) =>
      isPrefix ? known.startsWith(action) : known === action,
    );
    expect(isKnown, action).toBe(true);
    expect(auditEntities).toContain(entity);
  }
});
