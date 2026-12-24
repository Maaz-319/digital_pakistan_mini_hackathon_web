import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { getLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import { fail, type Failure } from "@/lib/errors";
import type { Database } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

type Enums = Database["public"]["Enums"];

export type Session = {
  userId: string;
  fullName: string;
  role: Enums["user_role"];
  locale: Enums["app_locale"];
  organization: {
    id: string;
    name: string;
    status: Enums["org_status"];
    isSample: boolean;
  };
};

/**
 * The verified user with role and organization from the database. user_metadata is never
 * used, because users can edit it themselves.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  // No answer from Supabase does not mean signed out. The error page offers another try.
  if (isAuthRetryableFetchError(authError)) throw authError;
  if (!auth) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select(
      "id, full_name, role, preferred_locale, organization:organizations!inner(id, name, status, is_sample)",
    )
    .eq("id", auth.claims.sub)
    .maybeSingle();
  if (error) throw new Error(`Could not read the profile (${error.code})`);
  if (!profile) return null;

  return {
    userId: profile.id,
    fullName: profile.full_name,
    role: profile.role,
    locale: profile.preferred_locale,
    organization: {
      id: profile.organization.id,
      name: profile.organization.name,
      status: profile.organization.status,
      isSample: profile.organization.is_sample,
    },
  };
});

type Allowed = { ok: true; session: Session };

/** For actions every member may use, also while waiting for approval. */
export async function requireUser(): Promise<Allowed | Failure> {
  const session = await getSession();
  return session ? { ok: true, session } : fail("UNAUTHENTICATED");
}

/** First line of an action that belongs to a role. The database checks it again. */
export async function requireRole(
  ...roles: [Session["role"], ...Session["role"][]]
): Promise<Allowed | Failure> {
  const user = await requireUser();
  if (!user.ok) return user;
  const { role, organization } = user.session;
  const isAllowed = roles.includes(role) && organization.status === "approved";
  return isAllowed ? user : fail("FORBIDDEN");
}

/** For pages: sends signed-out visitors to sign-in. */
export async function requirePageSession(): Promise<Session> {
  const session = await getSession();
  return session ?? redirect({ href: "/sign-in", locale: await getLocale() });
}

/** For lists and records. Also while waiting or suspended, because reading stays allowed. */
export async function requirePageMember(
  ...roles: [Session["role"], ...Session["role"][]]
): Promise<Session> {
  const session = await requirePageSession();
  if (!roles.includes(session.role)) notFound();
  return session;
}

/** For pages that need an approved role. Everyone else sees "Page not found". */
export async function requirePageRole(role: Session["role"]): Promise<Session> {
  const session = await requirePageMember(role);
  if (session.organization.status !== "approved") notFound();
  return session;
}
