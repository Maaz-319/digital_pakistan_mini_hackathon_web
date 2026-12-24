import { z } from "zod";
import { pakistanDay } from "@/lib/dates";
import { toPricePerKg } from "@/lib/money";
import { quantityUnits, toKilograms } from "@/lib/units";
import {
  codeFilterSchema,
  daySchema,
  grades,
  isStorableQuantity,
  message,
  numberSchema,
  optionalNumberSchema,
  optionalTextSchema,
  requiredText,
} from "@/lib/validation";

export const requirementStatuses = ["open", "paused", "closed"] as const;
export const deliveryModes = ["delivered", "buyer_pickup"] as const;

/** Used when the buyer accepts any quantity, docs/DATABASE_SCHEMA.md. */
export const ANY_LOT_KG = 1;

const amount = { min: 0, max: 999_999_999, problem: "positive" } as const;
const fields = z.object({
  cropCode: requiredText,
  quantity: numberSchema(amount),
  unit: z.enum(quantityUnits),
  minLot: optionalNumberSchema({ ...amount, min: 0.001 }),
  minGrade: z.enum(grades, message("required")),
  price: numberSchema({ min: 0.01, max: 9_999_999, problem: "positive" }),
  townCode: requiredText,
  deliveryMode: z.enum(deliveryModes, message("required")),
  maxDistanceKm: optionalNumberSchema({ min: 0.1, max: 99_999, problem: "positive" }),
  neededFrom: daySchema,
  deadline: daySchema,
  notes: optionalTextSchema(1000),
});
type Fields = z.infer<typeof fields>;

function checkTogether(value: Fields, context: z.RefinementCtx): void {
  const { quantity, unit, minLot, neededFrom, deadline } = value;
  const report = (field: keyof Fields, key: Parameters<typeof message>[0]) =>
    context.addIssue({ code: "custom", path: [field], message: key });

  if (!isStorableQuantity(toKilograms(quantity, unit))) report("quantity", "positive");
  else if (minLot !== null && minLot > quantity) report("minLot", "minLotTooLarge");
  if (deadline < neededFrom) report("deadline", "deadlineBeforeStart");
  else if (deadline < pakistanDay()) report("deadline", "dayPast");
}

export function startsInPast({ neededFrom }: Pick<Fields, "neededFrom">): boolean {
  return neededFrom < pakistanDay();
}

export const requirementFormSchema = fields.superRefine(checkTogether);

/** A new requirement cannot start before today. An older one may keep its first day. */
export const newRequirementFormSchema = requirementFormSchema.refine(
  (value) => !startsInPast(value),
  { path: ["neededFrom"], ...message("dayPast") },
);

/** Kilograms and rupees per kilogram from here on, docs/CODING_STANDARDS.md section 8. */
export const requirementSchema = fields
  .extend({ id: z.uuid() })
  .superRefine(checkTogether)
  .transform(({ quantity, minLot, price, ...rest }) => {
    const quantityKg = toKilograms(quantity, rest.unit);
    return {
      ...rest,
      quantityKg,
      minLotKg:
        minLot === null
          ? Math.min(ANY_LOT_KG, quantityKg)
          : toKilograms(minLot, rest.unit),
      pricePerKg: toPricePerKg(price, rest.unit),
    };
  });

export const requirementStatusSchema = z.object({
  id: z.uuid(),
  status: z.enum(requirementStatuses),
});

/** "expired" is not stored. It is an open requirement whose last day has passed. */
export type ShownStatus = (typeof requirementStatuses)[number] | "expired";

export function shownStatus(requirement: {
  status: (typeof requirementStatuses)[number];
  purchase_deadline: string;
}): ShownStatus {
  const { status, purchase_deadline } = requirement;
  return status === "open" && purchase_deadline < pakistanDay() ? "expired" : status;
}

// Address of the lists. Anything unknown means "all".
export const requirementSorts = ["newest", "deadline", "price"] as const;
export const shownStatuses = ["open", "paused", "expired", "closed"] as const;
export const requirementFilterSchema = z.object({
  crop: codeFilterSchema,
  town: codeFilterSchema,
  status: z.enum(["", ...shownStatuses]).catch(""),
  sort: z.enum(requirementSorts).catch("newest"),
});
export type RequirementFilters = z.infer<typeof requirementFilterSchema>;
