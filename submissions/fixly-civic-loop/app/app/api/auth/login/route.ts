import { z } from "zod";
import { db } from "@/lib/server/db";
import { handler, json, rateLimit, clientIp, sameOrigin, HttpError } from "@/lib/server/http";
import { verifyPassword, createSession } from "@/lib/server/auth";
const S = z.object({ email: z.string().trim().toLowerCase().max(120), password: z.string().max(100) });
export const POST = handler(async (req: Request) => {
  sameOrigin(req);
  const p = S.safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Enter your email and password.");
  rateLimit(`login:${clientIp(req)}:${p.data.email}`, 8, 900);
  rateLimit(`login-acct:${p.data.email}`, 30, 900); // per account, so rotating IPs cannot grind through passwords
  const u = db().prepare("SELECT id,pass_hash,role FROM users WHERE email=? AND deleted_at IS NULL").get(p.data.email) as { id: number; pass_hash: string; role: string } | undefined;
  if (!u || !verifyPassword(p.data.password, u.pass_hash)) throw new HttpError(401, "Email or password is wrong.");
  await createSession(u.id); return json({ ok: true, role: u.role });
});
