import "server-only";
import { randomInt } from "node:crypto";
import { db, now } from "./db";
import { HttpError } from "./http";
import { verifyPassword, hashPassword, sha256, makeToken, createSession, type User } from "./auth";
import { sendMail, appUrl, showDevLinks } from "./mail";
import { sendWhatsApp, maskPhone } from "./whatsapp";
import { normalizePhone, phoneProblem } from "../phone";

type Row = Record<string, unknown>;
const row = (sql: string, ...p: (string | number | null)[]) => db().prepare(sql).get(...p) as Row | undefined;

/** The security check for every change: the person must type their current password again. */
export function requirePassword(userId: number, password: string) {
  const r = row("SELECT pass_hash FROM users WHERE id=? AND deleted_at IS NULL", userId);
  if (!r || !verifyPassword(password, r.pass_hash as string)) throw new HttpError(401, "That password is not right.");
}

export function getProfile(me: User) {
  const r = row("SELECT name,email,phone,phone_verified_at pv,whatsapp_optin w,email_verified_at ev FROM users WHERE id=?", me.id)!;
  const verified = !!r.pv && !!r.phone;
  return { name: r.name as string, email: r.email as string, emailVerified: !!r.ev, role: me.role,
    phone: verified ? (r.phone as string) : null, phoneMasked: verified ? maskPhone(r.phone as string) : null, whatsapp: verified && !!r.w };
}

export function changeName(me: User, password: string, name: string) {
  requirePassword(me.id, password);
  db().prepare("UPDATE users SET name=? WHERE id=?").run(name, me.id);
  db().prepare("INSERT INTO audit_log(actor_id,action,detail,created_at) VALUES(?,?,?,?)").run(me.id, "profile.name", `user ${me.id}`, now());
}

/** New password; every other device is logged out and this one gets a fresh session. */
export async function changePassword(me: User, current: string, next: string) {
  requirePassword(me.id, current);
  if (next === current) throw new HttpError(400, "Choose a password that is different from the current one.");
  const d = db(); d.prepare("UPDATE users SET pass_hash=? WHERE id=?").run(hashPassword(next), me.id);
  d.prepare("DELETE FROM sessions WHERE user_id=?").run(me.id); await createSession(me.id);
  d.prepare("INSERT INTO audit_log(actor_id,action,detail,created_at) VALUES(?,?,?,?)").run(me.id, "profile.password", `user ${me.id}`, now());
  await sendMail(me.email, "Your Fixly password was changed", "Your Fixly password was just changed and other devices were logged out.\n\nIf this was not you, reset your password straight away from the login page.").catch((e) => console.error("mail failed", e));
}

/** The email does not change until the link sent to the NEW address is opened. */
export async function startEmailChange(me: User, req: Request, password: string, newEmail: string) {
  requirePassword(me.id, password);
  if (newEmail === me.email) throw new HttpError(400, "That is already your email.");
  if (row("SELECT 1 x FROM users WHERE email=?", newEmail)) throw new HttpError(400, "That email already has an account.");
  const link = `${appUrl(req)}/verify?token=${makeToken("verify", me.id, 24, { newEmail })}`;
  await sendMail(newEmail, "Confirm your new Fixly email", `Hello ${me.name},\n\nConfirm this address to use it for your Fixly account:\n${link}\n\nThe link works for 24 hours. If you did not ask for this, ignore it and nothing changes.`).catch((e) => console.error("mail failed", e));
  await sendMail(me.email, "A change of your Fixly email was requested", `Someone asked to change your Fixly email to ${newEmail}. It only changes if that address confirms. If this was not you, change your password.`).catch((e) => console.error("mail failed", e));
  return showDevLinks() ? link : undefined;
}
/** Called by the verify route once the link from the new address is opened. */
export async function applyEmailChange(userId: number, newEmail: string) {
  const old = row("SELECT email FROM users WHERE id=?", userId)?.email as string | undefined;
  try { db().prepare("UPDATE users SET email=?,email_verified_at=? WHERE id=? AND deleted_at IS NULL").run(newEmail, now(), userId); }
  catch { throw new HttpError(400, "That email now belongs to another account."); }
  db().prepare("INSERT INTO audit_log(actor_id,action,detail,created_at) VALUES(?,?,?,?)").run(userId, "profile.email", `user ${userId}`, now());
  if (old) await sendMail(old, "Your Fixly email was changed", `The email on your Fixly account is now ${newEmail}.`).catch((e) => console.error("mail failed", e));
}

