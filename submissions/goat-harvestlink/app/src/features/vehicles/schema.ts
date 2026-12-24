import { z } from "zod";
import { toKilograms } from "@/lib/units";
import { checkboxSchema, message, numberSchema, requiredText } from "@/lib/validation";

export const vehicleTypes = [
  "pickup",
  "mini_truck",
  "medium_truck",
  "large_truck",
  "trailer",
] as const;

/** One spelling, so that the same vehicle is not listed twice. */
const registrationSchema = requiredText
  .transform((text) => text.toUpperCase().replace(/\s+/g, " "))
  .refine((text) => text.length >= 3 && text.length <= 20, message("registration"));

export const vehicleFormSchema = z.object({
  registration: registrationSchema,
  type: z.enum(vehicleTypes, message("required")),
  capacity: numberSchema({ min: 0.001, max: 999, problem: "positive" }),
  townCode: requiredText,
  ratePerKm: numberSchema({ min: 0.01, max: 999_999, problem: "positive" }),
  baseCharge: numberSchema({ min: 0, max: 9_999_999, problem: "notNegative" }),
  isRefrigerated: checkboxSchema,
  isAvailable: checkboxSchema,
});

export const vehicleSchema = vehicleFormSchema
  .extend({ id: z.uuid() })
  .transform(({ capacity, ...rest }) => ({
    ...rest,
    capacityKg: toKilograms(capacity, "tonne"),
  }));
