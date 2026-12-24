import { z } from "zod";
import { routing } from "@/i18n/routing";
import type { ValidationKey } from "@/lib/errors";
import { message, nameSchema, phoneSchema } from "@/lib/validation";

/** The four roles a person can choose. Administrators are created by the project owner. */
export const publicRoles = [
  "agent",
  "buyer",
  "storage_provider",
  "transport_provider",
] as const;
export type PublicRole = (typeof publicRoles)[number];

const email = z
  .string(message("required"))
  .trim()
  .toLowerCase()
  .min(1, message("required"))
  .pipe(z.email(message("email")));

const newPassword = z
  .string(message("required"))
  .min(1, message("required"))
  .min(10, message("passwordLength"))
  // Supabase stores a bcrypt hash, which ignores everything after 72 bytes.
  .refine((value) => new TextEncoder().encode(value).length <= 72, {
    error: "passwordTooLong" satisfies ValidationKey,
  });

export const localeSchema = z.enum(routing.locales);

export const signUpSchema = z.object({
  role: z.enum(publicRoles, message("required")),
  fullName: nameSchema,
  organizationName: nameSchema,
  townCode: z.string(message("required")).min(1, message("required")).max(60),
  phone: phoneSchema,
  email,
  password: newPassword,
  locale: localeSchema,
});

export const signInSchema = z.object({
  email,
  password: z.string(message("required")).min(1, message("required")),
});

export const passwordResetSchema = z.object({ email, locale: localeSchema });

export const updatePasswordSchema = z.object({ password: newPassword });
