import { handler, json, requireUser } from "@/lib/server/http";
export const GET = handler(async () => { await requireUser("admin"); return json({ note: "Reporter identity is returned inside GET /api/complaints/[id] for admins only." }); });
