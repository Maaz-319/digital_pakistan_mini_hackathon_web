import { z } from "zod";
import { handler, json, requireUser, sameOrigin, HttpError } from "@/lib/server/http";
import { addBranch, removeStaff } from "@/lib/server/service";
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("department", "admin");
  const p = z.object({ departmentId: z.number().int(), name: z.string().trim().min(3).max(80), lat: z.number().min(23).max(38), lng: z.number().min(60).max(78) }).safeParse(await req.json().catch(() => null));
  if (!p.success) throw new HttpError(400, "Enter a branch name and a location in Pakistan."); return json({ id: addBranch(me, p.data.departmentId, p.data.name, p.data.lat, p.data.lng) });
});
export const DELETE = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("department", "admin");
  const id = Number(new URL(req.url).searchParams.get("user")); if (!id) throw new HttpError(400, "Choose a person."); removeStaff(me, id); return json({ ok: true });
});
