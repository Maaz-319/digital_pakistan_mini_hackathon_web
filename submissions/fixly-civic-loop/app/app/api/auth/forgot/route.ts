import { z } from "zod";
import { db } from "@/lib/server/db";
import { handler, json, sameOrigin, rateLimit, clientIp } from "@/lib/server/http";
import { makeToken } from "@/lib/server/auth";
import { sendMail, appUrl, showDevLinks } from "@/lib/server/mail";
export const POST = handler(async (req: Request) => {
  sameOrigin(req); rateLimit(`forgot:${clientIp(req)}`, 5, 3600);
  const p = z.object({ email: z.string().trim().toLowerCase().email().max(120) }).safeParse(await req.json().catch(() => null));
  let devLink: string | undefined;
  if (p.success) {
    const u = db().prepare("SELECT id,role FROM users WHERE email=? AND deleted_at IS NULL").get(p.data.email) as { id: number; role: string } | undefined;
    if (u) { const link = `${appUrl(req)}/reset?token=${makeToken("reset", u.id, 1)}`; await sendMail(p.data.email, "Reset your Fixly password", `Choose a new password:\n${link}\n\nThe link works for 1 hour. If you did not ask for this, ignore it. Your password stays the same.`).catch((e) => console.error("mail failed", e)); if (showDevLinks()) devLink = link; }
  }
  // Same answer whether or not the email has an account.
  return json({ ok: true, devLink });
});
