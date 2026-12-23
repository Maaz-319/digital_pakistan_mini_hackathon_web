const MAX_LEN = 60000

function drawScaled(img: HTMLImageElement, maxWidth: number, quality: number): string {
  const natW = img.naturalWidth || img.width
  const natH = img.naturalHeight || img.height
  if (!natW || !natH) throw new Error('Invalid image dimensions')
  const scale = natW > maxWidth ? maxWidth / natW : 1
  const w = Math.max(1, Math.round(natW * scale))
  const h = Math.max(1, Math.round(natH * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas unavailable')
  ctx.drawImage(img, 0, 0, w, h)
  return canvas.toDataURL('image/jpeg', quality)
}

export async function compress(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not decode image'))
      el.src = url
    })
    let out = drawScaled(img, 640, 0.6)
    if (out.length > MAX_LEN) {
      out = drawScaled(img, 480, 0.4)
    }
    if (out.length > MAX_LEN) {
      throw new Error('Compressed image is still too large')
    }
    return out
  } finally {
    URL.revokeObjectURL(url)
  }
}
