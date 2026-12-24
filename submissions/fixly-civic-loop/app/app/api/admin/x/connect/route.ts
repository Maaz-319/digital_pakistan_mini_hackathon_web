import { cookies } from "next/headers";
import { handler, json, requireUser, sameOrigin, HttpError, rateLimit } from "@/lib/server/http";
import { authorizeUrl, newPkce, xConfigured } from "@/lib/server/xapi";
import { appUrl } from "@/lib/server/mail";
/** Starts the sign-in with X. The browser is sent to X, and X sends it back to /api/admin/x/callback. */
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("admin"); rateLimit(`x-connect:${me.id}`, 20, 3600);
  if (!xConfigured()) throw new HttpError(400, "Add X_CLIENT_ID (and X_CLIENT_SECRET) to the server settings first.");
  const p = newPkce();
  (await cookies()).set("fixly_x_oauth", `${p.state}.${p.verifier}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/admin/x", maxAge: 600 });
  return json({ url: authorizeUrl(`${appUrl(req)}/api/admin/x/callback`, p.state, p.challenge) });
});
