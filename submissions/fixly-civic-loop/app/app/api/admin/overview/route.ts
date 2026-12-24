import { handler, json, requireUser } from "@/lib/server/http";
import { adminOverview } from "@/lib/server/service";
export const GET = handler(async () => json(adminOverview(await requireUser("admin"))));
