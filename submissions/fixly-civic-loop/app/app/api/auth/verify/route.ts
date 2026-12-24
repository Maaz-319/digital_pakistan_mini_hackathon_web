import { z } from "zod";
import { db, now } from "@/lib/server/db";
import { handler, json, sameOrigin, rateLimit, clientIp, HttpError } from "@/lib/server/http";
import { peekToken, useToken } from "@/lib/server/auth";
import { applyEmailChange } from "@/lib/server/profile";
export const POST = handler(async (req: Request) => {
  sameOrigin(req); rateLimit(`verify:${clientIp(req)}`, 20, 3600);
  const p = z.object({ token: z.string().min(20).max(100) }).safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "That link is not valid.");
  const t = peekToken(p.data.token, "verify"); if (!t || !t.userId || !useToken(t.hash)) throw new HttpError(400, "That link is expired or already used. Ask for a new one from your account.");
  const newEmail = (t.payload as { newEmail?: string } | null)?.newEmail;
  if (newEmail) { await applyEmailChange(t.userId, newEmail); return json({ ok: true, changed: true }); }
  db().prepare("UPDATE users SET email_verified_at=? WHERE id=? AND email_verified_at IS NULL").run(now(), t.userId); return json({ ok: true });
});
