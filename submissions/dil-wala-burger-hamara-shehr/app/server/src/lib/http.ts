import { randomUUID } from 'node:crypto';
import { unlinkSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Request } from 'express';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { z } from 'zod';
import { MAX_FILES, MAX_UPLOAD_MB } from '../../../shared/rules.ts';
import { UPLOAD_DIR } from '../config.ts';
import { bad } from './errors.ts';

export function parse<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const r = schema.safeParse(data ?? {});
  if (r.success) return r.data;
  const fields: Record<string, string> = {};
  for (const i of r.error.issues) fields[i.path.join('.') || 'form'] ??= i.message;
  throw bad(Object.values(fields)[0] ?? 'Please check the form.', fields);
}
export const text = (min: number, max: number, label: string) =>
  z.string({ error: `${label} is required.` }).trim().min(min, min <= 1 ? `${label} is required.` : `${label} needs at least ${min} characters.`).max(max, `${label} must be under ${max} characters.`);
export const optionalText = (max: number) => z.string().trim().max(max, `Please keep this under ${max} characters.`).default('');
export const id = (label = 'Selection') => z.coerce.number({ error: `${label} is required.` }).int().positive(`${label} is required.`);
export const paging = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20) });

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: MAX_FILES, fields: 30, fieldSize: 20_000 },
}).array('photos', MAX_FILES);

/** The file type comes from the bytes themselves. The name and MIME type sent by the browser are ignored. */
function sniff(b: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (b.length < 16) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}
/** Saves the uploads, runs `fn`, and removes the files again if it fails. */
export function withPhotos<T>(req: Request, fn: (urls: string[]) => T): T {
  const files = ((req.files as Express.Multer.File[]) ?? []).map((f) => {
    const ext = sniff(f.buffer);
    if (!ext) throw bad('Photos must be JPG, PNG or WebP images.', { photos: 'Photos must be JPG, PNG or WebP images.' });
    return { name: `${randomUUID()}.${ext}`, buffer: f.buffer };
  });
  try {
    for (const f of files) writeFileSync(resolve(UPLOAD_DIR, f.name), f.buffer, { flag: 'wx' });
    return fn(files.map((f) => `/uploads/${f.name}`));
  } catch (e) {
    for (const f of files) try { unlinkSync(resolve(UPLOAD_DIR, f.name)); } catch { /* never written */ }
    throw e;
  }
}

const limiter = (limit: number, minutes: number, message: string, opts = {}) =>
  rateLimit({ windowMs: minutes * 60_000, limit, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: message }, ...opts });
export const apiLimit = limiter(1200, 5, 'Too many requests. Please wait a moment.');
export const authLimit = limiter(20, 10, 'Too many failed attempts. Please try again in 10 minutes.', { skipSuccessfulRequests: true });
/** Three neighbours verify a report, so one person must not be able to open accounts freely. Successful sign-ups count here. */
export const signupLimit = limiter(15, 60, 'Too many new accounts from this connection. Please try again in an hour.', { skipFailedRequests: true });
export const writeLimit = limiter(150, 10, 'You are doing that too often. Please wait a few minutes.', { skip: (r: Request) => r.method === 'GET' });
export const geoLimit = limiter(40, 5, 'Too many address lookups. Please wait a moment.');
