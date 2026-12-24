import { z } from "zod";
import { db } from "@/lib/server/db";
import { currentUser, destroySession, verifyPassword } from "@/lib/server/auth";
import { handler, json, requireUser, sameOrigin, HttpError, rateLimit } from "@/lib/server/http";
import { notifications, deleteAccount } from "@/lib/server/service";
export const GET = handler(async () => { const u = await currentUser(); return json({ user: u, unread: u ? (notifications(u).unread as number) : 0 }); });
export const DELETE = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser(); rateLimit(`del:${me.id}`, 5, 3600);
  const p = z.object({ password: z.string().max(100) }).safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Enter your password to confirm.");
  const r = db().prepare("SELECT pass_hash FROM users WHERE id=?").get(me.id) as { pass_hash: string };
  if (!verifyPassword(p.data.password, r.pass_hash)) throw new HttpError(401, "That password is not right.");
  deleteAccount(me); await destroySession(); return json({ ok: true });
});
