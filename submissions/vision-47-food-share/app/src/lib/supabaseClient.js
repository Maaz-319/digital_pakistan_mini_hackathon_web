import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "../config/supabase.js";

let client;

export const supabaseAuthOptions = Object.freeze({
  autoRefreshToken: true,
  detectSessionInUrl: true,
  persistSession: true,
});

export const supabaseSignupAuthOptions = Object.freeze({
  autoRefreshToken: false,
  detectSessionInUrl: false,
  persistSession: false,
});

function createConfiguredClient(authOptions) {
  if (!supabaseConfig.url || !supabaseConfig.anonKey) {
    throw new Error(
      "Authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your local .env file.",
    );
  }

  return createClient(supabaseConfig.url, supabaseConfig.anonKey, {
    auth: authOptions,
  });
}

export function getSupabaseClient() {
  if (!client) {
    client = createConfiguredClient(supabaseAuthOptions);
  }

  return client;
}

export function createSupabaseSignupClient() {
  return createConfiguredClient(supabaseSignupAuthOptions);
}
