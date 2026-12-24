import { z } from "zod";
import { routing } from "@/i18n/routing";
import {
  message,
  nameSchema,
  optionalNumberSchema,
  optionalPhoneSchema,
  optionalTextSchema,
  requiredText,
} from "@/lib/validation";

const farmer = {
  fullName: nameSchema,
  phone: optionalPhoneSchema,
  locale: z.enum(routing.locales, message("required")),
  notes: optionalTextSchema(1000),
};
const farm = {
  townCode: requiredText,
  village: optionalTextSchema(120),
  areaAcres: optionalNumberSchema({ min: 0.01, max: 999_999, problem: "positive" }),
};

// The forms have no ids. They are added when a form is sent.
export const farmerFormSchema = z.object(farmer);
export const farmFormSchema = z.object(farm);
/** A new farmer always comes with a first farm, so that a harvest can follow at once. */
export const newFarmerFormSchema = z.object({ ...farmer, ...farm });

export const farmerSchema = farmerFormSchema.extend({ id: z.uuid() });
export const farmSchema = farmFormSchema.extend({ id: z.uuid(), farmerId: z.uuid() });
export const newFarmerSchema = newFarmerFormSchema.extend({
  id: z.uuid(),
  farmId: z.uuid(),
});

export const archiveSchema = z.object({ id: z.uuid(), isArchived: z.boolean() });

// Address of the list.
export const farmerFilterSchema = z.object({
  q: z.string().trim().max(120).catch(""),
  view: z.enum(["active", "archived"]).catch("active"),
});
export type FarmerFilters = z.infer<typeof farmerFilterSchema>;
