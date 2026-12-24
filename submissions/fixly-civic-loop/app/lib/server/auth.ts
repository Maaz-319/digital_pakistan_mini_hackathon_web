import "server-only";
import { scryptSync, randomBytes, timingSafeEqual, createHash, createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { db, now } from "./db";
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

export type Role = "citizen" | "department" | "admin";
export type User = { id: number; email: string; name: string; role: Role; departmentId: number | null; isGeneral: boolean; branchId: number | null; isHead: boolean; verified: boolean };
const COOKIE = "fixly_session";
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

export function hashPassword(p: string) { const s = randomBytes(16).toString("hex"); return `${s}:${scryptSync(p, s, 64).toString("hex")}`; }
export function verifyPassword(p: string, stored: string) {
  const [s, h] = stored.split(":"); if (!s || !h) return false;
  const a = Buffer.from(h, "hex"), b = scryptSync(p, s, 64); return a.length === b.length && timingSafeEqual(a, b);
}
/** RFC 6238 TOTP (SHA-1, 30 s, 6 digits), checks +-1 step. */
function b32(s: string) { const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let bits = ""; for (const c of s.replace(/=+$/, "")) bits += A.indexOf(c).toString(2).padStart(5, "0"); const out: number[] = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out); }
export function totp(secret: string, step = Math.floor(Date.now() / 30000)) {
  const buf = Buffer.alloc(8); buf.writeBigUInt64BE(BigInt(step)); const h = createHmac("sha1", b32(secret)).update(buf).digest();
  const o = h[19] & 15; const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]; return String(n % 1_000_000).padStart(6, "0");
}
export const verifyTotp = (secret: string, code: string) => [-1, 0, 1].some((d) => totp(secret, Math.floor(Date.now() / 30000) + d) === code.trim());

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("hex"); const exp = new Date(Date.now() + 14 * 86400_000).toISOString();
  db().prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").run(sha(token), userId, exp);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", expires: new Date(exp) });
}
export async function destroySession() {
  const c = await cookies(); const t = c.get(COOKIE)?.value; if (t) db().prepare("DELETE FROM sessions WHERE token_hash=?").run(sha(t)); c.delete(COOKIE);
}
export async function currentUser(): Promise<User | null> {
  const t = (await cookies()).get(COOKIE)?.value; if (!t) return null;
  const r = db().prepare(`SELECT u.id,u.email,u.name,u.role,u.department_id d,u.branch_id b,u.is_head h,u.email_verified_at v,COALESCE(dp.is_general,0) g,s.expires_at e FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN departments dp ON dp.id=u.department_id WHERE s.token_hash=? AND u.deleted_at IS NULL`).get(sha(t)) as { id: number; email: string; name: string; role: Role; d: number | null; b: number | null; h: number; v: string | null; g: number; e: string } | undefined;
  if (!r || r.e < now()) return null;
  return { id: r.id, email: r.email, name: r.name, role: r.role, departmentId: r.d, isGeneral: !!r.g, branchId: r.b, isHead: !!r.h, verified: !!r.v };
}

/** One-time tokens (email verify, password reset, invite). Only the hash is stored. */
export function makeToken(kind: "verify" | "reset" | "invite", userId: number | null, hours: number, payload?: object, createdBy?: number) {
  const raw = randomBytes(32).toString("hex");
  db().prepare("INSERT INTO tokens(hash,user_id,kind,payload,expires_at,created_by) VALUES(?,?,?,?,?,?)").run(sha(raw), userId, kind, payload ? JSON.stringify(payload) : null, new Date(Date.now() + hours * 3600_000).toISOString(), createdBy ?? null);
  return raw;
}
export function peekToken(raw: string, kind: string) {
  const r = db().prepare("SELECT hash,user_id,payload,expires_at,used_at FROM tokens WHERE hash=? AND kind=?").get(sha(raw), kind) as { hash: string; user_id: number | null; payload: string | null; expires_at: string; used_at: string | null } | undefined;
  if (!r || r.used_at || r.expires_at < now()) return null;
  return { hash: r.hash, userId: r.user_id, payload: r.payload ? JSON.parse(r.payload) : null };
}
export function useToken(hash: string) { return db().prepare("UPDATE tokens SET used_at=? WHERE hash=? AND used_at IS NULL").run(now(), hash).changes === 1; }
