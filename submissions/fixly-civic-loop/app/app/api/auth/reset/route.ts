import { z } from "zod";
import { db, now } from "@/lib/server/db";
import { handler, json, sameOrigin, rateLimit, clientIp, HttpError } from "@/lib/server/http";
import { peekToken, useToken, hashPassword } from "@/lib/server/auth";
export const POST = handler(async (req: Request) => {
  sameOrigin(req); rateLimit(`reset:${clientIp(req)}`, 10, 3600);
  const p = z.object({ token: z.string().min(20).max(100), password: z.string().min(8).max(100) }).safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Use a password of 8 or more characters.");
  const t = peekToken(p.data.token, "reset"); if (!t || !t.userId || !useToken(t.hash)) throw new HttpError(400, "That link is expired or already used. Ask for a new one.");
  const d = db(); d.prepare("UPDATE users SET pass_hash=?,email_verified_at=COALESCE(email_verified_at,?) WHERE id=?").run(hashPassword(p.data.password), now(), t.userId);
  d.prepare("DELETE FROM sessions WHERE user_id=?").run(t.userId); // every device is logged out
  return json({ ok: true });
});
