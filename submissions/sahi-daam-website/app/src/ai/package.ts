// Package reading: real OCR and a real barcode decoder, both on the device.
import { parseLabel, validEan, type PackageFields } from '../core/label.ts'
import type { Photo } from './image.ts'
import type { Worker as OcrWorker } from 'tesseract.js'

let ocr: Promise<OcrWorker> | null = null
let report: ((p: number) => void) | null = null
/** One-time download for label reading, in megabytes. */
export const OCR_MB = 7

function engine(): Promise<OcrWorker> {
  return (ocr ??= limit(60_000, (async () => {
    const { createWorker, PSM } = await import('tesseract.js')
    const w = await createWorker(['eng', 'urd'], 1, {
      workerPath: '/ocr/worker.min.js',
      corePath: '/ocr',
      langPath: '/ocr',
      workerBlobURL: false,
      // Plain files: download managers often seize anything ending in .gz, which would leave the reader waiting for ever.
      gzip: false,
      logger: (m) => m.status === 'recognizing text' && report?.(m.progress),
      errorHandler: () => {},
    })
    await w.setParameters({ tessedit_pageseg_mode: PSM.AUTO, preserve_interword_spaces: '1', debug_file: '/dev/null' } as Parameters<typeof w.setParameters>[0])
    return w
  })()).catch((e) => {
    ocr = null
    throw e
  }))
}
const limit = <T>(ms: number, work: Promise<T>): Promise<T> => Promise.race([work, new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), ms))])

/** Grey, stretched contrast, and at least 1,200 pixels wide: this is what label OCR needs most. */
function prepare(p: Photo): HTMLCanvasElement {
  const k = Math.min(2.2, Math.max(1, 1200 / p.width))
  const c = document.createElement('canvas')
  c.width = Math.round(p.width * k)
  c.height = Math.round(p.height * k)
  const g = c.getContext('2d', { willReadFrequently: true })!
  g.imageSmoothingQuality = 'high'
  g.drawImage(p.canvas, 0, 0, c.width, c.height)
  const im = g.getImageData(0, 0, c.width, c.height)
  const d = im.data
  const hist = new Uint32Array(256)
  for (let i = 0; i < d.length; i += 4) hist[(d[i]! * 77 + d[i + 1]! * 150 + d[i + 2]! * 29) >> 8]!++
  const cut = (d.length / 4) * 0.01
  let lo = 0
  let hi = 255
  for (let s = 0; lo < 255 && (s += hist[lo]!) < cut; lo++);
  for (let s = 0; hi > 0 && (s += hist[hi]!) < cut; hi--);
  const span = Math.max(1, hi - lo)
  for (let i = 0; i < d.length; i += 4) {
    const v = (((d[i]! * 77 + d[i + 1]! * 150 + d[i + 2]! * 29) >> 8) - lo) * (255 / span)
    d[i] = d[i + 1] = d[i + 2] = v
  }
  g.putImageData(im, 0, 0)
  return c
}

export async function readBarcode(p: Photo): Promise<string | null> {
  const g = p.canvas.getContext('2d', { willReadFrequently: true })!
  const image = g.getImageData(0, 0, p.width, p.height)
  try {
    const { prepareZXingModule, readBarcodes } = await import('zxing-wasm/reader')
    prepareZXingModule({ overrides: { locateFile: (f: string) => (f.endsWith('.wasm') ? '/vision/zxing_reader.wasm' : f) } })
    const found = await readBarcodes(image, { formats: ['EAN13', 'EAN8', 'UPCA', 'UPCE', 'Code128'], tryHarder: true, maxNumberOfSymbols: 2 })
    const good = found.filter((r) => r.isValid)
    return (good.find((r) => validEan(r.text)) ?? good[0])?.text ?? null
  } catch {
    return null
  }
}

export type LabelRead = { fields: PackageFields; text: string; confidence: number; barcode: string | null; ms: number }
export async function readLabel(p: Photo, o: { signal: AbortSignal; onProgress?: (p: number) => void }): Promise<LabelRead> {
  const start = performance.now()
  const [barcode, worker] = await Promise.all([readBarcode(p), engine()])
  if (o.signal.aborted) throw new DOMException('cancelled', 'AbortError')
  report = o.onProgress ?? null
  const stop = new Promise<never>((_, no) =>
    o.signal.addEventListener(
      'abort',
      () => {
        // The engine has no pause, so a cancelled read ends its worker and the next one starts clean.
        void worker.terminate()
        ocr = null
        no(new DOMException('cancelled', 'AbortError'))
      },
      { once: true },
    ),
  )
  const { data } = await limit(75_000, Promise.race([worker.recognize(prepare(p)), stop]))
  report = null
  return { fields: parseLabel(data.text, barcode), text: data.text, confidence: data.confidence, barcode, ms: Math.round(performance.now() - start) }
}
export function closeReader() {
  void ocr?.then((w) => w.terminate()).catch(() => {})
  ocr = null
}
