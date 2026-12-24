import { z } from "zod";
import { pakistanDay } from "@/lib/dates";
import { quantityUnits, toKilograms } from "@/lib/units";
import {
  daySchema,
  isStorableQuantity,
  message,
  numberSchema,
  optionalTextSchema,
  requiredText,
} from "@/lib/validation";

const MAX_NOTE = 500;
const shipmentFields = z.object({
  quantity: numberSchema({ min: 0, max: 999_999_999, problem: "positive" }),
  unit: z.enum(quantityUnits),
  pickupDate: daySchema.refine((day) => day >= pakistanDay(), message("dayPast")),
});
const isStorable = ({ quantity, unit }: z.infer<typeof shipmentFields>) =>
  isStorableQuantity(toKilograms(quantity, unit));
const quantityProblem = { path: ["quantity"], ...message("positive") };

export const shipmentFormSchema = shipmentFields.refine(isStorable, quantityProblem);

export const shipmentSchema = shipmentFields
  .extend({
    id: z.uuid(),
    leg: z.enum(["farm_to_buyer", "farm_to_storage", "storage_to_buyer"]),
    matchId: z.uuid().nullable(),
    allocationId: z.uuid().nullable(),
  })
  .refine(isStorable, quantityProblem)
  .transform(({ quantity, unit, ...rest }) => ({
    ...rest,
    quantityKg: toKilograms(quantity, unit),
  }));

export const assignSchema = z.object({ id: z.uuid(), vehicleId: z.uuid() });

/** Why a vehicle leaves a load. The other side reads it. */
export const reasonFormSchema = z.object({
  reason: requiredText.max(MAX_NOTE, message("tooLong")),
});
export const unassignSchema = reasonFormSchema.extend({ id: z.uuid() });

export const cancelFormSchema = z.object({ reason: optionalTextSchema(MAX_NOTE) });
export const cancelSchema = cancelFormSchema.extend({ id: z.uuid() });

/** Nothing delivered is possible, for example after a breakdown on the road. */
const deliveryFields = z.object({
  quantity: numberSchema({ min: 0, max: 999_999_999, problem: "notNegative" }),
  unit: z.enum(quantityUnits),
  note: optionalTextSchema(MAX_NOTE),
});
/** The form knows what was loaded. The database compares it again. */
export const deliveryFormSchema = (loadedKg: number) =>
  deliveryFields.refine(({ quantity, unit }) => toKilograms(quantity, unit) <= loadedKg, {
    path: ["quantity"],
    ...message("moreThanLoaded"),
  });
export const deliverySchema = deliveryFields
  .extend({ id: z.uuid() })
  .transform(({ quantity, unit, ...rest }) => ({
    ...rest,
    deliveredKg: toKilograms(quantity, unit),
  }));

export const shipmentIdSchema = z.object({ id: z.uuid() });

export const shipmentViews = [
  "all",
  "planned",
  "in_transit",
  "delivered",
  "cancelled",
] as const;
export type ShipmentView = (typeof shipmentViews)[number];
export const shipmentViewSchema = z.enum(shipmentViews).catch("all");

/** ?for=sale:<id> or ?for=booking:<id> on the planning page. */
export const sourceSchema = z
  .templateLiteral([z.enum(["sale", "booking"]), ":", z.uuid()])
  .transform((value) => {
    const id = value.slice(value.indexOf(":") + 1);
    return value.startsWith("sale:") ? { matchId: id } : { allocationId: id };
  });
