import { destroySession } from "@/lib/server/auth";
import { handler, json, sameOrigin } from "@/lib/server/http";
export const POST = handler(async (req: Request) => { sameOrigin(req); await destroySession(); return json({ ok: true }); });
