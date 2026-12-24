import "server-only";
import { randomUUID } from "node:crypto";
import { db, now } from "./db";
import { HttpError } from "./http";
import { checkImage, cleanImage, MAX_BYTES } from "../imagefix";
import { putFile, getFile } from "./storage";

/** Verify real image type, fix rotation, re-encode as JPEG (drops EXIF/GPS), store privately. */
export async function prepare(file: File, max = 1600) {
  if (file.size > MAX_BYTES) throw new HttpError(400, "Each photo must be under 5 MB.");
  const buf = Buffer.from(await file.arrayBuffer());
  try { await checkImage(buf); } catch (e) { throw new HttpError(400, (e as Error).message === "type" ? "Use a JPEG, PNG or WebP photo." : "That file is not a real image."); }
  return cleanImage(buf, max);
}
export async function storePhoto(file: File, complaintId: string, kind: "before" | "after") {
  const out = await prepare(file); const id = randomUUID(); const name = `${id}.jpg`;
  await putFile(name, out);
  db().prepare("INSERT INTO photos(id,complaint_id,kind,file,created_at) VALUES(?,?,?,?,?)").run(id, complaintId, kind, name, now());
  return id;
}
export const readPhoto = async (file: string) => file.startsWith("sample:") ? (await import("./samplephotos")).samplePhoto(file.slice(5)) : getFile(file);
