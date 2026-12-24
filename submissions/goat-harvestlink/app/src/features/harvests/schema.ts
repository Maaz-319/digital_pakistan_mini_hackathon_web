import { z } from "zod";
import {
  codeFilterSchema,
  daySchema,
  grades,
  isStorableQuantity,
  message,
  numberSchema,
  optionalNumberSchema,
  optionalTextSchema,
} from "@/lib/validation";
import { toPricePerKg } from "@/lib/money";
import { quantityUnits, toKilograms } from "@/lib/units";

export const lotStatuses = ["available", "draft", "withdrawn"] as const;

/** A published harvest of which nothing is left is sold out, not available. */
export function shownLotStatus(lot: {
  status: (typeof lotStatuses)[number];
  quantity_available_kg: number | null;
}): (typeof lotStatuses)[number] | "sold" {
  const isSoldOut = lot.status === "available" && (lot.quantity_available_kg ?? 0) <= 0;
  return isSoldOut ? "sold" : lot.status;
}

const LARGEST_HARVEST_KG = 1_000_000;
const quantityRule = { min: 0, max: 999_999_999, problem: "positive" } as const;
const priceRule = { min: 0.01, max: 9_999_999, problem: "positive" } as const;

const fields = z.object({
  farmId: z.uuid(message("required")),
  cropCode: z.string(message("required")).min(1, message("required")),
  quantity: numberSchema(quantityRule),
  unit: z.enum(quantityUnits),
  grade: z.enum(grades, message("required")),
  harvestDate: daySchema,
  minPrice: optionalNumberSchema(priceRule),
  notes: optionalTextSchema(1000),
  status: z.enum(lotStatuses),
});

function hasQuantity({
  quantity,
  unit,
}: Pick<z.infer<typeof fields>, "quantity" | "unit">) {
  const quantityKg = toKilograms(quantity, unit);
  return isStorableQuantity(quantityKg) && quantityKg <= LARGEST_HARVEST_KG;
}
const quantityProblem = { path: ["quantity"], ...message("positive") };

/** Without the id, which is added when the form is sent. */
export const harvestFormSchema = fields.refine(hasQuantity, quantityProblem);

/** Kilograms and rupees per kilogram from here on, docs/CODING_STANDARDS.md section 8. */
export const harvestSchema = fields
  .extend({ id: z.uuid() })
  .refine(hasQuantity, quantityProblem)
  .transform(({ quantity, minPrice, ...rest }) => ({
    ...rest,
    quantityKg: toKilograms(quantity, rest.unit),
    minPricePerKg: minPrice === null ? null : toPricePerKg(minPrice, rest.unit),
  }));

export const harvestStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(["available", "withdrawn"]),
});

// Address of the list. Anything unknown means "all".
export const harvestSorts = ["newest", "harvestDate", "quantity"] as const;
export const harvestFilterSchema = z.object({
  crop: codeFilterSchema,
  status: z.enum(["", ...lotStatuses]).catch(""),
  farmer: z.uuid().or(z.literal("")).catch(""),
  sort: z.enum(harvestSorts).catch("newest"),
});
export type HarvestFilters = z.infer<typeof harvestFilterSchema>;
