import { handler, json } from "@/lib/server/http";
import { departments, areas, CATEGORIES } from "@/lib/server/service";
export const GET = handler(async () => json({ departments: departments(), areas: areas(), categories: CATEGORIES }));
