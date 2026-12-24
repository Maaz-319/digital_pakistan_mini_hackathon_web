import { z } from "zod";
import { handler, json, requireUser, sameOrigin, rateLimit, HttpError } from "@/lib/server/http";
import { getProfile, changeName } from "@/lib/server/profile";
export const GET = handler(async () => json(getProfile(await requireUser())));
export const PATCH = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser(); rateLimit(`sec:${me.id}`, 15, 3600);
  const p = z.object({ password: z.string().max(100), name: z.string().trim().min(2).max(60) }).safeParse(await req.json().catch(() => null));
  if (!p.success) throw new HttpError(400, "Enter your name (2 to 60 characters) and your current password.");
  changeName(me, p.data.password, p.data.name); return json({ ok: true });
});
