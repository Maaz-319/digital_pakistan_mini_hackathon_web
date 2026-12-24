import { describe, expect, it } from "vitest";
import { assertNoPublicSecrets, parsePublicEnv } from "@/lib/env";

const valid = {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000/",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
};

describe("parsePublicEnv", () => {
  it("returns only the public values", () => {
    const env = parsePublicEnv({ ...valid, SUPABASE_SECRET_KEY: "sb_secret_test" });

    expect(env).toEqual({
      siteUrl: "http://localhost:3000",
      supabaseUrl: "https://example.supabase.co",
      supabasePublishableKey: "sb_publishable_test",
    });
  });

  it.each(Object.keys(valid))("refuses an empty %s", (name) => {
    expect(() => parsePublicEnv({ ...valid, [name]: " " })).toThrow(name);
  });

  it("refuses an address that is not http or https", () => {
    expect(() =>
      parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "javascript:alert(1)" }),
    ).toThrow("NEXT_PUBLIC_SUPABASE_URL");
  });

  it("refuses a legacy key in place of the publishable key", () => {
    expect(() =>
      parsePublicEnv({ ...valid, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "eyJtest" }),
    ).toThrow("sb_publishable_");
  });
});

describe("assertNoPublicSecrets", () => {
  it("refuses a secret key under any public name without repeating it", () => {
    const check = () => assertNoPublicSecrets({ NEXT_PUBLIC_OTHER: "sb_secret_test" });

    expect(check).toThrow("NEXT_PUBLIC_OTHER");
    expect(check).not.toThrow("sb_secret_test");
  });

  it("allows a secret key under a private name", () => {
    expect(() =>
      assertNoPublicSecrets({ SUPABASE_SECRET_KEY: "sb_secret_test" }),
    ).not.toThrow();
  });
});
