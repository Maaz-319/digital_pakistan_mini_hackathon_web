import { handler, json, requireUser } from "@/lib/server/http";
import { activityFeed } from "@/lib/server/service";
export const GET = handler(async () => json({ items: activityFeed(await requireUser("admin")) }));
