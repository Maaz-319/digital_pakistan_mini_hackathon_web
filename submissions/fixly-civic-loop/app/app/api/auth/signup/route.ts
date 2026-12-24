import { z } from "zod";
import { db, now } from "@/lib/server/db";
import { handler, json, rateLimit, clientIp, sameOrigin, HttpError } from "@/lib/server/http";
import { hashPassword, createSession, makeToken } from "@/lib/server/auth";
import { checkPhone, sendPhoneCode } from "@/lib/server/profile";
import { sendMail, appUrl, showDevLinks } from "@/lib/server/mail";
const S = z.object({ name: z.string().trim().min(2).max(60), email: z.string().trim().toLowerCase().email().max(120), password: z.string().min(8).max(100), phone: z.string().trim().max(30).optional() });
export const POST = handler(async (req: Request) => {
  sameOrigin(req); rateLimit(`signup:${clientIp(req)}`, 5, 3600);
  const p = S.safeParse(await req.json().catch(() => null)); if (!p.success) throw new HttpError(400, "Enter your name, a valid email and a password of 8 or more characters.");
  if (db().prepare("SELECT 1 x FROM users WHERE email=?").get(p.data.email)) throw new HttpError(400, "That email already has an account. Log in instead.");
  if (p.data.phone) checkPhone(p.data.phone); // refuse a bad or taken number before anything is created
  // Role is never read from the request: public signup can only create citizens.
  const r = db().prepare("INSERT INTO users(email,name,pass_hash,role,created_at) VALUES(?,?,?,'citizen',?)").run(p.data.email, p.data.name, hashPassword(p.data.password), now());
  const id = Number(r.lastInsertRowid); const link = `${appUrl(req)}/verify?token=${makeToken("verify", id, 48)}`;
  await sendMail(p.data.email, "Confirm your Fixly email", `Hello ${p.data.name},\n\nConfirm your email to start reporting and upvoting:\n${link}\n\nThe link works for 48 hours. If you did not sign up, ignore this message.`).catch((e) => console.error("mail failed", e));
  await createSession(id);
  // Optional WhatsApp number: send the confirmation code now. A failure here never blocks the new account.
  let phone: string | undefined;
  if (p.data.phone) { try { const r = await sendPhoneCode(id, p.data.phone); phone = r.phone; } catch (e) { console.error("signup whatsapp failed", e); } }
  return json({ ok: true, devLink: showDevLinks() ? link : undefined, phone });
});
