import { db } from "@/lib/server/db";
import { handler, json, requireUser, sameOrigin, HttpError } from "@/lib/server/http";
import { storePhoto } from "@/lib/server/photos";
export const POST = handler(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  sameOrigin(req); const me = await requireUser("department"); const { id } = await ctx.params;
  const c = db().prepare("SELECT department_id,status FROM complaints WHERE id=?").get(id) as { department_id: number; status: string } | undefined;
  if (!c) throw new HttpError(404, "Complaint not found.");
  if (!me.isGeneral && c.department_id !== me.departmentId) throw new HttpError(403, "This complaint belongs to another department.");
  if (c.status !== "processing") throw new HttpError(400, "Start processing before adding the after-photo.");
  const f = (await req.formData()).get("photo"); if (!(f instanceof File)) throw new HttpError(400, "Choose a photo.");
  return json({ id: await storePhoto(f, id, "after") }, 201);
});
