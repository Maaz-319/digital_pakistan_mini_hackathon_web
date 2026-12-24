import { z } from "zod";
import { db, now, tx } from "@/lib/server/db";
import { handler, json, sameOrigin, rateLimit, clientIp, HttpError } from "@/lib/server/http";
import { peekToken, useToken, hashPassword, createSession } from "@/lib/server/auth";
export const GET = handler(async (req: Request) => {
  const t = new URL(req.url).searchParams.get("token") ?? ""; const k = peekToken(t, "invite"); if (!k) throw new HttpError(400, "This invitation is expired or already used.");
  const dept = db().prepare("SELECT name FROM departments WHERE id=?").get(k.payload.departmentId) as { name: string };
  const br = k.payload.branchId ? (db().prepare("SELECT name FROM branches WHERE id=?").get(k.payload.branchId) as { name: string }).name : null;
  return json({ email: k.payload.email, department: dept.name, branch: br, head: k.payload.head });
});
export const POST = handler(async (req: Request) => {
  sameOrigin(req); rateLimit(`inv:${clientIp(req)}`, 10, 3600);
  const p = z.object({ token: z.string().min(20).max(100), name: z.string().trim().min(2).max(60), password: z.string().min(8).max(100) }).safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Enter your name and a password of 8 or more characters.");
  const id = tx(() => {
    const k = peekToken(p.data.token, "invite"); if (!k || !useToken(k.hash)) throw new HttpError(400, "This invitation is expired or already used.");
    const i = k.payload as { email: string; departmentId: number; branchId: number | null; head: boolean };
    if (db().prepare("SELECT 1 x FROM users WHERE email=?").get(i.email)) throw new HttpError(400, "That email already has an account.");
    const r = db().prepare("INSERT INTO users(email,name,pass_hash,role,department_id,branch_id,is_head,created_at,email_verified_at) VALUES(?,?,?,'department',?,?,?,?,?)").run(i.email, p.data.name, hashPassword(p.data.password), i.departmentId, i.branchId, i.head ? 1 : 0, now(), now()); // the invite went to this email, so it is verified
    return Number(r.lastInsertRowid);
  });
  await createSession(id); return json({ ok: true });
});
