import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "../config/supabase.js";

let client;

export function getSupabaseClient() {
  if (!supabaseConfig.url || !supabaseConfig.anonKey) {
    throw new Error(
      "Authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your local .env file.",
    );
  }

  if (!client) {
    client = createClient(supabaseConfig.url, supabaseConfig.anonKey);
  }

  return client;
}
