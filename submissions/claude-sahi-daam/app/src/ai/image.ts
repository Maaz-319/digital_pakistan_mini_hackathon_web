// Reads a photo safely, turns it the right way up and shrinks it before anything else happens.
export type Photo = { canvas: HTMLCanvasElement; blob: Blob; url: string; width: number; height: number }
export type PhotoProblem = 'type' | 'size' | 'broken'
export const MAX_FILE = 15_000_000
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic', 'image/heif']

export class PhotoError extends Error {
  code: PhotoProblem
  constructor(code: PhotoProblem) {
    super(code)
    this.code = code
  }
}

export async function readPhoto(file: Blob, longest = 1600): Promise<Photo> {
  if (file.type && !TYPES.includes(file.type)) throw new PhotoError('type')
  if (file.size > MAX_FILE) throw new PhotoError('size')
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new PhotoError('broken')
  }
  if (bitmap.width < 48 || bitmap.height < 48 || bitmap.width * bitmap.height > 80_000_000) {
    bitmap.close()
    throw new PhotoError(bitmap.width < 48 ? 'broken' : 'size')
  }
  const k = Math.min(1, longest / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * k)
  canvas.height = Math.round(bitmap.height * k)
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  g.fillStyle = '#fff'
  g.fillRect(0, 0, canvas.width, canvas.height)
  g.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return finish(canvas)
}

export async function finish(canvas: HTMLCanvasElement): Promise<Photo> {
  const blob = await new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new PhotoError('broken'))), 'image/jpeg', 0.86))
  return { canvas, blob, url: URL.createObjectURL(blob), width: canvas.width, height: canvas.height }
}

export async function fromVideo(video: HTMLVideoElement, longest = 1600): Promise<Photo> {
  const k = Math.min(1, longest / Math.max(video.videoWidth, video.videoHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(video.videoWidth * k)
  canvas.height = Math.round(video.videoHeight * k)
  canvas.getContext('2d', { willReadFrequently: true })!.drawImage(video, 0, 0, canvas.width, canvas.height)
  return finish(canvas)
}

export type Box = { x: number; y: number; w: number; h: number }
export async function crop(p: Photo, b: Box): Promise<Photo> {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(b.w * p.width))
  canvas.height = Math.max(1, Math.round(b.h * p.height))
  canvas.getContext('2d', { willReadFrequently: true })!.drawImage(p.canvas, b.x * p.width, b.y * p.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height)
  return finish(canvas)
}
/** Paints solid blocks into the pixels. The covered part cannot be recovered from the saved copy. */
export async function cover(p: Photo, boxes: Box[]): Promise<Photo> {
  const canvas = document.createElement('canvas')
  canvas.width = p.width
  canvas.height = p.height
  const g = canvas.getContext('2d')!
  g.drawImage(p.canvas, 0, 0)
  g.fillStyle = '#132E26'
  for (const b of boxes) g.fillRect(b.x * p.width, b.y * p.height, b.w * p.width, b.h * p.height)
  return finish(canvas)
}

export function dataUrl(p: Photo, longest: number, quality = 0.82): string {
  const k = Math.min(1, longest / Math.max(p.width, p.height))
  const c = document.createElement('canvas')
  c.width = Math.round(p.width * k)
  c.height = Math.round(p.height * k)
  c.getContext('2d')!.drawImage(p.canvas, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', quality)
}
/** A tiny square used beside a receipt line. */
export function thumbnail(p: Photo): string {
  const s = Math.min(p.width, p.height)
  const c = document.createElement('canvas')
  c.width = c.height = 96
  c.getContext('2d')!.drawImage(p.canvas, (p.width - s) / 2, (p.height - s) / 2, s, s, 0, 0, 96, 96)
  return c.toDataURL('image/jpeg', 0.72)
}

export type Light = { mean: number; sharp: number; dark: boolean; bright: boolean; blurred: boolean }
/** Brightness and edge strength, measured on the real pixels. */
export function measure(p: Photo): Light {
  const k = 320 / Math.max(p.width, p.height)
  const w = Math.max(8, Math.round(p.width * k))
  const h = Math.max(8, Math.round(p.height * k))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.drawImage(p.canvas, 0, 0, w, h)
  const d = g.getImageData(0, 0, w, h).data
  const y = new Float32Array(w * h)
  let sum = 0
  for (let i = 0; i < w * h; i++) sum += y[i] = 0.299 * d[i * 4]! + 0.587 * d[i * 4 + 1]! + 0.114 * d[i * 4 + 2]!
  let s = 0
  let s2 = 0
  let n = 0
  for (let r = 1; r < h - 1; r++)
    for (let x = 1; x < w - 1; x++) {
      const i = r * w + x
      const v = 4 * y[i]! - y[i - 1]! - y[i + 1]! - y[i - w]! - y[i + w]!
      s += v
      s2 += v * v
      n++
    }
  const mean = sum / (w * h)
  const sharp = s2 / n - (s / n) ** 2
  return { mean, sharp, dark: mean < 42, bright: mean > 246, blurred: sharp < 18 }
}
export const release = (p: Photo | null | undefined) => p && URL.revokeObjectURL(p.url)
