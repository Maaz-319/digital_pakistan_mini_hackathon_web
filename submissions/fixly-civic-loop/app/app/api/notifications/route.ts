import { handler, json, requireUser, sameOrigin } from "@/lib/server/http";
import { notifications, markRead } from "@/lib/server/service";
export const GET = handler(async () => json(notifications(await requireUser())));
export const POST = handler(async (req: Request) => { sameOrigin(req); markRead(await requireUser()); return json({ ok: true }); });
