import { z } from "zod";
import { handler, json, requireUser, sameOrigin, HttpError } from "@/lib/server/http";
import { updateDraft } from "@/lib/server/service";
const S = z.object({ text: z.string().max(280).optional(), action: z.enum(["approve", "reject", "posted"]).optional(), url: z.string().max(300).optional() });
export const PATCH = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  sameOrigin(req); const me = await requireUser("admin"); const p = S.safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Check what you entered.");
  updateDraft(me, Number((await ctx.params).id), p.data); return json({ ok: true });
});
