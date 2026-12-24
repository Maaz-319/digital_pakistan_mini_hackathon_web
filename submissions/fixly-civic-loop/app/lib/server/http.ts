import "server-only";
import { NextResponse } from "next/server";
import { currentUser, type Role, type User } from "./auth";
import { db, now } from "./db";

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }
export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function requireUser(...roles: Role[]): Promise<User> {
  const u = await currentUser(); if (!u) throw new HttpError(401, "Please log in.");
  if (roles.length && !roles.includes(u.role)) throw new HttpError(403, "You do not have access to this.");
  return u;
}
/** Wrap a handler: turns HttpError into JSON and hides internals. */
export function handler<A extends unknown[]>(fn: (...a: A) => Promise<Response>) {
  return async (...a: A) => {
    try { return await fn(...a); } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e); return json({ error: "Something went wrong. Please try again." }, 500);
    }
  };
}
/** Sliding-window rate limit stored in SQLite. */
export function rateLimit(key: string, max: number, windowSec: number) {
  const d = db(); const since = new Date(Date.now() - windowSec * 1000).toISOString();
  d.prepare("DELETE FROM rate WHERE at < ?").run(new Date(Date.now() - 86400_000).toISOString());
  const c = (d.prepare("SELECT COUNT(*) c FROM rate WHERE key=? AND at>?").get(key, since) as { c: number }).c;
  if (c >= max) throw new HttpError(429, "Too many attempts. Please wait a little and try again.");
  d.prepare("INSERT INTO rate(key,at) VALUES(?,?)").run(key, now());
}
export function clientIp(req: Request) { return (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim(); }

/** Block cross-site writes (cookies are SameSite=Lax too). */
export function sameOrigin(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const o = req.headers.get("origin"); const h = req.headers.get("host");
  if (o && h && new URL(o).host !== h) throw new HttpError(403, "Cross-site request blocked.");
  if (!o && req.headers.get("sec-fetch-site") === "cross-site") throw new HttpError(403, "Cross-site request blocked.");
  const len = Number(req.headers.get("content-length") ?? 0); if (len > 20 * 1024 * 1024) throw new HttpError(413, "That upload is too large.");
}
