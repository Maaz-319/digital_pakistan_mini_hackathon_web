import "server-only";
import type { Session } from "@/lib/auth/session";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type Settings = {
  phone: string | null;
  organization: Pick<Tables<"organizations">, "name" | "contact_phone"> & {
    location: Pick<
      Tables<"locations">,
      "code" | "name_en" | "name_ur" | "name_roman"
    > | null;
  };
};

export async function getSettings({ userId, organization }: Session): Promise<Settings> {
  const supabase = await createClient();
  const [profile, details] = await Promise.all([
    supabase.from("profiles").select("phone").eq("id", userId).single(),
    supabase
      .from("organizations")
      .select(
        "name, contact_phone, location:locations(code, name_en, name_ur, name_roman)",
      )
      .eq("id", organization.id)
      .single(),
  ]);
  if (profile.error) throw new Error(`Could not read settings (${profile.error.code})`);
  if (details.error) throw new Error(`Could not read settings (${details.error.code})`);
  return { phone: profile.data.phone, organization: details.data };
}
