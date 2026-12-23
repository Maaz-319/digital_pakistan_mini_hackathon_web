const environment = import.meta.env ?? {};

export const supabaseConfig = Object.freeze({
  url: environment.VITE_SUPABASE_URL ?? "",
  anonKey: environment.VITE_SUPABASE_ANON_KEY ?? "",
});
