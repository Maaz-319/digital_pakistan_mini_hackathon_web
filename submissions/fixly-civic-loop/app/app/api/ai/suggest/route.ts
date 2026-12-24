import { handler, json, requireUser, sameOrigin, rateLimit, HttpError } from "@/lib/server/http";
import { suggest } from "@/lib/server/ai";
import { prepare } from "@/lib/server/photos";
import { deptFor, departments } from "@/lib/server/service";
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser("citizen", "admin"); rateLimit(`ai:${me.id}`, 20, 3600);
  const ct = req.headers.get("content-type") ?? ""; let text = ""; let photo: Buffer | undefined;
  if (ct.includes("multipart")) {
    const f = await req.formData(); text = String(f.get("text") ?? ""); const ph = f.get("photo");
    if (ph instanceof File && ph.size > 0) photo = await prepare(ph, 768); // re-encoded and shrunk; no EXIF is sent to Gemini
  } else text = String(((await req.json().catch(() => null)) as { text?: string } | null)?.text ?? "");
  text = text.trim().slice(0, 2000); if (text.length < 3) throw new HttpError(400, "Write a few words first.");
  const r = await suggest(text, photo);
  const dept = r.suggestion ? departments().find((d) => d.id === deptFor(r.suggestion!.category)) : null;
  return json({ ...r, department: dept?.name ?? null });
});
