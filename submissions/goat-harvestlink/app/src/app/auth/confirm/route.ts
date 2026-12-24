import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { toLocalPath } from "@/lib/auth/paths";
import { getPublicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const linkTypes = ["email", "recovery"] as const;

/** Email links arrive here. The language comes from "next" or from the saved cookie. */
export async function GET(request: NextRequest): Promise<Response> {
  const { siteUrl } = getPublicEnv();
  const query = request.nextUrl.searchParams;
  const type = linkTypes.find((candidate) => candidate === query.get("type"));
  const tokenHash = query.get("token_hash");

  if (type && tokenHash) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      const fallback = type === "recovery" ? "/update-password" : "/dashboard";
      const next = toLocalPath(query.get("next"), siteUrl) ?? fallback;
      return NextResponse.redirect(new URL(next, siteUrl));
    }
  }
  return NextResponse.redirect(new URL("/link-expired", siteUrl));
}
