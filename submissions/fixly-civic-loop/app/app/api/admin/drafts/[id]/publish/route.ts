import { handler, json, requireUser, sameOrigin, rateLimit } from "@/lib/server/http";
import { publishDraft } from "@/lib/server/xapi";
export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  sameOrigin(req); const me = await requireUser("admin"); rateLimit(`x-post:${me.id}`, 10, 3600);
  return json({ url: await publishDraft(me, Number((await ctx.params).id)) });
});
