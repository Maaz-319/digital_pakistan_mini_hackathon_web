import { z } from "zod";
import { currentUser } from "@/lib/server/auth";
import { handler, json, requireUser, sameOrigin, rateLimit, HttpError } from "@/lib/server/http";
import { listPublic, createComplaint, nearbyDuplicates, CATEGORIES } from "@/lib/server/service";
import { storePhoto } from "@/lib/server/photos";
import { db } from "@/lib/server/db";

export const GET = handler(async (req: Request) => {
  const q = new URL(req.url).searchParams; const num = (k: string) => (q.get(k) ? Number(q.get(k)) : undefined);
  const me = await currentUser();
  return json({ items: listPublic({ lat: num("lat"), lng: num("lng"), radiusKm: num("radius"), tab: q.get("tab") === "resolved" ? "resolved" : "active", category: q.get("category") ?? undefined, sort: q.get("sort") === "new" ? "new" : "votes" }, me) });
});
const S = z.object({ title: z.string().trim().min(4).max(90), description: z.string().trim().max(1500).default(""), category: z.string().refine((c) => CATEGORIES.includes(c)), severity: z.enum(["Low", "Medium", "High", "Urgent"]), lat: z.coerce.number().min(23).max(37), lng: z.coerce.number().min(60).max(78), comebackOf: z.string().optional() });
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("citizen", "admin"); rateLimit(`report:${me.id}`, 20, 3600);
  const f = await req.formData();
  const p = S.safeParse(Object.fromEntries([...f.entries()].filter(([, v]) => typeof v === "string")));
  if (!p.success) throw new HttpError(400, "Please check the title, category and location.");
  const files = f.getAll("photos").filter((x): x is File => x instanceof File && x.size > 0);
  if (files.length > 3) throw new HttpError(400, "Add up to 3 photos.");
  const dup = f.get("confirmNotDuplicate") === "1" ? [] : nearbyDuplicates(p.data.category, p.data.lat, p.data.lng);
  if (dup.length) return json({ duplicates: dup }, 409);
  const out = createComplaint(me, p.data);
  try { for (const file of files) await storePhoto(file, out.id, "before"); }
  catch (e) { db().prepare("DELETE FROM photos WHERE complaint_id=?").run(out.id); db().prepare("UPDATE complaints SET hidden=1 WHERE id=?").run(out.id); throw e; }
  return json(out, 201);
});
