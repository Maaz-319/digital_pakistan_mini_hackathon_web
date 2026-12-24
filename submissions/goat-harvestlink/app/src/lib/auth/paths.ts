import { routing } from "@/i18n/routing";

/** First part of each address in the (app) folder, docs/SYSTEM_ARCHITECTURE.md section 4. */
const signedInAreas = new Set([
  "dashboard",
  "farmers",
  "harvests",
  "requirements",
  "matches",
  "storage",
  "vehicles",
  "shipments",
  "network",
  "settings",
  "admin",
]);

/** "/ur/harvests/1" becomes { locale: "ur", path: "/harvests/1" }. */
export function splitLocale(pathname: string): { locale: string | null; path: string } {
  const [, first = "", ...rest] = pathname.split("/");
  const locale = routing.locales.find((candidate) => candidate === first) ?? null;
  return { locale, path: locale ? `/${rest.join("/")}` : pathname };
}

export function isSignedInPath(path: string): boolean {
  return signedInAreas.has(path.split("/")[1] ?? "");
}

/**
 * Returns the path of an address on our own site, or null for anything else, so that a
 * crafted link cannot send someone to another site after signing in.
 */
export function toLocalPath(
  value: string | null | undefined,
  siteUrl: string,
): string | null {
  if (!value || !URL.canParse(value, siteUrl)) return null;
  if (!value.startsWith("/") && !value.startsWith(`${siteUrl}/`)) return null;
  const { origin, pathname, search } = new URL(value, siteUrl);
  if (origin !== new URL(siteUrl).origin || pathname.startsWith("//")) return null;
  return pathname + search;
}
