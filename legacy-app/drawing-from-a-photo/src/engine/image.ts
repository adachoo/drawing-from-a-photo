import { analysisSize } from './renderer'

export interface LoadedImage {
  /** full-resolution, EXIF-oriented */
  width: number
  height: number
  /** downscaled bitmap for analysis */
  analysis: ImageBitmap
  aw: number
  ah: number
  /** object URL for the "compare with original" view */
  url: string
  name: string
}

export async function loadImage(blob: Blob, name: string): Promise<LoadedImage> {
  if (!blob.type.startsWith('image/') && blob.type !== '') throw new Error('That file is not an image.')
  const full = await createImageBitmap(blob, { imageOrientation: 'from-image' })
  const { w, h } = analysisSize(full.width, full.height)
  const analysis = await createImageBitmap(full, { resizeWidth: w, resizeHeight: h, resizeQuality: 'high' })
  const width = full.width
  const height = full.height
  full.close()
  return { width, height, analysis, aw: w, ah: h, url: URL.createObjectURL(blob), name }
}

export async function loadImageUrl(url: string, name: string) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not load ${name}`)
  return loadImage(await res.blob(), name)
}

export async function pixelsToPng(px: Uint8ClampedArray, w: number, h: number): Promise<Blob> {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.putImageData(new ImageData(px as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0)
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG encoding failed'))), 'image/png'))
}

export function download(blob: Blob, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 4000)
}
