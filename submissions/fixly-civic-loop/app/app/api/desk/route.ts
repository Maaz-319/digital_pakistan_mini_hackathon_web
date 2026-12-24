import { handler, json, requireUser } from "@/lib/server/http";
import { deskQueue, departments } from "@/lib/server/service";
export const GET = handler(async () => { const me = await requireUser("department"); return json({ items: deskQueue(me), departments: departments(), isGeneral: me.isGeneral, name: me.name }); });
