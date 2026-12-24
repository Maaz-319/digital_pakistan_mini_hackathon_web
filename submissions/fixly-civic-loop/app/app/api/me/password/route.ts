import { z } from "zod";
import { handler, json, requireUser, sameOrigin, rateLimit, HttpError } from "@/lib/server/http";
import { changePassword } from "@/lib/server/profile";
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser(); rateLimit(`sec:${me.id}`, 15, 3600);
  const p = z.object({ current: z.string().max(100), next: z.string().min(8).max(100) }).safeParse(await req.json().catch(() => null));
  if (!p.success) throw new HttpError(400, "Enter your current password and a new one of 8 or more characters.");
  await changePassword(me, p.data.current, p.data.next); return json({ ok: true });
});
