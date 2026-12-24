import { handler, json, requireUser } from "@/lib/server/http";
import { mine } from "@/lib/server/service";
export const GET = handler(async () => json({ items: mine(await requireUser("citizen", "admin")) }));
