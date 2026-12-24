import { handler, json, requireUser, sameOrigin } from "@/lib/server/http";
import { toggleUpvote } from "@/lib/server/service";
export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => { sameOrigin(req); return json(toggleUpvote(await requireUser("citizen", "admin"), (await ctx.params).id)); });
