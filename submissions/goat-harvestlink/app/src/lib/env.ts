/**
 * The only place that reads environment variables for the application.
 * Everything returned here may reach the browser, so secrets are refused.
 * Error messages name the variable and never contain its value.
 */
export type PublicEnv = {
  siteUrl: string;
  supabaseUrl: string;
  supabasePublishableKey: string;
};

type EnvSource = Record<string, string | undefined>;

function requireValue(source: EnvSource, name: string): string {
  const value = source[name]?.trim();
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

function requireHttpUrl(source: EnvSource, name: string): string {
  const value = requireValue(source, name);
  if (!URL.canParse(value) || !/^https?:$/.test(new URL(value).protocol)) {
    throw new Error(`${name} must be a full http or https address.`);
  }
  return value.replace(/\/+$/, "");
}

/** Next.js copies every NEXT_PUBLIC_ value into the browser code. */
export function assertNoPublicSecrets(source: EnvSource): void {
  for (const [name, value] of Object.entries(source)) {
    if (name.startsWith("NEXT_PUBLIC_") && value?.includes("sb_secret_")) {
      throw new Error(
        `${name} contains a secret key, but its value is public. Replace that key.`,
      );
    }
  }
}

export function parsePublicEnv(source: EnvSource): PublicEnv {
  assertNoPublicSecrets(source);

  const keyName = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";
  const supabasePublishableKey = requireValue(source, keyName);
  if (!supabasePublishableKey.startsWith("sb_publishable_")) {
    throw new Error(`${keyName} must be a publishable key (sb_publishable_…).`);
  }

  return {
    siteUrl: requireHttpUrl(source, "NEXT_PUBLIC_SITE_URL"),
    supabaseUrl: requireHttpUrl(source, "NEXT_PUBLIC_SUPABASE_URL"),
    supabasePublishableKey,
  };
}

/** The names are written out because Next.js only replaces literal references. */
export function getPublicEnv(): PublicEnv {
  return parsePublicEnv({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
