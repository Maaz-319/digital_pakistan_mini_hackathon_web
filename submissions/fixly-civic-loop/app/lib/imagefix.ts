import sharp from "sharp";
export const MAX_BYTES = 5 * 1024 * 1024;
/** Throws "type" when the bytes are not a real JPEG, PNG or WebP. */
export async function checkImage(buf: Buffer) {
  let meta; try { meta = await sharp(buf).metadata(); } catch { throw new Error("notimage"); }
  if (!meta.format || !["jpeg", "png", "webp"].includes(meta.format)) throw new Error("type");
}
/** Fix rotation, shrink, and re-encode as JPEG. sharp keeps no metadata unless asked, so EXIF, GPS and thumbnails are dropped. */
export const cleanImage = (buf: Buffer, max = 1600) => sharp(buf).rotate().resize({ width: max, height: max, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
