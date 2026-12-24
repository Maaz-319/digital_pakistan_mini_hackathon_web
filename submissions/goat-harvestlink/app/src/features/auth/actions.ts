"use server";

import type { AuthError } from "@supabase/supabase-js";
import { redirect } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { requireUser } from "@/lib/auth/session";
import { getPublicEnv } from "@/lib/env";
import {
  databaseError,
  fail,
  unexpectedError,
  validationError,
  type ActionResult,
  type Failure,
} from "@/lib/errors";
import { createClient } from "@/lib/supabase/server";
import { isPasswordRecoveryAvailable } from "./recovery";
import {
  localeSchema,
  passwordResetSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
} from "./schema";

/** Answers that are the same for every authentication request. */
function commonAuthFailure(error: AuthError): Failure | null {
  if (error.status === 429) return fail("RATE_LIMITED");
  if (error.code === "weak_password") return fail("WEAK_PASSWORD");
  // No answer from the authentication server.
  if (!error.status) return unexpectedError("auth", error.name);
  return null;
}

export async function signUp(
  input: unknown,
): Promise<ActionResult<{ isSignedIn: boolean }>> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { email, password, role, fullName, organizationName, townCode, phone, locale } =
    parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${getPublicEnv().siteUrl}/${locale}/dashboard`,
      // Read once by private.handle_new_user, which refuses any other role.
      data: {
        role,
        full_name: fullName,
        organization_name: organizationName,
        location_code: townCode,
        phone,
        locale,
      },
    },
  });
  // The same answer whether or not the address is registered.
  if (error) return commonAuthFailure(error) ?? fail("SIGN_UP_FAILED");
  return { ok: true, data: { isSignedIn: data.session !== null } };
}

export async function signIn(
  input: unknown,
): Promise<ActionResult<{ locale: AppLocale }>> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") return fail("EMAIL_NOT_CONFIRMED");
    return commonAuthFailure(error) ?? fail("INVALID_CREDENTIALS");
  }

  const profile = await supabase
    .from("profiles")
    .select("preferred_locale")
    .eq("id", data.user.id)
    .maybeSingle();
  if (profile.error) return databaseError(profile.error);
  const locale = profile.data?.preferred_locale ?? routing.defaultLocale;
  return { ok: true, data: { locale } };
}

/** Signs out on this device only. */
export async function signOut(locale: AppLocale): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect({
    href: "/",
    locale: localeSchema.catch(routing.defaultLocale).parse(locale),
  });
}

export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  if (!isPasswordRecoveryAvailable) return fail("FORBIDDEN");
  const parsed = passwordResetSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getPublicEnv().siteUrl}/${parsed.data.locale}/update-password`,
  });
  if (error) return commonAuthFailure(error) ?? unexpectedError("auth", error.code);
  return { ok: true, data: undefined };
}

export async function updatePassword(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user.ok) return user;
  const parsed = updatePasswordSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser(parsed.data);
  if (error) {
    // Supabase refuses the current password as the new one.
    if (error.code === "same_password") return fail("WEAK_PASSWORD");
    return commonAuthFailure(error) ?? unexpectedError("auth", error.code);
  }
  return { ok: true, data: undefined };
}

/** Remembers the language for the next sign-in. */
export async function setLocale(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  if (!user.ok) return user;
  const parsed = localeSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ preferred_locale: parsed.data })
    .eq("id", user.session.userId);
  return error ? databaseError(error) : { ok: true, data: undefined };
}
