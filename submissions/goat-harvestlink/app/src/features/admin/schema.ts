import { z } from "zod";
import {
  checkboxSchema,
  message,
  nameSchema,
  numberSchema,
  requiredText,
} from "@/lib/validation";

export const storageTypes = ["ambient", "ventilated", "cold"] as const;

export const organizationStatusSchema = z.object({
  organizationId: z.uuid(),
  status: z.enum(["approved", "suspended"]),
});

const names = { nameEn: nameSchema, nameUr: nameSchema, nameRoman: nameSchema };

/** Empty for a new record. The code never changes afterwards, because others refer to it. */
const code = z
  .string()
  .regex(/^[a-z0-9_]+$/)
  .or(z.literal("").transform(() => undefined))
  .optional();

/** "Nankana Sahib" becomes "nankana_sahib". */
export function codeFromName(nameEn: string): string {
  return nameEn
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

const latinName = nameSchema.refine(
  (value) => codeFromName(value) !== "",
  message("latinName"),
);

const percent = numberSchema({ min: 0, max: 100, problem: "percent" });

// The limits below repeat the check constraints in docs/DATABASE_SCHEMA.md.
export const townSchema = z.object({
  code,
  ...names,
  nameEn: latinName,
  province: nameSchema,
  latitude: numberSchema({ min: 23, max: 38, problem: "latitude" }),
  longitude: numberSchema({ min: 60, max: 78, problem: "longitude" }),
  isActive: checkboxSchema,
});

export const cropSchema = z.object({
  code,
  ...names,
  nameEn: latinName,
  transitLoss: percent,
  storageLoss: percent,
  maxDaysUnstored: requiredText
    .regex(/^\d{1,3}$/, message("wholeNumber"))
    .transform(Number),
  preferredStorage: z.enum(storageTypes, message("required")),
  isActive: checkboxSchema,
});

export const assumptionsSchema = z.object({
  roadFactor: numberSchema({ min: 1, max: 99, problem: "atLeastOne" }),
  minHaulKm: numberSchema({ min: 0.1, max: 99_999, problem: "positive" }),
  averageSpeedKmh: numberSchema({ min: 0.1, max: 9_999, problem: "positive" }),
  fallbackRatePerTonneKm: numberSchema({ min: 0.01, max: 999_999, problem: "positive" }),
  handlingCostPerKg: numberSchema({ min: 0, max: 99_999, problem: "notNegative" }),
  commissionPct: percent,
  maxLossPct: percent,
});

// Address of the pages. Anything unknown falls back to the first view.
export const organizationFilterSchema = z
  .enum(["pending", "approved", "suspended"])
  .catch("pending");
export const referenceSections = ["towns", "crops", "assumptions"] as const;
export const referenceSectionSchema = z.enum(referenceSections).catch("towns");
