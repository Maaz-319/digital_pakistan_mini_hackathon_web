import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";
import { getPublicEnv } from "@/lib/env";
import type { Database } from "./database.types";

/** Works as the signed-in user, so RLS always applies. One client per request. */
export const createClient = cache(async (): Promise<SupabaseClient<Database>> => {
  const { supabaseUrl, supabasePublishableKey } = getPublicEnv();
  const cookieStore = await cookies();
  // The client reads the clock at once, which is not allowed while a shell is prerendered.
  await io();

  return createServerClient<Database>(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components may not set cookies. proxy.ts has already refreshed them.
        }
      },
    },
  });
});
