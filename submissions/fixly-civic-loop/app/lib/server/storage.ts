import "server-only";
import { mkdir, writeFile, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { UPLOAD_DIR } from "./db";
import { signV4, sha256hex } from "../sigv4";

/** Private photo storage. Local disk by default; set S3_* env vars for any S3-compatible private bucket (never public). */
const s3 = () => (process.env.S3_BUCKET && process.env.S3_ENDPOINT && process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY ? { bucket: process.env.S3_BUCKET, endpoint: process.env.S3_ENDPOINT.replace(/\/$/, ""), region: process.env.S3_REGION ?? "auto", ak: process.env.S3_ACCESS_KEY_ID, sk: process.env.S3_SECRET_ACCESS_KEY } : null);
export const storageKind = () => (s3() ? "s3" : "disk");
async function call(method: "PUT" | "GET" | "DELETE", name: string, body?: Buffer) {
  const c = s3()!; const url = new URL(`${c.endpoint}/${c.bucket}/${encodeURIComponent(path.basename(name))}`);
  const h = signV4({ method, url, headers: body ? { "content-type": "image/jpeg" } : {}, payloadHash: sha256hex(body ?? ""), region: c.region, accessKey: c.ak, secretKey: c.sk });
  const { signature: _s, ...headers } = h; void _s;
  const r = await fetch(url, { method, headers, body: body ? new Uint8Array(body) : undefined, signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error(`storage ${method} ${r.status}`); return r;
}
export async function putFile(name: string, buf: Buffer) { if (s3()) { await call("PUT", name, buf); return; } await mkdir(UPLOAD_DIR, { recursive: true }); await writeFile(path.join(UPLOAD_DIR, path.basename(name)), buf); }
export async function getFile(name: string): Promise<Buffer> { if (s3()) return Buffer.from(await (await call("GET", name)).arrayBuffer()); return readFile(path.join(UPLOAD_DIR, path.basename(name))); }
export async function delFile(name: string) { if (name.startsWith("sample:")) return; if (s3()) { await call("DELETE", name); return; } await unlink(path.join(UPLOAD_DIR, path.basename(name))).catch(() => {}); }
