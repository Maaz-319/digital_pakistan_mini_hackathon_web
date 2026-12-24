import { z } from "zod";
import { handler, json, requireUser, sameOrigin, HttpError } from "@/lib/server/http";
import { doTransition, redirect } from "@/lib/server/service";
const S = z.object({ to: z.enum(["withdrawn", "processing", "marked_solved", "rejected", "confirmed", "reopened", "closed_by_admin", "submitted", "discarded", "admin_review", "redirect"]), note: z.string().max(1000).optional(), reason: z.string().max(1000).optional(), departmentId: z.number().int().optional() });
export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  sameOrigin(req); const me = await requireUser(); const { id } = await ctx.params;
  const p = S.safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Check what you entered.");
  if (p.data.to === "redirect") { redirect(me, id, p.data.reason ?? "", p.data.departmentId ?? 0); return json({ ok: true }); }
  // "system" transitions are never accepted from a client.
  const status = doTransition(me, id, p.data.to, p.data); return json({ ok: true, status });
});
