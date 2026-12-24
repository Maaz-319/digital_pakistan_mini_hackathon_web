import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { AppLocale } from "@/i18n/routing";
import type { Tables } from "@/lib/supabase/database.types";
import { createPublicClient } from "@/lib/supabase/public";

const names = "code, name_en, name_ur, name_roman";

export type Named = Pick<
  Tables<"locations">,
  "code" | "name_en" | "name_ur" | "name_roman"
>;
export type ReferenceData = { towns: Named[]; crops: Named[] };

/** Active towns and crops. An administrator's edit calls updateTag("reference"). */
export async function getReferenceData(): Promise<ReferenceData> {
  "use cache";
  cacheLife("hours");
  cacheTag("reference");

  const supabase = createPublicClient();
  const [towns, crops] = await Promise.all([
    supabase.from("locations").select(names).eq("is_active", true).order("name_en"),
    supabase.from("crops").select(names).eq("is_active", true).order("name_en"),
  ]);
  const error = towns.error ?? crops.error;
  if (error) throw new Error(`Could not read reference data (${error.code})`);
  return { towns: towns.data ?? [], crops: crops.data ?? [] };
}

export type Choice = { value: string; label: string; keywords: string[] };

/** For a list to choose from. All three names find an entry. */
export function toChoices(items: Named[], locale: AppLocale): Choice[] {
  return items.map((item) => ({
    value: item.code,
    label: localizeName(item, locale),
    keywords: [item.name_en, item.name_ur, item.name_roman],
  }));
}

/** An entry that was switched off stays available for a record that already uses it. */
export function withCurrent(items: Named[], current: Named | undefined): Named[] {
  if (!current || items.some(({ code }) => code === current.code)) return items;
  return [current, ...items];
}

export function localizeName(item: Named, locale: AppLocale): string {
  switch (locale) {
    case "en":
      return item.name_en;
    case "ur":
      return item.name_ur;
    case "ur-Latn":
      return item.name_roman;
  }
}
