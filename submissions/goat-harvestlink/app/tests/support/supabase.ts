import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export type Client = SupabaseClient<Database>;
type Table = keyof Database["public"]["Tables"];

process.loadEnvFile(".env.local");

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is missing in .env.local (MANUAL_SETUP_GUIDE M4)`);
  return value;
}

export const supabaseUrl = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
export const publishableKey = requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const noSession = { persistSession: false, autoRefreshToken: false };

/** Signed out, or acting as the user who owns the access token. RLS always applies. */
export function createUserClient(accessToken?: string): Client {
  return createClient<Database>(
    supabaseUrl,
    publishableKey,
    accessToken ? { accessToken: async () => accessToken } : { auth: noSession },
  );
}

/** Uses the secret key. Only for preparing, checking and removing test records. */
export function createAdminClient(): Client {
  const site = requireEnv("NEXT_PUBLIC_SITE_URL");
  if (new URL(site).hostname !== "localhost") {
    throw new Error("These tests write data. Run them on the development project only.");
  }
  return createClient<Database>(supabaseUrl, requireEnv("SUPABASE_SECRET_KEY"), {
    auth: noSession,
  });
}

type TestUser = { userId: string; organizationId: string };

/** Removes the given users, their organizations and every record that belongs to them. */
export async function deleteTestUsers(admin: Client, users: TestUser[]): Promise<void> {
  if (users.length === 0) return;
  const organizations = users.map((user) => user.organizationId);
  const userIds = users.map((user) => user.userId);
  // Children first, because foreign keys refuse to leave orphans.
  const steps: [Table, string, string[]][] = [
    ["shipments", "agent_org_id", organizations],
    ["storage_allocations", "agent_org_id", organizations],
    ["matches", "agent_org_id", organizations],
    ["harvest_lots", "organization_id", organizations],
    ["buyer_requirements", "organization_id", organizations],
    ["storage_facilities", "organization_id", organizations],
    ["vehicles", "organization_id", organizations],
    ["farms", "organization_id", organizations],
    ["farmers", "organization_id", organizations],
    ["audit_logs", "actor_id", userIds],
  ];
  for (const [table, column, ids] of steps) {
    const { error } = await (admin as unknown as SupabaseClient)
      .from(table)
      .delete()
      .in(column, ids);
    if (error) throw new Error(`Cleaning ${table} failed: ${error.message}`);
  }
  await Promise.all(
    userIds.map(async (id) => {
      const { error } = await admin.auth.admin.deleteUser(id);
      if (error) throw new Error(`Removing a test user failed: ${error.message}`);
    }),
  );
  const { error } = await admin.from("organizations").delete().in("id", organizations);
  if (error) throw new Error(`Cleaning organizations failed: ${error.message}`);
}
