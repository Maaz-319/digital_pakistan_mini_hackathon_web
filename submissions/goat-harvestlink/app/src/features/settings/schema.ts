import { z } from "zod";
import { routing } from "@/i18n/routing";
import {
  message,
  nameSchema,
  optionalPhoneSchema,
  phoneSchema,
  requiredText,
} from "@/lib/validation";

export const profileSchema = z.object({
  fullName: nameSchema,
  phone: optionalPhoneSchema,
  locale: z.enum(routing.locales, message("required")),
});

export const organizationSchema = z.object({
  organizationName: nameSchema,
  townCode: requiredText.max(60),
  phone: phoneSchema,
});
