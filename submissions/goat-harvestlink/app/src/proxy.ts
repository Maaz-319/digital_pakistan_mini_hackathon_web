import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { isSignedInPath, splitLocale } from "./lib/auth/paths";
import { getPublicEnv } from "./lib/env";

const handleLocale = createMiddleware(routing);

/** docs/API_AND_SERVER_ACTIONS.md section 2, "proxy.ts composition". */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const response = handleLocale(request);
  // The address had no language. The session is handled on the redirected request.
  if (response.headers.has("location")) return response;

  const { supabaseUrl, supabasePublishableKey } = getPublicEnv();
  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // They stop a CDN from storing one person's session for another.
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });
  const { data, error } = await supabase.auth.getClaims();

  const { locale, path } = splitLocale(request.nextUrl.pathname);
  // Actions are POST requests. They answer UNAUTHENTICATED themselves and keep the form.
  if (data || request.method !== "GET" || !isSignedInPath(path)) return response;
  // Supabase did not answer, so nobody knows whether there is a session. The page decides.
  if (isAuthRetryableFetchError(error)) return response;

  const signIn = request.nextUrl.clone();
  signIn.pathname = `/${locale ?? routing.defaultLocale}/sign-in`;
  signIn.search = new URLSearchParams({
    next: path + request.nextUrl.search,
  }).toString();
  const redirect = NextResponse.redirect(signIn);
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  redirect.headers.set("Cache-Control", "private, no-store");
  return redirect;
}

export const config = {
  matcher: "/((?!api|auth|_next|.*\\..*).*)",
};
