// Prints the current 6-digit code for the sample admin account. node scripts/totp.mjs
import { createHmac } from "node:crypto";
const secret = process.argv[2] ?? "JBSWY3DPEHPK3PXP";
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"; let bits = ""; for (const c of secret) bits += A.indexOf(c).toString(2).padStart(5, "0");
const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
const buf = Buffer.alloc(8); buf.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
const h = createHmac("sha1", key).update(buf).digest(); const o = h[19] & 15;
console.log(String((((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]) % 1e6).padStart(6, "0"));
