import { z } from "zod";
import { handler, json, requireUser, sameOrigin, rateLimit, HttpError } from "@/lib/server/http";
import { startPhone, verifyPhone, removePhone, setWhatsapp } from "@/lib/server/profile";
const body = async (req: Request) => req.json().catch(() => null);
/** Step 1: password + number, a code is sent over WhatsApp. */
export const POST = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser(); rateLimit(`phone:${me.id}`, 5, 3600);
  const p = z.object({ password: z.string().max(100), phone: z.string().max(30) }).safeParse(await body(req));
  if (!p.success) throw new HttpError(400, "Enter your mobile number and your current password.");
  const r = await startPhone(me, p.data.password, p.data.phone); return json({ ok: true, phone: r.phone });
});
/** Step 2: the code from WhatsApp saves the number and switches updates on. */
export const PUT = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser(); rateLimit(`phonev:${me.id}`, 20, 3600);
  const p = z.object({ code: z.string().regex(/^\d{6}$/) }).safeParse(await body(req)); if (!p.success) throw new HttpError(400, "Enter the 6-digit code.");
  verifyPhone(me, p.data.code); return json({ ok: true });
});
export const PATCH = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser();
  const p = z.object({ whatsapp: z.boolean() }).safeParse(await body(req)); if (!p.success) throw new HttpError(400, "Choose on or off.");
  setWhatsapp(me, p.data.whatsapp); return json({ ok: true });
});
export const DELETE = handler(async (req: Request) => {
  sameOrigin(req); const me = await requireUser(); rateLimit(`sec:${me.id}`, 15, 3600);
  const p = z.object({ password: z.string().max(100) }).safeParse(await body(req)); if (!p.success) throw new HttpError(400, "Enter your current password.");
  removePhone(me, p.data.password); return json({ ok: true });
});
