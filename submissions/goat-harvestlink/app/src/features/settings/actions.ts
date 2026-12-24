"use server";

import { refresh } from "next/cache";
import type { AppLocale } from "@/i18n/routing";
import { requireUser } from "@/lib/auth/session";
import { databaseError, fail, validationError, type ActionResult } from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { organizationSchema, profileSchema } from "./schema";

const FOREIGN_KEY_VIOLATION = "23503";

/** Allowed for every member, also while waiting for approval. */
export async function updateProfile(
  input: unknown,
): Promise<ActionResult<{ locale: AppLocale }>> {
  const user = await requireUser();
  if (!user.ok) return user;
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { fullName, phone, locale } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, phone, preferred_locale: locale })
    .eq("id", user.session.userId)
    .select("id");
  if (error) return databaseError(error);
  if (data.length === 0) return fail("NOT_FOUND");
  refresh();
  return { ok: true, data: { locale } };
}

/** Name, town and phone. The status can only change through an administrator. */
export async function updateOrganization(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user.ok) return user;
  const parsed = organizationSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("organizations")
    .update({
      name: parsed.data.organizationName,
      location_code: parsed.data.townCode,
      contact_phone: parsed.data.phone,
    })
    .eq("id", user.session.organization.id)
    .select("id");
  if (error?.code === FOREIGN_KEY_VIOLATION) {
    return { ok: false, code: "VALIDATION", fieldErrors: { townCode: "invalid" } };
  }
  if (error) return databaseError(error);
  if (data.length === 0) return fail("NOT_FOUND");
  refresh();
  return { ok: true, data: undefined };
}
