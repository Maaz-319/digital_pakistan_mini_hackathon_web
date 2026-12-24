import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { db, DATA_DIR, now } from "./db";
import { HttpError } from "./http";
import { audit } from "./service";
import type { User } from "./auth";

/** X (Twitter) posting, OAuth 2.0 Authorization Code with PKCE. Posting is only ever done for a draft an admin approved. */
const API = process.env.X_API_BASE || "https://api.x.com", AUTH = process.env.X_AUTH_URL || "https://x.com/i/oauth2/authorize"; // overridable only so a local fake X can be used in tests
export const X_SCOPES = "tweet.read tweet.write users.read offline.access";
const clientId = () => process.env.X_CLIENT_ID?.trim() || "";
const clientSecret = () => process.env.X_CLIENT_SECRET?.trim() || "";
export const xConfigured = () => !!clientId();

// Tokens are stored encrypted. The key lives next to the database and is created on first use.
function key(): Buffer {
  const f = path.join(/*turbopackIgnore: true*/ DATA_DIR, ".x-key");
  if (!existsSync(f)) writeFileSync(f, randomBytes(32).toString("hex"), { mode: 0o600 });
  return createHash("sha256").update(readFileSync(f, "utf8").trim()).digest();
}
const enc = (t: string) => { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv), ct = Buffer.concat([c.update(t, "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), ct]).toString("base64"); };
const dec = (b: string) => { const r = Buffer.from(b, "base64"), d = createDecipheriv("aes-256-gcm", key(), r.subarray(0, 12)); d.setAuthTag(r.subarray(12, 28)); return Buffer.concat([d.update(r.subarray(28)), d.final()]).toString("utf8"); };

export function newPkce() {
  const verifier = randomBytes(48).toString("base64url"), state = randomBytes(24).toString("base64url");
  return { verifier, state, challenge: createHash("sha256").update(verifier).digest("base64url") };
}
export const authorizeUrl = (redirectUri: string, state: string, challenge: string) =>
  `${AUTH}?${new URLSearchParams({ response_type: "code", client_id: clientId(), redirect_uri: redirectUri, scope: X_SCOPES, state, code_challenge: challenge, code_challenge_method: "S256" })}`;

type Tok = { access_token: string; refresh_token?: string; expires_in?: number };
async function tokenCall(body: Record<string, string>): Promise<Tok> {
  const headers: Record<string, string> = { "content-type": "application/x-www-form-urlencoded" };
  if (clientSecret()) headers.authorization = `Basic ${Buffer.from(`${clientId()}:${clientSecret()}`).toString("base64")}`; else body.client_id = clientId();
  const r = await fetch(`${API}/2/oauth2/token`, { method: "POST", headers, body: new URLSearchParams(body), signal: AbortSignal.timeout(15000) }).catch(() => null);
  if (!r) throw new HttpError(502, "Could not reach X. Try again in a moment.");
  const j = (await r.json().catch(() => ({}))) as Tok & { error?: string; error_description?: string };
  if (!r.ok || !j.access_token) { console.error("X token error", r.status, j.error, j.error_description); throw new HttpError(502, r.status === 400 || r.status === 401 ? "X refused the connection. Check the Client ID, Client Secret and callback URL." : "X could not complete the sign-in."); }
  return j;
}

export function xAccount() {
  const r = db().prepare("SELECT x_user_id,username,name,connected_at FROM x_account WHERE id=1").get() as { x_user_id: string; username: string; name: string | null; connected_at: string } | undefined;
  return r ? { userId: r.x_user_id, username: r.username, name: r.name, connectedAt: r.connected_at } : null;
}

export async function connectX(me: User, code: string, verifier: string, redirectUri: string) {
  const t = await tokenCall({ grant_type: "authorization_code", code, redirect_uri: redirectUri, code_verifier: verifier });
  const r = await fetch(`${API}/2/users/me`, { headers: { authorization: `Bearer ${t.access_token}` }, signal: AbortSignal.timeout(15000) }).catch(() => null);
  const j = r ? ((await r.json().catch(() => ({}))) as { data?: { id: string; username: string; name?: string } }) : {};
  if (!r?.ok || !j.data?.username) throw new HttpError(502, "Connected, but X did not say which account this is. Try again.");
  db().prepare("INSERT OR REPLACE INTO x_account(id,x_user_id,username,name,access_enc,refresh_enc,expires_at,connected_by,connected_at) VALUES(1,?,?,?,?,?,?,?,?)")
    .run(j.data.id, j.data.username, j.data.name ?? null, enc(t.access_token), t.refresh_token ? enc(t.refresh_token) : null, new Date(Date.now() + (t.expires_in ?? 7200) * 1000).toISOString(), me.id, now());
  audit(me, "x.connect", `@${j.data.username}`);
  return j.data.username;
}

export async function disconnectX(me: User) {
  const r = db().prepare("SELECT access_enc,username FROM x_account WHERE id=1").get() as { access_enc: string; username: string } | undefined; if (!r) return;
  // best effort: tell X to forget the token, then delete it here whatever the answer
  try {
    const headers: Record<string, string> = { "content-type": "application/x-www-form-urlencoded" }; const body: Record<string, string> = { token: dec(r.access_enc), token_type_hint: "access_token" };
    if (clientSecret()) headers.authorization = `Basic ${Buffer.from(`${clientId()}:${clientSecret()}`).toString("base64")}`; else body.client_id = clientId();
    await fetch(`${API}/2/oauth2/revoke`, { method: "POST", headers, body: new URLSearchParams(body), signal: AbortSignal.timeout(8000) });
  } catch { /* ignore */ }
  db().prepare("DELETE FROM x_account WHERE id=1").run(); audit(me, "x.disconnect", `@${r.username}`);
}

async function accessToken(): Promise<string> {
  const r = db().prepare("SELECT access_enc,refresh_enc,expires_at FROM x_account WHERE id=1").get() as { access_enc: string; refresh_enc: string | null; expires_at: string } | undefined;
  if (!r) throw new HttpError(400, "Connect the X account first (Profile, X account).");
  if (Date.parse(r.expires_at) - 60_000 > Date.now()) return dec(r.access_enc);
  if (!r.refresh_enc) throw new HttpError(400, "The X connection expired. Disconnect and connect again.");
  const t = await tokenCall({ grant_type: "refresh_token", refresh_token: dec(r.refresh_enc) }).catch((e) => { if (e instanceof HttpError) throw new HttpError(400, "The X connection expired. Disconnect and connect again."); throw e; });
  db().prepare("UPDATE x_account SET access_enc=?,refresh_enc=COALESCE(?,refresh_enc),expires_at=? WHERE id=1").run(enc(t.access_token), t.refresh_token ? enc(t.refresh_token) : null, new Date(Date.now() + (t.expires_in ?? 7200) * 1000).toISOString());
  return t.access_token;
}

/** Posts one approved draft. The draft is locked first, so a double click or two admins cannot post it twice. */
export async function publishDraft(me: User, id: number) {
  const acct = xAccount(); if (!acct) throw new HttpError(400, "Connect the X account first (Profile, X account).");
  const d = db().prepare("SELECT text,status FROM x_drafts WHERE id=?").get(id) as { text: string; status: string } | undefined; if (!d) throw new HttpError(404, "Draft not found.");
  if (d.status === "posted") throw new HttpError(409, "That draft is already posted.");
  if (d.status !== "approved") throw new HttpError(400, "Approve the draft first.");
  if (!d.text.trim() || d.text.length > 280) throw new HttpError(400, "The post must be 1 to 280 characters.");
  if (db().prepare("UPDATE x_drafts SET status='posting' WHERE id=? AND status='approved'").run(id).changes !== 1) throw new HttpError(409, "Someone else is posting this draft.");
  try {
    const token = await accessToken();
    const r = await fetch(`${API}/2/tweets`, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ text: d.text }), signal: AbortSignal.timeout(15000) }).catch(() => null);
    if (!r) throw new HttpError(502, "Could not reach X. The draft is still approved, try again.");
    const j = (await r.json().catch(() => ({}))) as { data?: { id: string }; detail?: string; title?: string };
    if (!r.ok || !j.data?.id) {
      console.error("X post error", r.status, j.title, j.detail);
      throw new HttpError(r.status === 429 ? 429 : r.status === 401 || r.status === 403 ? 400 : 502, r.status === 429 ? "X says too many posts right now. Try later." : r.status === 401 ? "X rejected the login. Disconnect and connect again." : r.status === 403 ? `X refused this post${j.detail ? `: ${j.detail}` : ". It may be a duplicate, or the app has no write access."}` : "X could not post it. The draft is still approved.");
    }
    const url = `https://x.com/${acct.username}/status/${j.data.id}`;
    db().prepare("UPDATE x_drafts SET status='posted',url=? WHERE id=?").run(url, id); audit(me, "x_posted", `draft ${id} via API`);
    return url;
  } catch (e) { db().prepare("UPDATE x_drafts SET status='approved' WHERE id=? AND status='posting'").run(id); throw e; }
}
