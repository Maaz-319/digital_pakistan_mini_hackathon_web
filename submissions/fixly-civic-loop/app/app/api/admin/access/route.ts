import { z } from "zod";
import { handler, json, requireUser, sameOrigin, HttpError, rateLimit } from "@/lib/server/http";
import { accessSearch, accessLookup, accessOverview, setAccess, setDepartmentDescription, removeUser } from "@/lib/server/service";

const clean = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
export const GET = handler(async (req: Request) => {
  const me = await requireUser("admin"); const sp = new URL(req.url).searchParams, email = sp.get("email"), q = sp.get("q");
  if (q != null) { rateLimit(`access-q:${me.id}`, 400, 600); return json({ users: accessSearch(me, q.slice(0, 120)) }); }
  if (email == null) return json(accessOverview(me));
  rateLimit(`access-find:${me.id}`, 60, 600);
  const e = z.string().trim().toLowerCase().email().max(120).safeParse(email); if (!e.success) throw new HttpError(400, "Enter a full email address.");
  return json({ user: accessLookup(me, e.data) });
});
const Desc = z.string().transform(clean).pipe(z.string().min(20, "Describe the department in at least 20 characters.").max(600, "Keep the description under 600 characters."));
const Set = z.object({
  userId: z.number().int(), role: z.enum(["admin", "department", "citizen"]),
  departmentId: z.number().int().optional(),
  newDepartment: z.object({ name: z.string().transform(clean).pipe(z.string().min(3, "Department name is too short.").max(80)), handle: z.string().trim().max(40).regex(/^@?[A-Za-z0-9_]*$/, "Handle can only use letters, numbers and _").optional(), description: Desc }).optional(),
});
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("admin"); rateLimit(`access-set:${me.id}`, 30, 3600);
  const p = Set.safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, p.error.issues[0]?.message ?? "Check the form and try again.");
  return json({ user: setAccess(me, p.data) });
});
export const PATCH = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("admin");
  const p = z.object({ departmentId: z.number().int(), description: Desc }).safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, p.error.issues[0]?.message ?? "Check the description.");
  setDepartmentDescription(me, p.data.departmentId, p.data.description); return json({ ok: true });
});
export const DELETE = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("admin"); rateLimit(`access-del:${me.id}`, 20, 3600);
  const p = z.object({ userId: z.number().int() }).safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Choose an account.");
  removeUser(me, p.data.userId); return json({ ok: true });
});