/** Sends a 6-digit code to the number over WhatsApp. The number is only saved once the code is entered. */
export async function startPhone(me: User, password: string, raw: string) {
  requirePassword(me.id, password);
  return sendPhoneCode(me.id, raw);
}
/** Checks the number and sends the code. Callers check the password (or have just created the account). */
export function checkPhone(raw: string, userId = 0) {
  const phone = normalizePhone(raw); if (!phone) throw new HttpError(400, phoneProblem(raw) || "Enter a valid mobile number.");
  if (row("SELECT 1 x FROM users WHERE phone=? AND phone_verified_at IS NOT NULL AND id<>? AND deleted_at IS NULL", phone, userId)) throw new HttpError(400, "That number is already used by another account.");
  return phone;
}
export async function sendPhoneCode(userId: number, raw: string) {
  const phone = checkPhone(raw, userId);
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  db().prepare("INSERT INTO phone_codes(user_id,phone,code_hash,expires_at,attempts) VALUES(?,?,?,?,0) ON CONFLICT(user_id) DO UPDATE SET phone=excluded.phone,code_hash=excluded.code_hash,expires_at=excluded.expires_at,attempts=0")
    .run(userId, phone, sha256(code), new Date(Date.now() + 10 * 60_000).toISOString());
  await sendWhatsApp(phone, `Your Fixly code is ${code}. It works for 10 minutes. If you did not ask for it, ignore this message.`).catch((e: Error) => { console.error("whatsapp failed", e); if (e.message === "NOT_ON_WHATSAPP") throw new HttpError(400, "That number is not on WhatsApp."); if (e.message === "NOT_CONNECTED") throw new HttpError(503, "WhatsApp updates are not available right now. Please try again later."); throw new HttpError(502, "We could not send the WhatsApp message. Check the number and try again."); });
  return { phone };
}
export function verifyPhone(me: User, code: string) {
  const r = row("SELECT phone,code_hash h,expires_at e,attempts a FROM phone_codes WHERE user_id=?", me.id);
  if (!r || (r.e as string) < now()) throw new HttpError(400, "That code has expired. Ask for a new one.");
  if ((r.a as number) >= 5) throw new HttpError(429, "Too many wrong codes. Ask for a new one.");
  if (sha256(code.trim()) !== r.h) { db().prepare("UPDATE phone_codes SET attempts=attempts+1 WHERE user_id=?").run(me.id); throw new HttpError(400, "That code is not right."); }
  db().prepare("UPDATE users SET phone=?,phone_verified_at=?,whatsapp_optin=1 WHERE id=?").run(r.phone as string, now(), me.id);
  db().prepare("DELETE FROM phone_codes WHERE user_id=?").run(me.id);
  db().prepare("INSERT INTO audit_log(actor_id,action,detail,created_at) VALUES(?,?,?,?)").run(me.id, "profile.phone", `user ${me.id}`, now());
}
export function removePhone(me: User, password: string) {
  requirePassword(me.id, password);
  db().prepare("UPDATE users SET phone=NULL,phone_verified_at=NULL,whatsapp_optin=0 WHERE id=?").run(me.id); db().prepare("DELETE FROM phone_codes WHERE user_id=?").run(me.id);
}
export function setWhatsapp(me: User, on: boolean) {
  if (on && !row("SELECT 1 x FROM users WHERE id=? AND phone IS NOT NULL AND phone_verified_at IS NOT NULL", me.id)) throw new HttpError(400, "Add and confirm a WhatsApp number first.");
  db().prepare("UPDATE users SET whatsapp_optin=? WHERE id=?").run(on ? 1 : 0, me.id);
}
