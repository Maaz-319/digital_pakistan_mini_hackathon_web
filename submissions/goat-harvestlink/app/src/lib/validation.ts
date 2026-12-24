import { z } from "zod";
import { pakistanDay } from "./dates";
import type { ValidationKey } from "./errors";
import { normalizePhone } from "./phone";

/** Problems are message keys, never sentences. */
export const message = (key: ValidationKey) => ({ error: key });

export const requiredText = z
  .string(message("required"))
  .trim()
  .min(1, message("required"));

/** People, organizations, towns and crops. */
export const nameSchema = requiredText
  .min(2, message("nameLength"))
  .max(120, message("nameLength"));

const PHONE = /^\+?[0-9]{10,15}$/;

export const phoneSchema = requiredText
  .transform(normalizePhone)
  .pipe(z.string().regex(PHONE, message("phone")));

/** An empty field is stored as null. */
export const optionalPhoneSchema = z
  .string(message("required"))
  .trim()
  .transform(normalizePhone)
  .refine((value) => value === "" || PHONE.test(value), message("phone"))
  .transform((value) => value || null);

type NumberRule = { min: number; max: number; problem: ValidationKey };

/** A number typed in a text field. `problem` explains a value below `min` or above `max`. */
export function numberSchema({ min, max, problem }: NumberRule) {
  return requiredText
    .regex(/^-?\d+(\.\d+)?$/, message("number"))
    .transform(Number)
    .refine((value) => value >= min && value <= max, message(problem));
}

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

/** Like numberSchema, but the field may stay empty, which gives null. */
export function optionalNumberSchema(rule: NumberRule) {
  return z
    .preprocess(emptyToUndefined, numberSchema(rule).optional())
    .transform((value) => value ?? null);
}

/** Free text. An empty field is stored as null. */
export function optionalTextSchema(maximum: number) {
  return z
    .string(message("invalid"))
    .trim()
    .max(maximum, message("tooLong"))
    .transform((value) => value || null);
}

const DAYS_AROUND_TODAY = 366;

/** A calendar day within a year of today, which catches a mistyped year. */
export const daySchema = requiredText.pipe(
  z.iso
    .date(message("date"))
    .refine(
      (day) =>
        day >= pakistanDay(-DAYS_AROUND_TODAY) && day <= pakistanDay(DAYS_AROUND_TODAY),
      message("date"),
    ),
);

/** Best first. The database compares them in the same order. */
export const grades = ["A", "B", "C"] as const;

/** Largest and smallest quantity of a numeric(12,3) column. */
export const isStorableQuantity = (quantityKg: number): boolean =>
  quantityKg >= 0.001 && quantityKg < 1_000_000_000;

/** A crop or town code from the address. Anything else means no filter. */
export const codeFilterSchema = z
  .string()
  .regex(/^[a-z0-9_]+$/)
  .or(z.literal(""))
  .catch("");

/** An unchecked box is missing from the form data. */
export const checkboxSchema = z
  .literal("on")
  .optional()
  .transform((value) => value === "on");
