import { handler, json } from "@/lib/server/http";
import { stats } from "@/lib/server/service";
export const GET = handler(async () => json(stats()));
