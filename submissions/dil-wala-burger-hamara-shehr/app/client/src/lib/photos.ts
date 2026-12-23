import { MAX_UPLOAD_MB } from '../../../shared/rules.ts';

const MAX_SIDE = 1600;

/**
 * Shrinks a photo on the phone before it is sent. A 4 MB camera photo becomes roughly 200–400 KB,
 * which matters on slow connections. Redrawing it also drops hidden metadata such as embedded GPS tags.
 */
export async function preparePhoto(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('This photo format is not supported. Please use JPG, PNG or WebP.');
  }
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * k);
  canvas.height = Math.round(bmp.height * k);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.8));
  if (!blob) throw new Error('This photo could not be processed. Please try another one.');
  if (blob.size > MAX_UPLOAD_MB * 1024 * 1024) throw new Error(`Each photo must be under ${MAX_UPLOAD_MB} MB.`);
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
}
export const kb = (bytes: number) => (bytes > 900_000 ? `${(bytes / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
