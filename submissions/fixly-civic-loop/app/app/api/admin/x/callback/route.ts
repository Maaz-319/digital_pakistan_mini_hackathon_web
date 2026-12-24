import { cookies } from "next/headers";
import { requireUser, HttpError } from "@/lib/server/http";
import { connectX } from "@/lib/server/xapi";
import { appUrl } from "@/lib/server/mail";
/** X sends the admin back here with ?code=…&state=…. */
export async function GET(req: Request) {
  const u = new URL(req.url), back = (q: string) => { const res = Response.redirect(`${appUrl(req)}/account?${q}`, 302); return res; };
  const jar = await cookies(); const saved = jar.get("fixly_x_oauth")?.value; jar.delete("fixly_x_oauth");
  try {
    const me = await requireUser("admin");
    if (u.searchParams.get("error")) return back("x=denied");
    const [state, verifier] = (saved ?? "").split("."); const code = u.searchParams.get("code");
    if (!code || !state || !verifier || u.searchParams.get("state") !== state) throw new HttpError(400, "That sign-in link is not valid any more. Start again.");
    const name = await connectX(me, code, verifier, `${appUrl(req)}/api/admin/x/callback`);
    return back(`x=connected&u=${encodeURIComponent(name)}`);
  } catch (e) { return back(`x=error&m=${encodeURIComponent(e instanceof HttpError ? e.message : "Could not connect X.")}`); }
}
