import { z } from "zod";
import { handler, json, requireUser, sameOrigin, rateLimit, HttpError } from "@/lib/server/http";
import { startEmailChange } from "@/lib/server/profile";
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser(); rateLimit(`sec:${me.id}`, 15, 3600);
  const p = z.object({ password: z.string().max(100), email: z.string().trim().toLowerCase().email().max(120) }).safeParse(await req.json().catch(() => null));
  if (!p.success) throw new HttpError(400, "Enter a valid new email and your current password.");
  const devLink = await startEmailChange(me, req, p.data.password, p.data.email); return json({ ok: true, devLink });
});
