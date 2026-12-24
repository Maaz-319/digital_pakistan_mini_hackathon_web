import { z } from "zod";
import { currentUser } from "@/lib/server/auth";
import { handler, json, requireUser, sameOrigin, HttpError } from "@/lib/server/http";
import { getComplaint, editOwn } from "@/lib/server/service";
export const GET = handler(async (_r: Request, ctx: { params: Promise<{ id: string }> }) => json(getComplaint((await ctx.params).id, await currentUser())));
const S = z.object({ title: z.string().trim().min(4).max(90).optional(), description: z.string().trim().max(1500).optional(), hide: z.boolean().optional() });
export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  sameOrigin(req); const me = await requireUser("citizen", "admin"); const p = S.safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Check what you entered.");
  editOwn(me, (await ctx.params).id, p.data); return json({ ok: true });
});
