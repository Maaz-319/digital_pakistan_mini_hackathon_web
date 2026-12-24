import { createHash, createHmac } from "node:crypto";
const hmac = (k: Buffer | string, d: string) => createHmac("sha256", k).update(d).digest();
export const sha256hex = (b: Buffer | string) => createHash("sha256").update(b).digest("hex");
/** AWS Signature V4 for S3-compatible stores (R2, B2, MinIO, S3). Returns the headers to send, including Authorization. */
export function signV4(o: { method: string; url: URL; headers: Record<string, string>; payloadHash: string; region: string; accessKey: string; secretKey: string; date?: Date; service?: string }) {
  const service = o.service ?? "s3"; const d = (o.date ?? new Date()).toISOString().replace(/[:-]|\.\d{3}/g, "");
  const day = d.slice(0, 8); const h: Record<string, string> = { ...o.headers, host: o.url.host, "x-amz-content-sha256": o.payloadHash, "x-amz-date": d };
  const names = Object.keys(h).map((k) => k.toLowerCase()).sort();
  const low = Object.fromEntries(Object.entries(h).map(([k, v]) => [k.toLowerCase(), v.trim()]));
  const canonical = [o.method, o.url.pathname, o.url.searchParams.toString(), ...names.map((n) => `${n}:${low[n]}`), "", names.join(";"), o.payloadHash].join("\n");
  const scope = `${day}/${o.region}/${service}/aws4_request`;
  const sts = ["AWS4-HMAC-SHA256", d, scope, sha256hex(canonical)].join("\n");
  const key = hmac(hmac(hmac(hmac(`AWS4${o.secretKey}`, day), o.region), service), "aws4_request");
  const signature = createHmac("sha256", key).update(sts).digest("hex");
  return { ...low, authorization: `AWS4-HMAC-SHA256 Credential=${o.accessKey}/${scope}, SignedHeaders=${names.join(";")}, Signature=${signature}`, signature };
}
