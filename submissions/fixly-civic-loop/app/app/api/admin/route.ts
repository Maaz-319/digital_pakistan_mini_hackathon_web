import { z } from "zod";
import { db } from "@/lib/server/db";
import { handler, json, requireUser, sameOrigin, HttpError } from "@/lib/server/http";
import { adminQueue, audit } from "@/lib/server/service";
export const GET = handler(async () => { await requireUser("admin"); return json(adminQueue()); });
const S = z.object({ daily_limit: z.number().int().min(1).max(50).optional(), overdue_hours: z.number().min(1).max(720).optional(), answer_hours: z.number().min(1).max(720).optional(), overdue_upvotes: z.number().int().min(1).max(1000).optional(), fast_timers: z.boolean().optional() });
export const PATCH = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("admin"); const p = S.safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Check the values.");
  for (const [k, v] of Object.entries(p.data)) { db().prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(k, typeof v === "boolean" ? (v ? "1" : "0") : String(v)); audit(me, "setting", `${k}=${v}`); }
  return json({ ok: true });
});
