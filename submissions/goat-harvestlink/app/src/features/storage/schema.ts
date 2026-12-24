import { z } from "zod";
import { pakistanDay } from "@/lib/dates";
import { toPricePerKg } from "@/lib/money";
import { quantityUnits, toKilograms } from "@/lib/units";
import {
  checkboxSchema,
  daySchema,
  isStorableQuantity,
  message,
  nameSchema,
  numberSchema,
  optionalPhoneSchema,
  requiredText,
} from "@/lib/validation";

export const storageTypes = ["ambient", "ventilated", "cold"] as const;

const MAX_TONNES = 1_000_000;
const facilityFields = z.object({
  name: nameSchema,
  townCode: requiredText,
  storageType: z.enum(storageTypes, message("required")),
  /** Crop codes with commas between them, because a form sends one value per name. */
  crops: z
    .string(message("chooseCrops"))
    .transform((codes) => [...new Set(codes.split(",").filter(Boolean))])
    .refine((codes) => codes.length > 0, message("chooseCrops")),
  total: numberSchema({ min: 0.001, max: MAX_TONNES, problem: "positive" }),
  external: numberSchema({ min: 0, max: MAX_TONNES, problem: "notNegative" }),
  charge: numberSchema({ min: 0, max: 999_999, problem: "notNegative" }),
  phone: optionalPhoneSchema,
  isActive: checkboxSchema,
});

export const facilityFormSchema = facilityFields.refine(
  ({ total, external }) => external <= total,
  { path: ["external"], ...message("externalTooLarge") },
);

/** Kilograms and rupees per kilogram from here on. */
export const facilitySchema = facilityFields
  .extend({ id: z.uuid() })
  .refine(({ total, external }) => external <= total, {
    path: ["external"],
    ...message("externalTooLarge"),
  })
  .transform(({ total, external, charge, ...rest }) => ({
    ...rest,
    totalKg: toKilograms(total, "tonne"),
    externalKg: toKilograms(external, "tonne"),
    ratePerKgDay: toPricePerKg(charge, "maund"),
  }));

const planFields = z.object({
  quantity: numberSchema({ min: 0, max: 999_999_999, problem: "positive" }),
  unit: z.enum(quantityUnits),
  from: daySchema,
  until: daySchema,
});

function checkPlan(plan: z.infer<typeof planFields>, context: z.RefinementCtx): void {
  const report = (field: keyof typeof plan, key: Parameters<typeof message>[0]) =>
    context.addIssue({ code: "custom", path: [field], message: key });
  if (!isStorableQuantity(toKilograms(plan.quantity, plan.unit))) {
    report("quantity", "positive");
  }
  if (plan.from < pakistanDay()) report("from", "dayPast");
  if (plan.until <= plan.from) report("until", "dayAfterStart");
}

/** How much to store and for how long. Used by the form and read back from the address. */
export const planSchema = planFields.superRefine(checkPlan);

export const storageRequestSchema = planFields
  .extend({
    id: z.uuid(),
    facilityId: z.uuid(),
    lotId: z.uuid(),
    matchId: z.uuid().nullable(),
  })
  .superRefine(checkPlan)
  .transform(({ quantity, unit, ...rest }) => ({
    ...rest,
    quantityKg: toKilograms(quantity, unit),
  }));

/** "sale:<id>" or "harvest:<id>" in the address. Null for anything else. */
export const targetSchema = z
  .string()
  .regex(/^(sale|harvest):/)
  .transform((text) => {
    const [kind, id] = text.split(":");
    return { kind: kind === "sale" ? ("sale" as const) : ("harvest" as const), id };
  })
  .pipe(z.object({ kind: z.enum(["sale", "harvest"]), id: z.uuid() }))
  .nullable()
  .catch(null);
export type Target = NonNullable<z.infer<typeof targetSchema>>;

export const bookingIdSchema = z.object({ id: z.uuid() });
export const storageAnswerSchema = z.object({
  id: z.uuid(),
  decision: z.enum(["accepted", "declined"]),
});

export const bookingViews = ["all", "requested", "approved", "ended"] as const;
export type BookingView = (typeof bookingViews)[number];
export const bookingViewSchema = z.enum(bookingViews).catch("all");
