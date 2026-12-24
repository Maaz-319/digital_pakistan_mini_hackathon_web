import { handler, json, requireUser, sameOrigin } from "@/lib/server/http";
import { xAccount, xConfigured, disconnectX, X_SCOPES } from "@/lib/server/xapi";
import { appUrl } from "@/lib/server/mail";
export const GET = handler(async (req: Request) => {
  await requireUser("admin"); const a = xAccount();
  return json({ configured: xConfigured(), connected: !!a, username: a?.username ?? null, name: a?.name ?? null, connectedAt: a?.connectedAt ?? null, callbackUrl: `${appUrl(req)}/api/admin/x/callback`, scopes: X_SCOPES });
});
export const DELETE = handler(async (req: Request) => { sameOrigin(req); const me = await requireUser("admin"); await disconnectX(me); return json({ ok: true }); });
